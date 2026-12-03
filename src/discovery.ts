import {Database,InputError,normalize} from "./resources";
export class DiscoveryError extends Error {constructor(message:string,public status:number,public retryAt:number|null=null){super(message);}}
const PAGE=20,MAX_PAGES=50;
const sorts=new Set(["best","stars","updated"]);
export function discoveryQuery(q:URLSearchParams){
 const value=(key:string,max:number)=>{const v=q.get(key)?.trim()||"";if(v.length>max)throw new InputError("筛选字段过长");return v;};
 const keyword=value("q",100),language=value("language",40),topic=value("topic",50),owner=value("owner",39),stars=value("stars",8),since=value("since",10),sort=value("sort",16)||"best",page=Number(q.get("page")||1);
 // Do not accept raw GitHub qualifiers, negation, boolean operators or quoted syntax.
 if(keyword&&!/^[\p{L}\p{N}][\p{L}\p{N} ._+#-]*$/u.test(keyword)||keyword.split(/\s+/).some(x=>/^(AND|OR|NOT)$/i.test(x)||x.startsWith("-")))throw new InputError("请输入普通关键词，限定条件请使用筛选项");
 if(language&&!/^[A-Za-z0-9][A-Za-z0-9 +#.-]*$/.test(language)||topic&&!/^[a-z0-9][a-z0-9-]*$/.test(topic)||owner&&!/^[A-Za-z0-9][A-Za-z0-9-]*$/.test(owner)||stars&&!/^\d{1,8}$/.test(stars)||!sorts.has(sort)||!Number.isSafeInteger(page)||page<1||page>MAX_PAGES)throw new InputError("筛选条件或页码无效");
 if(since&&(!/^\d{4}-\d{2}-\d{2}$/.test(since)||!Number.isFinite(Date.parse(since))||new Date(since).toISOString().slice(0,10)!==since))throw new InputError("更新时间日期无效");
 if(!keyword&&!language&&!topic&&!owner&&!stars&&!since)throw new InputError("至少输入一个关键词或筛选条件");
 const terms=[keyword,"is:public","archived:false",language?"language:"+JSON.stringify(language):"",topic?"topic:"+topic:"",owner?"user:"+owner:"",stars?"stars:>="+Number(stars):"",since?"pushed:>="+since:""].filter(Boolean);
 const params=new URLSearchParams({q:terms.join(" "),per_page:String(PAGE),page:String(page)});
 if(sort!=="best"){params.set("sort",sort);params.set("order","desc");}
 return {params,page};
}
async function readBounded(res:Response){
 const reader=res.body?.getReader();if(!reader)throw new DiscoveryError("GitHub 响应为空",502);
 const decoder=new TextDecoder("utf-8",{fatal:true});let n=0,s="";
 try{while(true){const {done,value}=await reader.read();if(done)break;n+=value.byteLength;if(n>2000000){await reader.cancel();throw new DiscoveryError("搜索响应超过安全上限",502);}s+=decoder.decode(value,{stream:true});}return JSON.parse(s+decoder.decode());}finally{reader.releaseLock();}
}
export async function discoverPublic(db:Database,q:URLSearchParams,token?:string){
 const {params,page}=discoveryQuery(q),url="https://api.github.com/search/repositories?"+params.toString();
 const headers:Record<string,string>={Accept:"application/vnd.github+json","User-Agent":"RepoVault","X-GitHub-Api-Version":"2022-11-28"};
 const get=(h:Record<string,string>)=>fetch(url,{headers:h,redirect:"manual",signal:AbortSignal.timeout(12000)});
 let res=await get(headers);
 // Anonymous first; use only existing read token, always constrain and validate public identity.
 if([403,429].includes(res.status)&&token&&/^[A-Za-z0-9_-]{20,1024}$/.test(token.trim())){await res.body?.cancel();res=await get({...headers,Authorization:"Bearer "+token.trim()});}
 if(!res.ok){const limited=res.status===429||res.headers.get("X-RateLimit-Remaining")==="0"||res.headers.has("Retry-After");const reset=Number(res.headers.get("X-RateLimit-Reset")||0),retry=Number(res.headers.get("Retry-After")||0);await res.body?.cancel();throw new DiscoveryError(limited?"GitHub 搜索限流，请稍后手动重试":res.status===403?"GitHub 搜索权限受限":"GitHub 搜索暂不可用",limited?429:res.status===403?403:502,limited?(retry>0?Math.floor(Date.now()/1000)+retry:reset>0?reset:null):null);}
 const data=await readBounded(res);
 if(!data||!Array.isArray(data.items)||data.items.length>PAGE||!Number.isSafeInteger(data.total_count)||data.total_count<0||typeof data.incomplete_results!=="boolean")throw new DiscoveryError("GitHub 搜索响应异常",502);
 const items=[];const seen=new Set<string>();
 for(const r of data.items){
  if(r?.private!==false||r.visibility&&r.visibility!=="public"||r.archived!==false||r.disabled===true||typeof r.full_name!=="string")continue;
  let canonical;try{canonical=normalize({url:"https://github.com/"+r.full_name,mode:"star"}).url;}catch{continue;}
  if(canonical.slice(19)!==r.full_name.toLowerCase()||seen.has(canonical))continue;
  if(!Number.isSafeInteger(r.stargazers_count)||r.stargazers_count<0)continue;
  seen.add(canonical);
  items.push({url:canonical,name:r.full_name,description:typeof r.description==="string"?r.description.slice(0,800):"",language:typeof r.language==="string"?r.language.slice(0,40):"",stars:r.stargazers_count,topics:Array.isArray(r.topics)?r.topics.filter((x:unknown)=>typeof x==="string").slice(0,15).map((x:string)=>x.slice(0,50)):[],pushedAt:typeof r.pushed_at==="string"?r.pushed_at.slice(0,40):"",license:typeof r.license?.spdx_id==="string"?r.license.spdx_id.slice(0,60):"",fork:r.fork===true});
 }
 const existing=await db.prepare("SELECT r.upstream_url url,r.mode FROM resources r JOIN json_each(?) j ON r.upstream_url=j.value").bind(JSON.stringify(items.map(x=>x.url))).all<{url:string;mode:string}>();
 if(!existing.success)throw Error("Local resource lookup failed");
 const map=new Map(existing.results.map(r=>[r.url,r.mode]));
 return {items:items.map(x=>({...x,existing:map.has(x.url),mode:map.get(x.url)||null})),total:data.total_count,page,nextPage:page<MAX_PAGES&&page*PAGE<Math.min(data.total_count,1000)?page+1:null,incomplete:data.incomplete_results||items.length!==data.items.length,checkedAt:new Date().toISOString()};
}
