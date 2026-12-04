import { Database, InputError } from "./resources";
import { targetFor } from "./jobs";
const API="https://api.github.com";
type Visibility = "private"|"public";
type Target = {source:string;target:string;description:string;url:string;visibility?:Visibility};
function visibilityOf(repo:Repo,t:Target):Visibility|undefined{
 const marker="RepoVault source: "+t.source;
 if(repo.private===true&&repo.description===marker)return "private";
 if(repo.private===false&&repo.description===marker+"; visibility: public")return "public";
}
function withVisibility(t:Target,visibility:Visibility):Target{
 return {...t,visibility,description:"RepoVault source: "+t.source+(visibility==="public"?"; visibility: public":"")};
}
type Repo = {full_name?:string;private?:boolean;fork?:boolean;archived?:boolean;disabled?:boolean;description?:string;id?:number};
export class TargetError extends Error {}
async function context(db:Database,id:number):Promise<Target>{
  if(!Number.isSafeInteger(id)||id<1)throw new InputError("Invalid resource ID");
  const q=await db.prepare("SELECT upstream_url FROM resources WHERE id=? AND mode='mirror' AND status='registered'").bind(id).all<{upstream_url:string}>();
  if(!q.success)throw Error("Database read failed");
  const source=q.results[0]?.upstream_url.replace(/^https:\/\/github\.com\//,"");
  if(!source||! /^[a-z0-9][a-z0-9-]{0,38}\/[a-z0-9_.-]{1,100}$/.test(source)||[".",".."].includes(source.split("/")[1]))throw new InputError("需要有效且未暂停的镜像登记");
  const target=await targetFor(source);
  if(source==="opensource-vault/"+target)throw new InputError("Source equals target");
  return {source,target,description:"RepoVault source: "+source,url:"https://github.com/OpenSource-Vault/"+target};
}
async function request(token:string,path:string,method="GET",body?:unknown){
  token=token.trim();
  if(!/^[A-Za-z0-9_-]{20,1024}$/.test(token))throw new InputError("镜像管理令牌格式错误");
  try{return await fetch(API+path,{method,headers:{Authorization:"Bearer "+token,Accept:"application/vnd.github+json","User-Agent":"RepoVault","X-GitHub-Api-Version":"2022-11-28","Content-Type":"application/json"},redirect:"manual",signal:AbortSignal.timeout(15000),...(body===undefined?{}:{body:JSON.stringify(body)})});}
  catch{throw new TargetError("GitHub 请求异常；请先检查目标状态，不要重复创建");}
}
function identity(repo:Repo,t:Target){
  return Number.isSafeInteger(repo.id)&&repo.full_name?.toLowerCase()===("OpenSource-Vault/"+t.target).toLowerCase()&&repo.fork===false&&repo.archived===false&&repo.disabled===false&&visibilityOf(repo,t)!==undefined&&(!t.visibility||visibilityOf(repo,t)===t.visibility);
}
async function inspect(token:string,t:Target){
  const path="/repos/OpenSource-Vault/"+t.target;
  const res=await request(token,path);
  if(res.status===404)return {...t,state:"missing_or_inaccessible"};
  if(!res.ok)throw new TargetError("目标查询失败 (HTTP "+res.status+")");
  const repo=await res.json() as Repo;
  if(!identity(repo,t))return {...t,state:"identity_conflict"};
  const actions=await request(token,path+"/actions/permissions");
  if(!actions.ok)throw new TargetError("无法核对目标 Actions (HTTP "+actions.status+")");
  const result=await actions.json() as {enabled?:boolean};
  if(typeof result.enabled!=="boolean")throw new TargetError("Actions 响应异常");
  return {...withVisibility(t,visibilityOf(repo,t)!),state:result.enabled?"actions_enabled":"ready"};
}
export async function inspectTarget(db:Database,token:string|undefined,id:number,expected?:Visibility){
  const base=await context(db,id),t=expected?withVisibility(base,expected):base;
  if(!token)return {...t,state:"not_configured"};
  return inspect(token,t);
}
export async function prepareTarget(db:Database,token:string,id:number,input:unknown){
  const base=await context(db,id);
  if(!input||typeof input!=="object"||(input as {confirm?:unknown}).confirm!==base.target)throw new InputError("请输入完整目标名称确认");
  const x=input as Record<string,unknown>,visibility=x.visibility??"private";
  if(visibility!=="private"&&visibility!=="public")throw new InputError("无效仓库可见性");
  if(visibility==="public"&&x.publicConsent!==true)throw new InputError("公开仓库须明确确认公开再分发授权");
  const t=withVisibility(base,visibility);
  const validated=await db.prepare("SELECT id FROM mirror_jobs WHERE resource_id=? AND source=? AND target=? AND publish=0 AND state='completed' AND conclusion='success' LIMIT 1").bind(id,t.source,t.target).all<{id:string}>();
  if(!validated.success||!validated.results.length)throw new InputError("请先完成镜像验证");
  let state=await inspect(token,t);
  if(state.state==="ready")return state;
  if(state.state==="identity_conflict")throw new InputError("目标身份冲突或可见性不一致，拒绝修改现有仓库");
  const path="/repos/OpenSource-Vault/"+t.target;
  if(state.state==="missing_or_inaccessible"){
    const res=await request(token,"/orgs/OpenSource-Vault/repos","POST",{name:t.target,description:t.description,private:visibility==="private",auto_init:false,has_issues:false,has_projects:false,has_wiki:false});
    if(res.status!==201)throw new TargetError("创建未确认 (HTTP "+res.status+")；请先重新检查目标，禁止盲目重试");
    if(!identity(await res.json() as Repo,t))throw new TargetError("新仓库身份未通过验证，停止后续操作");
    state=await inspect(token,t);
  }
  if(state.state==="ready")return state;
  if(state.state!=="actions_enabled")throw new TargetError("目标未通过身份检查，停止操作");
  const disabled=await request(token,path+"/actions/permissions","PUT",{enabled:false});
  if(!disabled.ok)throw new TargetError("目标已存在，但关闭 Actions 失败 (HTTP "+disabled.status+")；禁止推送");
  const final=await inspect(token,t);
  if(final.state!=="ready")throw new TargetError("目标 Actions 未确认关闭，禁止推送");
  return final;
}
