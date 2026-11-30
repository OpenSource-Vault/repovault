import {Database,InputError,normalize} from "./resources";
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
type Table=keyof typeof TABLES;
type Tables=Record<Table,Record<string,unknown>[]>;
type Payload={format:"repovault-backup";schemaVersion:1;createdAt:string;tables:Tables};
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
 const sql=groups.join(" UNION ALL ")+" LIMIT "+(LIMIT+1);
 const rows=await all<{name:Table;row_json:string}>(db,sql);
 if(rows.length>LIMIT)throw new InputError("备份超过2000行上限；没有生成不完整文件，请使用离线迁移方案");
 const tables=Object.fromEntries(entries.map(([name])=>[name,[]])) as unknown as Tables;
 let total=0;
 for(const row of rows){total+=new TextEncoder().encode(row.row_json).byteLength;if(total>BYTES)throw new InputError("备份超过1 MiB上限；没有生成不完整文件");tables[row.name].push(JSON.parse(row.row_json));}
 // SQL row order is not guaranteed. Normalize the order before sealing the raw payload,
 // so confirming an unchanged preview cannot fail solely because query order changed.
 for(const rows of Object.values(tables))rows.sort((a,b)=>{const x=JSON.stringify(a),y=JSON.stringify(b);return x<y?-1:x>y?1:0;});
 const payload:Payload={format:"repovault-backup",schemaVersion:1,createdAt:new Date().toISOString(),tables};
 const digest=await checksum(payload),result={payload,sha256:digest};
 if(new TextEncoder().encode(JSON.stringify(result)).byteLength>BYTES)throw new InputError("备份超过1 MiB上限");
 return result;
}
export async function indexFingerprint(tables:Tables){
 const ordered=Object.fromEntries(Object.entries(TABLES).map(([name,cols])=>[name,tables[name as Table].map(row=>JSON.stringify(Object.fromEntries(cols.map(c=>[c,row[c]])))).sort()]));
 return checksum(ordered);
}
export async function indexSnapshot(db:Database){
 const backup=await exportBackup(db);
 const tables=backup.payload.tables;
 const counts=Object.fromEntries(Object.entries(tables).map(([name,rows])=>[name,rows.length]));
 return {backup,contentSha256:await indexFingerprint(tables),bytes:new TextEncoder().encode(JSON.stringify(backup)).byteLength,counts,totalRows:Object.values(counts).reduce((a,b)=>a+b,0)};
}
function object(x:unknown):x is Record<string,unknown>{return Boolean(x)&&typeof x==="object"&&!Array.isArray(x);}
async function validate(input:unknown){
 if(!object(input)||!object(input.payload)||typeof input.sha256!=="string"||! /^[a-f0-9]{64}$/.test(input.sha256))throw new InputError("无效备份格式");
 const p=input.payload;
 if(p.format!=="repovault-backup"||p.schemaVersion!==1||typeof p.createdAt!=="string"||!Number.isFinite(Date.parse(p.createdAt))||!object(p.tables))throw new InputError("不支持的备份版本");
 if(Object.keys(p.tables).length!==Object.keys(TABLES).length)throw new InputError("备份表集合不完整");
 let count=0;
 for(const [name,cols] of Object.entries(TABLES)){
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
  if(typeof r.tags!=="string"||r.tags.length>600||typeof r.notes!=="string"||r.notes.length>2000||typeof r.created_at!=="string"||! /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(r.created_at)||!["registered","paused"].includes(String(r.status)))throw new InputError("资源字段无效");
  const x=normalize({url:r.upstream_url,mode:r.mode,category:r.category,notes:r.notes,tags:""});
  if(x.url!==r.upstream_url||seen.has(x.url))throw new InputError("资源链接不规范或重复");
  seen.add(x.url);
  return {url:x.url,mode:x.mode,category:x.category,tags:r.tags,notes:r.notes,created_at:r.created_at};
 });
 const counts=Object.fromEntries(Object.keys(TABLES).map(k=>[k,(p.tables as Tables)[k as Table].length]));
 return {items,counts,sha256:input.sha256,createdAt:p.createdAt};
}
export async function verifyIndexBackup(input:unknown){
 const v=await validate(input);
 const backup=input as {payload:Payload;sha256:string};
 if(Object.keys(backup).length!==2||Object.keys(backup.payload).length!==4||new TextEncoder().encode(JSON.stringify(backup)).byteLength>BYTES)throw new InputError("归档结构或大小无效");
 return {sha256:v.sha256,createdAt:v.createdAt,contentSha256:await indexFingerprint(backup.payload.tables)};
}
export async function previewRestore(db:Database,input:unknown){
 const v=await validate(input);
 const rows=await all<{n:number}>(db,"SELECT COUNT(*) AS n FROM json_each(?) j JOIN resources r ON r.upstream_url=json_extract(j.value,'$.url')",JSON.stringify(v.items));
 const existing=rows[0].n;
 return {sha256:v.sha256,createdAt:v.createdAt,counts:v.counts,add:v.items.length-existing,skip:existing,restoreStatus:"paused",history:"reference_only"};
}
export async function restoreBackup(db:Database,input:unknown){
 if(!object(input)||typeof input.confirm!=="string")throw new InputError("请先预检并确认校验值");
 const v=await validate(input.backup);
 if(input.confirm!==v.sha256)throw new InputError("确认值不一致");
 // Never import task success, active jobs, credentials or scheduler state. New local rows start paused.
 const inserted=await all<{id:number}>(db,"INSERT INTO resources(upstream_url,mode,category,tags,notes,status,created_at) SELECT json_extract(value,'$.url'),json_extract(value,'$.mode'),json_extract(value,'$.category'),json_extract(value,'$.tags'),json_extract(value,'$.notes'),'paused',json_extract(value,'$.created_at') FROM json_each(?) WHERE 1 ON CONFLICT(upstream_url) DO NOTHING RETURNING id",JSON.stringify(v.items));
 return {inserted:inserted.length,skipped:v.items.length-inserted.length,restoredStatus:"paused",history:"reference_only"};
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
