import {Database,InputError,normalize} from "./resources";
type Env={DB?:Database;GITHUB_MIRROR_ADMIN_TOKEN?:string;GITHUB_STAR_TOKEN?:string};
type Row={id:number;upstream_url:string;mode:string;status:string};
async function all<T>(db:Database,sql:string,...args:(string|number)[]){const q=await db.prepare(sql).bind(...args).all<T>();if(!q.success)throw Error("Database read failed");return q.results;}
async function write(db:Database,sql:string,...args:(string|number)[]){const q=await db.prepare(sql).bind(...args).run();if(!q.success)throw Error("Database write failed");return q.meta.changes;}
export async function bulkRegister(db:Database,input:unknown){
 if(!input||typeof input!=="object"||Array.isArray(input))throw new InputError("Invalid batch");
 const x=input as Record<string,unknown>;
 if(!Array.isArray(x.urls)||x.urls.length<1||x.urls.length>15)throw new InputError("每批1至15个链接");
 const valid=new Map<string,ReturnType<typeof normalize>>(),invalid:{index:number;error:string}[]=[];
 for(const [i,url] of x.urls.entries()){try{const item=normalize({url,mode:x.mode,category:x.category});valid.set(item.url,item);}catch{invalid.push({index:i+1,error:"无效 GitHub 仓库链接或分类"});}}
 if(invalid.length)return {inserted:0,duplicates:0,invalid,accepted:false};
 const items=[...valid.values()];
 const values=items.flatMap(x=>[x.url,x.mode,x.category,"",""]);
 const inserted=await write(db,"INSERT INTO resources(upstream_url,mode,category,tags,notes) VALUES "+items.map(()=>"(?,?,?,?,?)").join(",")+" ON CONFLICT(upstream_url) DO NOTHING",...values);
 return {inserted,duplicates:x.urls.length-inserted,invalid,accepted:true};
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
