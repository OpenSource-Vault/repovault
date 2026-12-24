import {dispatchGuard,failureHint,findRun,JobLookupError,verifyWorkflow,terminalResult,verifyPublishedRun,confirmPublishedRun,type CompletedRun} from "./workflow-runs";
import { Database, InputError } from "./resources";
const BASE = "https://api.github.com/repos/OpenSource-Vault/vault-sync/actions";
type Job = {created_at:string; id: string; resource_id: number; source: string; target: string; publish: number; state: string; run_id: number | null; conclusion: string | null };
async function all<T>(db: Database, sql: string, ...args: (string|number)[]): Promise<T[]> {
  const result = await db.prepare(sql).bind(...args).all<T>();
  if (!result.success) throw Error("Database read failed");
  return result.results;
}
async function write(db: Database, sql: string, ...args: (string|number)[]) {
  const result = await db.prepare(sql).bind(...args).run();
  if (!result.success) throw Error("Database write failed");
  return result.meta.changes;
}
export async function targetFor(source: string) {
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(source)));
  const suffix = Array.from(hash.slice(0,8), x => x.toString(16).padStart(2,"0")).join("");
  return "mirror-" + source.replace("/", "-").slice(0,70) + "-" + suffix;
}
function headers(token: string) {
  token = token.trim();
  if (!/^[A-Za-z0-9_-]{20,1024}$/.test(token)) throw new InputError("Invalid Actions token format");
  return {Authorization:"Bearer "+token, Accept:"application/vnd.github+json", "User-Agent":"RepoVault", "X-GitHub-Api-Version":"2022-11-28", "Content-Type":"application/json"};
}
export async function listJobs(db: Database) {
  return all<Job>(db, "SELECT * FROM mirror_jobs ORDER BY created_at DESC,id DESC LIMIT 100");
}
export async function submitJob(db: Database, token: string, input: unknown, autoGuard?: {revision:number;checkedAt:number}, requestId?:string) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new InputError("Invalid job");
  const x = input as Record<string,unknown>;
  const id = x.resourceId;
  if (typeof id !== "number" || !Number.isSafeInteger(id) || id < 1 || typeof x.publish !== "boolean") throw new InputError("Invalid job fields");
  const row = (await all<{upstream_url:string}>(db,"SELECT upstream_url FROM resources WHERE id=? AND mode='mirror' AND status='registered'",id))[0];
  if (!row) throw new InputError("Active mirror registration required");
  const source = row.upstream_url.replace(/^https:\/\/github\.com\//,"");
  if (!/^[a-z0-9][a-z0-9-]{0,38}\/[a-z0-9_.-]{1,100}$/.test(source) || source.split("/")[1] === "." || source.split("/")[1] === "..") throw new InputError("Invalid source");
  const target = await targetFor(source);
  if (source === "opensource-vault/"+target) throw new InputError("Source equals target");
  if (x.publish && x.confirm !== target) throw new InputError("Confirm exact target repository name");
  if (x.publish && !(await all<Job>(db,"SELECT * FROM mirror_jobs WHERE resource_id=? AND source=? AND target=? AND publish=0 AND state='completed' AND conclusion='success' LIMIT 1",id,source,target)).length) throw new InputError("Successful validation required before publishing");
  const requestHeaders = headers(token);
  const jobId = requestId??crypto.randomUUID();
  if(!/^[0-9a-f-]{36}$/.test(jobId))throw new InputError("Invalid request ID");
  const guard = autoGuard ? " AND EXISTS (SELECT 1 FROM mirror_monitor WHERE resource_id=resources.id AND mode='sync' AND revision=? AND checked_at=?)" : "";
  const inserted = await write(db,"INSERT INTO mirror_jobs(id,resource_id,source,target,publish,state) SELECT ?,id,?,?,?,'dispatching' FROM resources WHERE id=? AND mode='mirror' AND status='registered' AND upstream_url=?"+guard+dispatchGuard(requestId)+" ON CONFLICT DO NOTHING",jobId,source,target,x.publish?1:0,id,row.upstream_url,...(autoGuard?[autoGuard.revision,autoGuard.checkedAt]:[]),...(requestId?[requestId]:[]));
  if (!inserted) throw new InputError("Active job exists or resource changed");
  let state="unknown",runId=0,detail="";
  try {
    const response = await fetch(BASE+"/workflows/manual-mirror.yml/dispatches",{method:"POST",headers:requestHeaders,redirect:"manual",signal:AbortSignal.timeout(15000),body:JSON.stringify({ref:"main",return_run_details:true,inputs:{source,target,publish:x.publish,request_id:jobId}})});
    if (response.status === 200) {
      const body = await response.json() as {workflow_run_id?:number};
      if (Number.isSafeInteger(body.workflow_run_id) && body.workflow_run_id! > 0) {runId=body.workflow_run_id!;state="submitted";}
    } else if (response.status === 204) state="submitted";
    else {
      detail=failureHint(response);
      if([400,401,403,404,422].includes(response.status))state="rejected";
    }
  } catch { /* uncertain delivery: never automatically retry */ }
  const persisted=await write(db,"UPDATE mirror_jobs SET state=?,run_id=NULLIF(?,0),updated_at=CURRENT_TIMESTAMP WHERE id=? AND state='dispatching'",state,runId,jobId);
  // Reconciliation can finish while the dispatch response is still in flight.
  if(!persisted){
    const [saved]=await all<Job>(db,"SELECT * FROM mirror_jobs WHERE id=?",jobId);
    if(!saved||!saved.run_id||saved.state==="dispatching"||(runId&&saved.run_id!==runId))
      throw new JobLookupError("派发回执与当前记录不符，请核对原请求，禁止重发");
    return {id:jobId,target,state:saved.state,run_id:saved.run_id,detail:"原请求已由其他核对更新，请查看运行 #"+saved.run_id};
  }
  return {id:jobId,target,state,run_id:runId||null,detail:detail||(state==="unknown"?"提交结果未知，请核对原请求，勿重复提交":"")};
}
export {JobLookupError};
async function lookup(url: string, token: string): Promise<Response> {
  const requestHeaders = headers(token);
  let response: Response;
  try {
    response = await fetch(url,{headers:requestHeaders,redirect:"manual",signal:AbortSignal.timeout(15000)});
  } catch { throw new JobLookupError("GitHub 状态查询网络异常，请检查 Actions 连接"); }
  if (!response.ok) throw new JobLookupError(failureHint(response));
  return response;
}
export async function refreshJob(db: Database, token: string, id: string) {
  const job = (await all<Job>(db,"SELECT * FROM mirror_jobs WHERE id=?",id))[0];
  if (!job) throw new InputError("Job not found");
  if (!["submitted","unknown","dispatching"].includes(job.state)) return job;
  let runId=job.run_id;
  if(!runId){
    runId=await findRun("manual-mirror","RepoVault "+id,url=>lookup(url,token),job.created_at);
    if(!runId)return job;
  }
  const response=await lookup(BASE+"/runs/"+runId,token);
  const run=await response.json() as CompletedRun;
  if (run.id!==runId || run.display_title!=="RepoVault "+id) throw Error("Run identity mismatch");
  verifyWorkflow(run,"manual-mirror");
  const done=run.status==="completed";
  let conclusion=terminalResult(run);
  if(done&&job.publish)verifyPublishedRun(run,"manual-mirror");
  if(done&&conclusion==="success"&&job.publish){
    // A successful validation-only run is not proof that a publish step executed.
    const check=await lookup(BASE+"/runs/"+runId+"/attempts/"+run.run_attempt+"/jobs?per_page=100",token);
    const result=await check.json() as {total_count:number;jobs?:{name:string;run_id:number;run_attempt:number;head_sha:string;status:string;conclusion:string;steps?:{name:string;status:string;conclusion:string}[]}[]};
    const entry=Array.isArray(result.jobs)&&result.total_count===1&&result.jobs.length===1?result.jobs[0]:null;
    if(entry?.name!=="mirror"||entry.run_id!==runId||entry.run_attempt!==run.run_attempt||entry.head_sha!==run.head_sha||entry.status!=="completed")
      throw new JobLookupError("镜像作业与本次运行或提交不匹配，请核对原请求");
    const steps=entry.conclusion==="success"?entry.steps:undefined;
    if(!Array.isArray(steps))throw new JobLookupError("未确认镜像执行记录");
    const publish=steps.filter(s=>s.name==="Verify destination and publish");
    if(publish.length!==1||publish[0].status!=="completed"||publish[0].conclusion!=="success")conclusion="publish_unverified";
  }
  if(done&&job.publish)await confirmPublishedRun(run,"manual-mirror",url=>lookup(url,token));
  const changed=await write(db,"UPDATE mirror_jobs SET state=?,run_id=?,conclusion=NULLIF(?,''),updated_at=CURRENT_TIMESTAMP WHERE id=? AND state IN ('submitted','unknown','dispatching') AND (run_id IS NULL OR run_id=?)",done?"completed":"submitted",runId,conclusion,id,runId);
  if(!changed)throw new JobLookupError("任务已更新，请刷新后核对");
  return {...job,state:done?"completed":"submitted",run_id:runId,conclusion:conclusion||null};
}
