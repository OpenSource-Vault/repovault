import {Database,InputError,normalize} from "./resources";
type Env={DB?:Database;GITHUB_MIRROR_ADMIN_TOKEN?:string;GITHUB_STAR_TOKEN?:string};
type Row={id:number;upstream_url:string;mode:string;status:string};
async function all<T>(db:Database,sql:string,...args:(string|number)[]){const q=await db.prepare(sql).bind(...args).all<T>();if(!q.success)throw Error("Database read failed");return q.results;}
async function write(db:Database,sql:string,...args:(string|number)[]){const q=await db.prepare(sql).bind(...args).run();if(!q.success)throw Error("Database write failed");return q.meta.changes;}
const BULK_MAX=1000;
const aliases:Record<string,string>={"收藏":"star","星标":"star","星标收藏":"star","本地收藏":"star","镜像":"mirror","独立镜像":"mirror","快照":"snapshot","历史快照":"snapshot"};
// Normalize only batch input; single-resource validation remains strict.
function importUrl(raw:string){
 const link=raw.trim().replace(/^<|>$/g,"").replace(/^www\./i,"").replace(/^github\.com\//i,"https://github.com/").replace(/^(https?:\/\/)www\.github\.com\//i,"$1github.com/");
 if(/\s|\\/.test(link))throw new InputError("链接含有空格或无效字符");
 const m=/^(?:https?:\/\/)github\.com\/([a-z0-9][a-z0-9-]{0,38})\/([a-z0-9_.-]{1,100})(?=\/|[?#]|$)/i.exec(link);
 if(!m)throw new InputError("请输入 GitHub 仓库地址");
 if(["topics","orgs","users","settings","marketplace","collections","sponsors","search","features","apps","login","explore","notifications","dashboard","about","enterprise","pricing","site","security"].includes(m[1].toLowerCase()))throw new InputError("此链接不是 GitHub 仓库地址");
 return "https://github.com/"+m[1]+"/"+m[2];
}
function cleanImportLine(raw:string){
 return raw.trim().replace(/^(?:(?:[-*+•]|\d+[.)、])\s+|>\s*)+/,"")
  .replace(/^\x60+|\x60+$/g,"").trim()
  .replace(/^\[[^\]\n]*\]\((https?:\/\/[^)\s]+)\)/i,"$1");
}
type ImportNotice={index:number;message:string};
function splitImportText(text:string){
 const rows:{index:number;row:string}[]=[], warnings:ImportNotice[]=[];
 for(const [i,raw] of text.replace(/^\uFEFF/,"").split(/\r\n?|\n|\u2028|\u2029/).entries()){
  const index=i+1;
  let line=raw.trim();
  if(!line||/^(?:\x60{3,}|~{3,})(?:[a-z0-9_-]+)?$/i.test(line))continue;
  line=cleanImportLine(line);
  if(!line)continue;
  // A flattened AI record may be followed immediately by another repository URL.
  // Do not split ordinary links embedded in free-form notes unless the next URL has structured fields.
  const chunks=line.split(/(?=https?:\/\/github\.com\/[a-z0-9][a-z0-9-]*\/[a-z0-9_.-]+(?:\/[^;\s]*)?\s*[;；]\s*(?:分类|category|标签|tags|方式|mode|备注|notes)\s*[=＝])/i);
  if(chunks.length===1&&!/[;；=＝]/.test(line)){const links=line.split(/\s+/);if(links.length>1&&links.every(v=>/^(?:https?:\/\/|(?:www\.)?github\.com\/)/i.test(v)))chunks.splice(0,1,...links);}
  if(chunks.length>1)warnings.push({index,message:"检测到同行多个仓库链接，已拆分，请核对预览"});
  for(const chunk of chunks){
   const row=cleanImportLine(chunk);
   if(!row)continue;
   if(/^(?:https?:\/\/|www\.)/i.test(row)&&! /^(?:https?:\/\/)?(?:www\.)?github\.com(?:\/|$)/i.test(row)){
    warnings.push({index,message:"已跳过非 GitHub 链接"});continue;
   }
   // Ignore common AI framing, but keep malformed fields/links as explicit errors.
   if(!/github\.com|https?:\/\/|[;；=＝]/i.test(row)&&/^(?:以下|整理结果|结果[：:]|说明[：:]|备注[：:]|共\s*\d+\s*个|希望|当然|好的|已为|以上)/.test(row)){
    warnings.push({index,message:"已跳过说明文字"});continue;
   }
   rows.push({index,row});
  }
 }
 return {rows,warnings};
}
export function parseImportLine(line:string,defaults:Record<string,unknown>){
 const parts=cleanImportLine(line).split(/[;；]/).map(x=>x.trim());
 const url=importUrl(parts.shift()||"");
 const item:Record<string,unknown>={url,mode:defaults.mode??"star",category:defaults.category??"other",tags:"",notes:""};
 const keys:Record<string,string>={"分类":"category","category":"category","标签":"tags","tags":"tags","方式":"mode","mode":"mode","备注":"notes","notes":"notes"};
 const seen=new Set<string>();
 for(const part of parts){
  if(!part)continue;
  const i=part.search(/[=＝]/);
  if(i<1)throw new InputError("使用 字段=值");
  const key=keys[part.slice(0,i).trim()],value=part.slice(i+1).trim();
  if(!key||seen.has(key))throw new InputError("未知或重复字段");
  seen.add(key);
  item[key]=key==="tags"?value.replace(/[|｜，]/g,","):key==="mode"?(aliases[value]||value.toLowerCase()):value;
 }
 return normalize(item);
}
function parseStructuredBatch(raw:string){
 const text=raw.trim().replace(/^\x60{3}json\s*/i,"").replace(/\s*\x60{3}$/,"").trim();
 if(!text.startsWith("["))return null;
 let rows:unknown;try{rows=JSON.parse(text);}catch{throw new InputError("AI JSON 数组格式无效，请修正后再预览");}
 if(!Array.isArray(rows))throw new InputError("AI JSON 必须为数组");
 return rows;
}
function parseStructuredItem(raw:unknown,defaults:Record<string,unknown>){
 if(!raw||typeof raw!=="object"||Array.isArray(raw))throw new InputError("每个 JSON 项目必须是对象");
 const x=raw as Record<string,unknown>,keys:Record<string,string>={url:"url",链接:"url",category:"category",分类:"category",tags:"tags",标签:"tags",mode:"mode",方式:"mode",notes:"notes",备注:"notes"};
 const item:Record<string,unknown>={mode:defaults.mode??"star",category:defaults.category??"other",tags:"",notes:""},seen=new Set<string>();
 for(const [key,value] of Object.entries(x)){
  const k=Object.hasOwn(keys,key)?keys[key]:null;if(!k||seen.has(k))throw new InputError("未知或重复 JSON 字段");seen.add(k);
  if(k==="tags"&&Array.isArray(value)){if(value.length>30||value.some(t=>typeof t!=="string"||/[,;，；|]/.test(t)))throw new InputError("JSON 标签无效");item.tags=value.join(", ");}
  else {if(typeof value!=="string")throw new InputError("JSON 字段必须为文字");item[k]=k==="url"?importUrl(value):k==="mode"?(aliases[value]||value.toLowerCase()):k==="tags"?value.replace(/[|｜，]/g,","):value;}
 }
 return normalize(item);
}
export async function bulkRegister(db:Database,input:unknown){
 if(!input||typeof input!=="object"||Array.isArray(input))throw new InputError("Invalid batch");
 const x=input as Record<string,unknown>,limit=x.limit??BULK_MAX;
 if(typeof limit!=="number"||!Number.isSafeInteger(limit)||limit<1||limit>BULK_MAX)throw new InputError("单次上限可选1至1000");
 const structured=typeof x.text==="string"?parseStructuredBatch(x.text):null;
 const parsed=typeof x.text==="string"&&!structured?splitImportText(x.text):null;
 const rows=structured?structured.map((row,index)=>({row,index:index+1})):parsed?parsed.rows:Array.isArray(x.urls)?x.urls.map((row,index)=>({row,index:index+1})):null;
 const warnings=structured?[{index:1,message:"已识别 AI JSON 数组，请核对预览"}]:parsed?.warnings??[];
 if(!rows||rows.length>limit)throw new InputError("本次输入须为1至"+limit+"条；可调整上限或分批导入");
 if(!rows.length)return {inserted:0,duplicates:0,invalid:[{index:1,error:"未找到可导入的 GitHub 仓库"}],warnings,accepted:false};
 const valid=new Map<string,ReturnType<typeof normalize>>(),invalid:{index:number;error:string}[]=[];
 for(const {index,row} of rows){
  try{
   const item=structured?parseStructuredItem(row,x):typeof x.text==="string"?parseImportLine(row,x):normalize({url:row,mode:x.mode,category:x.category});
   const old=valid.get(item.url);
   if(old&&JSON.stringify(old)!==JSON.stringify(item))throw new InputError("同一链接有不同分类或标签，请合并为一条");
   if(!old)valid.set(item.url,item);
  }catch(e){invalid.push({index,error:e instanceof InputError?e.message:"无效输入"});}
 }
 if(invalid.length)return {inserted:0,duplicates:0,invalid,warnings,accepted:false};
 const items=[...valid.values()],data=JSON.stringify(items);
 if(new TextEncoder().encode(data).byteLength>512*1024)throw new InputError("导入数据超过512 KiB，请分批");
 if(x.preview===true){
  const existing=await all<{url:string}>(db,"SELECT r.upstream_url AS url FROM json_each(?) j JOIN resources r ON r.upstream_url=json_extract(j.value,'$.url')",data);
  const set=new Set(existing.map(r=>r.url));
  return {accepted:true,inserted:0,duplicates:rows.length-items.length+set.size,invalid,warnings,add:items.length-set.size,items:items.map(i=>({...i,existing:set.has(i.url)}))};
 }
 const inserted=await write(db,"INSERT INTO resources(upstream_url,mode,category,tags,notes) SELECT json_extract(value,'$.url'),json_extract(value,'$.mode'),json_extract(value,'$.category'),json_extract(value,'$.tags'),json_extract(value,'$.notes') FROM json_each(?) WHERE 1 ON CONFLICT(upstream_url) DO NOTHING",data);
 return {inserted,duplicates:rows.length-inserted,invalid,warnings,accepted:true};
}
export function suggestCategory(language:string,topics:string,description:string){
 const s=(language+" "+topics+" "+description).toLowerCase();
 if(/\b(ios|swift|swiftui|iphone|ipad|trollstore)\b/.test(s))return "iOS";
 if(/\b(android|kotlin|apk)\b/.test(s))return "Android";
 if(/\b(llm|ai|machine-learning|chatgpt|agent|ollama)\b/.test(s))return "AI";
 if(/\b(ebook|epub|novel|reader|reading)\b/.test(s))return "阅读";
 if(/\b(proxy|vpn|networking|wireguard)\b/.test(s))return "网络";
 if(/\b(developer-tools|cli|automation|sdk|framework)\b/.test(s))return "开发工具";
 return "other";
}
async function request(path:string,token?:string,method="GET",body?:unknown){
 const headers:Record<string,string>={Accept:"application/vnd.github+json","User-Agent":"RepoVault","X-GitHub-Api-Version":"2022-11-28"};
 if(token){token=token.trim();if(!/^[A-Za-z0-9_-]{20,1024}$/.test(token))throw new InputError("GitHub 令牌格式错误");headers.Authorization="Bearer "+token;}
 if(body!==undefined)headers["Content-Type"]="application/json";
 return fetch("https://api.github.com"+path,{method,headers,redirect:"manual",signal:AbortSignal.timeout(12000),...(body===undefined?{}:{body:JSON.stringify(body)})});
}
async function boundedJson(response:Response):Promise<any>{
 const reader=response.body?.getReader();if(!reader)throw new InputError("GitHub 空响应");
 const decoder=new TextDecoder();let bytes=0,body="";
 try{while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>512000){await reader.cancel();throw new InputError("GitHub 响应超限");}body+=decoder.decode(value,{stream:true});}body+=decoder.decode();return JSON.parse(body);}
 finally{reader.releaseLock();}
}
async function resource(db:Database,id:number){
 if(!Number.isSafeInteger(id)||id<1)throw new InputError("Invalid resource ID");
 const row=(await all<Row>(db,"SELECT id,upstream_url,mode,status FROM resources WHERE id=?",id))[0];
 if(!row)throw new InputError("资源不存在");
 const source=normalize({url:row.upstream_url,mode:row.mode}).url.slice("https://github.com/".length);
 return {...row,source};
}
function str(x:unknown,n:number){return typeof x==="string"?x.slice(0,n):"";}
export async function cachedMetadata(db:Database,id:number){
 await resource(db,id);
 return (await all<Record<string,unknown>>(db,"SELECT description,language,stars,license,topics,suggested_category,checked_at FROM resource_metadata WHERE resource_id=?",id))[0]||null;
}
export async function fetchMetadata(db:Database,id:number){
 const r=await resource(db,id),res=await request("/repos/"+r.source);
 if(!res.ok)throw new InputError("公开项目查询失败 (HTTP "+res.status+")；不代表项目已删除");
 const x=await boundedJson(res);
 if(x?.private!==false||typeof x.full_name!=="string"||x.full_name.toLowerCase()!==r.source)throw new InputError("项目身份或公开状态不匹配");
 const description=str(x.description,2000),language=str(x.language,80),license=str(x.license?.spdx_id,80),stars=Number.isSafeInteger(x.stargazers_count)&&x.stargazers_count>=0?x.stargazers_count:0,topics=(Array.isArray(x.topics)?x.topics.filter((t:unknown)=>typeof t==="string").slice(0,20).join(", "):"").slice(0,500),category=suggestCategory(language,topics,description);
 await write(db,"INSERT INTO resource_metadata(resource_id,description,language,stars,license,topics,suggested_category) VALUES(?,?,?,?,?,?,?) ON CONFLICT(resource_id) DO UPDATE SET description=excluded.description,language=excluded.language,stars=excluded.stars,license=excluded.license,topics=excluded.topics,suggested_category=excluded.suggested_category,checked_at=CURRENT_TIMESTAMP",id,description,language,stars,license,topics,category);
 return {description,language,stars,license,topics,suggested_category:category};
}
export async function searchResources(db:Database,q:URLSearchParams){
 const query=(q.get("q")||"").trim().slice(0,150),mode=q.get("mode")||"",category=(q.get("category")||"").slice(0,60),status=q.get("status")||"",offset=Number(q.get("offset")||0);
 if(mode&&!["star","fork","mirror","snapshot"].includes(mode)||status&&!["registered","paused"].includes(status)||!Number.isSafeInteger(offset)||offset<0||offset>100000)throw new InputError("Invalid filters");
 const where:string[]=[],args:(string|number)[]=[];
 if(query){where.push("instr(lower(r.upstream_url||' '||r.category||' '||r.tags||' '||r.notes||' '||coalesce(m.description,'')||' '||coalesce(m.language,'')||' '||coalesce(m.topics,'')),lower(?))>0");args.push(query);}
 if(mode){where.push("r.mode=?");args.push(mode);}
 if(category){where.push("r.category=?");args.push(category);}
 if(status){where.push("r.status=?");args.push(status);}
 const order=q.get("sort")==="stars"?"coalesce(m.stars,-1) DESC,r.id DESC":"r.id DESC";
 const rows=await all<Record<string,unknown>>(db,"SELECT r.*,m.description,m.language,m.stars,m.license,m.topics,m.suggested_category,m.checked_at FROM resources r LEFT JOIN resource_metadata m ON m.resource_id=r.id"+(where.length?" WHERE "+where.join(" AND "):"")+" ORDER BY "+order+" LIMIT 13 OFFSET ?",...args,offset);
 return {resources:rows.slice(0,12),nextOffset:rows.length>12?offset+12:null};
}
export async function operationStatus(db:Database,id:number){await resource(db,id);return all(db,"SELECT kind,state,target,detail,updated_at FROM resource_operations WHERE resource_id=?",id);}
async function record(db:Database,id:number,kind:string,state:string,target:string,detail:string){
 await write(db,"INSERT INTO resource_operations(resource_id,kind,state,target,detail) VALUES(?,?,?,?,?) ON CONFLICT(resource_id,kind) DO UPDATE SET state=excluded.state,target=excluded.target,detail=excluded.detail,updated_at=CURRENT_TIMESTAMP",id,kind,state,target,detail);
 return {kind,state,target,detail};
}
export async function operate(env:Env,id:number,input:unknown){
 const db=env.DB!,r=await resource(db,id),x=input as {kind?:unknown;action?:unknown;confirm?:unknown};
 if(!x||r.status!=="registered"||x.kind!==r.mode||!["star","fork"].includes(r.mode)||!["execute","check"].includes(String(x.action)))throw new InputError("操作与登记类型不匹配");
 const kind=r.mode,execute=x.action==="execute";
 if(execute&&x.confirm!==r.source)throw new InputError("请明确确认源项目");
 const token=kind==="star"?env.GITHUB_STAR_TOKEN:env.GITHUB_MIRROR_ADMIN_TOKEN;
 if(!token)throw new InputError(kind==="star"?"GitHub 星标需个人 GITHUB_STAR_TOKEN（Starring write）；本地收藏不需要":"镜像管理令牌未配置");
 if(kind==="star"){
  const path="/user/starred/"+r.source;
  const res=await request(path,token,execute?"PUT":"GET");
  if(res.status===204)return record(db,id,kind,"confirmed","https://github.com/"+r.source,"已确认个人 GitHub 星标");
  if(!execute&&res.status===404)return record(db,id,kind,"unconfirmed","","未确认星标或项目不可访问");
  throw new InputError("GitHub 星标请求未确认 (HTTP "+res.status+")");
 }
 if(r.source.startsWith("opensource-vault/"))throw new InputError("禁止向同一组织 Fork 自身项目");
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(r.source))),b=>b.toString(16).padStart(2,"0")).join("").slice(0,16);
 const name="fork-"+r.source.replace("/","-").slice(0,70)+"-"+digest,path="/repos/OpenSource-Vault/"+name,target="https://github.com/OpenSource-Vault/"+name;
 async function verify(){
  const res=await request(path,token);
  if(res.status===404)return null;
  if(!res.ok)throw new InputError("Fork 查询失败 (HTTP "+res.status+")");
  const repo=await boundedJson(res);
  if(repo?.full_name?.toLowerCase()!==("OpenSource-Vault/"+name).toLowerCase()||repo.fork!==true||repo.private!==false||repo.parent?.full_name?.toLowerCase()!==r.source)throw new InputError("目标身份冲突，禁止修改");
  const perms=await request(path+"/actions/permissions",token);
  if(!perms.ok)throw new InputError("Fork 已存在，Actions 状态未核对");
  const p=await boundedJson(perms);
  if(p.enabled!==false)return record(db,id,kind,"needs_review",target,"Fork 已存在，但 Actions 未确认关闭，请在 GitHub 检查");
  return record(db,id,kind,"confirmed",target,"公开 Fork 身份与 Actions 关闭已核对；Git 对象就绪情况未验收");
 }
 const existing=await verify();if(existing)return existing;
 if(!execute)return {kind,state:"unconfirmed",target,detail:"尚未确认目标；既有提交可能仍在处理中"};
 const source=await request("/repos/"+r.source);
 if(!source.ok)throw new InputError("公开源项目不可访问");
 const upstream=await boundedJson(source);
 if(upstream.private!==false||upstream.full_name?.toLowerCase()!==r.source)throw new InputError("只允许公开源项目");
 const claimed=await write(db,"INSERT INTO resource_operations(resource_id,kind,state,target,detail) VALUES(?,'fork','dispatching',?,'提交前保护') ON CONFLICT(resource_id,kind) DO UPDATE SET state='dispatching',target=excluded.target,detail=excluded.detail,updated_at=CURRENT_TIMESTAMP WHERE resource_operations.state='rejected'",id,target);
 if(!claimed)throw new InputError("已有 Fork 操作记录；请核对目标，不要重复提交");
 try{
  const res=await request("/repos/"+r.source+"/forks",token,"POST",{organization:"OpenSource-Vault",name,default_branch_only:false});
  if(res.status===202)return record(db,id,kind,"submitted",target,"GitHub 已受理公开 Fork；请稍后核对");
  if([400,401,403].includes(res.status))return record(db,id,kind,"rejected",target,"GitHub 拒绝请求 (HTTP "+res.status+")；检查权限后可手动重试");
  return record(db,id,kind,"unknown",target,"Fork 请求未确认 (HTTP "+res.status+")；请检查 GitHub，未自动重试");
 }catch{return record(db,id,kind,"unknown",target,"请求异常，可能已受理；请检查 GitHub");}
}
