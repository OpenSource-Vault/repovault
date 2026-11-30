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
export function verifyManifest(source:string,target:string,row:any,assets:any[],data:any){
 if(!positive(row.id)||row.draft!==false||!TAG.test(row.tag_name)||data?.version!==1||data.source!==source||!Array.isArray(data.files)||data.files.length>99||!Array.isArray(data.releases))throw new EvidenceError("归档来源或格式异常");
 const names=new Map<string,any>();
 for(const a of assets){if(typeof a?.name!=="string"||names.has(a.name))throw new EvidenceError("附件名重复或无效");names.set(a.name,a);}
 const releases=new Map<number,string>();
 for(const r of data.releases){if(!positive(r?.id)||releases.has(r.id))throw new EvidenceError("原始发行 ID 异常");releases.set(r.id,typeof r.tag_name==="string"?r.tag_name.slice(0,200):String(r.id));}
 const verified:any[]=[];
 for(const item of data.files){
  const m=typeof item?.path==="string"&&/^assets\/([1-9][0-9]*)\/([1-9][0-9]*)$/.exec(item.path);
  if(!m)throw new EvidenceError("清单路径异常");
  const rid=Number(m[1]),aid=Number(m[2]),name="asset-"+rid+"-"+aid+".bin",remote=names.get(name);
  if(!positive(rid)||!positive(aid)||!releases.has(rid)||!Number.isSafeInteger(item.size)||item.size<0||item.size>536870912||!SHA.test(item.sha256||"")||item.asset?.id!==aid||item.asset?.size!==item.size||!positive(remote?.id)||remote.state!=="uploaded"||remote.size!==item.size||remote.digest!=="sha256:"+item.sha256)throw new EvidenceError("附件身份、大小或摘要不一致");
  names.delete(name);
  verified.push({release_id:rid,release_tag:releases.get(rid),asset_id:aid,name:typeof item.asset?.name==="string"?item.asset.name.slice(0,255):typeof item.name==="string"?item.name.slice(0,255):name,size:item.size,sha256:item.sha256,archive_release_id:row.id,archive_tag:row.tag_name,archive_asset_id:remote.id,url:"https://github.com/OpenSource-Vault/"+target+"/releases/tag/"+row.tag_name});
 }
 if(names.size!==1||!names.has("manifest.json"))throw new EvidenceError("存在额外或缺失附件");
 const batch=data.scope?.kind==="release_batch_index";
 return {kind:batch?"batch_index":"snapshot",releases:[...releases].map(([id,tag])=>({id,tag})),assets:verified};
}
export async function inventoryProjects(db:Database,offset:number){return archiveProjects(db,offset);}
export async function inventoryPage(env:Env,id:number,page:number){
 if(!positive(id)||!positive(page)||page>100)throw new InputError("无效项目或页码");
 const token=env.GITHUB_READ_TOKEN?.trim();
 if(!token||! /^[A-Za-z0-9_-]{20,1024}$/.test(token))throw new InputError("需要现有 GitHub 读取令牌");
 const t=await inspectTarget(env.DB!,env.GITHUB_MIRROR_ADMIN_TOKEN,id);
 if(t.state!=="ready")throw new InputError("私有镜像身份未通过核验");
 const base="https://api.github.com/repos/OpenSource-Vault/"+t.target;
 const repo=await json(await get(base,"",token),65536);
 if(!positive(repo.id)||repo.full_name?.toLowerCase()!==("OpenSource-Vault/"+t.target).toLowerCase()||repo.private!==true||repo.fork!==false||repo.archived!==false||repo.disabled!==false||repo.description!=="RepoVault source: "+t.source)throw new InputError("读取令牌下的镜像身份不一致");
 const code={state:"unknown",defaultBranch:typeof repo.default_branch==="string"?repo.default_branch:"",sha:""};
 try{if(!code.defaultBranch||code.defaultBranch.length>255)throw new EvidenceError("默认分支异常");const x=await json(await get(base,"/commits/"+encodeURIComponent(code.defaultBranch),token),MAX);if(!/^[0-9a-f]{40}$/.test(x.sha||""))throw new EvidenceError("提交摘要异常");code.sha=x.sha;code.state="default_ref_verified";}catch{}
 const res=await get(base,"/releases?per_page=5&page="+page,token),hasNext=next(res),rows=await json(res);
 if(!Array.isArray(rows)||rows.length>5)throw new InputError("归档列表格式异常");
 const records:any[]=[];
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
  }catch(e){info.reason=e instanceof EvidenceError?e.message:"清单或网络核验异常";}
  records.push(info);
 }
 const body={format:"repovault-inventory",schemaVersion:1,source:t.source,target:t.target,repositoryId:repo.id,page,scope:"remote_page_metadata",code,records,nextPage:hasNext&&page<100?page+1:null,limitReached:hasNext&&page===100};
 const digest=await checksum(body);
 return {body,contentSha256:digest,checkedAt:new Date().toISOString(),counts:{verified:records.filter(r=>r.state==="metadata_verified").length,unknown:records.filter(r=>r.state==="unknown").length,drafts:records.filter(r=>r.state==="draft").length,assets:records.reduce((n,r)=>n+r.assets.length,0),bytes:records.reduce((n,r)=>n+r.assets.reduce((s:number,a:any)=>s+a.size,0),0)}};
}
