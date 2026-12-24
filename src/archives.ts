import {dispatchGuard,failureHint,findRun,JobLookupError,verifyWorkflow,terminalResult,verifyPublishedRun,confirmPublishedRun,type CompletedRun} from "./workflow-runs";
import {publicGithub,githubFailure} from "./public-github";
import {Database,InputError} from "./resources";
import {inspectTarget} from "./targets";
const BASE="https://api.github.com/repos/OpenSource-Vault/vault-sync/actions";
type Job={created_at:string;id:string;resource_id:number;source:string;target:string;publish:number;state:string;run_id:number|null;conclusion:string|null;archive_url:string|null;release_id:number|null;asset_id:number|null};
type Env={DB?:Database;GITHUB_ACTIONS_TOKEN?:string;GITHUB_READ_TOKEN?:string;GITHUB_MIRROR_ADMIN_TOKEN?:string};
async function all<T>(db:Database,sql:string,...args:(string|number)[]){const q=await db.prepare(sql).bind(...args).all<T>();if(!q.success)throw Error("Archive DB read failed");return q.results;}
async function write(db:Database,sql:string,...args:(string|number)[]){const q=await db.prepare(sql).bind(...args).run();if(!q.success)throw Error("Archive DB write failed");return q.meta.changes;}
function headers(token:string){token=token.trim();if(!/^[A-Za-z0-9_-]{20,1024}$/.test(token))throw new InputError("Invalid token format");return {Authorization:"Bearer "+token,Accept:"application/vnd.github+json","Content-Type":"application/json","User-Agent":"RepoVault","X-GitHub-Api-Version":"2022-11-28"};}
async function get(url:string,token:string){
 const response=await fetch(url,{headers:headers(token),redirect:"manual",signal:AbortSignal.timeout(15000)})
  .catch(()=>{throw new JobLookupError("归档查询网络异常，请稍后核对原请求");});
 if(!response.ok)throw new JobLookupError(failureHint(response));
 return response;
}
// A manual rerun may start during the queue's retry delay. Re-read the
// original workflow, even when a partial manifest is already recorded.
export async function confirmFailedArchive(token:string,id:string,runId:number,conclusion:string){
 const read=(url:string)=>get(url,token);
 const run=await (await read(BASE+"/runs/"+runId)).json() as CompletedRun;
 if(run?.id!==runId||run.display_title!=="RepoVault archive "+id||run.status!=="completed"||
    !["failure","timed_out"].includes(conclusion)||run.conclusion!==conclusion)
  throw new JobLookupError("原归档运行 #"+runId+" 已变化或正在重跑，请核对原请求，已停止续备");
 verifyPublishedRun(run,"release-archive");
 await confirmPublishedRun(run,"release-archive",read);
}

export async function listArchives(db:Database){return all<Job>(db,"SELECT * FROM archive_jobs ORDER BY rowid DESC LIMIT 100");}
// Match the durable queue reservation in migration 0018 at preflight and
// again at insertion. Deletion alone never releases an outstanding request.
export const RECOVERY_QUEUE_BLOCKER="state<>'completed' AND (deleted_at=0 OR job_id<>'' OR phase='target' OR lock_id<>'')";
export async function submitArchive(env:Env,input:unknown,requestId?:string,requireIdleQueue=false){
 const db=env.DB!;
 if(!input||typeof input!=="object"||Array.isArray(input))throw new InputError("Invalid archive request");
 const x=input as {resourceId?:unknown;publish?:unknown;confirm?:unknown;releaseId?:unknown;assetId?:unknown;batchIds?:unknown};
 if(typeof x.resourceId!=="number"||!Number.isSafeInteger(x.resourceId)||x.resourceId<1||typeof x.publish!=="boolean")throw new InputError("Invalid archive request");
 if(!env.GITHUB_ACTIONS_TOKEN||!env.GITHUB_MIRROR_ADMIN_TOKEN)throw new InputError("需要现有 Actions 和镜像管理令牌");
 const release=x.releaseId??0,asset=x.assetId??0;
 if(typeof release!=="number"||!Number.isSafeInteger(release)||release<0||typeof asset!=="number"||!Number.isSafeInteger(asset)||asset<0||(asset&&!release))throw new InputError("Invalid Release / asset ID");
 const batch=x.batchIds??[];
 if(!Array.isArray(batch)||batch.length>20||batch.some(i=>typeof i!=="number"||!Number.isSafeInteger(i)||i<1)||new Set(batch).size!==batch.length||(batch.length&&(release||asset)))throw new InputError("Invalid batch selection");
 const t=await inspectTarget(db,env.GITHUB_MIRROR_ADMIN_TOKEN,x.resourceId);
 if(t.state!=="ready")throw new InputError("目标未就绪");
 if(x.publish&&x.confirm!==t.target)throw new InputError("确认完整目标名称");
 const backed=await all<Job>(db,"SELECT id FROM mirror_jobs WHERE resource_id=? AND source=? AND target=? AND publish=1 AND state='completed' AND conclusion='success' LIMIT 1",x.resourceId,t.source,t.target);
 if(!backed.length)throw new InputError("先完成正式 Git 镜像");
 const h=headers(env.GITHUB_ACTIONS_TOKEN),id=requestId??crypto.randomUUID();
 if(!/^[0-9a-f-]{36}$/.test(id))throw new InputError("Invalid request ID");
 const inserted=await write(db,"INSERT INTO archive_jobs(id,resource_id,source,target,publish,state,release_id,asset_id) SELECT ?,id,?,?,?,'dispatching',NULLIF(?,0),NULLIF(?,0) FROM resources WHERE id=? AND mode='mirror' AND status='registered' AND upstream_url=?"+(requireIdleQueue?" AND NOT EXISTS(SELECT 1 FROM automation_queue WHERE resource_id=resources.id AND "+RECOVERY_QUEUE_BLOCKER+")":"")+dispatchGuard(requestId)+" ON CONFLICT DO NOTHING",id,t.source,t.target,x.publish?1:0,release,asset,x.resourceId,"https://github.com/"+t.source,...(requestId?[requestId]:[]));
 if(!inserted)throw new InputError("已有活动归档或资源已变更");
 let state="unknown",runId=0,detail="";
 try{
  const res=await fetch(BASE+"/workflows/release-archive.yml/dispatches",{method:"POST",headers:h,redirect:"manual",signal:AbortSignal.timeout(15000),body:JSON.stringify({ref:"main",return_run_details:true,inputs:{source:t.source,target:t.target,publish:x.publish,request_id:id,release_id:release?String(release):"",asset_id:asset?String(asset):"",batch_ids:batch.join(","),original_names:true}})});
  if(res.status===204)state="submitted";
  else if(res.status===200){const data=await res.json() as {workflow_run_id?:number};if(Number.isSafeInteger(data.workflow_run_id)&&data.workflow_run_id!>0){runId=data.workflow_run_id!;state="submitted";}}
  else {
      detail=failureHint(res);
      if([400,401,403,404,422].includes(res.status))state="rejected";
    }
 }catch{/* uncertain dispatch; do not retry */}
 const persisted=await write(db,"UPDATE archive_jobs SET state=?,run_id=NULLIF(?,0),updated_at=CURRENT_TIMESTAMP WHERE id=? AND state='dispatching'",state,runId,id);
  // Reconciliation can finish while the dispatch response is still in flight.
  if(!persisted){
    const [saved]=await all<Job>(db,"SELECT * FROM archive_jobs WHERE id=?",id);
    if(!saved||!saved.run_id||saved.state==="dispatching"||(runId&&saved.run_id!==runId))
      throw new JobLookupError("派发回执与当前记录不符，请核对原请求，禁止重发");
    return {id:id,state:saved.state,run_id:saved.run_id,detail:"原请求已由其他核对更新，请查看运行 #"+saved.run_id};
  }
 return {id,state,run_id:runId||null,detail:detail||(state==="unknown"?"提交结果未知，请核对原请求，勿重复提交":"")};
}
export async function refreshArchive(env:Env,id:string){
 const db=env.DB!,token=env.GITHUB_ACTIONS_TOKEN;
 if(!token)throw new InputError("Actions token missing");
 const j=(await all<Job>(db,"SELECT * FROM archive_jobs WHERE id=?",id))[0];
 if(!j)throw new InputError("Archive job not found");
 if(j.state==="rejected"||(j.state==="completed"&&(!j.publish||j.archive_url)))return j;
 let runId=j.run_id;
 if(!runId){
    runId=await findRun("release-archive","RepoVault archive "+id,url=>get(url,token),j.created_at);
    if(!runId)return j;
  }
  const response=await get(BASE+"/runs/"+runId,token);
 const run=await response.json() as CompletedRun;
 if(run.id!==runId||run.display_title!=="RepoVault archive "+id)throw Error("Archive run identity mismatch");
 verifyWorkflow(run,"release-archive");
  const done=run.status==="completed",conclusion=terminalResult(run);
 let archive="";
 if(done&&j.publish)verifyPublishedRun(run,"release-archive");
 if(done&&j.publish&&env.GITHUB_READ_TOKEN){
  try{
   const t=await inspectTarget(db,env.GITHUB_MIRROR_ADMIN_TOKEN,j.resource_id);
   if(t.state==="ready"&&t.target===j.target&&t.source===j.source){
    const tag="repovault-archive-"+runId+"-"+run.run_attempt;
    const res=await get("https://api.github.com/repos/OpenSource-Vault/"+j.target+"/releases/tags/"+tag,env.GITHUB_READ_TOKEN);
    const release=await res.json() as {id:number;tag_name:string;draft:boolean;assets?:{id:number;size:number;name:string;digest?:string;state?:string}[]};
    const manifests=Array.isArray(release.assets)?release.assets.filter(a=>a.name==="manifest.json"):[];
    const m=manifests[0];
    if(Number.isSafeInteger(release.id)&&release.id>0&&release.tag_name===tag&&release.draft===false&&
       manifests.length===1&&Number.isSafeInteger(m.id)&&m.id>0&&Number.isSafeInteger(m.size)&&m.size>0&&
       m.state==="uploaded"&&typeof m.digest==="string"&&/^sha256:[0-9a-f]{64}$/.test(m.digest))
     archive="https://github.com/OpenSource-Vault/"+j.target+"/releases/tag/"+tag;
   }
  }catch{/* execution success is distinct from artifact confirmation */}
 }
 if(done&&j.publish)await confirmPublishedRun(run,"release-archive",url=>get(url,token));
 const changed=await write(db,"UPDATE archive_jobs SET state=?,run_id=?,conclusion=NULLIF(?,''),archive_url=COALESCE(NULLIF(?,''),archive_url),updated_at=CURRENT_TIMESTAMP WHERE id=? AND state=? AND archive_url IS NULL AND (run_id IS NULL OR run_id=?)",done?"completed":"submitted",runId,conclusion,archive,id,j.state,runId);
  if(!changed)throw new JobLookupError("任务已更新，请刷新后核对");
 return {...j,state:done?"completed":"submitted",run_id:runId,conclusion:conclusion||null,archive_url:archive||j.archive_url};
}

type Asset={id:number;name:string;size:number;digest?:unknown};
function safeAsset(x:any):x is Asset{return Number.isSafeInteger(x?.id)&&x.id>0&&typeof x.name==="string"&&Number.isSafeInteger(x.size)&&x.size>=0;}
export async function releaseCatalog(env:Env,id:number,release:number,page:number,latest=false){
 if(!Number.isSafeInteger(id)||id<1||!Number.isSafeInteger(release)||release<0||!Number.isSafeInteger(page)||page<1||page>100)throw new InputError("Invalid catalog request");
 const db=env.DB!;
 const row=(await all<{upstream_url:string}>(db,"SELECT upstream_url FROM resources WHERE id=? AND mode='mirror' AND status='registered'",id))[0];
 const source=row?.upstream_url.replace(/^https:\/\/github\.com\//,"");
 if(!source||! /^[a-z0-9][a-z0-9-]{0,38}\/[a-z0-9_.-]{1,100}$/.test(source)||[".",".."].includes(source.split("/")[1]))throw new InputError("Invalid source");
 const base="/releases";
 const path=latest?base+"/latest":base+(release?"/"+release+"/assets":"")+"?per_page=20&page="+page;
 const response=await publicGithub(source,path,env.GITHUB_READ_TOKEN);
 if(!response.ok)throw new InputError("上游发行列表读取失败 ("+githubFailure(response)+")");
 const reader=response.body?.getReader();if(!reader)throw new InputError("空响应");
 const decoder=new TextDecoder();let bytes=0,body="";
 try{while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>2000000){await reader.cancel();throw new InputError("发行列表超过读取上限");}body+=decoder.decode(value,{stream:true});}body+=decoder.decode();}
 finally{reader.releaseLock();}
 const data=JSON.parse(body);
 if(latest){if(!data||data.draft!==false||data.prerelease!==false||!Number.isSafeInteger(data.id)||data.id<1||typeof data.tag_name!=="string")throw new InputError("未确认正式最新版本");return {source,latest:{id:data.id,tag:data.tag_name.slice(0,200),name:typeof data.name==="string"?data.name.slice(0,200):"",published:typeof data.published_at==="string"?data.published_at.slice(0,10):""}};}
 if(!Array.isArray(data)||data.length>20)throw new InputError("发行列表格式异常");
 const next=response.headers.get("Link")?.includes('rel="next"')?page+1:null;
 if(release){
  if(!data.every(safeAsset))throw new InputError("附件列表格式异常");
  return {source,release,assets:data.map(x=>({id:x.id,name:x.name.slice(0,255),size:x.size,digest:typeof x.digest==="string"&&/^sha256:[0-9a-f]{64}$/.test(x.digest)?x.digest.slice(7):null})),next};
 }
 const releases=data.filter(x=>x?.draft===false&&Number.isSafeInteger(x.id)&&x.id>0&&typeof x.tag_name==="string").map(x=>({id:x.id,tag:x.tag_name.slice(0,200),name:typeof x.name==="string"?x.name.slice(0,200):"",published:typeof x.published_at==="string"?x.published_at.slice(0,10):""}));
 return {source,releases,next};
}

export async function archiveProjects(db:Database,offset:number){
 if(!Number.isSafeInteger(offset)||offset<0||offset>100000)throw new InputError("Invalid offset");
 const rows=await all<{resource_id:number;source:string;target:string}>(db,"SELECT j.resource_id,j.source,j.target FROM mirror_jobs j JOIN resources r ON r.id=j.resource_id AND r.mode='mirror' AND r.status='registered' AND r.upstream_url='https://github.com/'||j.source WHERE j.publish=1 AND j.state='completed' AND j.conclusion='success' AND j.rowid=(SELECT MAX(k.rowid) FROM mirror_jobs k WHERE k.resource_id=j.resource_id AND k.source=j.source AND k.target=j.target AND k.publish=1 AND k.state='completed' AND k.conclusion='success') ORDER BY j.resource_id DESC LIMIT 13 OFFSET ?",offset);
 return {projects:rows.slice(0,12),nextOffset:rows.length>12?offset+12:null};
}
