import {Database,InputError,normalize,register,INSERT} from "./resources";
import {targetFor,submitJob,refreshJob,JobLookupError} from "./jobs";
import {inspectTarget,prepareTarget} from "./targets";
import {submitArchive,refreshArchive,releaseCatalog,confirmFailedArchive} from "./archives";
import {AutoEnv,Policy,policy,configurePolicy,releaseFingerprint,detectChanges,terminalEvent,listEvents,markRead,processEvent,barkKey} from "./automation-support";
type Env=AutoEnv;
type Queue={target_visibility:"private"|"public";deleted_at:number;serial_rank:number;skipped:number;batch_id:string;batch_result:string;id:string;resource_id:number;source:string;target:string;strategy:string;retry_limit:number;phase:string;state:string;job_id:string;release_id:number;retries:number;next_at:number;lock_id:string;locked_at:number;detail:string;created_at:number;updated_at:number};
const now=()=>Math.floor(Date.now()/1000);
const DAY_LIMIT=10;
async function all<T>(db:Database,sql:string,...args:(string|number)[]){const r=await db.prepare(sql).bind(...args).all<T>();if(!r.success)throw Error("Automation read failed");return r.results;}
async function write(db:Database,sql:string,...args:(string|number)[]){const r=await db.prepare(sql).bind(...args).run();if(!r.success)throw Error("Automation write failed");return r.meta.changes;}
function obj(x:unknown){if(!x||typeof x!=="object"||Array.isArray(x))throw new InputError("无效自动化操作");return x as Record<string,unknown>;}
function id(x:unknown){if(typeof x!=="string"||! /^[0-9a-f-]{36}$/.test(x))throw new InputError("无效队列编号");return x;}
async function row(db:Database,key:string){const q=(await all<Queue>(db,"SELECT * FROM automation_queue WHERE id=?",key))[0];if(!q)throw new InputError("任务不存在");return q;}
// The list and the conditional mutation use the same evidence. In particular,
// a run belonging to another resource or a validation-only run cannot free a publish.
const archiveSelection=" AND COALESCE(j.release_id,0)=automation_queue.release_id AND COALESCE(j.asset_id,0)=0";
// Older rows may predate a ledger entry. An explicit owner or a second
// workflow with the same request ID must never be treated as ambiguous success.
const requestScope=(archive:boolean)=>`
 AND NOT EXISTS(SELECT 1 FROM automation_attempts a WHERE a.job_id=j.id AND a.queue_id<>automation_queue.id)
 AND NOT EXISTS(SELECT 1 FROM ${archive?"mirror_jobs":"archive_jobs"} other WHERE other.id=j.id)
 ${archive?archiveSelection:""}`;
async function matchesRequest(db:Database,q:Queue){
 const archive=q.phase==="archive";
 if(!archive&&q.phase!=="validate"&&q.phase!=="mirror")return false;
 const rows=await all(db,"SELECT j.id FROM automation_queue JOIN "+(archive?"archive_jobs":"mirror_jobs")+" j ON j.id=automation_queue.job_id WHERE automation_queue.id=? AND j.id=? AND j.resource_id=? AND j.source=? AND j.target=? AND j.publish=?"+requestScope(archive),q.id,q.job_id,q.resource_id,q.source,q.target,q.phase==="validate"?0:1);
 return rows.length===1;
}
const lastAttempt="(SELECT a.job_id FROM automation_attempts a WHERE a.queue_id=automation_queue.id ORDER BY a.rowid DESC LIMIT 1)";
async function retryEvidence(db:Database,q:Queue,token:string){
 const [prior]=await all<{id:string;run_id:number;conclusion:string}>(db,`
  SELECT j.id,j.run_id,j.conclusion FROM automation_queue JOIN archive_jobs j ON j.id=${lastAttempt}
  WHERE automation_queue.id=? AND j.resource_id=? AND j.source=? AND j.target=? AND j.publish=1
  AND j.state='completed' AND j.conclusion IN ('failure','timed_out') ${requestScope(true)}`,q.id,q.resource_id,q.source,q.target);
 if(!prior||!Number.isSafeInteger(prior.run_id)||prior.run_id<1)
  throw new JobLookupError("缺少与本轮范围一致的失败归档记录，已停止续备");
 await confirmFailedArchive(token,prior.id,prior.run_id,prior.conclusion);
 return prior.id;
}
const failedJob=(table:"mirror_jobs"|"archive_jobs")=>`EXISTS(
 SELECT 1 FROM ${table} j WHERE j.id=automation_queue.job_id
 AND j.resource_id=automation_queue.resource_id AND j.source=automation_queue.source
 AND j.target=automation_queue.target AND j.publish=(automation_queue.phase<>'validate')
 ${requestScope(table==="archive_jobs")}
 AND j.state='completed' AND j.run_id>0 AND j.conclusion IN ('failure','timed_out','cancelled'))`;
const canSkip=`deleted_at=0 AND skipped=0 AND lock_id=''
 AND NOT EXISTS(SELECT 1 FROM automation_queue WHERE lock_id<>'')
 AND ((phase='validate' AND state IN ('ready','paused') AND job_id=''
 AND NOT EXISTS(SELECT 1 FROM automation_attempts WHERE queue_id=automation_queue.id))
 OR (state='blocked' AND job_id<>'' AND ((phase IN ('validate','mirror') AND ${failedJob("mirror_jobs")})
 OR (phase='archive' AND ${failedJob("archive_jobs")}))))`;
const pending="skipped=0 AND state<>'completed'";
const attention="lock_id<>'' OR (skipped=0 AND state IN ('paused','blocked'))";
// The attempt ledger survives phase changes. Read stored evidence only. A
// reservation without a matching job cannot establish either failure or success.
export async function automationHistory(env:Env,key:string,before=0){
 if(!Number.isSafeInteger(before)||before<0)throw new InputError("无效请求游标");
 const rows=await all<{cursor:number;requestId:string;createdAt:number;kind:string|null;state:string|null;runId:number|null;conclusion:string|null;manifest:number}>(env.DB!,`
 SELECT a.rowid cursor,a.job_id requestId,a.created_at createdAt,
  CASE WHEN r.id IS NULL AND m.resource_id=q.resource_id AND m.source=q.source AND m.target=q.target
       THEN CASE m.publish WHEN 1 THEN 'mirror' ELSE 'validate' END
       WHEN m.id IS NULL AND r.resource_id=q.resource_id AND r.source=q.source AND r.target=q.target
       AND r.publish=1 AND COALESCE(r.asset_id,0)=0 THEN 'archive' END kind,
  coalesce(m.state,r.state) state,coalesce(m.run_id,r.run_id) runId,
  coalesce(m.conclusion,r.conclusion) conclusion,coalesce(r.archive_url,'')<>'' manifest
 FROM automation_attempts a JOIN automation_queue q ON q.id=a.queue_id
 LEFT JOIN mirror_jobs m ON m.id=a.job_id
 LEFT JOIN archive_jobs r ON r.id=a.job_id
 WHERE q.id=? AND q.deleted_at=0 AND (?=0 OR a.rowid<?) ORDER BY a.rowid DESC LIMIT 11`,id(key),before,before);
 const items=rows.slice(0,10).map(r=>{
  const runId=r.kind&&Number.isSafeInteger(r.runId)&&r.runId!>0?r.runId:null;
  let status="unknown";
  if(r.kind&&r.state==="rejected")status="rejected";
  else if(runId&&r.state==="completed"){
   if(r.conclusion==="success")status=r.kind==="archive"&&!r.manifest?"manifest-pending":"run-success";
   else if(["failure","timed_out","cancelled"].includes(r.conclusion??""))status="failed";
  }else if(r.kind&&r.state==="submitted")status=runId?"linked":"pending";
  return {requestId:r.requestId,createdAt:r.createdAt,kind:r.kind,runId,status};
 });
 return {items,nextBefore:rows.length>10?rows[9].cursor:null};
}
// Seconds alone do not distinguish two reservations made in the same tick.
// Use the same fields for browser preconditions and the final conditional write.
const CONTROL_FIELDS=["phase","state","job_id","release_id","lock_id","locked_at","updated_at","skipped","retries","next_at","serial_rank"] as const;
const controlValues=(q:Queue)=>CONTROL_FIELDS.map(k=>q[k]);
const controlVersion=(q:Queue)=>JSON.stringify([q.id,...controlValues(q)]);
const unchanged=" AND "+CONTROL_FIELDS.map(k=>k+"=?").join(" AND ");
export async function automationList(env:Env,offset=0,filter="all",query=""){
 if(!Number.isSafeInteger(offset)||offset<0||offset%100!==0)throw new InputError("无效队列分页");
 if(!["all","pending","attention"].includes(filter))throw new InputError("无效任务筛选");
 const term=query.trim().toLowerCase();
 if(term.length>160||/[\x00-\x1f\x7f]/.test(term))throw new InputError("搜索内容无效或超过 160 字符");
 const search=term?" AND (instr(lower(source),?) OR instr(lower(target),?) OR instr(lower(job_id),?) OR EXISTS(SELECT 1 FROM automation_attempts a WHERE a.queue_id=automation_queue.id AND instr(lower(a.job_id),?)))":"";
 const db=env.DB!,where=filter==="pending"?pending:filter==="attention"?attention:"1";
 const head=(await all<Queue>(db,SERIAL_HEAD))[0],serialHead=head?.id??null;
 const counts=(await all<{total:number;pending:number;attention:number}>(db,
  "SELECT count(*) total,count(*) FILTER(WHERE "+pending+") pending,count(*) FILTER(WHERE "+attention+") attention FROM automation_queue WHERE deleted_at=0"))[0];
 const lockOwner=(await all<Pick<Queue,"id"|"source"|"locked_at">>(db,"SELECT id,source,locked_at FROM automation_queue WHERE lock_id<>'' LIMIT 1"))[0]??null;
 // Apply the filter before pagination. A lock on a completed row can block other pages.
 const items=await all<Queue&{can_skip:number}>(db,"SELECT *,("+canSkip+") can_skip FROM automation_queue WHERE deleted_at=0 AND ("+where+")"+search+" ORDER BY CASE WHEN lock_id<>'' THEN 0 WHEN id=? THEN 1 WHEN state='completed' OR skipped=1 THEN 3 ELSE 2 END, CASE WHEN serial_rank>0 THEN serial_rank ELSE rowid END,rowid LIMIT 101 OFFSET ?",...(term?[term,term,term,term]:[]),serialHead||"",offset);
 const truncated=items.length>100;
 if(truncated)items.pop();
 const policies=await all<Policy>(db,"SELECT * FROM automation_policies WHERE queue_id IN (SELECT value FROM json_each(?))",JSON.stringify(items.map(q=>q.id)));
 return {serialHead,head,counts,lockOwner,filter,items:items.map(q=>({...q,controlVersion:controlVersion(q)})),nextOffset:truncated?offset+100:null,policies,dispatches:(await all<{n:number}>(db,"SELECT count(*) n FROM automation_attempts WHERE created_at>?",now()-86400))[0].n,limit:DAY_LIMIT,configured:Boolean(env.GITHUB_ACTIONS_TOKEN&&env.GITHUB_MIRROR_ADMIN_TOKEN&&env.GITHUB_READ_TOKEN),scheduled:env.AUTOMATION_SCHEDULER_ENABLED==="true",indexConfigured:Boolean(env.GITHUB_INDEX_TOKEN),barkConfigured:barkKey(env),events:await listEvents(db),batches:await all(db,"SELECT batch_id,count(*) total,sum(batch_result='completed') completed,sum(batch_result='skipped') skipped FROM automation_queue WHERE batch_id<>'' GROUP BY batch_id ORDER BY max(rowid) DESC LIMIT 20")};
}
async function plan(db:Database,x:Record<string,unknown>){
 const resource=normalize({url:x.url,mode:"mirror",category:x.category??"other",tags:x.tags??"",notes:x.notes??""});
 const source=resource.url.slice("https://github.com/".length),target=await targetFor(source);
 if(source==="opensource-vault/"+target)throw new InputError("来源与目标相同");
 const strategy=x.strategy,retry=x.retryLimit??2,visibility=x.visibility??"private";
 if(visibility!=="private"&&visibility!=="public")throw new InputError("无效仓库可见性");
 if(typeof strategy!=="string"||!["code","latest","full","once"].includes(strategy)||typeof retry!=="number"||!Number.isSafeInteger(retry)||retry<0||retry>2)throw new InputError("备份策略或重试上限无效");
 const existing=(await all<{id:number;mode:string;status:string}>(db,"SELECT id,mode,status FROM resources WHERE upstream_url=?",resource.url))[0];
 if(existing&&(existing.mode!=="mirror"||existing.status!=="registered"))throw new InputError("已有资源不是启用的镜像登记，请先明确修改保存方式或解除暂停");
 return {resource,source,target,strategy,visibility,retryLimit:retry,existing:existing?.id??null};
}
// Batches use the existing durable queue row order; no production schema change.
async function batchPlan(env:Env,x:Record<string,unknown>){
 const db=env.DB!;
 if(!Array.isArray(x.urls)||x.urls.length<1||x.urls.length>20)throw new InputError("每批请输入1–20个 GitHub 仓库地址");
 if(x.background!==true||typeof x.indexSync!=="boolean"||typeof x.interval!=="number"||![0,21600,43200,86400,604800].includes(x.interval)||x.strategy==="once"&&x.interval!==0)throw new InputError("批量队列需明确后台授权及有效检查周期；一次性快照不可循环");
 if(x.indexSync&&!env.GITHUB_INDEX_TOKEN)throw new InputError("未配置独立索引令牌");
 const items:Awaited<ReturnType<typeof plan>>[]=[],seen=new Set<string>();
 for(const url of x.urls){
  const p=await plan(db,{...x,url});
  if(seen.has(p.source))continue;
  seen.add(p.source);
  if(p.existing!==null){
   if((await all(db,"SELECT id FROM automation_queue WHERE resource_id=? AND state<>'completed' AND (deleted_at=0 OR job_id<>'' OR phase='target')",p.existing)).length)throw new InputError(p.source+" 已有未结束任务，请先处理");
   if((await all(db,"SELECT resource_id FROM mirror_monitor WHERE resource_id=? AND mode='sync'",p.existing)).length)throw new InputError(p.source+" 请先关闭旧自动镜像监控");
  }
  items.push(p);
 }
 return {items,background:true,interval:x.interval,indexSync:x.indexSync};
}
async function enqueueBatch(env:Env,x:Record<string,unknown>){
 const db=env.DB!;
 if(!env.GITHUB_ACTIONS_TOKEN||!env.GITHUB_MIRROR_ADMIN_TOKEN||!env.GITHUB_READ_TOKEN)throw new InputError("现有 Actions、镜像管理和只读令牌须已配置");
 const p=await batchPlan(env,x);
 if(x.accept!==true||!Array.isArray(x.confirm)||JSON.stringify(x.confirm)!==JSON.stringify(p.items.map(i=>i.target)))throw new InputError("请确认完整目标列表及执行顺序");
 if(p.items.some(i=>i.visibility==="public")&&x.publicConsent!==true)throw new InputError("公开仓库须明确确认公开再分发授权");
 if(!db.batch)throw Error("Atomic batch unavailable");
 const t=now(),keys:string[]=[],statements=[],batchId=crypto.randomUUID();
 for(const i of p.items){
  const k=crypto.randomUUID();keys.push(k);
  statements.push(db.prepare(INSERT).bind(i.resource.url,i.resource.mode,i.resource.category,i.resource.tags,i.resource.notes));
  // NULL resource ID or an active-queue uniqueness conflict aborts the entire D1 transaction.
  statements.push(db.prepare("INSERT INTO automation_queue(id,resource_id,source,target,strategy,retry_limit,phase,state,created_at,updated_at,batch_id,target_visibility) VALUES (?,(SELECT id FROM resources r WHERE upstream_url=? AND mode='mirror' AND status='registered' AND NOT EXISTS(SELECT 1 FROM mirror_monitor m WHERE m.resource_id=r.id AND m.mode='sync')),?,?,?,?,'validate','ready',?,?,?,?)").bind(k,i.resource.url,i.source,i.target,i.strategy,i.retryLimit,t,t,batchId,i.visibility));
  statements.push(db.prepare("INSERT INTO automation_policies(queue_id,resource_id,background,interval_sec,index_sync,bark,next_check,updated_at) VALUES (?,(SELECT resource_id FROM automation_queue WHERE id=?),1,?,?,0,?,?) ON CONFLICT(resource_id) DO UPDATE SET queue_id=excluded.queue_id,background=1,interval_sec=excluded.interval_sec,index_sync=excluded.index_sync,bark=0,next_check=excluded.next_check,updated_at=excluded.updated_at,release_digest='',pending_digest='',check_note=''").bind(k,k,p.interval,p.indexSync?1:0,t+p.interval,t));
 }
 try{const results=await db.batch(statements);if(results.length!==statements.length||results.some(r=>!r.success))throw Error("Batch failed");}
 catch{throw new InputError("批量入队未确认；请刷新队列核对，勿盲目重复提交");}
 return {batchId,items:await Promise.all(keys.map(k=>row(db,k)))};
}
// A waiting, paused or blocked head retains its place until explicitly detached.
const SERIAL_HEAD="SELECT q.* FROM automation_queue q LEFT JOIN automation_policies p ON p.queue_id=q.id WHERE (p.background=1 OR q.job_id<>'') AND q.state<>'completed' AND q.skipped=0 ORDER BY CASE WHEN q.serial_rank>0 THEN q.serial_rank ELSE q.rowid END,q.rowid LIMIT 1";
const SERIAL_GUARD=" AND NOT EXISTS(SELECT 1 FROM automation_queue earlier LEFT JOIN automation_policies ep ON ep.queue_id=earlier.id WHERE (ep.background=1 OR earlier.job_id<>'') AND earlier.state<>'completed' AND earlier.skipped=0 AND earlier.id<>automation_queue.id AND ((CASE WHEN earlier.serial_rank>0 THEN earlier.serial_rank ELSE earlier.rowid END)<(CASE WHEN automation_queue.serial_rank>0 THEN automation_queue.serial_rank ELSE automation_queue.rowid END) OR (automation_queue.job_id='' AND NOT EXISTS(SELECT 1 FROM automation_policies own WHERE own.queue_id=automation_queue.id AND own.background=1))))";
// Only untouched entries can be reordered; never move a remote operation.
const UNSTARTED="q.skipped=0 AND q.phase='validate' AND q.state IN ('ready','paused') AND q.job_id='' AND q.lock_id='' AND NOT EXISTS(SELECT 1 FROM automation_attempts a WHERE a.queue_id=q.id)";
async function reorder(db:Database,q:Queue,x:Record<string,unknown>){
 const other=id(x.otherId);
 if(other===q.id||x.confirm!==q.target)throw new InputError("请确认排序目标");
 const rows=await all<{id:string;rank:number}>(db,"SELECT q.id,CASE WHEN q.serial_rank>0 THEN q.serial_rank ELSE q.rowid END rank FROM automation_queue q JOIN automation_policies p ON p.queue_id=q.id WHERE p.background=1 AND "+UNSTARTED+" AND q.id IN (?,?)",q.id,other);
 if(rows.length!==2)throw new InputError("仅可调整尚未开始且允许后台推进的任务");
 const a=rows.find(r=>r.id===q.id)!,b=rows.find(r=>r.id===other)!;
 const changed=await write(db,"WITH candidates AS MATERIALIZED (SELECT q.id FROM automation_queue q JOIN automation_policies p ON p.queue_id=q.id WHERE p.background=1 AND "+UNSTARTED+" AND ((q.id=? AND (CASE WHEN q.serial_rank>0 THEN q.serial_rank ELSE q.rowid END)=?) OR (q.id=? AND (CASE WHEN q.serial_rank>0 THEN q.serial_rank ELSE q.rowid END)=?)) AND NOT EXISTS(SELECT 1 FROM automation_queue WHERE lock_id<>'')) UPDATE automation_queue SET serial_rank=CASE WHEN id=? THEN ? ELSE ? END WHERE id IN (SELECT id FROM candidates) AND (SELECT count(*) FROM candidates)=2",a.id,a.rank,b.id,b.rank,a.id,b.rank,a.rank);
 if(changed!==2)throw new InputError("队列已变化，请刷新后再排序");
 return {ok:true};
}
async function batchNotice(db:Database,q:Queue){
 if(!q.batch_id)return;
 await write(db,"INSERT INTO automation_events(id,queue_id,state,detail,created_at,index_state,bark_state) SELECT ?,?,CASE WHEN sum(batch_result='skipped')>0 THEN 'batch_review' ELSE 'batch_completed' END,'批量备份结束：完成 '||sum(batch_result='completed')||' / '||count(*)||'，跳过 '||sum(batch_result='skipped'),?,'off','off' FROM automation_queue WHERE batch_id=? HAVING count(*)>0 AND sum(batch_result='')=0 ON CONFLICT(id) DO NOTHING","batch:"+q.batch_id,q.id,now(),q.batch_id);
}
async function skipQueue(db:Database,q:Queue,x:Record<string,unknown>){
 if(x.confirm!==q.target||x.accept!==true)throw new InputError("请确认跳过目标；不会删除已保存内容");
 const changed=await write(db,"UPDATE automation_queue SET skipped=1,batch_result=CASE WHEN batch_id<>'' AND batch_result='' THEN 'skipped' ELSE batch_result END,updated_at=? WHERE id=? AND "+canSkip+unchanged,now(),q.id,...controlValues(q));
 if(!changed)throw new InputError("仅可跳过未开始或已确认失败的任务；未知结果须先核对");
 const result=await row(db,q.id);await batchNotice(db,result);return result;
}
// Detaching is not remote cancellation or success. Keep the durable request ID and dispatch budget.
async function detachQueue(db:Database,q:Queue,x:Record<string,unknown>){
 if(x.confirm!==q.target||x.accept!==true)throw new InputError("请确认移出任务；原远端操作可能仍存在");
 const changed=await write(db,"UPDATE automation_queue SET skipped=1,batch_result=CASE WHEN batch_id<>'' AND batch_result='' THEN 'skipped' ELSE batch_result END,detail=detail||'；已人工移出执行队列，原请求未确认，不自动重发',updated_at=? WHERE id=? AND state='blocked' AND skipped=0 AND deleted_at=0 AND lock_id=''"+unchanged,now(),q.id,...controlValues(q));
 if(!changed)throw new InputError("仅可移出无执行锁的受阻任务；请刷新核对");
 const result=await row(db,q.id);await batchNotice(db,result);return result;
}
// Logical deletion hides the task and disables its policy, but retains the ledger,
// foreign-key references, batch totals and rolling dispatch accounting.
async function deleteQueue(db:Database,q:Queue,x:Record<string,unknown>){
 if(x.confirm!==q.target||x.accept!==true)throw new InputError("请确认删除任务，不会删除仓库或备份");
 if(!db.batch)throw Error("Atomic batch unavailable");
 const t=now();
 const results=await db.batch([
  db.prepare("UPDATE automation_queue SET deleted_at=?,skipped=1,batch_result=CASE WHEN batch_id<>'' AND batch_result='' THEN 'skipped' ELSE batch_result END,updated_at=? WHERE id=? AND deleted_at=0 AND lock_id=''"+unchanged+" RETURNING id").bind(t,t,q.id,...controlValues(q)),
  db.prepare("UPDATE automation_policies SET background=0,interval_sec=0,index_sync=0,bark=0,next_check=0,updated_at=? WHERE queue_id=? AND EXISTS(SELECT 1 FROM automation_queue WHERE id=? AND deleted_at>0)").bind(t,q.id,q.id)
 ]);
 if(!results[0]?.success||!results[1]?.success)throw new InputError("删除任务未确认，请刷新核对");
 const result=await row(db,q.id);
 if(!result.deleted_at||results[0].results?.length!==1)throw new InputError("任务正在执行、已变化或已删除，请刷新后再试");
 await batchNotice(db,result);return {ok:true,id:q.id};
}
export async function automationAction(env:Env,input:unknown){
 const db=env.DB!,x=obj(input);
 if(x.action==="readEvent")return markRead(db,x.eventId);
 if(x.action==="processEvent")return processEvent(env);
 if(x.action==="preview")return plan(db,x);
 if(x.action==="batchPreview")return batchPlan(env,x);
 if(x.action==="batchEnqueue")return enqueueBatch(env,x);
 if(x.action==="enqueue"){
  if(!env.GITHUB_ACTIONS_TOKEN||!env.GITHUB_MIRROR_ADMIN_TOKEN||!env.GITHUB_READ_TOKEN)throw new InputError("现有 Actions、镜像管理和只读令牌须已配置");
  const p=await plan(db,x);
  if(x.confirm!==p.target||x.accept!==true)throw new InputError("必须确认完整目标名称及备份策略");
  if(p.visibility==="public"&&x.publicConsent!==true)throw new InputError("公开仓库须明确确认公开再分发授权");
  await register(db,p.resource);
  const r=(await all<{id:number}>(db,"SELECT id FROM resources WHERE upstream_url=? AND mode='mirror' AND status='registered'",p.resource.url))[0];
  if(!r)throw new InputError("资源状态已变化");
  const key=crypto.randomUUID(),t=now();
  const inserted=await write(db,"INSERT INTO automation_queue(id,resource_id,source,target,strategy,retry_limit,phase,state,created_at,updated_at,target_visibility) SELECT ?,id,?,?,?,?,'validate','ready',?,?,? FROM resources WHERE id=? AND mode='mirror' AND status='registered' AND upstream_url=? ON CONFLICT DO NOTHING",key,p.source,p.target,p.strategy,p.retryLimit,t,t,p.visibility,r.id,p.resource.url);
  if(!inserted)throw new InputError("已有未结束自动化任务，请继续原任务");
  return row(db,key);
 }
 const key=id(x.id),q=await row(db,key);
 if(q.deleted_at)throw new InputError("任务已删除；原请求记录仍保留");
 if(x.expected!==undefined&&x.expected!==controlVersion(q))throw new InputError("任务状态或请求已变化，请刷新队列后重新确认");
 if(x.action==="detach")return detachQueue(db,q,x);
 if(x.action==="delete")return deleteQueue(db,q,x);
 if(x.action==="skip")return skipQueue(db,q,x);
 if(x.action==="reorder")return reorder(db,q,x);
 if(x.action==="restoreSkipped"){
  if(x.confirm!==q.target||q.skipped!==1)throw new InputError("确认恢复已跳过任务");
  if(!await write(db,"UPDATE automation_queue SET skipped=0,updated_at=? WHERE id=? AND deleted_at=0 AND skipped=1 AND lock_id='' AND NOT EXISTS(SELECT 1 FROM automation_queue WHERE lock_id<>'') AND NOT EXISTS(SELECT 1 FROM automation_queue a LEFT JOIN automation_policies p ON p.queue_id=a.id WHERE a.skipped=0 AND a.state<>'completed' AND (p.background=1 OR a.job_id<>''))"+unchanged,now(),q.id,...controlValues(q)))throw new InputError("请先等当前串行队列结束再恢复");
  return row(db,key);
 }
 if(q.skipped)throw new InputError("任务已跳过，请先明确恢复");
 if(x.action==="policy")return configurePolicy(env,q,x);
 if(x.action==="pause"){
  if(!await write(db,"UPDATE automation_queue SET state='paused',updated_at=? WHERE id=? AND skipped=0 AND deleted_at=0 AND lock_id='' AND state IN ('ready','retry','waiting')"+unchanged,now(),key,...controlValues(q)))throw new InputError("正在处理或任务已变化，请刷新后再暂停");
  return row(db,key);
 }
 if(x.action==="resume"){
  if(q.state!=="paused")throw new InputError("仅可恢复暂停任务；未知结果需要人工核对");
  // A paused known job is reconciled rather than dispatched again.
  if(!await write(db,"UPDATE automation_queue SET state=CASE WHEN job_id<>'' THEN 'waiting' WHEN next_at>? THEN 'retry' ELSE 'ready' END,updated_at=? WHERE id=? AND state='paused' AND skipped=0 AND deleted_at=0 AND lock_id=''"+unchanged,now(),now(),key,...controlValues(q)))throw new InputError("任务已变化，请刷新后再恢复");
  return row(db,key);
 }
 if(x.action==="reconcile"){
  if(x.confirm!==q.target)throw new InputError("确认目标名称后仅重新核对，不盲目提交");
  if(q.lock_id&&now()-q.locked_at<600)throw new InputError("原请求可能仍在执行，暂不解除锁");
  if(!q.lock_id&&q.state!=="blocked")throw new InputError("仅可核对受阻或超时任务");
  // Compare the complete reservation again after remote reads. A racing delete,
  // detach or newly recorded job must win over this stale snapshot.
  const update=async(set:string,detail:string)=>{
   const changed=await write(db,"UPDATE automation_queue SET "+set+",detail=?,lock_id='',locked_at=0,updated_at=? WHERE id=? AND skipped=0 AND deleted_at=0"+unchanged,detail,now(),key,...controlValues(q));
   if(!changed)throw new InputError("任务已变化，请刷新后核对");
  };
  if(q.phase==="done"&&q.state==="completed"){
   await update("state='completed'","增量检查中断，已释放过期锁；保留上次结果，请核对下次检查时间");
  }else if(q.phase==="target"){
   const t=await inspectTarget(db,env.GITHUB_MIRROR_ADMIN_TOKEN,q.resource_id,q.target_visibility).catch(()=>null);
   if(t?.state!=="ready"||t.target!==q.target||t.source!==q.source)await update("state='blocked'","目标尚未核实就绪，请在目标管理中检查身份、可见性和 Actions 后再核对");
   else await update("phase='mirror',state='ready',retries=0,next_at=0","目标已核对，等待镜像");
  }else if(q.job_id){
   if(!await matchesRequest(db,q))await update("state='blocked'","缺少匹配的工作流记录，不能证明未提交；按原编号人工核查，禁止自动重发");
   else {
    // Manual reconciliation performs a read even when background work is disabled.
    // Only the normal queue tick may advance to a new phase.
    let status="原工作流尚未关联，请核对请求编号，勿重复提交";
    let blocked=false;
    try{
     if(!env.GITHUB_ACTIONS_TOKEN)throw new InputError("请核对 Actions 令牌配置");
     const job=q.phase==="archive"?await refreshArchive(env,q.job_id):await refreshJob(db,env.GITHUB_ACTIONS_TOKEN,q.job_id);
     if(job.state==="rejected"||job.state==="completed"&&job.conclusion!=="success"){
      blocked=true;
      status="原工作流被拒绝或执行未通过，请核对 Actions 记录";
     }else if(job.state==="completed"&&q.phase==="archive"&&!("archive_url" in job&&job.archive_url)){
      blocked=true;
      status="运行已完成，仍未确认归档清单，请核对发布记录与读取权限";
     }else if(job.run_id)status="已关联运行 #"+job.run_id+(job.state==="completed"?"，等待队列核验下一阶段":"，等待执行结果");
    }catch(error){
     blocked=true;
     status=error instanceof JobLookupError||error instanceof InputError?error.message:"查询未确认，请核对原请求，勿重复提交";
    }
    await update(blocked?"state='blocked',next_at=0":"state='waiting',next_at=0",status);
   }
  }else if(["catalog","validate","mirror","archive"].includes(q.phase)){
   // Dispatch requires a conditional job_id reservation under this same lock.
   await update("state='ready'",q.phase==="archive"&&q.retries>0?"等待重新核对上次失败运行，确认后才可续备":"尚未保留派发编号，等待继续当前阶段");
  }else throw new InputError("无可安全对账的远端请求，请人工检查");
  return row(db,key);
 }
 if(x.action!=="tick")throw new InputError("未知自动化操作");
 const head=(await all<Queue>(db,SERIAL_HEAD))[0];
 if(head&&head.id!==q.id)throw new InputError("串行队列正在处理 "+head.source+"；请先完成或处理该项目");
 return advance(env,q);
}
async function advance(env:Env,q:Queue,background=false){
 const db=env.DB!,t=now();
 if(q.skipped||!["ready","waiting","retry"].includes(q.state)||q.next_at>t||q.lock_id)return q;
 if(!env.GITHUB_ACTIONS_TOKEN||!env.GITHUB_MIRROR_ADMIN_TOKEN||!env.GITHUB_READ_TOKEN)throw new InputError("令牌未配置");
 const lock=crypto.randomUUID();
 // Serialize all automatic side effects; interrupted claims are not stolen automatically.
 if(!await write(db,"UPDATE automation_queue SET lock_id=?,locked_at=?,updated_at=? WHERE id=? AND skipped=0 AND lock_id='' AND state=? AND phase=? AND updated_at=? AND job_id=? AND next_at<=? AND NOT EXISTS(SELECT 1 FROM automation_queue WHERE lock_id<>'')"+SERIAL_GUARD+(background?" AND EXISTS(SELECT 1 FROM automation_policies p WHERE p.queue_id=automation_queue.id AND p.background=1)":""),lock,t,t,q.id,q.state,q.phase,q.updated_at,q.job_id,t))return row(db,q.id);
 const finish=async(phase:string,state:string,detail:string,job="",retries=0,next=0,release=q.release_id)=>{
  const change=db.prepare("UPDATE automation_queue SET phase=?,state=?,detail=?,job_id=?,retries=?,next_at=?,release_id=?,lock_id='',locked_at=0,updated_at=?,batch_result=CASE WHEN batch_id<>'' AND batch_result='' AND ?='completed' THEN 'completed' ELSE batch_result END WHERE id=? AND lock_id=?"+(state==="completed"?" RETURNING id":"")).bind(phase,state,detail,job,retries,next,release,now(),state,q.id,lock);
  if(state==="completed"){
   if(!db.batch)throw Error("Atomic completion unavailable");
   // Keep the lock until both schedule and completion are committed.
   const schedule=db.prepare("UPDATE automation_policies SET release_digest=CASE WHEN pending_digest<>'' THEN pending_digest ELSE release_digest END,pending_digest='',next_check=?+interval_sec WHERE queue_id=? AND EXISTS(SELECT 1 FROM automation_queue WHERE id=? AND lock_id=?)").bind(now(),q.id,q.id,lock);
   const results=await db.batch([schedule,change]);
   if(!results[0]?.success||!results[1]?.success)throw Error("Completion unconfirmed");
   if(!results[1].results?.length)return row(db,q.id);
  }else{
   const applied=await change.run();
   if(!applied.success)throw Error("Queue update failed");
   if(!applied.meta.changes)return row(db,q.id);
  }
  const result=await row(db,q.id);
  await terminalEvent(db,result);
  if(state==="completed")await batchNotice(db,result);
  return result;
 };
 const saveDigest=(digest:string)=>write(db,"UPDATE automation_policies SET pending_digest=? WHERE queue_id=? AND EXISTS(SELECT 1 FROM automation_queue WHERE id=? AND lock_id=?)",digest,q.id,q.id,lock);
 try{
  const active=(await all(db,"SELECT id FROM resources WHERE id=? AND upstream_url=? AND mode='mirror' AND status='registered'",q.resource_id,"https://github.com/"+q.source)).length;
  if(!active)return finish(q.phase,"blocked","资源已暂停或改变保存方式",q.job_id,q.retries);
  if(q.phase==="target"){
   const target=await prepareTarget(db,env.GITHUB_MIRROR_ADMIN_TOKEN,q.resource_id,{confirm:q.target,visibility:q.target_visibility,publicConsent:q.target_visibility==="public"});
   if(target.state!=="ready")return finish(q.phase,"blocked","目标未核验就绪");
   return finish("mirror","ready","目标可见性已核验，Actions 已关闭");
  }
  if(q.phase==="catalog"){
   const p=await policy(db,q.id);
   if(p){const fingerprint=await releaseFingerprint(env,q.source,q.strategy);
    if(p.release_digest&&p.release_digest===fingerprint&&!p.pending_digest)return finish("done","completed","代码镜像已核验，发行元数据未变化");
    if(!await saveDigest(fingerprint))return row(db,q.id);
   }
   const catalog=await releaseCatalog(env,q.resource_id,0,1,false);
   if(!("releases" in catalog)||!catalog.releases)throw new InputError("发行列表异常");
   if(!catalog.releases.length&&!catalog.next)return finish("done","completed","代码镜像已核验；上游当前无可归档发行版");
   if(q.strategy==="latest"){
    const latest=await releaseCatalog(env,q.resource_id,0,1,true);
    if(!("latest" in latest)||!latest.latest)throw new InputError("未确认最新正式发行版");
    return finish("archive","ready","已固定最新正式发行版 ID", "",0,0,latest.latest.id);
   }
   return finish("archive","ready","归档全部发行版（现有引擎最多100版、4 GiB/批）");
  }
  if(!["validate","mirror","archive"].includes(q.phase))return finish(q.phase,"blocked","未知阶段",q.job_id,q.retries);
  if(q.job_id){
   if(!await matchesRequest(db,q))return finish(q.phase,"blocked","原请求与任务或发行范围不符，请核对请求编号，不会重发",q.job_id,q.retries);
   const job=q.phase==="archive"?await refreshArchive(env,q.job_id):await refreshJob(db,env.GITHUB_ACTIONS_TOKEN,q.job_id);
   if(job.source!==q.source||job.target!==q.target||job.resource_id!==q.resource_id||job.publish!==(q.phase==="validate"?0:1))
    return finish(q.phase,"blocked","工作流与任务身份不符，请核对原编号",q.job_id,q.retries);
   if((!job.run_id&&job.state!=="rejected")||(job.conclusion==="success"&&q.phase==="archive"&&!("archive_url" in job&&job.archive_url))){
    const old=await all(db,"SELECT job_id FROM automation_attempts WHERE job_id=? AND queue_id=? AND created_at<=?",q.job_id,q.id,now()-900);
    if(old.length)return finish(q.phase,"blocked",job.run_id?"归档运行成功但仍未确认清单，请核对发布记录和读取权限；不会重发":"15 分钟仍未关联运行，请按请求编号核对 Actions；可移出队列，不会重发",q.job_id,q.retries);
   }
   if(job.state==="completed"&&job.conclusion==="success"&&job.run_id){
    if(q.phase==="archive"){
     if(!("archive_url" in job)||!job.archive_url)return finish(q.phase,"waiting","运行成功，仍需核验远端归档清单",q.job_id,q.retries,now()+60);
     return finish("done","completed","本批归档运行及远端清单已确认；完整覆盖与独立恢复另行核验",q.job_id,q.retries);
    }
    if(q.phase==="validate")return finish("target","ready","源代码克隆验证通过");
    return q.strategy==="code"?finish("done","completed","正式代码镜像步骤已核验"):finish("catalog","ready","正式代码镜像步骤已核验");
   }
   if(job.run_id&&job.state==="completed"&&["failure","timed_out"].includes(job.conclusion||"")&&q.phase==="archive"&&q.retries<q.retry_limit){
    return finish(q.phase,"retry","上次归档已结束且失败；下次由现有哈希复用引擎续备","",q.retries+1,now()+60*2**q.retries);
   }
   if(job.state==="rejected"||job.state==="completed")return finish(q.phase,"blocked","工作流未通过核验；保留原任务，不自动重复推送",q.job_id,q.retries);
   return finish(q.phase,"waiting","等待工作流实际状态；未确认时禁止重新提交",q.job_id,q.retries,now()+15);
  }
  // Reserve a unique durable correlation ID before any network dispatch, and bound total daily automatic dispatches.
  const usage=(await all<{n:number;oldest:number}>(db,"SELECT count(*) n,min(created_at) oldest FROM automation_attempts WHERE created_at>?",t-86400))[0];
  if(usage.n>=DAY_LIMIT)return finish(q.phase,"retry","已达到每日自动提交上限（10次/滚动24小时）","",q.retries,usage.oldest+86400);
  if(q.phase==="archive"){
   const p=await policy(db,q.id);
   if(p&&!p.pending_digest&&!await saveDigest(await releaseFingerprint(env,q.source,q.strategy)))return row(db,q.id);
  }
  if(q.phase==="mirror"||q.phase==="archive"){
   const target=await inspectTarget(db,env.GITHUB_MIRROR_ADMIN_TOKEN,q.resource_id,q.target_visibility);
   if(target.state!=="ready")return finish(q.phase,"blocked","目标身份、可见性或 Actions 状态不再就绪","",q.retries);
  }
  const prior=q.phase==="archive"&&q.retries>0?await retryEvidence(db,q,env.GITHUB_ACTIONS_TOKEN):"";
  const job=crypto.randomUUID();
  const table=q.phase==="archive"?"archive_jobs":"mirror_jobs";
  if(!db.batch)throw Error("Atomic reservation unavailable");
  // Do not issue the network request until both the claim and quota ledger commit.
  const reservation=await db.batch([
   db.prepare("UPDATE automation_queue SET job_id=?,updated_at=? WHERE id=? AND lock_id=? AND job_id='' AND NOT EXISTS(SELECT 1 FROM "+table+" j WHERE j.resource_id=automation_queue.resource_id AND j.state IN ('dispatching','submitted','unknown')) AND (?='' OR ?="+lastAttempt+") RETURNING id").bind(job,now(),q.id,lock,prior,prior),
   db.prepare("INSERT INTO automation_attempts(job_id,queue_id,created_at) SELECT job_id,id,? FROM automation_queue WHERE id=? AND lock_id=? AND job_id=? RETURNING job_id").bind(t,q.id,lock,job)
  ]);
  if(!reservation[0]?.success||!reservation[1]?.success||!Array.isArray(reservation[0].results))throw Error("Reservation unconfirmed");
  if(!reservation[0].results?.length)return finish(q.phase,"blocked",prior?"续备记录已变化或存在未结束的工作流，请先核对原请求。本次未派发。":"同一资源已有未结束的工作流，请在任务记录中先核对原请求。本次未派发。","",q.retries);
  q.job_id=job;
  if(reservation[1].results?.length!==1)return finish(q.phase,"blocked","请求记录未确认，请按编号核对。本次未派发。",job,q.retries);
  const request={resourceId:q.resource_id,publish:q.phase!=="validate",confirm:q.target,...(q.phase==="archive"&&q.release_id?{releaseId:q.release_id}:{})};
  const submitted=q.phase==="archive"?await submitArchive(env,request,job):await submitJob(db,env.GITHUB_ACTIONS_TOKEN,request,undefined,job);
  return finish(q.phase,submitted.state==="rejected"?"blocked":"waiting",submitted.detail||"已记录工作流请求；核对实际状态后才进入下一阶段",job,q.retries,now()+15);
 }catch(error){
  const reason=error instanceof JobLookupError||error instanceof InputError?error.message:"操作未确认，请检查网络和连接配置";
  // A batch may have committed even if its response was lost. Never clear
  // the persisted correlation ID using the pre-reservation snapshot.
  const recorded=q.job_id||(await row(db,q.id)).job_id;
  return finish(q.phase,"blocked",reason+"；请核对实际状态，勿重复提交",recorded,q.retries);
 }
}

const currentCheck=`EXISTS(SELECT 1 FROM automation_queue q JOIN resources r ON r.id=q.resource_id
 WHERE q.id=? AND q.lock_id=? AND q.state='completed' AND q.skipped=0 AND q.deleted_at=0
 AND r.mode='mirror' AND r.status='registered' AND r.upstream_url='https://github.com/'||q.source
 AND NOT EXISTS(SELECT 1 FROM automation_queue newer WHERE newer.resource_id=q.resource_id AND newer.rowid>q.rowid))`;
export async function scheduledAutomation(env:Env){
 if(!env.DB||env.AUTOMATION_SCHEDULER_ENABLED!=="true")return {state:"disabled"};
 const db=env.DB,t=now();
 // Each invocation performs at most one bounded unit; pending events get a turn before the next job.
 const ev=await processEvent(env,true);if(ev.state!=="idle")return ev;
 const q=(await all<Queue>(db,SERIAL_HEAD))[0];
 if(q){
  if(!["ready","waiting","retry"].includes(q.state)||q.next_at>t||q.lock_id)return {state:"waiting-head"};
  if(!(await policy(db,q.id))?.background)return {state:"waiting-head"};
  return advance(env,q,true);
 }
 const due=(await all<Queue&{interval_sec:number;release_digest:string}>(db,"SELECT q.*,p.interval_sec,p.release_digest FROM automation_queue q JOIN automation_policies p ON p.queue_id=q.id JOIN resources r ON r.id=q.resource_id WHERE p.background=1 AND p.interval_sec>0 AND p.next_check<=? AND q.strategy<>'once' AND q.state='completed' AND q.skipped=0 AND q.lock_id='' AND r.mode='mirror' AND r.status='registered' AND r.upstream_url='https://github.com/'||q.source AND NOT EXISTS(SELECT 1 FROM automation_queue newer WHERE newer.resource_id=q.resource_id AND newer.rowid>q.rowid) ORDER BY p.next_check,q.id LIMIT 1",t))[0];
 if(!due)return {state:"idle"};
 const lock=crypto.randomUUID();
 if(!await write(db,"UPDATE automation_queue SET lock_id=?,locked_at=? WHERE id=? AND state='completed' AND skipped=0 AND deleted_at=0 AND lock_id='' AND NOT EXISTS(SELECT 1 FROM automation_queue WHERE lock_id<>'') AND EXISTS(SELECT 1 FROM automation_policies p WHERE p.queue_id=automation_queue.id AND p.background=1 AND p.interval_sec>0 AND p.next_check<=?)",lock,t,due.id,t))return {state:"busy"};
 try{
  const p=await policy(db,due.id);
  if(!p||!p.background||!p.interval_sec)return {state:"disabled"};
  const d=await detectChanges(env,due,p);
  // A new registration or pause during the remote reads invalidates this check.
  const schedule=db.prepare("UPDATE automation_policies SET next_check=?,check_note=?,pending_digest=? WHERE queue_id=? AND "+currentCheck).bind(t+p.interval_sec,d.note,d.archive?d.release:"",due.id,due.id,lock);
  if(d.code||d.archive){
   if(!db.batch)throw Error("Atomic reschedule unavailable");
   const enqueue=db.prepare("UPDATE automation_queue SET phase=?,state='ready',job_id='',release_id=0,retries=0,next_at=0,detail=?,updated_at=? WHERE id=? AND "+currentCheck+" RETURNING id")
    .bind(d.code?"mirror":"catalog","检测到上游更新或已确认归档缺失；进入增量备份",now(),due.id,due.id,lock);
   const results=await db.batch([schedule,enqueue]);
   if(!results[0]?.success||!results[1]?.success)throw Error("Reschedule unconfirmed");
   return {state:results[1].results?.length?"queued":"superseded"};
  }
  const saved=await schedule.run();
  if(!saved.success)throw Error("Schedule update failed");
  return {state:saved.meta.changes?"current":"superseded"};
 }catch{
  const saved=await write(db,"UPDATE automation_policies SET next_check=?,check_note=? WHERE queue_id=? AND "+currentCheck,t+3600,"增量检查未确认；保留旧备份，稍后重新检查",due.id,due.id,lock);
  return {state:saved?"review":"superseded"};
 }finally{await write(db,"UPDATE automation_queue SET lock_id='',locked_at=0 WHERE id=? AND lock_id=?",due.id,lock);}
}
