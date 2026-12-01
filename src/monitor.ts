import {publicGithub,githubFailure} from "./public-github";
import {Database,InputError} from "./resources";
import {targetFor,submitJob,refreshJob} from "./jobs";
import {inspectTarget} from "./targets";
type Mode="off"|"check"|"sync";
type Monitor={resource_id:number;mode:Mode;revision:number;checked_at:number;state:string;detail:string;last_attempt:string};
type Context={id:number;source:string;target:string};
type Job={id:string;state:string;conclusion:string|null;publish:number};
type Env={DB?:Database;GITHUB_READ_TOKEN?:string;GITHUB_ACTIONS_TOKEN?:string;GITHUB_MIRROR_ADMIN_TOKEN?:string};
async function all<T>(db:Database,sql:string,...args:(string|number)[]){const r=await db.prepare(sql).bind(...args).all<T>();if(!r.success)throw Error("Monitor database read failed");return r.results;}
async function write(db:Database,sql:string,...args:(string|number)[]){const r=await db.prepare(sql).bind(...args).run();if(!r.success)throw Error("Monitor database write failed");return r.meta.changes;}
async function context(db:Database,id:number):Promise<Context>{
  if(!Number.isSafeInteger(id)||id<1)throw new InputError("Invalid resource ID");
  const r=(await all<{upstream_url:string}>(db,"SELECT upstream_url FROM resources WHERE id=? AND mode='mirror' AND status='registered'",id))[0];
  const source=r?.upstream_url.replace(/^https:\/\/github\.com\//,"");
  if(!source||! /^[a-z0-9][a-z0-9-]{0,38}\/[a-z0-9_.-]{1,100}$/.test(source)||[".",".."].includes(source.split("/")[1]))throw new InputError("需要有效且未暂停的镜像登记");
  const target=await targetFor(source);
  if(source==="opensource-vault/"+target)throw new InputError("Source equals target");
  return {id,source,target};
}
async function latest(db:Database,c:Context){
  return (await all<Job>(db,"SELECT id,state,conclusion,publish FROM mirror_jobs WHERE resource_id=? AND source=? AND target=? AND publish=1 ORDER BY rowid DESC LIMIT 1",c.id,c.source,c.target))[0];
}
export async function monitorStatus(db:Database,id:number){
  const c=await context(db,id);
  const row=(await all<Monitor>(db,"SELECT * FROM mirror_monitor WHERE resource_id=?",id))[0];
  const job=await latest(db,c);
  return {...(row||{resource_id:id,mode:"off",checked_at:0,state:"unchecked",detail:""}),backedUp:job?.state==="completed"&&job.conclusion==="success",target:c.target};
}
export async function configureMonitor(db:Database,id:number,input:unknown){
  const c=await context(db,id);
  if(!input||typeof input!=="object")throw new InputError("Invalid monitor configuration");
  const x=input as {mode?:unknown;confirm?:unknown};
  if(x.mode!=="off"&&x.mode!=="check"&&x.mode!=="sync")throw new InputError("Invalid monitor mode");
  if(x.mode!=="off"){
    const job=await latest(db,c);
    if(job?.state!=="completed"||job.conclusion!=="success")throw new InputError("先完成一次正式备份；失败任务需先人工处理");
    if(x.mode==="sync"&&x.confirm!==c.target)throw new InputError("自动推送需要确认完整目标名称");
  }
  await write(db,"INSERT INTO mirror_monitor(resource_id,mode) VALUES (?,?) ON CONFLICT(resource_id) DO UPDATE SET mode=excluded.mode,revision=mirror_monitor.revision+1,checked_at=0,state='unchecked',detail='',last_attempt=CASE WHEN excluded.mode='sync' THEN mirror_monitor.last_attempt ELSE '' END",id,x.mode);
  return monitorStatus(db,id);
}
class CheckError extends Error {}
export async function refs(repo:string,token?:string,publicToken?:string):Promise<Map<string,string>>{
  const result=new Map<string,string>();
  const headers:Record<string,string>={Accept:"application/vnd.github+json","User-Agent":"RepoVault","X-GitHub-Api-Version":"2022-11-28"};
  if(token){token=token.trim();if(!/^[A-Za-z0-9_-]{20,1024}$/.test(token))throw new CheckError("读取令牌格式异常");headers.Authorization="Bearer "+token;}
  for(const kind of ["heads","tags"]){
    const r=token?await fetch("https://api.github.com/repos/"+repo+"/git/matching-refs/"+kind,{headers,redirect:"manual",signal:AbortSignal.timeout(10000)}):await publicGithub(repo,"/git/matching-refs/"+kind,publicToken);
    if(!r.ok)throw new CheckError((token?"目标":"上游")+"引用查询失败 ("+githubFailure(r)+")");
    if(r.headers.get("Link")?.includes('rel="next"'))throw new CheckError("引用超过单页范围，停止自动同步");
    const reader=r.body?.getReader();
    if(!reader)throw new CheckError("GitHub 引用响应为空");
    const decoder=new TextDecoder();let bytes=0,body="";
    try{while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>512000){await reader.cancel();throw new CheckError("引用响应超过安全上限");}body+=decoder.decode(value,{stream:true});}body+=decoder.decode();}
    finally{reader.releaseLock();}
    const data=JSON.parse(body) as unknown;
    if(!Array.isArray(data)||data.length>500)throw new CheckError("引用响应异常或超过500条");
    for(const v of data){
      if(typeof v?.ref!=="string"||!v.ref.startsWith("refs/"+kind+"/")||v.ref.length>1024||typeof v.object?.sha!=="string"||! /^[0-9a-f]{40}$/.test(v.object.sha)||result.has(v.ref))throw new CheckError("Git 引用格式异常");
      result.set(v.ref,v.object.sha);
    }
  }
  return result;
}
export function compareRefs(source:Map<string,string>,target:Map<string,string>){
  let added=0,changed=0,preserved=0;
  for(const [name,sha] of source){if(!target.has(name))added++;else if(target.get(name)!==sha)changed++;}
  for(const name of target.keys())if(!source.has(name))preserved++;
  return {added,changed,preserved};
}
async function finish(db:Database,m:Monitor,state:string,detail:string){
  await write(db,"UPDATE mirror_monitor SET state=?,detail=? WHERE resource_id=? AND revision=? AND checked_at=?",state,detail,m.resource_id,m.revision,m.checked_at);
}
async function check(env:Env,m:Monitor,automatic:boolean){
  const db=env.DB!;
  try{
    const c=await context(db,m.resource_id);
    if(!env.GITHUB_READ_TOKEN||!env.GITHUB_MIRROR_ADMIN_TOKEN)throw new CheckError("需要读取令牌（Contents read）和目标管理令牌");
    const t=await inspectTarget(db,env.GITHUB_MIRROR_ADMIN_TOKEN,c.id);
    if(t.state!=="ready")throw new CheckError("目标未就绪，禁止同步");
    if(automatic&&m.mode==="sync"){
      if(!env.GITHUB_ACTIONS_TOKEN)throw new CheckError("Actions 令牌未配置");
      const active=(await all<Job>(db,"SELECT id,state,conclusion,publish FROM mirror_jobs WHERE resource_id=? AND state IN ('dispatching','submitted','unknown') LIMIT 1",c.id))[0];
      if(active){const run=await refreshJob(db,env.GITHUB_ACTIONS_TOKEN,active.id);await finish(db,m,"busy","已有任务："+run.state+(run.conclusion?" / "+run.conclusion:"")+"；本次不重复提交");return;}
    }
    const source=await refs(c.source,undefined,env.GITHUB_READ_TOKEN),target=await refs("OpenSource-Vault/"+c.target,env.GITHUB_READ_TOKEN);
    if(!source.size||!target.size)throw new CheckError("上游或目标引用为空，禁止自动同步");
    const d=compareRefs(source,target);
    const detail="新增 "+d.added+" · 不同 "+d.changed+" · 仅镜像保留 "+d.preserved;
    if(!d.added&&!d.changed){await finish(db,m,"current",detail);return;}
    await finish(db,m,"changes",detail);
    if(!automatic||m.mode!=="sync")return;
    if(!env.GITHUB_ACTIONS_TOKEN)throw new CheckError("Actions 令牌未配置");
    const job=await latest(db,c);
    if(job?.state!=="completed"||job.conclusion!=="success"){await finish(db,m,"blocked",detail+"；上次正式任务未成功，需人工处理");return;}
    const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify([...source].sort())))),b=>b.toString(16).padStart(2,"0")).join("");
    if(m.last_attempt===hash){await finish(db,m,"blocked",detail+"；同一上游引用已尝试，请人工核对");return;}
    const claimed=await write(db,"UPDATE mirror_monitor SET last_attempt=? WHERE resource_id=? AND revision=? AND checked_at=? AND mode='sync' AND last_attempt<>?",hash,c.id,m.revision,m.checked_at,hash);
    if(!claimed)return;
    const submitted=await submitJob(db,env.GITHUB_ACTIONS_TOKEN,{resourceId:c.id,publish:true,confirm:c.target},{revision:m.revision,checkedAt:m.checked_at});
    await finish(db,m,"submitted",detail+"；任务 "+submitted.state+"，需核对执行结果");
  }catch(e){await finish(db,m,"check_failed",e instanceof CheckError||e instanceof InputError?e.message:"检查或任务提交异常，未确认成功；请核对任务记录");}
}
export async function checkNow(env:Env,id:number){
  const db=env.DB!;
  await context(db,id);
  await write(db,"INSERT INTO mirror_monitor(resource_id) VALUES (?) ON CONFLICT(resource_id) DO NOTHING",id);
  const now=Math.floor(Date.now()/1000);
  const claimed=await write(db,"UPDATE mirror_monitor SET checked_at=?,revision=revision+1,state='checking' WHERE resource_id=? AND (checked_at<=? OR state<>'checking')",now,id,now-120);
  if(!claimed)throw new InputError("检查正在进行");
  const row=(await all<Monitor>(db,"SELECT * FROM mirror_monitor WHERE resource_id=?",id))[0];
  await check(env,row,false);
  return monitorStatus(db,id);
}
export async function scheduledMonitor(env:Env){
  if(!env.DB)return;
  const db=env.DB,now=Math.floor(Date.now()/1000);
  const due=(await all<Monitor>(db,"SELECT m.* FROM mirror_monitor m JOIN resources r ON r.id=m.resource_id WHERE m.mode IN ('check','sync') AND r.mode='mirror' AND r.status='registered' AND m.checked_at<=? ORDER BY m.checked_at,m.resource_id LIMIT 1",now-86400))[0];
  if(!due)return;
  const claimed=await write(db,"UPDATE mirror_monitor SET checked_at=?,revision=revision+1,state='checking' WHERE resource_id=? AND revision=? AND checked_at=? AND mode=?",now,due.resource_id,due.revision,due.checked_at,due.mode);
  if(!claimed)return;
  await check(env,{...due,checked_at:now,revision:due.revision+1},true);
}
