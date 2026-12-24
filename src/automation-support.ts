import {auditArchive} from "./inventory";
import {Database,InputError} from "./resources";
import {publicGithub,githubFailure} from "./public-github";
import {indexSnapshot,checksum} from "./backup";
import {syncIndex} from "./index-sync";
import {inspectTarget} from "./targets";
import {refs,compareRefs} from "./monitor";
export type AutoEnv={DB?:Database;GITHUB_ACTIONS_TOKEN?:string;GITHUB_MIRROR_ADMIN_TOKEN?:string;GITHUB_READ_TOKEN?:string;GITHUB_INDEX_TOKEN?:string;AUTOMATION_SCHEDULER_ENABLED?:string;BARK_DEVICE_KEY?:string};
export type Policy={queue_id:string;resource_id:number;background:number;interval_sec:number;release_priority:number;index_sync:number;bark:number;next_check:number;release_digest:string;pending_digest:string;check_note:string;updated_at:number};
export type Event={id:string;queue_id:string;state:string;detail:string;created_at:number;read_at:number;index_state:string;bark_state:string;attempt_at:number};
type QueueRef={target_visibility?:"private"|"public";id:string;resource_id:number;source:string;target:string;strategy:string;phase:string;state:string;updated_at:number;job_id:string;detail:string};
export const now=()=>Math.floor(Date.now()/1000);
export async function all<T>(db:Database,sql:string,...args:(string|number)[]){const r=await db.prepare(sql).bind(...args).all<T>();if(!r.success)throw Error("Automation read failed");return r.results;}
export async function write(db:Database,sql:string,...args:(string|number)[]){const r=await db.prepare(sql).bind(...args).run();if(!r.success)throw Error("Automation write failed");return r.meta.changes;}
export async function policy(db:Database,id:string){return (await all<Policy>(db,"SELECT * FROM automation_policies WHERE queue_id=?",id))[0];}
export function barkKey(env:AutoEnv){return /^[A-Za-z0-9_-]{12,128}$/.test(env.BARK_DEVICE_KEY||"");}
export async function configurePolicy(env:AutoEnv,q:QueueRef,x:Record<string,unknown>){
 const db=env.DB!;
 if(x.confirm!==q.target||typeof x.background!=="boolean"||typeof x.indexSync!=="boolean"||typeof x.bark!=="boolean"||typeof x.interval!=="number"||![0,21600,43200,86400,604800].includes(x.interval))throw new InputError("确认目标及自动化设置");
 if(x.interval&&(!x.background||q.strategy==="once"))throw new InputError("持续检查需要后台授权；一次性快照不允许循环");
 if(x.indexSync&&!env.GITHUB_INDEX_TOKEN)throw new InputError("未配置独立索引令牌");
 if(x.bark&&!barkKey(env))throw new InputError("未配置有效 Bark 设备密钥");
 // An existing legacy monitor must not bypass the new queue's dispatch budget.
 if(x.background&&(await all(db,"SELECT resource_id FROM mirror_monitor WHERE resource_id=? AND mode='sync'",q.resource_id)).length)throw new InputError("请先关闭该项目的旧自动镜像监控");
 const old=await policy(db,q.id),releasePriority=x.releasePriority===undefined?Boolean(old?.release_priority):x.releasePriority;
 if(typeof releasePriority!=="boolean"||releasePriority&&!["latest","full"].includes(q.strategy))throw new InputError("发行优先仅适用于最新或全部发行备份策略");
 const n=now();
 const changed=await write(db,"INSERT INTO automation_policies(queue_id,resource_id,background,interval_sec,index_sync,bark,next_check,updated_at,release_priority) SELECT id,resource_id,?,?,?,?,?,?,? FROM automation_queue WHERE id=? AND lock_id='' AND skipped=0 AND deleted_at=0 AND NOT EXISTS(SELECT 1 FROM automation_queue newer WHERE newer.resource_id=automation_queue.resource_id AND newer.rowid>automation_queue.rowid) ON CONFLICT(resource_id) DO UPDATE SET queue_id=excluded.queue_id,background=excluded.background,interval_sec=excluded.interval_sec,index_sync=excluded.index_sync,bark=excluded.bark,next_check=excluded.next_check,updated_at=excluded.updated_at,release_priority=excluded.release_priority,release_digest=CASE WHEN automation_policies.queue_id=excluded.queue_id THEN automation_policies.release_digest ELSE '' END,pending_digest=CASE WHEN automation_policies.queue_id=excluded.queue_id THEN automation_policies.pending_digest ELSE '' END",x.background?1:0,x.interval,x.indexSync?1:0,x.bark?1:0,n+x.interval,n,releasePriority?1:0,q.id);
 if(!changed)throw new InputError("任务正在处理或已有更新任务");
 return policy(db,q.id);
}
async function bounded(res:Response,max=600000):Promise<any>{
 if(!res.ok)throw new InputError("上游元数据读取失败："+githubFailure(res));
 const reader=res.body?.getReader();if(!reader)throw Error("Empty catalog");
 const decoder=new TextDecoder("utf-8",{fatal:true});let n=0,body="";
 try{while(true){const {done,value}=await reader.read();if(done)break;n+=value.byteLength;if(n>max){await reader.cancel();throw Error("Catalog exceeds limit");}body+=decoder.decode(value,{stream:true});}return JSON.parse(body+decoder.decode());}finally{reader.releaseLock();}
}
export async function releaseFingerprint(env:AutoEnv,source:string,strategy:string){
 if(strategy==="code")return "";
 const releases:any[]=[];
 if(strategy==="latest"){
  // A confirmed empty public list is different from a missing/inaccessible latest endpoint.
  const res=await publicGithub(source,"/releases?per_page=1&page=1",env.GITHUB_READ_TOKEN),rows=await bounded(res);
  if(!Array.isArray(rows)||rows.length>1)throw Error("Invalid release list");
  if(!rows.length)return digest([]);
  const latest=await bounded(await publicGithub(source,"/releases/latest",env.GITHUB_READ_TOKEN));
  if(latest.draft!==false||latest.prerelease!==false)throw Error("Latest release not verified");
  releases.push(latest);
 }else{
  for(let page=1;page<=5;page++){
   const res=await publicGithub(source,"/releases?per_page=20&page="+page,env.GITHUB_READ_TOKEN);
   const rows=await bounded(res);if(!Array.isArray(rows)||rows.length>20)throw Error("Invalid release list");
   releases.push(...rows);
   if(!res.headers.get("Link")?.includes('rel="next"'))break;
   if(page===5)throw new InputError("超过100个发行版，须人工分批归档");
  }
 }
 const seen=new Set<number>(),data=[];
 for(const r of releases){
  if(r?.draft!==false||!Number.isSafeInteger(r.id)||r.id<1||seen.has(r.id)||typeof r.tag_name!=="string"||!Array.isArray(r.assets)||r.assets.length>=100)throw Error("Release metadata incomplete or exceeds safe bound");
  seen.add(r.id);
  const assets=r.assets.map((a:any)=>{
   if(!Number.isSafeInteger(a?.id)||a.id<1||!Number.isSafeInteger(a.size)||a.size<0||typeof a.name!=="string"||typeof a.updated_at!=="string")throw Error("Invalid asset metadata");
   return [a.id,a.name,a.size,a.updated_at,typeof a.digest==="string"?a.digest:null];
  }).sort((a:any,b:any)=>a[0]-b[0]);
  if(new Set(assets.map((a:any)=>a[0])).size!==assets.length)throw Error("Duplicate assets");
  data.push([r.id,r.tag_name,r.updated_at??null,r.prerelease===true,assets]);
 }
 return digest(data.sort((a,b)=>Number(a[0])-Number(b[0])));
}
async function digest(value:unknown){return checksum(value);}
export async function detectChanges(env:AutoEnv,q:QueueRef,p:Policy){
 if(!env.GITHUB_READ_TOKEN||!env.GITHUB_MIRROR_ADMIN_TOKEN)throw new InputError("缺少读取及镜像管理令牌");
 const db=env.DB!,t=await inspectTarget(db,env.GITHUB_MIRROR_ADMIN_TOKEN,q.resource_id,q.target_visibility);
 if(t.state!=="ready"||t.source!==q.source||t.target!==q.target)throw new InputError("目标身份或可见性未就绪");
 const [up,down]=await Promise.all([refs(q.source,undefined,env.GITHUB_READ_TOKEN),refs("OpenSource-Vault/"+q.target,env.GITHUB_READ_TOKEN)]);
 if(!up.size||!down.size)throw new InputError("引用为空，停止自动同步");
 const d=compareRefs(up,down),release=await releaseFingerprint(env,q.source,q.strategy);
 const changed=q.strategy!=="code"&&release!==p.release_digest;
 const audit=q.strategy!=="code"&&!changed?await auditArchive(env,q.resource_id,q.source,q.target,q.strategy):null;
 const priority=p.release_priority===1&&["latest","full"].includes(q.strategy);
 return {code:!priority&&d.added+d.changed>0,archive:changed||audit?.state==="missing",release,note:(priority?"发行优先：代码引用仅记录，不自动推送 · ":"")+"新增引用 "+d.added+" · 不同 "+d.changed+" · 保留旧引用 "+d.preserved+(audit?" · "+audit.note:"")};
}
export async function terminalEvent(db:Database,q:QueueRef){
 if(!["completed","blocked"].includes(q.state))return;
 const p=await policy(db,q.id);
 // Same terminal transition is immutable and deduplicated; no source details sent to Bark.
 const key=q.id+":"+q.state+":"+q.updated_at+":"+q.job_id;
 await write(db,"INSERT INTO automation_events(id,queue_id,state,detail,created_at,index_state,bark_state) VALUES(?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING",key,q.id,q.state,q.detail,now(),q.state==="completed"&&p?.index_sync?"pending":"off",p?.bark?"pending":"off");
}
export async function listEvents(db:Database){return all<Event>(db,"SELECT * FROM automation_events ORDER BY created_at DESC,id DESC LIMIT 100");}
export async function markRead(db:Database,key:unknown){
 if(typeof key!=="string"||key.length>200)throw new InputError("无效通知");
 await write(db,"UPDATE automation_events SET read_at=? WHERE id=? AND read_at=0",now(),key);
 return {ok:true};
}
export async function processEvent(env:AutoEnv,background=false){
 const db=env.DB!;
 // An interrupted notification claim is not retried. Unblock unrelated events after 10 minutes.
 await write(db,"UPDATE automation_events SET index_state=CASE WHEN index_state='sending' THEN 'review' ELSE index_state END,bark_state=CASE WHEN bark_state='sending' THEN 'review' ELSE bark_state END WHERE (index_state='sending' OR bark_state='sending') AND attempt_at<=?",now()-600);
 const event=(await all<Event>(db,"SELECT e.* FROM automation_events e JOIN automation_policies p ON p.queue_id=e.queue_id WHERE ((e.index_state='pending' AND p.index_sync=1) OR (e.bark_state='pending' AND p.bark=1))"+(background?" AND p.background=1":"")+" ORDER BY e.created_at,e.id LIMIT 1"))[0];
 if(!event)return {state:"idle"};
 const p=await policy(db,event.queue_id);if(!p)return {state:"idle"};
 const kind=event.index_state==="pending"&&p.index_sync?"index":"bark",col=kind+"_state";
 if(!await write(db,"UPDATE automation_events SET "+col+"='sending',attempt_at=? WHERE id=? AND "+col+"='pending' AND EXISTS(SELECT 1 FROM automation_policies p WHERE p.queue_id=automation_events.queue_id AND p."+ (kind==="index"?"index_sync":"bark")+"=1"+(background?" AND p.background=1":"")+") AND NOT EXISTS(SELECT 1 FROM automation_events WHERE index_state='sending' OR bark_state='sending')",now(),event.id))return {state:"idle"};
 let state="review";
 try{
  if(kind==="index"){
   const snapshot=await indexSnapshot(db);
   const result=await syncIndex(env,{confirm:"OpenSource-Vault/opensource-index",contentSha256:snapshot.contentSha256,sha256:snapshot.backup.sha256,createdAt:snapshot.backup.payload.createdAt});
   if(["saved","unchanged","reconciled"].includes(result.state))state="done";
  }else{
   if(!barkKey(env))throw Error("Missing Bark key");
   // Fixed HTTPS host, key in JSON body only; no repository names, links, credentials or notes in message.
   const response=await fetch("https://api.day.app/push",{method:"POST",headers:{"Content-Type":"application/json"},redirect:"manual",signal:AbortSignal.timeout(10000),body:JSON.stringify({device_key:env.BARK_DEVICE_KEY,title:"RepoVault",body:event.state==="completed"?"备份流程已结束，请在网站核对结果。":"备份任务需要人工核对。",group:"RepoVault"})});
   if(response.ok){const data=await bounded(response,16000);if(data.code===200)state="done";}
  }
 }catch{/* Unknown external effects require review, never automatically resend. */}
 await write(db,"UPDATE automation_events SET "+col+"=? WHERE id=? AND "+col+"='sending'",state,event.id);
 return {state,kind};
}
