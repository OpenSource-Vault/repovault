import {Database,InputError,normalize} from "./resources";
import {validatePreference,Preference} from "./library";
const LIMIT=2000, BYTES=1024*1024;
const TABLES={
 resources:["id","upstream_url","mode","category","tags","notes","status","created_at"],
 resource_metadata:["resource_id","description","language","stars","license","topics","suggested_category","checked_at"],
 mirror_jobs:["id","resource_id","source","target","publish","state","run_id","conclusion","created_at","updated_at"],
 archive_jobs:["id","resource_id","source","target","publish","state","run_id","conclusion","archive_url","created_at","updated_at","release_id","asset_id"],
 mirror_monitor:["resource_id","mode","revision","checked_at","state","detail","last_attempt"],
 resource_operations:["resource_id","kind","state","target","detail","updated_at"],
 repositories:["id","upstream_url","destination","mode","status","license","created_at"],
 sync_runs:["id","repository_id","status","started_at","finished_at","message"],
 audit_events:["id","created_at","kind","resource_id","detail"]
} as const;
const PREF_COLS=["kind","name","value"] as const;
const TABLES_V2={...TABLES,library_preferences:PREF_COLS};
type Table=keyof typeof TABLES;
type Tables=Record<Table,Record<string,unknown>[]> & {library_preferences?:Record<string,unknown>[]};
type Payload={format:"repovault-backup";schemaVersion:1|2;createdAt:string;tables:Tables};
async function all<T>(db:Database,sql:string,...args:(string|number)[]){
 const r=await db.prepare(sql).bind(...args).all<T>();if(!r.success)throw Error("Backup database read failed");return r.results;
}
export async function checksum(value:unknown){
 const encoded=new TextEncoder().encode(JSON.stringify(value));
 return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",encoded)),x=>x.toString(16).padStart(2,"0")).join("");
}
export async function exportBackup(db:Database){
 const entries=Object.entries(TABLES) as [Table,readonly string[]][];
 // D1 restricts compound SELECT terms. Keep each group and the outer compound below that limit.
 // A single SQL statement still gives a consistent snapshot.
 const parts=entries.map(([table,cols])=>"SELECT '"+table+"' AS name,json_object("+cols.map(c=>"'"+c+"',"+c).join(",")+") AS row_json FROM "+table);
 const groups:string[]=[];
 for(let i=0;i<parts.length;i+=3)groups.push("SELECT name,row_json FROM ("+parts.slice(i,i+3).join(" UNION ALL ")+")");
 const sql="SELECT name,row_json FROM ("+groups.join(" UNION ALL ")+") UNION ALL SELECT 'library_preferences' AS name,json_object('kind',kind,'name',name,'value',value) AS row_json FROM library_preferences LIMIT "+(LIMIT+1);
 const rows=await all<{name:Table|"library_preferences";row_json:string}>(db,sql);
 if(rows.length>LIMIT)throw new InputError("备份超过2000行上限；没有生成不完整文件，请使用离线迁移方案");
 const tables=Object.fromEntries([...entries.map(([name])=>[name,[]]),["library_preferences",[]]]) as unknown as Tables;
 let total=0;
 for(const row of rows){total+=new TextEncoder().encode(row.row_json).byteLength;if(total>BYTES)throw new InputError("备份超过1 MiB上限；没有生成不完整文件");tables[row.name]!.push(JSON.parse(row.row_json));}
 // SQL row order is not guaranteed. Normalize the order before sealing the raw payload,
 // so confirming an unchanged preview cannot fail solely because query order changed.
 for(const rows of Object.values(tables))rows!.sort((a,b)=>{const x=JSON.stringify(a),y=JSON.stringify(b);return x<y?-1:x>y?1:0;});
 const version=tables.library_preferences!.length?2:1;if(version===1)delete tables.library_preferences;
 const payload:Payload={format:"repovault-backup",schemaVersion:version,createdAt:new Date().toISOString(),tables};
 const digest=await checksum(payload),result={payload,sha256:digest};
 if(new TextEncoder().encode(JSON.stringify(result)).byteLength>BYTES)throw new InputError("备份超过1 MiB上限");
 return result;
}
export async function indexFingerprint(tables:Tables){
 const ordered=Object.fromEntries(Object.entries(tables.library_preferences?TABLES_V2:TABLES).map(([name,cols])=>[name,tables[name as keyof Tables]!.map(row=>JSON.stringify(Object.fromEntries(cols.map(c=>[c,row[c]])))).sort()]));
 return checksum(ordered);
}
export async function indexSnapshot(db:Database){
 const backup=await exportBackup(db);
 const tables=backup.payload.tables;
 const counts=Object.fromEntries(Object.entries(tables).map(([name,rows])=>[name,rows!.length]));
 return {backup,contentSha256:await indexFingerprint(tables),bytes:new TextEncoder().encode(JSON.stringify(backup)).byteLength,counts,totalRows:Object.values(counts).reduce((a,b)=>a+b,0)};
}
function object(x:unknown):x is Record<string,unknown>{return Boolean(x)&&typeof x==="object"&&!Array.isArray(x);}
function validResourceDate(value:unknown){
 if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(value))return false;
 const iso=value.replace(" ","T")+".000Z",time=Date.parse(iso);
 return Number.isFinite(time)&&new Date(time).toISOString()===iso;
}
async function validate(input:unknown){
 if(!object(input)||!object(input.payload)||typeof input.sha256!=="string"||! /^[a-f0-9]{64}$/.test(input.sha256))throw new InputError("无效备份格式");
 const p=input.payload;
 if(Object.keys(input).length!==2||Object.keys(p).length!==4||new TextEncoder().encode(JSON.stringify(input)).byteLength>BYTES)throw new InputError("归档结构或大小无效");
 if(p.format!=="repovault-backup"||![1,2].includes(Number(p.schemaVersion))||typeof p.schemaVersion!=="number"||typeof p.createdAt!=="string"||!Number.isFinite(Date.parse(p.createdAt))||!object(p.tables))throw new InputError("不支持的备份版本");
 const spec=p.schemaVersion===2?TABLES_V2:TABLES;
 if(Object.keys(p.tables).length!==Object.keys(spec).length)throw new InputError("备份表集合不完整");
 let count=0;
 for(const [name,cols] of Object.entries(spec)){
  const rows=p.tables[name];if(!Array.isArray(rows))throw new InputError("缺少业务表："+name);
  count+=rows.length;
  if(count>LIMIT)throw new InputError("备份超过行数限制");
  for(const row of rows)if(!object(row)||Object.keys(row).length!==cols.length||!cols.every(c=>Object.hasOwn(row,c))||Object.values(row).some(v=>v!==null&&typeof v!=="string"&&typeof v!=="number"))throw new InputError("业务表字段不匹配："+name);
 }
 if(await checksum(p)!==input.sha256)throw new InputError("SHA-256 校验不一致，拒绝恢复");
 const rows=p.tables.resources as Record<string,unknown>[],seen=new Set<string>(),ids=new Set<number>();
 const items=rows.map(r=>{
  if(typeof r.id!=="number"||!Number.isSafeInteger(r.id)||r.id<1||ids.has(r.id))throw new InputError("资源 ID 无效或重复");
  ids.add(r.id);
  if(typeof r.tags!=="string"||r.tags.length>600||typeof r.notes!=="string"||r.notes.length>2000||!validResourceDate(r.created_at)||!["registered","paused"].includes(String(r.status)))throw new InputError("资源字段无效");
  const x=normalize({url:r.upstream_url,mode:r.mode,category:r.category,notes:r.notes,tags:""});
  if(x.url!==r.upstream_url||seen.has(x.url))throw new InputError("资源链接不规范或重复");
  seen.add(x.url);
  return {url:x.url,mode:x.mode,category:x.category,tags:r.tags,notes:r.notes,created_at:r.created_at};
 });
 const preferences:Preference[]=[],prefKeys=new Set<string>();
 if(p.schemaVersion===2)for(const raw of p.tables.library_preferences as unknown[]){
  const pref=validatePreference(raw),key=JSON.stringify([pref.kind,pref.name]);
  if(pref.name!==(raw as Preference).name)throw new InputError("资源库配置名称不规范");
  if(prefKeys.has(key)||pref.kind==="pin"&&!seen.has(pref.name))throw new InputError("资源库配置重复或引用缺失");
  prefKeys.add(key);preferences.push(pref);
 }
 const counts=Object.fromEntries(Object.keys(spec).map(k=>[k,(p.tables as Tables)[k as keyof Tables]!.length]));
 return {items,preferences,counts,sha256:input.sha256,createdAt:p.createdAt};
}
export async function verifyIndexBackup(input:unknown){
 const v=await validate(input);
 const backup=input as {payload:Payload;sha256:string};
 return {sha256:v.sha256,createdAt:v.createdAt,contentSha256:await indexFingerprint(backup.payload.tables)};
}
// Keep only row positions and comparison flags. The preview never returns
// existing note contents or preference values. Both sets share one SQL snapshot.
async function restorePlan(db:Database,v:Awaited<ReturnType<typeof validate>>){
 const matches=await all<{kind:string;idx:number;different:number}>(db,`
  SELECT 'resource' kind,j.key idx,
   (r.mode<>json_extract(j.value,'$.mode') OR r.category<>json_extract(j.value,'$.category')
    OR r.tags<>json_extract(j.value,'$.tags') OR r.notes<>json_extract(j.value,'$.notes')) different
   FROM json_each(?) j JOIN resources r ON r.upstream_url=json_extract(j.value,'$.url')
  UNION ALL
  SELECT 'preference',j.key,p.value<>json_extract(j.value,'$.value')
   FROM json_each(?) j JOIN library_preferences p ON p.kind=json_extract(j.value,'$.kind') AND p.name=json_extract(j.value,'$.name')
  ORDER BY kind,idx`,JSON.stringify(v.items),JSON.stringify(v.preferences));
 const resources=new Set<number>(),preferences=new Set<number>();
 let resourceConflicts=0,preferenceConflicts=0;
 for(const match of matches){
  if(match.kind==="resource"){resources.add(match.idx);resourceConflicts+=match.different;}
  else{preferences.add(match.idx);preferenceConflicts+=match.different;}
 }
 const planSha256=await checksum({sha256:v.sha256,rows:matches.map(m=>[m.kind,m.idx,m.different])});
 return {resources,preferences,resourceConflicts,preferenceConflicts,planSha256};
}
export async function previewRestore(db:Database,input:unknown){
 const v=await validate(input),p=await restorePlan(db,v);
 return {sha256:v.sha256,planSha256:p.planSha256,createdAt:v.createdAt,counts:v.counts,
  add:v.items.length-p.resources.size,skip:p.resources.size,resourceConflicts:p.resourceConflicts,
  preferencesAdd:v.preferences.length-p.preferences.size,preferencesSkip:p.preferences.size,preferenceConflicts:p.preferenceConflicts,
  restoreStatus:"paused",history:"reference_only"};
}
export async function restoreBackup(db:Database,input:unknown){
 if(!object(input)||typeof input.confirm!=="string")throw new InputError("请先预检并确认校验值");
 const v=await validate(input.backup);
 if(input.confirm!==v.sha256)throw new InputError("确认值不一致");
 // Legacy clients confirm the file only. Current clients also bind the
 // exact set of approved additions. A concurrent deletion must not expand it.
 const plan=input.planSha256===undefined?null:await restorePlan(db,v);
 if(plan&&input.planSha256!==plan.planSha256)throw new InputError("恢复范围已变化，请重新预检");
 const approvedItems=plan?v.items.filter((_,i)=>!plan.resources.has(i)):v.items;
 const approvedPrefs=plan?v.preferences.filter((_,i)=>!plan.preferences.has(i)):v.preferences;
 // Never import task success, active jobs, credentials or scheduler state. New local rows start paused.
 const resources=db.prepare("INSERT INTO resources(upstream_url,mode,category,tags,notes,status,created_at) SELECT json_extract(value,'$.url'),json_extract(value,'$.mode'),json_extract(value,'$.category'),json_extract(value,'$.tags'),json_extract(value,'$.notes'),'paused',json_extract(value,'$.created_at') FROM json_each(?) WHERE 1 ON CONFLICT(upstream_url) DO NOTHING RETURNING id").bind(JSON.stringify(approvedItems));
 const statements=[resources];
 if(approvedPrefs.length)statements.push(db.prepare("INSERT INTO library_preferences(kind,name,value) SELECT json_extract(value,'$.kind'),json_extract(value,'$.name'),json_extract(value,'$.value') FROM json_each(?) j WHERE json_extract(j.value,'$.kind')<>'pin' OR EXISTS(SELECT 1 FROM resources r WHERE r.upstream_url=json_extract(j.value,'$.name')) ON CONFLICT(kind,name) DO NOTHING RETURNING name").bind(JSON.stringify(approvedPrefs)));
 // Restore v2 resources and preferences in the same D1 transaction. RETURNING
 // counts only new rows, including when another restore won the race.
 if(statements.length>1&&!db.batch)throw new InputError("当前数据库不支持原子恢复，未写入");
 const results=statements.length>1?await db.batch!(statements):[await resources.all()];
 if(results.length!==statements.length||results.some(r=>!r.success||!Array.isArray(r.results)))
  throw new InputError("恢复结果未确认，请重新预检");
 const inserted=results[0].results!,prefs=results[1]?.results??[];
 return {inserted:inserted.length,skipped:v.items.length-inserted.length,preferencesInserted:prefs.length,preferencesSkipped:v.preferences.length-prefs.length,
  recheck:Boolean(plan&&(approvedItems.length!==inserted.length||approvedPrefs.length!==prefs.length)),
  restoredStatus:"paused",history:"reference_only"};
}
export async function auditEvent(db:Database,kind:string,id:number,detail:string){
 const r=await db.prepare("INSERT INTO audit_events(kind,resource_id,detail) VALUES(?,?,?)").bind(kind,id,detail).run();
 if(!r.success)throw Error("Audit write failed");
}
export function auditRoute(path:string,method:string):{kind:string;id:number}|null{
 if(!["POST","PATCH"].includes(method))return null;
 if(path==="/api/resources")return {kind:"resource_register",id:0};
 if(path==="/api/resources/bulk")return {kind:"resource_bulk",id:0};
 if(path==="/api/backup/restore")return {kind:"backup_restore",id:0};
 if(path==="/api/jobs"||path==="/api/archives")return {kind:path.endsWith("jobs")?"mirror_request":"archive_request",id:0};
 if(/^\/api\/(jobs|archives)\/[0-9a-f-]{36}\/refresh$/.test(path))return {kind:"task_reconcile",id:0};
 const m=/^\/api\/(resources|targets|monitor)\/([1-9][0-9]*)(?:\/(metadata|operations|check))?$/.exec(path);
 if(!m)return null;
 const id=Number(m[2]);if(!Number.isSafeInteger(id))return null;
 return {kind:m[1]+(m[3]?"_"+m[3]:"_change"),id};
}
export async function listAudit(db:Database,before:number){
 if(!Number.isSafeInteger(before)||before<0)throw new InputError("Invalid audit cursor");
 const rows=await all<{id:number;created_at:string;kind:string;resource_id:number;detail:string}>(db,"SELECT id,created_at,kind,resource_id,detail FROM audit_events WHERE (?=0 OR id<?) ORDER BY id DESC LIMIT 31",before,before);
 return {events:rows.slice(0,30),next:rows.length>30?rows[29].id:null};
}
