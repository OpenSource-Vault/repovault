import {refs,compareRefs} from "./monitor";
import {Database,InputError} from "./resources";
import {checksum} from "./backup";
import {inspectTarget} from "./targets";
import {archiveProjects} from "./archives";
const TAG=/^repovault-archive-[1-9][0-9]*-[1-9][0-9]*(?:-r[1-9][0-9]*(?:-a[1-9][0-9]*)?)?$/;
const SHA=/^[0-9a-f]{64}$/, MAX=1048576;
type Env={DB?:Database;GITHUB_READ_TOKEN?:string;GITHUB_MIRROR_ADMIN_TOKEN?:string;GITHUB_INDEX_TOKEN?:string};
const positive=(x:any)=>Number.isSafeInteger(x)&&x>0;
class EvidenceError extends Error{}
async function bytes(res:Response,limit:number){
 const reader=res.body?.getReader();if(!reader)throw new EvidenceError("空响应");
 const chunks:Uint8Array[]=[];let total=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>limit){await reader.cancel();throw new EvidenceError("响应超过读取上限");}chunks.push(value);}}
 finally{reader.releaseLock();}
 const result=new Uint8Array(total);let offset=0;for(const chunk of chunks){result.set(chunk,offset);offset+=chunk.length;}return result;
}
async function hash(raw:Uint8Array){return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new Uint8Array(raw).buffer)),x=>x.toString(16).padStart(2,"0")).join("");}
function headers(token:string,accept="application/vnd.github+json"){return {Authorization:"Bearer "+token,Accept:accept,"User-Agent":"RepoVault","X-GitHub-Api-Version":"2022-11-28"};}
async function get(base:string,path:string,token:string){
 const r=await fetch(base+path,{headers:headers(token),redirect:"manual",signal:AbortSignal.timeout(12000)});
 if(!r.ok)throw new EvidenceError("GitHub HTTP "+r.status);
 return r;
}
async function json(r:Response,max=MAX){return JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(await bytes(r,max)));}
function next(r:Response){return /<[^>]+>;\s*rel="next"/.test(r.headers.get("Link")||"");}
async function manifest(base:string,meta:any,token:string){
 if(!positive(meta?.id)||meta.state!=="uploaded"||!positive(meta.size)||meta.size>MAX||!/^sha256:[0-9a-f]{64}$/.test(meta.digest||""))throw new EvidenceError("清单缺少摘要或超过1 MiB");
 let r=await fetch(base+"/releases/assets/"+meta.id,{headers:headers(token,"application/octet-stream"),redirect:"manual",signal:AbortSignal.timeout(12000)});
 if([301,302,303,307,308].includes(r.status)){
  const url=new URL(r.headers.get("Location")||"");
  if(url.protocol!=="https:"||url.username||url.password||(url.port&&url.port!=="443")||!["release-assets.githubusercontent.com","objects.githubusercontent.com"].includes(url.hostname))throw new EvidenceError("清单下载跳转未获信任");
  await r.body?.cancel();
  // The signed asset URL is used unchanged, without forwarding the GitHub credential.
  r=await fetch(url.href,{headers:{Accept:"application/octet-stream"},redirect:"manual",signal:AbortSignal.timeout(12000)});
 }
 if(!r.ok)throw new EvidenceError("清单下载 HTTP "+r.status);
 const raw=await bytes(r,MAX);
 if(raw.length!==meta.size||"sha256:"+await hash(raw)!==meta.digest)throw new EvidenceError("清单摘要不符");
 return JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(raw));
}
export function storedAssetName(item:any,rid:number,aid:number){
 const legacy="asset-"+rid+"-"+aid+".bin";
 if(item.archive_name===undefined)return legacy;
 const n=item.archive_name;
 if(typeof n!=="string"||n!==item.asset?.name||! /^[A-Za-z0-9][A-Za-z0-9._-]{0,179}$/.test(n)||n.endsWith(".")||/^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])$/i.test(n.split(".")[0])||n.toLowerCase()==="manifest.json"||/^asset-[1-9][0-9]*-[1-9][0-9]*\.bin$/i.test(n))throw new EvidenceError("归档原始文件名映射异常");
 return n;
}
export function verifyManifest(source:string,target:string,row:any,assets:any[],data:any){
 return inspectManifest(source,target,row,assets,data);
}
// A missing remote file is actionable only after validating the rest of the
// snapshot. Absent objects never become verified evidence.
function inspectManifest(source:string,target:string,row:any,assets:any[],data:any,absent?:Set<string>){
 if(!positive(row.id)||row.draft!==false||!TAG.test(row.tag_name)||data?.version!==1||data.source!==source||!Array.isArray(data.files)||data.files.length>99||!Array.isArray(data.releases))throw new EvidenceError("归档来源或格式异常");
 const names=new Map<string,any>(),remoteIds=new Set<number>();
 for(const a of assets){
  if(typeof a?.name!=="string"||names.has(a.name)||!positive(a.id)||remoteIds.has(a.id))throw new EvidenceError("附件名或远端 ID 重复或无效");
  names.set(a.name,a);remoteIds.add(a.id);
 }
 const scope=/-r([1-9][0-9]*)(?:-a([1-9][0-9]*))?$/.exec(row.tag_name);
 const releases=new Map<number,string>();
 for(const r of data.releases){if(!positive(r?.id)||releases.has(r.id))throw new EvidenceError("原始发行 ID 异常");releases.set(r.id,typeof r.tag_name==="string"?r.tag_name.slice(0,200):String(r.id));}
 const batch=data.scope?.kind==="release_batch_index";
 // Legacy metadata-only batch indexes can share the release tag format.
 if(!batch){
  const declared=data.scope;
  const release=declared?.release_id,asset=declared?.asset_id;
  if(declared!=null&&(typeof declared!=="object"||Array.isArray(declared)))throw new EvidenceError("清单发行范围异常");
  if((release!=null&&!positive(release))||(asset!=null&&(!positive(asset)||!positive(release))))throw new EvidenceError("清单发行范围无效");
  if(scope&&declared!=null&&(release!==Number(scope[1])||(asset??null)!==(scope[2]?Number(scope[2]):null)))throw new EvidenceError("清单与标签的发行范围不一致");
  if((scope||release!=null)&&(releases.size!==1||!releases.has(scope?Number(scope[1]):release)))throw new EvidenceError("清单发行范围与版本列表不一致");
  if((scope?.[2]||asset!=null)&&data.files.length!==1)throw new EvidenceError("单附件发行范围必须包含一个文件");
 }
 const verified:any[]=[],seenPaths=new Set<string>(),seenNames=new Set<string>();
 for(const item of data.files){
  const m=typeof item?.path==="string"&&/^assets\/([1-9][0-9]*)\/([1-9][0-9]*)$/.exec(item.path);
  if(!m)throw new EvidenceError("清单路径异常");
  const rid=Number(m[1]),aid=Number(m[2]),name=storedAssetName(item,rid,aid),remote=names.get(name);
  if(scope&&(m[1]!==scope[1]||(scope[2]&&m[2]!==scope[2])))throw new EvidenceError("附件与归档标签的发行范围不符");
  if(seenPaths.has(item.path)||seenNames.has(name.toLowerCase()))throw new EvidenceError("重复归档身份或文件名");
  seenPaths.add(item.path);seenNames.add(name.toLowerCase());
  if(!positive(rid)||!positive(aid)||!releases.has(rid)||!Number.isSafeInteger(item.size)||item.size<0||item.size>536870912||typeof item.sha256!=="string"||!SHA.test(item.sha256)||item.asset?.id!==aid||item.asset?.size!==item.size)throw new EvidenceError("附件身份、大小或摘要不一致");
  if(item.asset.digest!=null&&item.asset.digest!=="sha256:"+item.sha256)throw new EvidenceError("原始附件摘要与归档不一致");
  if(item.name!=null&&item.asset.name!=null&&item.name!==item.asset.name)throw new EvidenceError("原始附件文件名不一致");
  if(!batch&&data.scope?.asset_id!=null&&data.scope.asset_id!==aid)throw new EvidenceError("文件与所选附件的发行范围不符");
  if(!remote&&absent?.has(item.path))continue;
  if(!positive(remote?.id)||remote.state!=="uploaded"||remote.size!==item.size||remote.digest!=="sha256:"+item.sha256)throw new EvidenceError("附件身份、大小或摘要不一致");
  names.delete(name);
  verified.push({release_id:rid,release_tag:releases.get(rid),asset_id:aid,name:typeof item.asset?.name==="string"?item.asset.name.slice(0,255):typeof item.name==="string"?item.name.slice(0,255):name,size:item.size,sha256:item.sha256,archive_release_id:row.id,archive_tag:row.tag_name,archive_asset_id:remote.id,url:"https://github.com/OpenSource-Vault/"+target+"/releases/tag/"+row.tag_name});
 }
 if(names.size!==1||!names.has("manifest.json"))throw new EvidenceError("存在额外或缺失附件");
 if(batch&&data.files.length)throw new EvidenceError("批次索引不能包含附件");
 return {kind:batch?"batch_index":"snapshot",releases:[...releases].map(([id,tag])=>({id,tag})),assets:verified};
}
export function archivePresentation(data:any,tag:string,target:string){
 if(!TAG.test(tag)||! /^mirror-[a-z0-9_.-]+$/.test(target))throw new EvidenceError("归档地址异常");
 // Only called after verifyManifest. Presentation is deliberately excluded from Index v1 digest/schema.
 const releases=data.releases.slice(0,20).map((r:any)=>({id:r.id,tag:typeof r.tag_name==="string"?r.tag_name.slice(0,200):String(r.id),title:typeof r.name==="string"?r.name.slice(0,300):null,publishedAt:typeof r.published_at==="string"?r.published_at.slice(0,40):null,notes:typeof r.body==="string"?r.body.slice(0,4000):null,notesTruncated:typeof r.body==="string"&&r.body.length>4000}));
 const assets=data.files.map((item:any)=>{
  const [,r,a]=item.path.split("/"),name=storedAssetName(item,Number(r),Number(a));
  return {releaseId:Number(r),assetId:Number(a),storedName:name,url:"https://github.com/OpenSource-Vault/"+target+"/releases/download/"+encodeURIComponent(tag)+"/"+encodeURIComponent(name)};
 });
 return {releases,assets,truncated:data.releases.length>20};
}

export async function referenceCoverage(env:Env,id:number){
 if(!positive(id))throw new InputError("无效项目");
 const token=env.GITHUB_READ_TOKEN?.trim();
 if(!token||! /^[A-Za-z0-9_-]{20,1024}$/.test(token))throw new InputError("需要现有读取令牌");
 const t=await inspectTarget(env.DB!,env.GITHUB_MIRROR_ADMIN_TOKEN,id);
 if(t.state!=="ready")throw new InputError("镜像身份未确认");
 const base="https://api.github.com/repos/OpenSource-Vault/"+t.target;
 const repo=await json(await get(base,"",token),65536);
 if(!positive(repo.id)||repo.full_name?.toLowerCase()!==("OpenSource-Vault/"+t.target).toLowerCase()||repo.private!==(t.visibility!=="public")||repo.fork!==false||repo.archived!==false||repo.disabled!==false||repo.description!==("RepoVault source: "+t.source+(t.visibility==="public"?"; visibility: public":"")))throw new InputError("读取令牌下的镜像身份不一致");
 try{
  const [up,down]=await Promise.all([refs(t.source,undefined,token),refs("OpenSource-Vault/"+t.target,token)]);
  if(!up.size||!down.size)throw new EvidenceError("引用为空");
  const group=(prefix:string)=>{
   const a=new Map([...up].filter(([k])=>k.startsWith(prefix))),b=new Map([...down].filter(([k])=>k.startsWith(prefix))),d=compareRefs(a,b);
   return {total:a.size,matched:a.size-d.added-d.changed,missing:d.added,changed:d.changed,preserved:d.preserved};
  };
  const d=compareRefs(up,down);
  return {source:t.source,target:t.target,repositoryId:repo.id,state:d.added||d.changed?"different":"matched",branches:group("refs/heads/"),tags:group("refs/tags/"),checkedAt:new Date().toISOString()};
 }catch{return {source:t.source,target:t.target,repositoryId:repo.id,state:"unknown",branches:null,tags:null,checkedAt:new Date().toISOString()};}
}

export async function inventoryProjects(db:Database,offset:number){return archiveProjects(db,offset);}
export async function inventoryPage(env:Env,id:number,page:number,presentation=false){
 if(!positive(id)||!positive(page)||page>100)throw new InputError("无效项目或页码");
 const token=env.GITHUB_READ_TOKEN?.trim();
 if(!token||! /^[A-Za-z0-9_-]{20,1024}$/.test(token))throw new InputError("需要现有 GitHub 读取令牌");
 const t=await inspectTarget(env.DB!,env.GITHUB_MIRROR_ADMIN_TOKEN,id);
 if(t.state!=="ready")throw new InputError("镜像身份未通过核验");
 const base="https://api.github.com/repos/OpenSource-Vault/"+t.target;
 const repo=await json(await get(base,"",token),65536);
 if(!positive(repo.id)||repo.full_name?.toLowerCase()!==("OpenSource-Vault/"+t.target).toLowerCase()||repo.private!==(t.visibility!=="public")||repo.fork!==false||repo.archived!==false||repo.disabled!==false||repo.description!==("RepoVault source: "+t.source+(t.visibility==="public"?"; visibility: public":"")))throw new InputError("读取令牌下的镜像身份不一致");
 const code={state:"unknown",defaultBranch:typeof repo.default_branch==="string"?repo.default_branch:"",sha:""};
 try{if(!code.defaultBranch||code.defaultBranch.length>255)throw new EvidenceError("默认分支异常");const x=await json(await get(base,"/commits/"+encodeURIComponent(code.defaultBranch),token),MAX);if(!/^[0-9a-f]{40}$/.test(x.sha||""))throw new EvidenceError("提交摘要异常");code.sha=x.sha;code.state="default_ref_verified";}catch{}
 const res=await get(base,"/releases?per_page=5&page="+page,token),hasNext=next(res),rows=await json(res);
 if(!Array.isArray(rows)||rows.length>5)throw new InputError("归档列表格式异常");
 const records:any[]=[],display:Record<string,unknown>={};
 for(const row of rows){
  if(!positive(row?.id)||typeof row.tag_name!=="string"||!TAG.test(row.tag_name))continue;
  const info={id:row.id,tag:row.tag_name,state:"unknown",kind:"unknown",releases:[] as any[],assets:[] as any[],reason:""};
  if(row.draft!==false){info.state="draft";info.reason="草稿未发布";records.push(info);continue;}
  try{
   const ar=await get(base,"/releases/"+row.id+"/assets?per_page=100",token);
   if(next(ar))throw new EvidenceError("附件列表分页未完整");
   const assets=await json(ar);
   if(!Array.isArray(assets)||!assets.length||assets.length>100)throw new EvidenceError("附件列表异常");
   const meta=assets.find(a=>a.name==="manifest.json");
   const data=await manifest(base,meta,token);
   const v=verifyManifest(t.source,t.target,row,assets,data);
   Object.assign(info,v,{state:"metadata_verified"});
   if(presentation)display[String(row.id)]=archivePresentation(data,row.tag_name,t.target);
  }catch(e){info.reason=e instanceof EvidenceError?e.message:"清单或网络核验异常";}
  records.push(info);
 }
 const body={format:"repovault-inventory",schemaVersion:1,source:t.source,target:t.target,repositoryId:repo.id,page,scope:"remote_page_metadata",code,records,nextPage:hasNext&&page<100?page+1:null,limitReached:hasNext&&page===100};
 const digest=await checksum(body);
 return {body,contentSha256:digest,checkedAt:new Date().toISOString(),...(presentation?{display}:{}),counts:{verified:records.filter(r=>r.state==="metadata_verified").length,unknown:records.filter(r=>r.state==="unknown").length,drafts:records.filter(r=>r.state==="draft").length,assets:records.reduce((n,r)=>n+r.assets.length,0),bytes:records.reduce((n,r)=>n+r.assets.reduce((s:number,a:any)=>s+a.size,0),0)}};
}

type AuditResult={state:"verified"|"missing"|"review"|"not-recorded";note:string};
const BATCH_TAG=/^repovault-archive-[1-9][0-9]*-[1-9][0-9]*$/;
// Bound periodic checks to a small number of remote snapshots. A partial read is never evidence of absence.
export async function auditArchive(env:Env,resourceId:number,source:string,target:string,strategy:string):Promise<AuditResult>{
 const review=(note:string):AuditResult=>({state:"review",note});
 const missing=(note:string):AuditResult=>({state:"missing",note});
 try{
  const token=env.GITHUB_READ_TOKEN?.trim();
  if(!token||! /^[A-Za-z0-9_-]{20,1024}$/.test(token))return review("归档读取令牌不可用");
  const q=await env.DB!.prepare("SELECT archive_url,release_id,run_id FROM archive_jobs WHERE resource_id=? AND source=? AND target=? AND publish=1 AND state='completed' AND conclusion='success' AND archive_url IS NOT NULL AND asset_id IS NULL AND ((?='latest' AND release_id IS NOT NULL) OR (?='full' AND release_id IS NULL)) ORDER BY updated_at DESC,id DESC LIMIT 1").bind(resourceId,source,target,strategy,strategy).all<{archive_url:string;release_id:number|null;run_id:number|null}>();
  if(!q.success)return review("归档记录读取失败");
  if(!q.results.length)return {state:"not-recorded",note:"无对应成功归档记录；未作完整性判断"};
  const t=await inspectTarget(env.DB!,env.GITHUB_MIRROR_ADMIN_TOKEN,resourceId);
  if(t.state!=="ready"||t.source!==source||t.target!==target)return review("私有目标身份未确认");
  const base="https://api.github.com/repos/OpenSource-Vault/"+target,web="https://github.com/OpenSource-Vault/"+target+"/releases/tag/";
  const repo=await json(await get(base,"",token),65536);
  if(!positive(repo.id)||repo.full_name?.toLowerCase()!==("OpenSource-Vault/"+target).toLowerCase()||repo.private!==(t.visibility!=="public")||repo.fork!==false||repo.archived!==false||repo.disabled!==false||repo.description!==("RepoVault source: "+source+(t.visibility==="public"?"; visibility: public":"")))return review("读取令牌下的镜像身份不一致");
  const link=q.results[0].archive_url,tag=link.startsWith(web)?link.slice(web.length):"";
  const recorded=q.results[0];
  if(!BATCH_TAG.test(tag)||!positive(recorded.run_id)||!tag.startsWith("repovault-archive-"+recorded.run_id+"-"))return review("归档批次与记录的运行编号不符");
  async function readRelease(tag:string){
   const row=await json(await get(base,"/releases/tags/"+tag,token!),MAX);
   if(!positive(row.id)||row.tag_name!==tag||row.draft!==false)throw new EvidenceError("远端发行身份异常");
   const ar=await get(base,"/releases/"+row.id+"/assets?per_page=100",token!);
   if(next(ar))throw new EvidenceError("附件分页未完整");
   const assets=await json(ar);
   if(!Array.isArray(assets)||assets.length>100||assets.some(a=>typeof a?.name!=="string")||new Set(assets.map(a=>a.name)).size!==assets.length)throw new EvidenceError("附件列表异常");
   return {row,assets};
  }
  const batch=await readRelease(tag);
  const meta=batch.assets.find(a=>a.name==="manifest.json");
  if(!meta)return missing("已确认最近批次缺少 manifest.json");
  const data=await manifest(base,meta,token);
  const verified=verifyManifest(source,target,batch.row,batch.assets,data);
  if(verified.kind!=="batch_index"||!Array.isArray(data.batch_results)||data.batch_results.length!==verified.releases.length||data.scope?.selected_asset!=null)return review("批次范围未确认");
  if(strategy==="latest"&&(verified.releases.length!==1||!Array.isArray(data.scope?.selected_ids)||data.scope.selected_ids.length!==1||data.scope.selected_ids[0]!==verified.releases[0].id||recorded.release_id!==verified.releases[0].id))return review("最新发行批次范围未确认");
  if(strategy==="full"&&data.scope?.selected_ids!=null)return review("最近批次仅覆盖指定发行，需人工核对全部范围");
  const releaseIds=new Set(verified.releases.map(r=>r.id)),results=new Set<number>(),parts=new Map<string,{release_id:number;asset_id:number;size:number;sha256:string;archive_release_id?:number;archive_asset_id?:number}[]>(),seen=new Set<string>();
  for(const result of data.batch_results){
   if(!positive(result?.release_id)||!releaseIds.has(result.release_id)||results.has(result.release_id)||result.state!=="complete"||!Array.isArray(result.parts)||!result.parts.length)return review("批次未确认全部完成");
   results.add(result.release_id);
   for(const part of result.parts){
    if(!["published","reused"].includes(part?.state)||!Array.isArray(part.evidence)||typeof part.url!=="string"||!part.url.startsWith(web))return review("批次附件证据不完整");
    const partTag=part.url.slice(web.length);
    const scope=/-r([1-9][0-9]*)(?:-a([1-9][0-9]*))?$/.exec(partTag);
    if(!TAG.test(partTag)||!scope||scope[1]!==String(result.release_id)||(scope[2]&&scope[2]!==String(part.asset_id)))return review("附件归档链接与发行范围不符");
    const expected=parts.get(partTag)||[];
    let sum=0;
    for(const e of part.evidence){
     const key=e?.release_id+":"+e?.asset_id;
     if(e?.release_id!==result.release_id||!positive(e.asset_id)||!Number.isSafeInteger(e.size)||e.size<0||typeof e.sha256!=="string"||!SHA.test(e.sha256)||e.archive_tag!==partTag||e.url!==part.url||seen.has(key))return review("附件证据身份或摘要异常");
     if((e.archive_release_id!=null&&!positive(e.archive_release_id))||(e.archive_asset_id!=null&&!positive(e.archive_asset_id)))return review("远端附件编号异常");
     seen.add(key);sum+=e.size;expected.push({release_id:e.release_id,asset_id:e.asset_id,size:e.size,sha256:e.sha256,archive_release_id:e.archive_release_id,archive_asset_id:e.archive_asset_id});
    }
    if(!Number.isSafeInteger(part.bytes)||part.bytes<0||sum!==part.bytes||part.asset_id!=null&&(part.evidence.length!==1||part.evidence[0].asset_id!==part.asset_id))return review("附件证据范围异常");
    parts.set(partTag,expected);
   }
  }
  if(parts.size>8)return review("最近批次超过自动核验8个归档的上限；请使用发行清单分批核验");
  // An unreadable or contradictory later part takes priority over an
  // earlier missing copy. Check every linked snapshot before permitting repair.
  let gap="";
  for(const [partTag,expected] of parts){
   const snapshot=await readRelease(partTag);
   // A moved tag or a replaced attachment is not proof that a copy is absent.
   if(expected.some(e=>e.archive_release_id!=null&&e.archive_release_id!==snapshot.row.id))return review("批次引用的远端发行编号已变化");
   const names=new Set(snapshot.assets.map(a=>a.name));
   if(!names.has("manifest.json")){gap="已确认最近批次引用的归档缺少清单";continue;}
   const payload=await manifest(base,snapshot.assets.find(a=>a.name==="manifest.json"),token);
   const absent=new Set<string>();
   for(const e of expected){
    const entry=payload?.files?.find((f:any)=>f?.path==="assets/"+e.release_id+"/"+e.asset_id);
    if(payload.source!==source||payload.version!==1||!entry||entry.asset?.id!==e.asset_id||entry.size!==e.size||entry.sha256!==e.sha256)return review("批次与附件清单不一致");
    const name=storedAssetName(entry,e.release_id,e.asset_id);
    const remote=snapshot.assets.find(a=>a.name===name);
    if(!remote){
     if(e.archive_asset_id!=null&&snapshot.assets.some(a=>a.id===e.archive_asset_id))return review("远端附件名称已变化");
     absent.add(entry.path);
    }else if(e.archive_asset_id!=null&&remote.id!==e.archive_asset_id)return review("远端附件编号已变化");
   }
   const actual=inspectManifest(source,target,snapshot.row,snapshot.assets,payload,absent);
   if(absent.size){gap="已确认最近批次引用的归档缺少附件";continue;}
   if(actual.kind!=="snapshot"||expected.some(e=>!actual.assets.some(a=>a.release_id===e.release_id&&a.asset_id===e.asset_id&&a.size===e.size&&a.sha256===e.sha256)))return review("批次引用与归档摘要不一致");
  }
  if(gap)return missing(gap);
  return {state:"verified",note:"最近归档批次元数据核验通过（非附件逐字节恢复）"};
 }catch{return review("归档核验未确认；可能是网络、权限、已删除发行或摘要异常，保留旧备份并人工核对");}
}
