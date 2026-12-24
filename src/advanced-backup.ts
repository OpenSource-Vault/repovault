import {Database,InputError} from "./resources";
import {checksum} from "./backup";
import {releaseCatalog,submitArchive,RECOVERY_QUEUE_BLOCKER} from "./archives";
import {inspectTarget} from "./targets";
import {publicGithub} from "./public-github";
type Env={DB?:Database;GITHUB_READ_TOKEN?:string;GITHUB_MIRROR_ADMIN_TOKEN?:string;GITHUB_ACTIONS_TOKEN?:string};
const positive=(x:unknown):x is number=>typeof x==="number"&&Number.isSafeInteger(x)&&x>0;
const GIB=1024**3,MAX_FILE=512*1024**2,MAX_BATCH=4*GIB,MAX_VERSIONS=8,MAX_ASSETS=200;
const TAG=/^repovault-archive-[1-9][0-9]*-[1-9][0-9]*-r[1-9][0-9]*(?:-a[1-9][0-9]*)?$/;
const BASE="https://api.github.com/repos/OpenSource-Vault/vault-sync";
async function all<T>(db:Database,q:string,...v:(string|number)[]){const r=await db.prepare(q).bind(...v).all<T>();if(!r.success)throw Error("Read failed");return r.results;}
function object(x:unknown){if(!x||typeof x!=="object"||Array.isArray(x))throw new InputError("无效请求");return x as Record<string,unknown>;}
function selection(x:unknown){
 if(!Array.isArray(x)||x.length<1||x.length>MAX_VERSIONS||x.some(v=>!positive(v))||new Set(x).size!==x.length)throw new InputError("每批选择1至8个不同发行版");
 return (x as number[]).slice().sort((a,b)=>a-b);
}
async function bounded(r:Response,limit=512000){
 const rd=r.body?.getReader();if(!rd)throw new InputError("远端响应为空");const dec=new TextDecoder("utf-8",{fatal:true});let bytes=0,s="";
 try{while(true){const {done,value}=await rd.read();if(done)break;bytes+=value.byteLength;if(bytes>limit){await rd.cancel();throw new InputError("远端响应超过安全上限");}s+=dec.decode(value,{stream:true});}return JSON.parse(s+dec.decode());}finally{rd.releaseLock();}
}
type Asset={id:number;name:string;size:number;digest:string|null};
type Version={id:number;tag:string;assets:Asset[]};
export function assessBatch(versions:Version[]){
 let bytes=0,assets=0,unknownDigest=0;const oversized:{releaseId:number;assetId:number;name:string;size:number}[]=[];
 for(const v of versions){
  assets+=v.assets.length;
  for(const a of v.assets){
   if(!positive(a.id)||!Number.isSafeInteger(a.size)||a.size<0)throw new InputError("附件身份或大小无效");
   bytes+=a.size;if(!Number.isSafeInteger(bytes))throw new InputError("容量超过计算范围");
   if(!a.digest)unknownDigest++;
   if(a.size>MAX_FILE)oversized.push({releaseId:v.id,assetId:a.id,name:a.name,size:a.size});
  }
 }
 return {versions:versions.length,assets,bytes,unknownDigest,oversized,withinBudget:bytes<=MAX_BATCH&&assets<=MAX_ASSETS&&!oversized.length,limits:{versions:MAX_VERSIONS,assets:MAX_ASSETS,bytes:MAX_BATCH,singleFile:MAX_FILE},basis:"selected_upstream_asset_bytes_before_reuse"};
}
export async function backupOverview(db:Database){
 const [a]=await all<{used:number;active:number;paused:number;blocked:number;archiveActive:number;mirrorActive:number;failedArchives:number;recordedArchives:number;manifestPending:number}>(db,`
  SELECT
   (SELECT count(*) FROM automation_attempts WHERE created_at>?) used,
   count(*) FILTER (WHERE state IN ('ready','waiting','retry')) active,
   count(*) FILTER (WHERE state='paused') paused,
   count(*) FILTER (WHERE state='blocked') blocked,
   (SELECT count(*) FROM archive_jobs WHERE state IN ('dispatching','submitted','unknown')) archiveActive,
   (SELECT count(*) FROM mirror_jobs WHERE state IN ('dispatching','submitted','unknown')) mirrorActive,
   (SELECT count(*) FROM archive_jobs WHERE state='completed' AND coalesce(conclusion,'')<>'success') failedArchives,
   (SELECT count(*) FROM archive_jobs WHERE publish=1 AND state='completed' AND conclusion='success' AND archive_url IS NOT NULL) recordedArchives,
   (SELECT count(*) FROM archive_jobs WHERE publish=1 AND state='completed' AND conclusion='success' AND archive_url IS NULL) manifestPending
  FROM automation_queue WHERE deleted_at=0 AND skipped=0`,Math.floor(Date.now()/1000)-86400);
 return {...a,automaticLimit:10,automaticRemaining:Math.max(0,10-a.used),limits:{selectedVersions:MAX_VERSIONS,selectedAssets:MAX_ASSETS,maxRunBytes:MAX_BATCH,maxFileBytes:MAX_FILE,restoreBytes:MAX_FILE},note:"本地任务记录与滚动24小时自动提交额度；不是 GitHub 账户账单、存储用量或完整恢复证明"};
}
async function queueGate(db:Database,id:number){
 const q=await all<{state:string}>(db,"SELECT state FROM automation_queue WHERE resource_id=? AND "+RECOVERY_QUEUE_BLOCKER+" LIMIT 1",id);
 if(q.length)throw new InputError("此项目存在未完成、暂停或阻塞的自动化队列；请先在原任务控制中处理，不绕过队列");
 const a=await all<{n:number}>(db,"SELECT count(*) n FROM archive_jobs WHERE resource_id=? AND state IN ('dispatching','submitted','unknown')",id);
 if(a[0].n)throw new InputError("已有归档任务待确认，请先核对实际状态");
}
export async function recoveryPlan(env:Env,input:unknown){
 const x=object(input);if(!positive(x.resourceId))throw new InputError("无效项目");
 const id=x.resourceId,ids=selection(x.ids),db=env.DB!;
 await queueGate(db,id);
 const t=await inspectTarget(db,env.GITHUB_MIRROR_ADMIN_TOKEN,id);if(t.state!=="ready")throw new InputError("私有目标身份未核验");
 const backed=await all(db,"SELECT id FROM mirror_jobs WHERE resource_id=? AND source=? AND target=? AND publish=1 AND state='completed' AND conclusion='success' LIMIT 1",id,t.source,t.target);
 if(!backed.length)throw new InputError("先完成正式 Git 镜像");
 const versions:Version[]=[];
 for(const rid of ids){
  const res=await publicGithub(t.source,"/releases/"+rid);
  if(!res.ok){await res.body?.cancel();throw new InputError("发行不可访问，无法确认续备范围");}
  const v=await bounded(res);
  if(v.id!==rid||v.draft!==false||typeof v.tag_name!=="string"||!v.tag_name||v.tag_name.length>200)throw new InputError("发行身份未确认");
  let page:number|null=1;const assets:Asset[]=[],seen=new Set<number>();
  while(page!==null){
   if(page>3)throw new InputError("单版本附件超过60个预检上限，请用原单附件备份入口分批处理");
   // Anonymous public reads keep preflight under the bounded subrequest budget; no private-token fallback.
   const data=await releaseCatalog({...env,GITHUB_READ_TOKEN:undefined},id,rid,page);
   if(!("assets" in data)||!data.assets||data.source!==t.source||data.release!==rid)throw new InputError("附件范围未确认");
   for(const a of data.assets){if(seen.has(a.id))throw new InputError("附件列表变化，请重新预览");seen.add(a.id);assets.push(a);}
   page=data.next??null;
  }
  versions.push({id:rid,tag:v.tag_name,assets:assets.sort((a,b)=>a.id-b.id)});
 }
 const stats=assessBatch(versions),body={resourceId:id,source:t.source,target:t.target,ids,versions,stats};
 return {...body,confirm:await checksum(body)};
}
export async function recoverySubmit(env:Env,input:unknown){
 const x=object(input),plan=await recoveryPlan(env,x);
 if(x.confirm!==plan.confirm)throw new InputError("上游范围或摘要已变化，请重新预览");
 if(!plan.stats.withinBudget)throw new InputError("超过保守预检容量或文件限制，请分批");
 await queueGate(env.DB!,plan.resourceId);
 return submitArchive(env,{resourceId:plan.resourceId,publish:true,confirm:plan.target,batchIds:plan.ids},undefined,true);
}
export async function recoveryEvidence(env:Env,id:number,kind:string,runId:number,tag:string){
 if(!positive(id)||!positive(runId)||!["git","release"].includes(kind)||(kind==="release"?!TAG.test(tag):tag!==""))throw new InputError("无效恢复记录范围");
 const t=await inspectTarget(env.DB!,env.GITHUB_MIRROR_ADMIN_TOKEN,id);
 if(t.state!=="ready")throw new InputError("私有目标身份未核验");
 const token=env.GITHUB_ACTIONS_TOKEN?.trim();if(!token||!/^[A-Za-z0-9_-]{20,1024}$/.test(token))throw new InputError("需要现有 Actions 读取权限");
 const workflow=kind==="git"?"recovery-check.yml":"release-recovery.yml";
 const title="RepoVault recovery "+kind+" "+t.source+" "+t.target+(tag?" "+tag:"");
 const headers={Authorization:"Bearer "+token,Accept:"application/vnd.github+json","User-Agent":"RepoVault","X-GitHub-Api-Version":"2022-11-28"};
 const get=async(path:string)=>{const r=await fetch(BASE+path,{headers,redirect:"manual",signal:AbortSignal.timeout(12000)});if(!r.ok){await r.body?.cancel();throw new InputError("恢复记录不可读取 (HTTP "+r.status+")");}return bounded(r);};
 const run=await get("/actions/runs/"+runId);
 if(run.id!==runId||run.display_title!==title||run.event!=="workflow_dispatch"||run.head_branch!=="main"||run.repository?.full_name!=="OpenSource-Vault/vault-sync"||run.path!==".github/workflows/"+workflow)throw new InputError("工作流或项目范围不匹配；旧版无项目标题的运行需手工查日志");
 if(run.status!=="completed"||run.conclusion!=="success")return {state:"not-passed",kind,tag,runId,status:run.status,conclusion:run.conclusion};
 if(!positive(run.run_attempt)||typeof run.head_sha!=="string"||! /^[a-f0-9]{40}$/.test(run.head_sha)||typeof run.updated_at!=="string")throw new InputError("恢复运行元数据异常");
 const jobs=await get("/actions/runs/"+runId+"/attempts/"+run.run_attempt+"/jobs?per_page=20");
 const expected=kind==="git"?["Check exact private mirror identity","Verify Git objects and branch/tag refs offline"]:["Test recovery safeguards","Restore from private archive and verify every byte"];
 const job=Array.isArray(jobs?.jobs)&&jobs.total_count===1&&jobs.jobs.length===1?jobs.jobs[0]:null;
 if(job?.run_id!==runId||job.run_attempt!==run.run_attempt||job.head_sha!==run.head_sha||job.status!=="completed"||job.conclusion!=="success"||!Array.isArray(job.steps))
  throw new InputError("恢复作业与运行编号、尝试次数或提交不匹配");
 let previous=0;
 for(const name of expected){
  const matches=job.steps.filter((s:any)=>s?.name===name),step=matches[0];
  if(matches.length!==1||step.status!=="completed"||step.conclusion!=="success"||!positive(step.number)||step.number<=previous)
   throw new InputError("恢复步骤证据未完整确认");
  previous=step.number;
 }
 // A rerun keeps its run ID. Do not attribute the previous attempt to a rerun.
 const current=await get("/actions/runs/"+runId);
 if(current?.id!==runId||current.run_attempt!==run.run_attempt||current.head_sha!==run.head_sha||current.status!=="completed"||current.conclusion!=="success")
  throw new InputError("恢复运行已变化，请重新核对最新尝试");
 return {state:"workflow_passed",kind,source:t.source,target:t.target,tag,runId,attempt:run.run_attempt,sha:run.head_sha,checkedAt:run.updated_at,url:"https://github.com/OpenSource-Vault/vault-sync/actions/runs/"+runId+"/attempts/"+run.run_attempt,note:"已核对指定历史恢复工作流及成功步骤；不代表当前远端状态或其他附件已恢复"};
}
