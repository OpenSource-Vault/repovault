import {catalogRows,renderCatalog,descriptions,managedCatalog,monthWindow,catalogEntries,exportCatalog,START,END} from "./monthly-catalog";
import {Database,InputError} from "./resources";
import {inventoryPage} from "./inventory";
import {checksum,indexSnapshot,verifyIndexBackup,previewRestore,restoreBackup} from "./backup";
const REPO="OpenSource-Vault/opensource-index", ID=1476913773, BRANCH="main";
const BASE="https://api.github.com/repos/"+REPO, WEB="https://github.com/"+REPO;
const SHA=/^[a-f0-9]{64}$/, GIT_SHA=/^[a-f0-9]{40}$/;
type Env={DB?:Database;GITHUB_INDEX_TOKEN?:string};
function token(env:Env){
 const t=env.GITHUB_INDEX_TOKEN?.trim();
 if(!t)throw new InputError("尚未配置 GITHUB_INDEX_TOKEN，请先配置独立索引专用令牌");
 if(!/^[A-Za-z0-9_-]{20,1024}$/.test(t))throw new InputError("独立索引令牌格式无效");
 return t;
}
async function request(t:string,path:string,method="GET",body?:unknown){
 return fetch(BASE+path,{method,headers:{Authorization:"Bearer "+t,Accept:"application/vnd.github+json","Content-Type":"application/json","User-Agent":"RepoVault","X-GitHub-Api-Version":"2022-11-28"},redirect:"manual",signal:AbortSignal.timeout(15000),...(body===undefined?{}:{body:JSON.stringify(body)})});
}
async function bounded(res:Response,max=1600000):Promise<any>{
 const reader=res.body?.getReader();if(!reader)throw Error("Empty GitHub response");
 const decoder=new TextDecoder("utf-8",{fatal:true});let size=0,raw="";
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>max){await reader.cancel();throw Error("GitHub response exceeds limit");}raw+=decoder.decode(value,{stream:true});}raw+=decoder.decode();return JSON.parse(raw);}
 finally{reader.releaseLock();}
}
async function identity(t:string){
 const res=await request(t,"");if(!res.ok)throw new InputError("独立索引身份核验失败 (HTTP "+res.status+")");
 const x=await bounded(res,65536);
 if(x.id!==ID||x.full_name!==REPO||x.private!==true||x.visibility!=="private"||x.fork!==false||x.archived!==false||x.disabled!==false||x.default_branch!==BRANCH)throw new InputError("目标仓库身份或私有状态不符合要求，禁止上传");
}
function encode(s:string){
 const data=new TextEncoder().encode(s);let raw="";
 for(let i=0;i<data.length;i+=8192)raw+=String.fromCharCode(...data.subarray(i,i+8192));
 return btoa(raw);
}
function decode(s:string){
 const raw=s.replace(/\s/g,"");if(raw.length>1398104||! /^[A-Za-z0-9+/]*={0,2}$/.test(raw))throw Error("Invalid archive encoding");
 const bytes=Uint8Array.from(atob(raw),x=>x.charCodeAt(0));
 if(bytes.length>1048576)throw Error("Remote snapshot too large");
 return new TextDecoder("utf-8",{fatal:true}).decode(bytes);
}
async function read(t:string,path:string,digest:string){
 const res=await request(t,"/contents/"+path+"?ref="+BRANCH);
 if(res.status===404)return null;
 if(!res.ok)throw new InputError("读取独立快照失败 (HTTP "+res.status+")");
 const x=await bounded(res);
 if(x.type!=="file"||x.path!==path||x.encoding!=="base64"||typeof x.content!=="string"||!GIT_SHA.test(x.sha||"")||!Number.isSafeInteger(x.size)||x.size<1||x.size>1048576)throw new InputError("已有快照结构异常，拒绝覆盖");
 const raw=decode(x.content);
 if(new TextEncoder().encode(raw).byteLength!==x.size)throw new InputError("已有快照大小不符，拒绝覆盖");
 const backup=JSON.parse(raw);
 const v=await verifyIndexBackup(backup);
 if(v.contentSha256!==digest)throw new InputError("已有快照内容摘要不符，拒绝覆盖");
 return {...v,blobSha:x.sha,url:WEB+"/blob/"+BRANCH+"/"+path,backup};
}
export async function indexConnection(env:Env){
 if(!env.GITHUB_INDEX_TOKEN)return {state:"missing",repository:REPO};
 try{const t=token(env);await identity(t);const res=await request(t,"/contents/README.md?ref="+BRANCH);if(!res.ok)throw new InputError("仓库内容读取失败 (HTTP "+res.status+")");await res.body?.cancel();return {state:"ready",repository:REPO,note:"私有身份和读取已核验；写权限须实际上传验证"};}
 catch(e){return {state:"failed",repository:REPO,note:e instanceof InputError?e.message:"连接或响应异常"};}
}
export async function checkIndexContent(env:Env){
 const t=token(env),snapshot=await indexSnapshot(env.DB!);await identity(t);
 const current=await read(t,"snapshots/"+snapshot.contentSha256+".json",snapshot.contentSha256);
 return {state:current?"current":"changed",contentSha256:snapshot.contentSha256,createdAt:current?.createdAt||"",url:current?.url||null};
}
export async function syncIndex(env:Env,input:unknown){
 if(!input||typeof input!=="object"||Array.isArray(input))throw new InputError("请先预览快照");
 const x=input as Record<string,unknown>;
 if(Object.keys(x).length!==4||x.confirm!==REPO||typeof x.contentSha256!=="string"||!SHA.test(x.contentSha256)||typeof x.sha256!=="string"||!SHA.test(x.sha256)||typeof x.createdAt!=="string"||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(x.createdAt)||!Number.isFinite(Date.parse(x.createdAt))||Math.abs(Date.now()-Date.parse(x.createdAt))>15*60*1000)throw new InputError("请重新生成预览并确认，预览有效期15分钟");
 const t=token(env),snapshot=await indexSnapshot(env.DB!);
 if(snapshot.contentSha256!==x.contentSha256)throw new InputError("业务数据已变化，请重新预览");
 // No arbitrary client data is uploaded. Reconstruct the preview from current trusted D1 rows.
 const backup=snapshot.backup;backup.payload.createdAt=x.createdAt;backup.sha256=await checksum(backup.payload);
 if(backup.sha256!==x.sha256)throw new InputError("预览校验值不一致，请重新生成");
 await verifyIndexBackup(backup);
 const digest=x.contentSha256,path="snapshots/"+digest+".json";
 await identity(t);
 const existing=await read(t,path,digest);
 if(existing){const {backup:_backup,...meta}=existing;return {state:"unchanged",...meta,commitSha:null};}
 const content=encode(JSON.stringify(backup));
 await identity(t);
 let commitSha:string|null=null,attempted=false;
 try{
  attempted=true;
  const res=await request(t,"/contents/"+path,"PUT",{message:"Archive RepoVault snapshot "+digest.slice(0,12),content,branch:BRANCH});
  // No existing-file SHA is supplied: a concurrent create can never overwrite.
  if(res.status===201){const data=await bounded(res);if(GIT_SHA.test(data.commit?.sha||""))commitSha=data.commit.sha;}
  else if(![409,422,500,502,503,504].includes(res.status))throw new InputError("GitHub 拒绝写入 (HTTP "+res.status+")，请核对专用令牌及分支规则");
 }catch(e){if(e instanceof InputError)throw e;if(!attempted)throw e;}
 // For conflicts and uncertain responses only reconcile the same immutable path; never resend here.
 try{
  await identity(t);
  const saved=await read(t,path,digest);
  if(saved){if(commitSha&&saved.sha256!==backup.sha256)throw new InputError("提交与回读不一致，请人工核对");
   const {backup:_backup,...meta}=saved;return {state:commitSha?"saved":"reconciled",...meta,commitSha};}
 }catch(e){if(e instanceof InputError)throw e;}
 throw new InputError("远端写入结果待核对：请保留本次预览，稍后再次确认同一内容；不会覆盖已有文件");
}

function digestValue(value:unknown):string{
 if(typeof value!=="string"||!SHA.test(value))throw new InputError("无效快照摘要");
 return value;
}
async function getSnapshot(t:string,digest:string){
 const item=await read(t,"snapshots/"+digest+".json",digest);
 if(!item)throw new InputError("远端快照不存在或不可访问");
 return item;
}
export async function indexHistory(env:Env,page:number){
 if(!Number.isSafeInteger(page)||page<1||page>100)throw new InputError("无效历史页码");
 const t=token(env);await identity(t);
 const res=await request(t,"/commits?sha="+BRANCH+"&path=snapshots&per_page=6&page="+page);
 if(!res.ok)throw new InputError("历史读取失败 (HTTP "+res.status+")");
 const next=/<[^>]+>;\s*rel="next"/.test(res.headers.get("Link")||"");
 const rows=await bounded(res,300000);
 if(!Array.isArray(rows)||rows.length>6)throw new InputError("历史格式异常");
 const entries: {commitSha:string;committedAt:string;digest:string;change:string;url:string}[]=[];
 for(const row of rows){
  if(!GIT_SHA.test(row?.sha||"")||typeof row.commit?.committer?.date!=="string"||!Number.isFinite(Date.parse(row.commit.committer.date)))throw new InputError("历史提交格式异常");
  const detail=await request(t,"/commits/"+row.sha+"?per_page=100");
  if(!detail.ok||/<[^>]+>;\s*rel="next"/.test(detail.headers.get("Link")||""))throw new InputError("提交文件列表读取不完整，停止分页");
  const body=await bounded(detail,1600000);
  if(body.sha!==row.sha||!Array.isArray(body.files)||body.files.length>100)throw new InputError("提交文件列表异常");
  for(const file of body.files){
   const match=typeof file.filename==="string"&&/^snapshots\/([a-f0-9]{64})\.json$/.exec(file.filename);
   if(!match)continue;
   if(!["added","modified","removed","renamed","copied","changed","unchanged"].includes(file.status))throw new InputError("历史文件状态异常");
   entries.push({commitSha:row.sha,committedAt:row.commit.committer.date,digest:match[1],change:file.status,url:WEB+"/commit/"+row.sha});
  }
 }
 return {entries,nextPage:next&&page<100?page+1:null,limitReached:next&&page===100,notice:"提交历史不是完整性证明；打开快照时核验当前远端文件。已删除或修改记录不会被视为有效备份。"};
}
export async function indexDetail(env:Env,digest:unknown){
 const d=digestValue(digest),t=token(env);await identity(t);
 const item=await getSnapshot(t,d);
 const preview=await previewRestore(env.DB!,item.backup);
 return {...item,preview};
}
export async function indexCompare(env:Env,base:unknown,other:unknown){
 const a=digestValue(base),t=token(env);await identity(t);
 const left=await getSnapshot(t,a);
 const right=other==="current"?(await indexSnapshot(env.DB!)).backup:(await getSnapshot(t,digestValue(other))).backup;
 const fields=["mode","category","tags","notes","status"];
 const map=(backup:any)=>new Map<string,Record<string,unknown>>(backup.payload.tables.resources.map((x:any)=>[x.upstream_url,x]));
 const old=map(left.backup),now=map(right);
 const added=[...now.keys()].filter(k=>!old.has(k)).sort(),missing=[...old.keys()].filter(k=>!now.has(k)).sort();
 const changed=[...now.keys()].filter(k=>old.has(k)).sort().map(url=>({url,fields:fields.filter(k=>old.get(url)![k]!==now.get(url)![k])})).filter(x=>x.fields.length);
 const preferences=(b:any)=>new Map<string,string>((b.payload.tables.library_preferences||[]).map((p:any)=>[JSON.stringify([p.kind,p.name]),p.value]));
 const pa=preferences(left.backup),pb=preferences(right),preferenceChanges=[...new Set([...pa.keys(),...pb.keys()])].filter(k=>pa.get(k)!==pb.get(k)).sort();
 return {base:a,other,counts:{added:added.length,missing:missing.length,changed:changed.length,preferencesChanged:preferenceChanges.length},preferencesChanged:preferenceChanges.slice(0,50).map(k=>({key:JSON.parse(k),before:pa.get(k)??null,after:pb.get(k)??null})),added:added.slice(0,50),missing:missing.slice(0,50),changed:changed.slice(0,50),truncated:Math.max(added.length,missing.length,changed.length,preferenceChanges.length)>50};
}
export async function indexRestore(env:Env,input:unknown){
 if(!input||typeof input!=="object"||Array.isArray(input))throw new InputError("请先预检快照");
 const x=input as Record<string,unknown>;
 if(Object.keys(x).some(k=>!["confirm","digest","planSha256"].includes(k))||typeof x.confirm!=="string"||!SHA.test(x.confirm)
  ||(x.planSha256!==undefined&&(typeof x.planSha256!=="string"||!SHA.test(x.planSha256))))throw new InputError("请确认原始快照校验值");
 const t=token(env);await identity(t);
 const item=await getSnapshot(t,digestValue(x.digest));
 if(item.sha256!==x.confirm)throw new InputError("快照校验值已变化，请重新预检");
 return restoreBackup(env.DB!,{backup:item.backup,confirm:x.confirm,planSha256:x.planSha256});
}

export async function saveInventory(env:Env&{GITHUB_READ_TOKEN?:string;GITHUB_MIRROR_ADMIN_TOKEN?:string},input:unknown){
 if(!input||typeof input!=="object"||Array.isArray(input))throw new InputError("请先生成归档清单");
 const x=input as Record<string,unknown>;
 if(Object.keys(x).length!==4||x.confirm!==REPO||typeof x.resourceId!=="number"||typeof x.page!=="number"||typeof x.contentSha256!=="string"||!SHA.test(x.contentSha256))throw new InputError("无效清单确认");
 const t=token(env),record=await inventoryPage(env,x.resourceId,x.page);
 if(record.contentSha256!==x.contentSha256)throw new InputError("远端清单已变化，请重新核验");
 if(!record.counts.verified&&record.body.code.state!=="default_ref_verified")throw new InputError("没有通过核验的备份证据");
 const path="catalogs/"+record.contentSha256+".json",raw=JSON.stringify(record);
 if(new TextEncoder().encode(raw).length>1048576)throw new InputError("清单超过1 MiB");
 async function existing(){
  const res=await request(t,"/contents/"+path+"?ref="+BRANCH);
  if(res.status===404)return false;
  if(!res.ok)throw new InputError("读取索引清单失败 (HTTP "+res.status+")");
  const v=await bounded(res);
  if(v.type!=="file"||v.path!==path||v.encoding!=="base64"||typeof v.content!=="string")throw new InputError("已有清单格式异常");
  const saved=JSON.parse(decode(v.content));
  if(saved.contentSha256!==record.contentSha256||await checksum(saved.body)!==record.contentSha256)throw new InputError("已有清单摘要异常，拒绝覆盖");
  return true;
 }
 await identity(t);
 const url=WEB+"/blob/"+BRANCH+"/"+path;
 if(await existing())return {state:"unchanged",url};
 await identity(t);
 let created=false;
 try{const res=await request(t,"/contents/"+path,"PUT",{message:"Archive verified inventory "+record.contentSha256.slice(0,12),content:encode(raw),branch:BRANCH});
 if(res.status===201)created=true;
 else if(![409,422,500,502,503,504].includes(res.status))throw new InputError("GitHub 拒绝清单写入 (HTTP "+res.status+")");
 }catch(e){if(e instanceof InputError)throw e;}
 await identity(t);
 if(await existing())return {state:created?"saved":"reconciled",url};
 throw new InputError("清单写入结果未知，请核对后重新确认");
}

const CATALOG_PATH="progress/README.md",DESCRIPTIONS_PATH="progress/catalog-descriptions.json";
async function readCatalogFile(t:string,path:string){
 const res=await request(t,"/contents/"+path+"?ref="+BRANCH);
 if(!res.ok)throw new InputError("读取项目索引失败 (HTTP "+res.status+")");
 const x=await bounded(res);
 if(x.type!=="file"||x.path!==path||x.encoding!=="base64"||typeof x.content!=="string"||!GIT_SHA.test(x.sha||"")||!Number.isSafeInteger(x.size)||x.size<1||x.size>1048576)throw new InputError("项目索引文件格式异常");
 const raw=decode(x.content);
 if(new TextEncoder().encode(raw).length!==x.size)throw new InputError("项目索引文件大小不符");
 return {raw,sha:x.sha};
}
export async function monthlyCatalog(env:Env&{MONTHLY_CATALOG_ENABLED?:string},date=new Date()){
 if(env.MONTHLY_CATALOG_ENABLED!=="true"||!env.DB||!monthWindow(date))return {state:"disabled-or-not-due"};
 const month=date.toISOString().slice(0,7),t=token(env);
 await identity(t);
 const old=await readCatalogFile(t,CATALOG_PATH);
 if(managedCatalog(old.raw,month)===null)return {state:"current",month};
 const descriptionFile=await readCatalogFile(t,DESCRIPTIONS_PATH);
 const curated=descriptions(descriptionFile.raw);
 const rows=await catalogRows(env.DB);
 const body=await renderCatalog(rows,curated,month);
 const updated=managedCatalog(old.raw,month,body);
 if(updated===null||updated===old.raw)return {state:"current",month};
 if(new TextEncoder().encode(updated).length>1048576)throw new InputError("项目索引超过1 MiB，保留旧目录");
 await identity(t);
 if((await readCatalogFile(t,DESCRIPTIONS_PATH)).sha!==descriptionFile.sha)throw new InputError("人工说明已变化，保留旧目录");
 let accepted=false;
 try{
  const response=await request(t,"/contents/"+CATALOG_PATH,"PUT",{message:"Refresh monthly repository catalog "+month,content:encode(updated),sha:old.sha,branch:BRANCH});
  accepted=response.ok;
  await response.body?.cancel();
 }catch{/* Read back once; never blindly retry a write with uncertain result. */}
 const saved=await readCatalogFile(t,CATALOG_PATH);
 if(saved.raw===updated)return {state:accepted?"saved":"reconciled",month};
 throw new InputError("项目索引写入未确认或发生并发编辑，保留现有目录，后续窗口再核对");
}

type CatalogEnv=Env&{MONTHLY_CATALOG_ENABLED?:string};
const catalogURL=WEB+"/blob/"+BRANCH+"/"+CATALOG_PATH;
const currentMonth=(d:Date)=>d.toISOString().slice(0,7);
function managedPart(raw:string){
 return raw.slice(raw.indexOf(START)+START.length,raw.indexOf(END)).trim();
}
async function catalogPlan(env:CatalogEnv,date=new Date()){
 if(!env.DB)throw new InputError("数据库不可用");
 const t=token(env);await identity(t);
 const old=await readCatalogFile(t,CATALOG_PATH),curated=await readCatalogFile(t,DESCRIPTIONS_PATH),month=currentMonth(date);
 // Validate marker layout even if the stored month is newer.
 const replaceable=managedCatalog(old.raw,month,undefined,true)!==null;
 const rows=await catalogRows(env.DB),desc=descriptions(curated.raw),entries=await catalogEntries(rows,desc);
 const body=await renderCatalog(rows,desc,month);
 const next=replaceable?managedCatalog(old.raw,month,body,true):null;
 if(next&&new TextEncoder().encode(next).length>1048576)throw new InputError("项目索引超过1 MiB，保留旧目录");
 const before=managedPart(old.raw),after=next?managedPart(next):before;
 const changed=next!==null&&before!==after;
 const priorLines=new Set(before.split("\n")),nextLines=new Set(after.split("\n"));
 const added=[...nextLines].filter(l=>!priorLines.has(l)),removed=[...priorLines].filter(l=>!nextLines.has(l));
 const confirm=await checksum({month,old:old.sha,curated:curated.sha,next:next??old.raw,entries});
 const previousMonth=before.match(/<!-- repovault:month:(\d{4}-\d{2}) -->/)?.[1]??null;
 return {t,old,curated,next,entries,confirm,changed,month,previousMonth,replaceable,added,removed,body};
}
export async function catalogPreview(env:CatalogEnv,date=new Date()){
 const p=await catalogPlan(env,date);
 return {rows:p.entries,month:p.month,previousMonth:p.previousMonth,scheduled:env.MONTHLY_CATALOG_ENABLED==="true",url:catalogURL,confirm:p.confirm,changed:p.changed,replaceable:p.replaceable,diff:{added:p.added.length,removed:p.removed.length,addedLines:p.added.slice(0,30).map(l=>l.slice(0,500)),removedLines:p.removed.slice(0,30).map(l=>l.slice(0,500))}};
}
export async function catalogDownload(env:CatalogEnv,q:URLSearchParams){
 const p=await catalogPlan(env);
 if(q.get("confirm")!==p.confirm)throw new InputError("资源或目录已变化，请重新生成预览");
 const category=q.get("category")||"",tag=q.get("tag")||"",format=q.get("format")||"";
 if(category.length>60||tag.length>60||!["md","json","csv"].includes(format))throw new InputError("筛选或导出格式无效");
 return exportCatalog(p.entries.filter(r=>(!category||r.category===category)&&(!tag||r.tags.includes(tag))),format);
}
export async function catalogHistory(env:CatalogEnv,page:number){
 if(!Number.isInteger(page)||page<1||page>100)throw new InputError("历史页码无效");
 const t=token(env);await identity(t);
 const r=await request(t,"/commits?sha="+BRANCH+"&path="+encodeURIComponent(CATALOG_PATH)+"&per_page=6&page="+page);
 if(!r.ok)throw new InputError("目录历史读取失败 (HTTP "+r.status+")");
 const rows=await bounded(r);
 if(!Array.isArray(rows)||rows.length>6)throw new InputError("目录历史格式异常");
 const entries=rows.map((x:any)=>{
  if(!GIT_SHA.test(x.sha||"")||typeof x.commit?.committer?.date!=="string"||!Number.isFinite(Date.parse(x.commit.committer.date)))throw new InputError("目录历史记录异常");
  return {sha:x.sha,date:x.commit.committer.date,url:WEB+"/commit/"+x.sha};
 });
 return {entries,nextPage:entries.length===6&&page<100?page+1:null};
}
export async function catalogApply(env:CatalogEnv,input:unknown,date=new Date()){
 if(!input||typeof input!=="object"||Array.isArray(input))throw new InputError("请先预览目录");
 const x=input as Record<string,unknown>;
 if(Object.keys(x).length!==1||typeof x.confirm!=="string"||!SHA.test(x.confirm))throw new InputError("请确认本次目录预览");
 const p=await catalogPlan(env,date);
 if(p.confirm!==x.confirm)throw new InputError("资源、月份或远端说明已变化，请重新预览");
 if(!p.replaceable)throw new InputError("远端目录月份更新，拒绝回退");
 if(!p.changed||!p.next)return {state:"unchanged",url:catalogURL,month:p.month};
 await identity(p.t);
 if((await readCatalogFile(p.t,DESCRIPTIONS_PATH)).sha!==p.curated.sha)throw new InputError("人工说明已变化，请重新预览");
 let accepted=false;
 try{
  const res=await request(p.t,"/contents/"+CATALOG_PATH,"PUT",{message:"Refresh repository catalog "+p.month,content:encode(p.next),sha:p.old.sha,branch:BRANCH});
  accepted=res.ok;await res.body?.cancel();
 }catch{/* An uncertain write is reconciled below; never resend automatically. */}
 const saved=await readCatalogFile(p.t,CATALOG_PATH);
 if(saved.raw===p.next)return {state:accepted?"saved":"reconciled",url:catalogURL,month:p.month};
 throw new InputError("目录写入未确认或发生并发编辑，请检查历史后重新预览");
}
