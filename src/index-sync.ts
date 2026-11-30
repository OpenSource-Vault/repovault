import {Database,InputError} from "./resources";
import {checksum,indexSnapshot,verifyIndexBackup} from "./backup";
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
 const v=await verifyIndexBackup(JSON.parse(raw));
 if(v.contentSha256!==digest)throw new InputError("已有快照内容摘要不符，拒绝覆盖");
 return {...v,blobSha:x.sha,url:WEB+"/blob/"+BRANCH+"/"+path};
}
export async function indexConnection(env:Env){
 if(!env.GITHUB_INDEX_TOKEN)return {state:"missing",repository:REPO};
 try{const t=token(env);await identity(t);const res=await request(t,"/contents/README.md?ref="+BRANCH);if(!res.ok)throw new InputError("仓库内容读取失败 (HTTP "+res.status+")");await res.body?.cancel();return {state:"ready",repository:REPO,note:"私有身份和读取已核验；写权限须实际上传验证"};}
 catch(e){return {state:"failed",repository:REPO,note:e instanceof InputError?e.message:"连接或响应异常"};}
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
 if(existing)return {state:"unchanged",...existing,commitSha:null};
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
   return {state:commitSha?"saved":"reconciled",...saved,commitSha};}
 }catch(e){if(e instanceof InputError)throw e;}
 throw new InputError("远端写入结果待核对：请保留本次预览，稍后再次确认同一内容；不会覆盖已有文件");
}
