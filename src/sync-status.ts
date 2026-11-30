import {Database,InputError} from "./resources";
import {checkIndexContent,syncIndex} from "./index-sync";
import {releaseCatalog,archiveProjects} from "./archives";
type Env={DB?:Database;GITHUB_INDEX_TOKEN?:string;GITHUB_READ_TOKEN?:string};
type Status={revision:number;checked_at:number;state:string;detail:string;checked_digest:string;verified_at:number;verified_digest:string;snapshot_created_at:string};
type Watch={resource_id:number;source:string;revision:number;checked_at:number;state:string;baseline_id:number;baseline_tag:string;latest_id:number;latest_tag:string;published_at:string;detail:string};
async function all<T>(db:Database,sql:string,...args:(string|number)[]){
 const q=await db.prepare(sql).bind(...args).all<T>();if(!q.success)throw Error("Status read failed");return q.results;
}
async function write(db:Database,sql:string,...args:(string|number)[]){
 const q=await db.prepare(sql).bind(...args).run();if(!q.success)throw Error("Status write failed");return q.meta.changes;
}
const now=()=>Math.floor(Date.now()/1000);
export async function syncStatus(db:Database){
 const row=(await all<Status>(db,"SELECT * FROM index_sync_status WHERE id=1"))[0];
 return {...(row||{revision:0,checked_at:0,state:"unchecked",detail:"",checked_digest:"",verified_at:0,verified_digest:"",snapshot_created_at:""}),schedulerEnabled:false};
}
async function begin(db:Database){
 await write(db,"INSERT INTO index_sync_status(id) VALUES(1) ON CONFLICT(id) DO NOTHING");
 const time=now();
 const count=await write(db,"UPDATE index_sync_status SET revision=revision+1,checked_at=?,state='checking',detail='',checked_digest='' WHERE id=1 AND (state<>'checking' OR checked_at<=?)",time,time-180);
 if(!count)throw new InputError("已有同步检查正在进行，请稍后核对");
 return (await syncStatus(db)).revision;
}
async function finish(db:Database,revision:number,state:string,detail:string,digest="",createdAt=""){
 const confirmed=state==="current"||state==="saved"||state==="unchanged"||state==="reconciled";
 await write(db,"UPDATE index_sync_status SET state=?,detail=?,checked_digest=?,verified_at=CASE WHEN ?=1 THEN ? ELSE verified_at END,verified_digest=CASE WHEN ?=1 THEN ? ELSE verified_digest END,snapshot_created_at=CASE WHEN ?=1 THEN ? ELSE snapshot_created_at END WHERE id=1 AND revision=?",state,detail,digest,confirmed?1:0,now(),confirmed?1:0,digest,confirmed?1:0,createdAt,revision);
}
export async function checkSync(env:Env){
 const db=env.DB!,revision=await begin(db);
 try{const result=await checkIndexContent(env);await finish(db,revision,result.state,result.state==="current"?"当前内容已有已核验快照":"当前内容未找到对应快照；请预览并确认",result.contentSha256,result.createdAt);}
 catch(e){await finish(db,revision,"unknown",e instanceof InputError?e.message:"连接或核验异常，不能认定快照缺失");}
 return syncStatus(db);
}
export async function trackedSync(env:Env,input:unknown){
 const db=env.DB!,revision=await begin(db);
 try{const result=await syncIndex(env,input);
 await finish(db,revision,result.state,"远端快照已回读核验",result.contentSha256,result.createdAt);return result;}
 catch(e){try{await finish(db,revision,"unknown",e instanceof InputError?e.message:"同步结果未确认，请检查同一快照");}catch{}throw e;}
}
async function sourceFor(db:Database,id:number){
 if(!Number.isSafeInteger(id)||id<1)throw new InputError("无效资源编号");
 const row=(await all<{upstream_url:string}>(db,"SELECT r.upstream_url FROM resources r WHERE r.id=? AND r.mode='mirror' AND r.status='registered' AND EXISTS(SELECT 1 FROM mirror_jobs j WHERE j.resource_id=r.id AND j.source=substr(r.upstream_url,20) AND j.publish=1 AND j.state='completed' AND j.conclusion='success')",id))[0];
 if(!row)throw new InputError("请选择已完成正式镜像的项目");return row.upstream_url.slice("https://github.com/".length);
}
export async function releaseWatchProjects(db:Database,offset:number){
 const p=await archiveProjects(db,offset);
 const rows=[];
 for(const j of p.projects){
 const w=(await all<Watch>(db,"SELECT * FROM release_watch WHERE resource_id=? AND source=?",j.resource_id,j.source))[0];
 rows.push({...j,watch:w||null});
 }
 return {...p,projects:rows};
}
export async function checkRelease(env:Env,id:number){
 const db=env.DB!,source=await sourceFor(db,id),time=now();
 await write(db,"INSERT INTO release_watch(resource_id,source) VALUES(?,?) ON CONFLICT(resource_id) DO UPDATE SET source=excluded.source,revision=release_watch.revision+1,checked_at=0,state='unchecked',baseline_id=0,baseline_tag='',latest_id=0,latest_tag='',published_at='',detail='' WHERE release_watch.source<>excluded.source",id,source);
 const count=await write(db,"UPDATE release_watch SET revision=revision+1,checked_at=?,state='checking',detail='' WHERE resource_id=? AND source=? AND (state<>'checking' OR checked_at<=?)",time,id,source,time-120);
 if(!count)throw new InputError("发行检查正在进行");
 const row=(await all<Watch>(db,"SELECT * FROM release_watch WHERE resource_id=?",id))[0];
 try{
 const result=await releaseCatalog(env,id,0,1,true);
 if(result.source!==source||!result.latest)throw new InputError("上游版本未确认");
 const v=result.latest,initial=!row.baseline_id;
 await write(db,"UPDATE release_watch SET state=?,baseline_id=?,baseline_tag=?,latest_id=?,latest_tag=?,published_at=?,detail=? WHERE resource_id=? AND source=? AND revision=?",initial?"baseline":row.baseline_id===v.id&&row.baseline_tag===v.tag?"unchanged":"changed",initial?v.id:row.baseline_id,initial?v.tag:row.baseline_tag,v.id,v.tag,v.published,initial?"首次记录，仅建立基准":"仅比较 GitHub 标记的最新正式发行版；不代表附件已备份",id,source,row.revision);
 }catch(e){await write(db,"UPDATE release_watch SET state='unknown',detail=? WHERE resource_id=? AND source=? AND revision=?",e instanceof InputError?e.message:"上游查询异常，保留此前记录",id,source,row.revision);}
 return (await all<Watch>(db,"SELECT * FROM release_watch WHERE resource_id=? AND source=?",id,source))[0];
}
export async function acknowledgeRelease(db:Database,id:number,input:unknown){
 const source=await sourceFor(db,id);
 const x=input as {revision?:unknown;latestId?:unknown};
 if(!x||!Number.isSafeInteger(x.revision)||!Number.isSafeInteger(x.latestId)||Number(x.latestId)<1)throw new InputError("请重新读取发行状态");
 const n=await write(db,"UPDATE release_watch SET baseline_id=latest_id,baseline_tag=latest_tag,state='unchanged',revision=revision+1,detail='已确认提醒；不代表附件已备份' WHERE resource_id=? AND source=? AND revision=? AND latest_id=? AND state='changed'",id,source,Number(x.revision),Number(x.latestId));
 if(!n)throw new InputError("发行状态已变化，请重新检查");
 return (await all<Watch>(db,"SELECT * FROM release_watch WHERE resource_id=? AND source=?",id,source))[0];
}
