import {Database,InputError,normalize} from "./resources";
import {checksum} from "./backup";
const MAX_NOTES=100,MAX_REVISIONS=30,MAX_BYTES=1024*1024;
const COLS="id,revision,title,body,resource_url,kind,state,favorite,related,updated_at";
const LATEST="SELECT k.* FROM knowledge_revisions k WHERE k.revision=(SELECT MAX(v.revision) FROM knowledge_revisions v WHERE v.id=k.id)";
const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
const kinds=["note","guide","usage","release","ai"],states=["unread","reading","done","archived"];
type Row={id:string;revision:number;title:string;body:string;resource_url:string;kind:string;state:string;favorite:number;related:string;updated_at:string};
async function all<T>(db:Database,q:string,...v:(string|number)[]){const r=await db.prepare(q).bind(...v).all<T>();if(!r.success)throw Error("Knowledge read failed");return r.results;}
async function write(db:Database,q:string,...v:(string|number)[]){const r=await db.prepare(q).bind(...v).run();if(!r.success)throw Error("Knowledge write failed");return r.meta.changes;}
function object(x:unknown){if(!x||typeof x!=="object"||Array.isArray(x))throw new InputError("无效知识库数据");return x as Record<string,unknown>;}
function string(x:unknown,max:number,empty=false){if(typeof x!=="string"||x.length>max||(!empty&&!x.trim())||x.includes("\0"))throw new InputError("文字为空或超出长度限制");return x;}
function id(x:unknown){if(typeof x!=="string"||!UUID.test(x))throw new InputError("无效笔记标识");return x;}
function repo(x:unknown,empty=false){if(empty&&x==="")return "";const url=normalize({url:x,mode:"star"}).url;if(url!==x)throw new InputError("请使用规范 GitHub 仓库地址");return url;}
function revision(x:unknown,min=1){if(typeof x!=="number"||!Number.isInteger(x)||x<min||x>MAX_REVISIONS)throw new InputError("无效版本号");return x;}
function fields(x:Record<string,unknown>){
 const title=string(x.title,120).trim(),body=string(x.body,8000,true),resource_url=repo(x.resource_url,true);
 if(typeof x.kind!=="string"||!kinds.includes(x.kind)||typeof x.state!=="string"||!states.includes(x.state)||![0,1].includes(x.favorite as number))throw new InputError("无效笔记类型、阅读状态或收藏状态");
 if(!Array.isArray(x.related)||x.related.length>8)throw new InputError("最多关联8个项目");
 const related=[...new Set(x.related.map(v=>repo(v)))].sort();if(resource_url&&related.includes(resource_url))throw new InputError("关联项目不能重复主项目");
 return {title,body,resource_url,kind:x.kind,state:x.state,favorite:x.favorite as number,related:JSON.stringify(related)};
}
const values=(r:Row)=>[r.id,r.revision,r.title,r.body,r.resource_url,r.kind,r.state,r.favorite,r.related,r.updated_at];
function publicRow(r:Row){return {...r,related:JSON.parse(r.related) as string[]};}
function bytes(v:unknown){return new TextEncoder().encode(JSON.stringify(v)).length;}
export async function knowledgeList(db:Database,q:URLSearchParams){
 const keyword=string(q.get("q")||"",120,true).trim().toLowerCase(),kind=q.get("kind")||"",state=q.get("state")||"",resource=q.get("resource")||"",favorite=q.get("favorite")||"";
 const offset=Number(q.get("offset")||0);
 if((kind&&!kinds.includes(kind))||(state&&!states.includes(state))||!["","1"].includes(favorite)||!Number.isInteger(offset)||offset<0||offset>100)throw new InputError("无效筛选");
 if(resource)repo(resource);
 const filter="(?='' OR instr(lower(title||' '||body||' '||resource_url||' '||related),?)>0) AND (?='' OR kind=?) AND (?='' OR state=?) AND (?='' OR resource_url=? OR EXISTS(SELECT 1 FROM json_each(related) WHERE value=?)) AND (?='' OR favorite=1)";
 const rows=await all<Row>(db,"SELECT * FROM ("+LATEST+") WHERE "+filter+" ORDER BY favorite DESC,updated_at DESC,id LIMIT 21 OFFSET ?",keyword,keyword,kind,kind,state,state,resource,resource,resource,favorite,offset);
 return {items:rows.slice(0,20).map(r=>({...publicRow(r),body:r.body.slice(0,240)})),nextOffset:rows.length>20?offset+20:null,limits:{notes:MAX_NOTES,revisions:MAX_REVISIONS}};
}
export async function knowledgeDetail(db:Database,note:unknown){
 const rows=await all<Row>(db,"SELECT "+COLS+" FROM knowledge_revisions WHERE id=? ORDER BY revision DESC",id(note));
 if(!rows.length)throw new InputError("笔记不存在");
 return {note:publicRow(rows[0]),history:rows.map(publicRow)};
}
async function save(db:Database,x:Record<string,unknown>){
 const key=id(x.id),expected=revision(x.expected,0),f=fields(x);
 if(expected===MAX_REVISIONS)throw new InputError("已达30个版本，请导出后新建笔记");
 const row:Row={id:key,revision:expected+1,...f,updated_at:new Date().toISOString()};
 // A single conditional statement prevents stale edits, duplicate create, and cap races.
 const changed=await write(db,"INSERT INTO knowledge_revisions("+COLS+") SELECT ?,?,?,?,?,?,?,?,?,? WHERE COALESCE((SELECT MAX(revision) FROM knowledge_revisions WHERE id=?),0)=? AND (? > 0 OR (SELECT COUNT(DISTINCT id) FROM knowledge_revisions)<?) ON CONFLICT(id,revision) DO NOTHING",...values(row),key,expected,expected,MAX_NOTES);
 if(!changed)throw new InputError("版本已变化或笔记已达上限；请重新读取，不覆盖已有笔记");
 return {note:publicRow(row)};
}
function mdText(v:string){return v.replace(/[\r\n]/g," ").replace(/[&<>]/g,c=>c==="&"?"&amp;":c==="<"?"&lt;":"&gt;").replace(/[\\*_\[\]#|]/g,"\\$&");}
function markdown(r:Row){const related=JSON.parse(r.related) as string[];return ["# "+mdText(r.title),"","类型："+r.kind+" · 阅读："+r.state+" · 版本："+r.revision,"更新时间："+r.updated_at,...(r.resource_url?["","项目："+r.resource_url]:[]),...(related.length?["","关联项目：",...related.map(v=>"- "+v)]:[]),"","---","",r.body,""].join("\n");}
export async function knowledgeExport(db:Database,q:URLSearchParams){
 if(q.get("format")==="md"){
  const r=(await all<Row>(db,"SELECT "+COLS+" FROM knowledge_revisions WHERE id=? ORDER BY revision DESC LIMIT 1",id(q.get("id"))))[0];
  if(!r)throw new InputError("笔记不存在");return {body:markdown(r),extension:"md",filename:"repovault-note-"+r.id+".md",type:"text/markdown;charset=utf-8"};
 }
 if(q.get("format")!=="json")throw new InputError("无效导出格式");
 const key=q.get("id");const rows=key?await all<Row>(db,"SELECT "+COLS+" FROM knowledge_revisions WHERE id=? ORDER BY revision",id(key)):await all<Row>(db,"SELECT "+COLS+" FROM knowledge_revisions ORDER BY id,revision LIMIT 3001");
 if(key&&!rows.length)throw new InputError("笔记不存在");
 if(rows.length>3000)throw new InputError("知识库超过容量限制");
 const payload={format:"repovault-knowledge",schemaVersion:1,rows:rows.map(publicRow)},bundle={payload,sha256:await checksum(payload)};
 if(bytes(bundle)>MAX_BYTES)throw new InputError("知识库超过1 MiB，按单笔记分批导出");
 return {body:JSON.stringify(bundle),extension:"json",filename:key?"repovault-note-"+key+".json":"repovault-knowledge.json",type:"application/json"};
}
async function importPlan(db:Database,bundle:unknown){
 const wrapper=object(bundle),payload=object(wrapper.payload);
 if(Object.keys(wrapper).length!==2||Object.keys(payload).length!==3||payload.format!=="repovault-knowledge"||payload.schemaVersion!==1||!Array.isArray(payload.rows)||payload.rows.length>3000||bytes(wrapper)>MAX_BYTES||wrapper.sha256!==await checksum(payload))throw new InputError("知识库备份格式或 SHA-256 无效");
 const grouped=new Map<string,Row[]>();
 for(const item of payload.rows){
  const x=object(item),key=id(x.id),rev=revision(x.revision),date=string(x.updated_at,30);
  if(!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(date)||!Number.isFinite(Date.parse(date)))throw new InputError("无效历史日期");
  if(Object.keys(x).length!==10||new Date(date).toISOString()!==date)throw new InputError("知识历史字段或日期无效");
  const f=fields(x);
  if(f.title!==x.title||f.related!==JSON.stringify(x.related))throw new InputError("笔记标题或关联项目不符合导出格式，无法原样恢复");
  const list=grouped.get(key)||[];list.push({id:key,revision:rev,...f,updated_at:date});grouped.set(key,list);
 }
 if(grouped.size>MAX_NOTES)throw new InputError("笔记超出容量");
 for(const group of grouped.values()){group.sort((a,b)=>a.revision-b.revision);if(group.some((r,i)=>r.revision!==i+1))throw new InputError("历史版本缺失或重复");}
 // Revisions are append-only. Bind the proof to the same snapshot used to
 // decide which notes to skip, including edits that leave the IDs unchanged.
 const snapshot=await all<{id:string;revision:number;n:number}>(db,"SELECT id,MAX(revision) revision,COUNT(*) n FROM knowledge_revisions GROUP BY id ORDER BY id");
 const existing=new Set(snapshot.map(x=>x.id)),before=snapshot.reduce((n,x)=>n+x.n,0);
 const missing=[...grouped].filter(([k])=>!existing.has(k)),rows=missing.flatMap(([,v])=>v);
 if(existing.size+missing.length>MAX_NOTES)throw new InputError("导入后超出笔记上限");
 return {rows,before,sha256:wrapper.sha256,add:missing.length,skip:grouped.size-missing.length,confirm:await checksum({sha:wrapper.sha256,snapshot})};
}
export async function knowledgeAction(db:Database,input:unknown){
 const x=object(input);
 if(x.action==="save")return save(db,x);
 if(x.action==="importPreview"||x.action==="importConfirm"){
  const p=await importPlan(db,x.bundle);if(x.action==="importPreview")return {add:p.add,skip:p.skip,revisions:p.rows.length,confirm:p.confirm,sha256:p.sha256};
  if(x.confirm!==p.confirm)throw new InputError("导入预览已变化，请重新预览");
  if(!p.rows.length)return {inserted:0,skipped:p.skip,revisions:0,sha256:p.sha256};
  // Check all new identifiers and capacity in one atomic statement, no partial imports.
  const data=JSON.stringify(p.rows);
  const sql="WITH incoming AS MATERIALIZED (SELECT json_extract(value,'$.id') id,json_extract(value,'$.revision') revision,json_extract(value,'$.title') title,json_extract(value,'$.body') body,json_extract(value,'$.resource_url') resource_url,json_extract(value,'$.kind') kind,json_extract(value,'$.state') state,json_extract(value,'$.favorite') favorite,json_extract(value,'$.related') related,json_extract(value,'$.updated_at') updated_at FROM json_each(?)) INSERT INTO knowledge_revisions("+COLS+") SELECT "+COLS+" FROM incoming WHERE NOT EXISTS(SELECT 1 FROM knowledge_revisions k JOIN incoming i ON k.id=i.id) AND (SELECT COUNT(DISTINCT id) FROM knowledge_revisions)+(SELECT COUNT(DISTINCT id) FROM incoming)<=? AND (SELECT COUNT(*) FROM knowledge_revisions)=?";
  const changed=await write(db,sql,data,MAX_NOTES,p.before);
  if(changed!==p.rows.length)throw new InputError("导入结果未确认或存在并发冲突，请重新核对");
  return {inserted:p.add,skipped:p.skip,revisions:changed,sha256:p.sha256};
 }
 throw new InputError("无效知识库操作");
}
