// All requests stay on the fixed executor. Never send credentials to a Link URL.
const base = "https://api.github.com/repos/OpenSource-Vault/vault-sync/actions";
export type RunIdentity = {path?:string;event?:string;head_branch?:string};
type Workflow = "manual-mirror" | "release-archive";
export class JobLookupError extends Error {}

export function failureHint(response: Response) {
  const status = "HTTP " + response.status + " · ";
  if (response.status === 429 || response.headers.get("X-RateLimit-Remaining") === "0" || response.headers.has("Retry-After"))
    return status + "GitHub 已限流，请等待额度恢复后核对原请求";
  if ([401,403,404].includes(response.status))
    return status + "请检查令牌有效期、工作流访问权限和 Actions 额度";
  if ([400,422].includes(response.status)) return status + "请核对工作流参数与分支";
  return status + "GitHub 响应异常，请稍后核对原请求";
}

export async function findRun(workflow: Workflow, title: string, get: (url:string)=>Promise<Response>, createdAt?:string) {
  // D1 stores UTC seconds. Restrict the search to this reservation and a clock-skew margin.
  const since = createdAt && /^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/.test(createdAt) ? Date.parse(createdAt.replace(" ","T")+"Z") : NaN;
  const filter = Number.isFinite(since) ? "&created="+encodeURIComponent(">="+new Date(since-3600000).toISOString()) : "";
  const matches = new Set<number>();
  for (let page=1; page<=5; page++) {
    const response = await get(base + "/workflows/" + workflow + ".yml/runs?event=workflow_dispatch"+filter+"&per_page=100&page=" + page);
    const data = await response.json() as {workflow_runs?:{id:number;display_title:string}[]};
    if (!Array.isArray(data.workflow_runs)) throw new JobLookupError("GitHub 运行列表响应异常");
    for (const run of data.workflow_runs) {
      if (run.display_title !== title) continue;
      if (!Number.isSafeInteger(run.id) || run.id < 1) throw new JobLookupError("工作流运行编号无效");
      matches.add(run.id);
    }
    if (matches.size > 1) throw new JobLookupError("同一请求对应多个运行，请人工核对，禁止重发");
    if (!/rel="next"/.test(response.headers.get("link") || "")) return [...matches][0];
  }
  throw new JobLookupError("最近 500 次运行不足以确认唯一请求，请在 Actions 核对原编号，禁止重发");
}

export function verifyWorkflow(run: RunIdentity, workflow: Workflow) {
  if ((run.path !== undefined && run.path !== ".github/workflows/" + workflow + ".yml") ||
      (run.event !== undefined && run.event !== "workflow_dispatch") ||
      (run.head_branch !== undefined && run.head_branch !== "main"))
    throw new JobLookupError("工作流路径、触发方式或分支不符，请人工核对");
}

export type CompletedRun=RunIdentity & {
 id:number;display_title:string;head_sha?:string;repository?:{full_name?:string};
 status:string;conclusion:string|null;run_attempt?:number
};
// An absent or malformed conclusion is not a terminal failure. Keep the
// reservation until the executor confirms a real outcome.
export function terminalResult(run:CompletedRun){
 if(run.status!=="completed")return "";
 const result=run.conclusion;
 if(typeof result!=="string"||!["success","failure","timed_out","cancelled","skipped","neutral","stale","action_required","startup_failure"].includes(result))
  throw new JobLookupError("工作流结束但结果未确认，请核对原请求，禁止重发");
 return result;
}
export function verifyPublishedRun(run:CompletedRun,workflow:Workflow){
 if(run?.status!=="completed"||run.repository?.full_name!=="OpenSource-Vault/vault-sync"||
    run.path!==".github/workflows/"+workflow+".yml"||run.event!=="workflow_dispatch"||run.head_branch!=="main"||
    !Number.isSafeInteger(run.run_attempt)||run.run_attempt!<1||
    typeof run.head_sha!=="string"||!/^[0-9a-f]{40}$/.test(run.head_sha))
  throw new JobLookupError("正式运行的工作流、提交或尝试次数未确认，请核对原请求");
}

// GitHub keeps the run ID when rerunning a workflow. A step or Release read
// from the first attempt must not be attributed to a newer attempt.
export async function confirmPublishedRun(run:CompletedRun,workflow:Workflow,get:(url:string)=>Promise<Response>){
 const current=await (await get(base+"/runs/"+run.id)).json() as CompletedRun;
 if(current?.id!==run.id||current.display_title!==run.display_title||current.head_sha!==run.head_sha||
    current.run_attempt!==run.run_attempt||current.status!==run.status||current.conclusion!==run.conclusion)
  throw new JobLookupError("核对期间工作流已变化，请重新核对原请求，禁止重发");
 verifyPublishedRun(current,workflow);
}

// Evaluated in the same INSERT ... SELECT as the durable job record. A queue
// reservation and a competing manual or monitor request cannot both win.
export function dispatchGuard(requestId?:string){
 return requestId
  ? " AND EXISTS(SELECT 1 FROM automation_queue q JOIN automation_attempts a ON a.job_id=q.job_id AND a.queue_id=q.id WHERE q.resource_id=resources.id AND q.lock_id<>'' AND q.job_id=? AND q.deleted_at=0 AND q.skipped=0)"
  : " AND NOT EXISTS(SELECT 1 FROM automation_queue q WHERE q.resource_id=resources.id AND q.lock_id<>'' AND q.job_id<>'')";
}
