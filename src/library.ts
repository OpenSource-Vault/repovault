import {Database,InputError,normalize,formatResourceExport} from "./resources";
type Row={id:number;upstream_url:string;category:string;tags:string;mode:"star"|"fork"|"mirror"|"snapshot"};
export type Preference={kind:string;name:string;value:string};
const MAX=2000;
export const COLORS=["gray","teal","blue","purple","pink","amber","green"];
const ICONS=["📁","📱","🛠️","💻","🌐","🤖","📚","🎮","🔒","🎨","⚡","🧩","🗂️","⭐","📦"];
async function all<T>(db:Database,sql:string,...args:(string|number)[]){const r=await db.prepare(sql).bind(...args).all<T>();if(!r.success)throw Error("Library read failed");return r.results;}
async function write(db:Database,sql:string,...args:(string|number)[]){const r=await db.prepare(sql).bind(...args).run();if(!r.success)throw Error("Library write failed");return r.meta.changes;}
function obj(x:unknown):Record<string,unknown>{if(!x||typeof x!=="object"||Array.isArray(x))throw new InputError("无效操作");return x as Record<string,unknown>;}
function name(x:unknown,max=60){if(typeof x!=="string"||!x.trim()||x.trim().length>max||/[\x00-\x1f\x7f]/.test(x))throw new InputError("名称无效或过长");return x.trim();}
function tag(x:unknown){const v=name(x,60);if(/[,，|｜;]/.test(v))throw new InputError("单个标签不得含分隔符");return v;}
function category(x:unknown){const v=name(x);const parts=v.split(" / ");if(parts.length>2||parts.some(p=>!p.trim()||p!==p.trim()))throw new InputError("分类最多两级，使用 父级 / 子级");return v;}
function url(x:unknown){const v=normalize({url:x,mode:"star"}).url;if(x!==v)throw new InputError("项目地址必须规范化");return v;}
export function validatePreference(input:unknown):Preference{
 const x=obj(input);if(Object.keys(x).length!==3)throw new InputError("配置字段无效");
 const kind=x.kind,value=x.value;
 if(typeof value!=="string")throw new InputError("配置值无效");
 if(kind==="category"){if(!ICONS.includes(value))throw new InputError("无效分类图标");return {kind,name:category(x.name),value};}
 if(kind==="tag"){if(!COLORS.includes(value))throw new InputError("无效标签颜色");return {kind,name:tag(x.name),value};}
 if(kind==="pin"&&value==="1")return {kind,name:url(x.name),value};
 throw new InputError("无效资源库配置");
}
function tags(s:string){return [...new Set(s.split(",").map(t=>t.trim()).filter(Boolean))];}
async function resources(db:Database){const rows=await all<Row>(db,"SELECT id,upstream_url,category,tags,mode FROM resources ORDER BY id LIMIT "+(MAX+1));if(rows.length>MAX)throw new InputError("资源超过2000条管理上限，请分批或使用离线工具");return rows;}
export async function libraryState(db:Database){
 const rows=await resources(db),prefs=await all<Preference>(db,"SELECT kind,name,value FROM library_preferences ORDER BY kind,name LIMIT "+(MAX+1));
 if(prefs.length>MAX)throw new InputError("配置超过2000条");
 const cats=new Map<string,number>(),ts=new Map<string,number>();
 const modes={star:0,fork:0,mirror:0,snapshot:0};
 const prefMap=new Map(prefs.map(p=>[JSON.stringify([p.kind,p.name]),p.value]));
 for(const r of rows){modes[r.mode]++;cats.set(r.category,(cats.get(r.category)||0)+1);for(const t of tags(r.tags))ts.set(t,(ts.get(t)||0)+1);}
 for(const p of prefs){if(p.kind==="category"&&!cats.has(p.name))cats.set(p.name,0);if(p.kind==="tag"&&!ts.has(p.name))ts.set(p.name,0);}
 for(const key of [...cats.keys()]){const parts=key.split(" / ");if(parts.length===2){if(!cats.has(parts[0]))cats.set(parts[0],0);}}
 return {total:rows.length,modes,categories:[...cats].map(([name,count])=>({name,count,icon:prefMap.get(JSON.stringify(["category",name]))||"📁"})).sort((a,b)=>a.name.localeCompare(b.name)),tags:[...ts].map(([name,count])=>({name,count,color:prefMap.get(JSON.stringify(["tag",name]))||"gray"})).sort((a,b)=>a.name.localeCompare(b.name)),icons:ICONS,colors:COLORS};
}
async function digest(x:unknown){return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify(x)))),b=>b.toString(16).padStart(2,"0")).join("");}
export async function libraryMutation(db:Database,input:unknown){
 const x=obj(input);
 if(x.action==="preference"){
  const p=validatePreference(x.preference);
  if(x.confirm!==true)throw new InputError("请先确认配置操作");
  if(p.kind==="pin"&&!(await all(db,"SELECT id FROM resources WHERE upstream_url=?",p.name)).length)throw new InputError("资源不存在");
  if(x.remove===true){await write(db,"DELETE FROM library_preferences WHERE kind=? AND name=?",p.kind,p.name);return {state:"saved"};}
  const n=await write(db,"INSERT INTO library_preferences(kind,name,value) SELECT ?,?,? WHERE (SELECT count(*) FROM library_preferences)<2000 OR EXISTS(SELECT 1 FROM library_preferences WHERE kind=? AND name=?) ON CONFLICT(kind,name) DO UPDATE SET value=excluded.value",p.kind,p.name,p.value,p.kind,p.name);
  if(!n)throw new InputError("配置数量超过2000条");
  return {state:"saved"};
 }
 if(["renameCategory","deleteCategory","renameTag","deleteTag","batchPin","exportSelected"].includes(String(x.action)))return lifecycle(db,x);
 const rows=await resources(db);
 let chosen:Row[],next:(r:Row)=>{category:string;tags:string};
 if(x.action==="edit"){
  if(!Array.isArray(x.ids)||!x.ids.length||x.ids.length>100||x.ids.some(i=>typeof i!=="number"||!Number.isSafeInteger(i)||i<1))throw new InputError("请选择1至100个项目");
  const ids=new Set(x.ids);chosen=rows.filter(r=>ids.has(r.id));if(chosen.length!==ids.size)throw new InputError("所选资源已变化");
  const c=x.category===undefined?undefined:category(x.category);
  const op=x.tagOp??"keep";if(!["keep","add","remove","replace"].includes(String(op)))throw new InputError("标签操作无效");
  const list=op==="keep"?[]:typeof x.tags==="string"?[...new Set(x.tags.split(/[,，|｜]/).filter(s=>s.trim()).map(tag))]:null;
  if(!list||(!list.length&&op!=="keep"&&op!=="replace"))throw new InputError("请输入标签");
  next=r=>({category:c??r.category,tags:op==="keep"?r.tags:op==="replace"?list.join(", "):op==="add"?[...new Set([...tags(r.tags),...list])].join(", "):tags(r.tags).filter(t=>!list.includes(t)).join(", ")});
 }else if(x.action==="merge"){
  const from=tag(x.from),to=tag(x.to);if(from===to)throw new InputError("来源标签与目标标签相同");
  chosen=rows.filter(r=>tags(r.tags).includes(from));next=r=>({category:r.category,tags:[...new Set(tags(r.tags).map(t=>t===from?to:t))].join(", ")});
 }else if(x.action==="moveCategory"){
  const from=name(x.from),to=category(x.to);if(from===to)throw new InputError("分类相同");
  chosen=rows.filter(r=>r.category===from);next=r=>({category:to,tags:r.tags});
 }else throw new InputError("未知资源管理操作");
 const plan=chosen.map(r=>{const n=next(r);if(n.tags.length>300&&n.tags!==r.tags)throw new InputError("修改后标签超过300字符："+r.upstream_url);return {id:r.id,url:r.upstream_url,oldCategory:r.category,oldTags:r.tags,category:n.category,tags:n.tags};}).filter(r=>r.category!==r.oldCategory||r.tags!==r.oldTags);
 const sha=await digest(plan),data=JSON.stringify(plan);if(new TextEncoder().encode(data).length>512*1024)throw new InputError("变更计划过大，请缩小范围");
 if(x.preview===true)return {state:"preview",count:plan.length,sha,items:plan.slice(0,30),truncated:plan.length>30};
 if(x.confirm!==sha)throw new InputError("资源已变化或未确认，请重新预览");
 if(!plan.length)return {state:"saved",changed:0};
 // Materialized eligibility gate: all original values must still match before any row is changed.
 const sql="WITH p AS MATERIALIZED (SELECT json_extract(value,'$.id') id,json_extract(value,'$.url') url,json_extract(value,'$.oldCategory') oldCategory,json_extract(value,'$.oldTags') oldTags,json_extract(value,'$.category') category,json_extract(value,'$.tags') tags FROM json_each(?)), ok AS MATERIALIZED (SELECT count(*) n FROM resources r JOIN p ON p.id=r.id AND p.url=r.upstream_url AND p.oldCategory=r.category AND p.oldTags=r.tags) UPDATE resources SET category=(SELECT category FROM p WHERE p.id=resources.id),tags=(SELECT tags FROM p WHERE p.id=resources.id) WHERE id IN(SELECT id FROM p) AND (SELECT n FROM ok)=(SELECT count(*) FROM p) RETURNING id";
 const changed=await all<{id:number}>(db,sql,data);
 if(changed.length!==plan.length)throw new InputError("资源已变化，请重新预览");
 return {state:"saved",changed:changed.length};
}

function selectedIds(x:unknown){
 if(!Array.isArray(x)||!x.length||x.length>100||x.some(i=>typeof i!=="number"||!Number.isSafeInteger(i)||i<1))throw new InputError("请选择1至100个项目");
 return [...new Set(x as number[])].sort((a,b)=>a-b);
}
async function lifecycle(db:Database,x:Record<string,unknown>){
 const action=String(x.action);
 if(action==="exportSelected"){
  const ids=selectedIds(x.ids);
  const rows=await all<Record<string,unknown>>(db,"SELECT id,upstream_url,mode,category,tags,notes,status,created_at FROM resources WHERE id IN(SELECT value FROM json_each(?)) ORDER BY id DESC",JSON.stringify(ids));
  if(rows.length!==ids.length)throw new InputError("所选资源已变化");
  return formatResourceExport(rows,String(x.format));
 }
 const rows=await resources(db),prefs=await all<Preference>(db,"SELECT kind,name,value FROM library_preferences ORDER BY kind,name LIMIT "+(MAX+1));
 if(prefs.length>MAX)throw new InputError("配置超过2000条");
 const key=(p:Preference)=>JSON.stringify([p.kind,p.name]);
 const previous=new Map(prefs.map(p=>[key(p),p]));
 const next=new Map(previous);
 const remove=(p:Preference)=>next.delete(key(p));
 const put=(p:Preference)=>next.set(key(p),validatePreference(p));
 const changes:{id:number;url:string;oldCategory:string;oldTags:string;category:string;tags:string}[]=[];
 const touch=(r:Row,c:string,t:string)=>{if(t!==r.tags&&t.length>300)throw new InputError("修改后标签超过300字符");if(c!==r.category)category(c);if(c!==r.category||t!==r.tags)changes.push({id:r.id,url:r.upstream_url,oldCategory:r.category,oldTags:r.tags,category:c,tags:t});};
 if(action==="batchPin"){
  const ids=selectedIds(x.ids),chosen=rows.filter(r=>ids.includes(r.id));
  if(chosen.length!==ids.length||typeof x.pinned!=="boolean")throw new InputError("所选资源或置顶操作无效");
  for(const r of chosen){const p={kind:"pin",name:r.upstream_url,value:"1"};if(x.pinned)put(p);else remove(p);}
 }else if(action==="renameTag"||action==="deleteTag"){
  const from=tag(x.from),to=action==="renameTag"?tag(x.to):null;
  if(from===to)throw new InputError("名称相同");
  for(const r of rows)if(tags(r.tags).includes(from))touch(r,r.category,[...new Set(tags(r.tags).flatMap(t=>t!==from?[t]:to?[to]:[]))].join(", "));
  const source=prefs.find(p=>p.kind==="tag"&&p.name===from);
  if(source){remove(source);if(to){const target={...source,name:to};if(!next.has(key(target)))put(target);}}
 }else{
  const from=category(x.from),to=category(x.to);
  const inside=(s:string)=>s===from||s.startsWith(from+" / ");
  if(inside(to))throw new InputError("目标不能是来源分类或其子分类");
  const map=(s:string)=>action==="deleteCategory"?to:category(to+s.slice(from.length));
  for(const r of rows)if(inside(r.category))touch(r,map(r.category),r.tags);
  const sources=prefs.filter(p=>p.kind==="category"&&inside(p.name));
  for(const p of sources)remove(p);
  if(action==="renameCategory")for(const p of sources){const target={...p,name:map(p.name)};if(!next.has(key(target)))put(target);}
 }
 if(next.size>MAX)throw new InputError("配置超过2000条");
 const removed=prefs.filter(p=>!next.has(key(p)));
 const added=[...next.values()].filter(p=>previous.get(key(p))?.value!==p.value);
 const snapshot={rows,prefs,action,changes,removed,added};
 const sha=await digest(snapshot);
 const total=changes.length+removed.length+added.length;
 if(x.preview===true)return {state:"preview",count:changes.length,preferenceCount:removed.length+added.length,sha,items:changes.slice(0,30),preferences:[...removed.map(p=>({...p,operation:"移除"})),...added.map(p=>({...p,operation:"新增"}))].slice(0,30),truncated:changes.length>30||removed.length+added.length>30};
 if(x.confirm!==sha)throw new InputError("资源或配置已变化，请重新预览");
 if(!total)return {state:"saved",changed:0,preferencesChanged:0};
 if(!db.batch)throw new Error("Transactional library operations unavailable");
 const encode=(v:unknown)=>{const s=JSON.stringify(v);if(new TextEncoder().encode(s).length>512*1024)throw new InputError("计划过大，请缩小范围");return s;};
 // One D1 batch transaction. A deliberate CHECK violation aborts the entire transaction if either source table changed since the read.
 const guard="INSERT INTO library_preferences(kind,name,value) SELECT 'invalid_guard','','' WHERE (SELECT count(*) FROM resources)<>(SELECT count(*) FROM json_each(?)) OR EXISTS(SELECT 1 FROM json_each(?) j LEFT JOIN resources r ON r.id=json_extract(j.value,'$.id') AND r.upstream_url=json_extract(j.value,'$.upstream_url') AND r.category=json_extract(j.value,'$.category') AND r.tags=json_extract(j.value,'$.tags') WHERE r.id IS NULL) OR (SELECT count(*) FROM library_preferences)<>(SELECT count(*) FROM json_each(?)) OR EXISTS(SELECT 1 FROM json_each(?) j LEFT JOIN library_preferences p ON p.kind=json_extract(j.value,'$.kind') AND p.name=json_extract(j.value,'$.name') AND p.value=json_extract(j.value,'$.value') WHERE p.kind IS NULL)";
 const update="WITH p AS MATERIALIZED (SELECT json_extract(value,'$.id') id,json_extract(value,'$.category') category,json_extract(value,'$.tags') tags FROM json_each(?)) UPDATE resources SET category=(SELECT category FROM p WHERE p.id=resources.id),tags=(SELECT tags FROM p WHERE p.id=resources.id) WHERE id IN(SELECT id FROM p)";
 const del="DELETE FROM library_preferences WHERE EXISTS(SELECT 1 FROM json_each(?) j WHERE kind=json_extract(j.value,'$.kind') AND name=json_extract(j.value,'$.name'))";
 const insert="INSERT INTO library_preferences(kind,name,value) SELECT json_extract(value,'$.kind'),json_extract(value,'$.name'),json_extract(value,'$.value') FROM json_each(?) WHERE 1 ON CONFLICT(kind,name) DO UPDATE SET value=excluded.value";
 try{
  const result=await db.batch([db.prepare(guard).bind(encode(rows),encode(rows),encode(prefs),encode(prefs)),db.prepare(update).bind(encode(changes)),db.prepare(del).bind(encode(removed)),db.prepare(insert).bind(encode(added))]);
  if(result.length!==4||result.some(r=>!r.success))throw Error("Batch failed");
 }catch(e){if(e instanceof InputError)throw e;throw new InputError("资源或配置已变化，或事务未完成，请重新预览核对");}
 return {state:"saved",changed:changes.length,preferencesChanged:removed.length+added.length};
}

export async function searchLibrary(db:Database,q:URLSearchParams){
 const offset=Number(q.get("offset")||0);if(!Number.isSafeInteger(offset)||offset<0||offset>100000)throw new InputError("分页无效");
 const query=(q.get("q")||"").trim().slice(0,150),c=(q.get("category")||"").slice(0,60),t=(q.get("tag")||"").slice(0,60),mode=q.get("mode")||"",status=q.get("status")||"",lang=(q.get("language")||"").trim().slice(0,80),pin=q.get("pinned")||"",backup=q.get("backup")||"";
 if(mode&&!["star","fork","mirror","snapshot"].includes(mode)||status&&!["registered","paused"].includes(status)||pin&&!["yes","no"].includes(pin)||backup&&!["yes","no"].includes(backup))throw new InputError("筛选无效");
 const w:string[]=[],a:(string|number)[]=[];
 const saved="EXISTS(SELECT 1 FROM mirror_jobs j WHERE j.resource_id=r.id AND j.publish=1 AND j.conclusion='success')";
 if(query){w.push("instr(lower(r.upstream_url||' '||r.category||' '||r.tags||' '||r.notes||' '||coalesce(m.description,'')||' '||coalesce(m.language,'')),lower(?))>0");a.push(query);}
 if(c){w.push("(r.category=? OR substr(r.category,1,length(?)+3)=?||' / ')");a.push(c,c,c);}
 if(t){w.push("EXISTS(SELECT 1 FROM json_each('['||replace(json_quote(r.tags),',','\",\"')||']') jt WHERE trim(jt.value)=?)");a.push(t);}
 if(mode){w.push("r.mode=?");a.push(mode);}if(status){w.push("r.status=?");a.push(status);}
 if(lang){w.push("lower(m.language)=lower(?)");a.push(lang);}
 if(pin)w.push(pin==="yes"?"p.name IS NOT NULL":"p.name IS NULL");
 if(backup)w.push(backup==="yes"?saved:"NOT "+saved);
 const orders:Record<string,string>={newest:"r.id DESC",oldest:"r.id ASC",name:"r.upstream_url ASC",stars:"coalesce(m.stars,-1) DESC,r.id DESC",checked:"coalesce(m.checked_at,'') DESC,r.id DESC"};
 const sort=q.get("sort")||"newest";
 const order=sort==="recent"?orders.newest:"pinned DESC,"+(Object.hasOwn(orders,sort)?orders[sort]:orders.newest);
 // Compute the filtered totals in the same read as the page, before LIMIT.
 const rows=await all<Record<string,unknown>&{matched:number;paused_count:number;pinned_count:number}>(db,"SELECT count(*) OVER() matched,sum(r.status='paused') OVER() paused_count,count(p.name) OVER() pinned_count,r.*,m.description,m.language,m.stars,m.license,m.topics,m.suggested_category,m.checked_at,CASE WHEN p.name IS NULL THEN 0 ELSE 1 END pinned,CASE WHEN "+saved+" THEN 1 ELSE 0 END backed_up FROM resources r LEFT JOIN resource_metadata m ON m.resource_id=r.id LEFT JOIN library_preferences p ON p.kind='pin' AND p.name=r.upstream_url"+(w.length?" WHERE "+w.join(" AND "):"")+" ORDER BY "+order+" LIMIT 13 OFFSET ?",...a,offset);
 const first=rows[0];
 const summary=first?{total:first.matched,paused:first.paused_count,pinned:first.pinned_count}:offset?null:{total:0,paused:0,pinned:0};
 return {resources:rows.slice(0,12).map(({matched,paused_count,pinned_count,...resource})=>resource),summary,nextOffset:rows.length>12?offset+12:null};
}
