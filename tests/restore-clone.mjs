// Synthetic, offline SQL disaster-recovery rehearsal. No production config,
// scheduler, access keys, uploaded files or remote D1 bindings.
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {randomUUID,createHash} from "node:crypto";
import {mkdtemp,readdir,readFile,writeFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join,resolve} from "node:path";
import wrangler from "wrangler";

const scratch=await mkdtemp(join(tmpdir(),"repovault-sql-"));
const configPath=join(scratch,"wrangler.json");
const binary=resolve("node_modules/wrangler/bin/wrangler.js");
const d1_databases=["ORIGINAL","CLONE"].map(binding=>({binding,database_id:randomUUID(),database_name:"test-"+binding.toLowerCase()}));
const run=(...args)=>execFileSync(process.execPath,[binary,"d1",...args,"--local","--config",configPath],{
 cwd:scratch,timeout:60000,stdio:["ignore","pipe","inherit"],
 env:{PATH:process.env.PATH,SYSTEMROOT:process.env.SYSTEMROOT,TMPDIR:scratch,TEMP:scratch,TMP:scratch,
   USERPROFILE:scratch,HOME:scratch,APPDATA:scratch,LOCALAPPDATA:scratch,XDG_CONFIG_HOME:scratch,WRANGLER_SEND_METRICS:"false",CLOUDFLARE_API_BASE_URL:"http://127.0.0.1:1/client/v4",CLOUDFLARE_API_TOKEN:"",CLOUDFLARE_ACCOUNT_ID:""}
});
let platform;
try{
 await writeFile(configPath,JSON.stringify({name:"repovault-clone-test",compatibility_date:"2025-01-01",d1_databases}));
 const files=(await readdir("migrations")).filter(s=>s.endsWith(".sql")).sort();
 const migrations=await Promise.all(files.map(f=>readFile(join("migrations",f),"utf8")));
 const seed=[
  "INSERT INTO resources(upstream_url,mode,tags,notes,status) VALUES('https://github.com/example/test','mirror','Swift','测试 ''a''; Ω','paused');",
  "INSERT INTO resources(id,upstream_url,mode,tags,notes,status) VALUES(37,'https://github.com/example/another','snapshot','多语言','line 1'||char(10)||'line 2 · 🧭','paused');",
  "INSERT INTO library_preferences VALUES('tag','Swift','blue');",
  "INSERT INTO mirror_jobs(id,resource_id,source,target,publish,state) VALUES('original',1,'example/test','test',0,'unknown');",
  "INSERT INTO automation_queue(id,resource_id,source,target,strategy,retry_limit,phase,state,job_id,created_at,updated_at) VALUES('q',1,'example/test','test','code',0,'validate','blocked','original',1,1);",
  "INSERT INTO automation_attempts VALUES('original','q',1);",
  "INSERT INTO automation_policies(queue_id,resource_id,updated_at) VALUES('q',1,1);",
  "INSERT INTO repositories(upstream_url,mode) VALUES('https://github.com/example/test','mirror');",
  "INSERT INTO sync_runs(repository_id,status,message) VALUES(1,'failed','local sample');",
  "INSERT INTO mirror_monitor(resource_id) VALUES(1);",
  "INSERT INTO archive_jobs(id,resource_id,source,target,publish,state,release_id) VALUES('archived',1,'example/test','test',1,'rejected',123);",
  "INSERT INTO login_sessions(token_hash,created_at,expires_at,duration_days) VALUES('expired-synthetic',1,2,0);",
  "INSERT INTO resource_metadata(resource_id,language) VALUES(1,'Swift');",
  "INSERT INTO resource_operations(resource_id,kind,state) VALUES(1,'star','pending');",
  "INSERT INTO audit_events(kind,detail) VALUES('test','offline');",
  "INSERT INTO index_sync_status(id) VALUES(1);",
  "INSERT INTO release_watch(resource_id,source) VALUES(1,'example/test');",
  "INSERT INTO automation_events(id,queue_id,state,detail,created_at,index_state,bark_state) VALUES('e','q','blocked','test',1,'off','off');",
  "INSERT INTO discovery_personal VALUES('saved','test','{}',1);",
  "INSERT INTO knowledge_ai_budget VALUES('2026-01-01',1);",
  "INSERT INTO knowledge_revisions(id,revision,title,body,resource_url,kind,state,favorite,related,updated_at) VALUES('11111111-2222-3333-4444-555555555555',1,'隔离','仅测试'||char(10)||'第二行','','note','unread',0,'[]','2026-01-01T00:00:00.000Z');"
 ];
 await writeFile(join(scratch,"seed.sql"),[...migrations,...seed].join("\n"));
 run("execute","ORIGINAL","--file","seed.sql");
 run("export","ORIGINAL","--output","snapshot.sql");
 // Verify the transport copy before executing the export. An altered dump
 // must fail even if a damaged text field still parses as valid SQL.
 const original=await readFile(join(scratch,"snapshot.sql"));
 const digest=bytes=>createHash("sha256").update(bytes).digest("hex");
 const expected=digest(original);
 const verify=bytes=>assert.equal(digest(bytes),expected,"Snapshot changed in transit");
 assert.throws(()=>verify(original.subarray(0,-1)),/changed in transit/);
 const altered=Buffer.from(original);
 altered[altered.length>>1]^=1;
 assert.throws(()=>verify(altered),/changed in transit/);
 await writeFile(join(scratch,"copy.sql"),original,{flag:"wx"});
 verify(await readFile(join(scratch,"copy.sql")));
 run("execute","CLONE","--file","copy.sql");
 platform=await wrangler.getPlatformProxy({configPath,persist:{path:join(scratch,".wrangler/state/v3")},remoteBindings:false});
 const {ORIGINAL:a,CLONE:b}=platform.env;
 const rows=async(db,sql)=>(await db.prepare(sql).all()).results;
 const objects="SELECT type,name,tbl_name,sql FROM sqlite_schema WHERE name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' ORDER BY type,name";
 const schema=await rows(a,objects);
 assert.deepEqual(await rows(b,objects),schema);
 const tables=schema.filter(o=>o.type==="table");
 assert.ok(tables.some(o=>o.name==="automation_attempts"));
 let total=0;
 for(const {name} of tables){
  assert.match(name,/^[a-z_0-9]+$/i);
  const sql='SELECT * FROM "'+name+'" ORDER BY rowid';
  const before=await rows(a,sql);total+=before.length;
  assert.ok(before.length,"missing synthetic data for "+name);
  assert.deepEqual(await rows(b,sql),before,name);
 }
 assert.ok(total>=seed.length);
 assert.deepEqual(await rows(b,"PRAGMA foreign_key_check"),[]);
 assert.equal(await b.prepare("PRAGMA quick_check").first("quick_check"),"ok");
 // Readback, not just a successful SQL import, is required. Exercise a
 // duplicate conflict under D1 batch semantics and verify rollback.
 const baseline=await rows(b,"SELECT id,notes FROM resources ORDER BY id");
 assert.deepEqual(baseline.map(x=>x.id),[1,37]);
 await assert.rejects(b.batch([
  b.prepare("UPDATE resources SET notes='unexpected' WHERE id=37"),
  b.prepare("INSERT INTO resources(upstream_url,mode) VALUES('https://github.com/EXAMPLE/test','star')")
 ]),/UNIQUE/i);
 assert.deepEqual(await rows(b,"SELECT id,notes FROM resources ORDER BY id"),baseline);
 await b.prepare("INSERT INTO resources(upstream_url,mode) VALUES('https://github.com/example/new','star')").run();
 assert.equal(await b.prepare("SELECT max(id) id FROM resources").first("id"),38);
 assert.equal(await a.prepare("SELECT max(id) id FROM resources").first("id"),37);
 assert.equal(await b.prepare("SELECT state FROM automation_queue WHERE id='q'").first("state"),"blocked");
 await b.prepare("UPDATE resources SET notes='clone only'").run();
 assert.notEqual(await a.prepare("SELECT notes FROM resources").first("notes"),"clone only");
 console.log("Offline SQL clone: "+files.length+" migrations, "+tables.length+" tables, "+total+" synthetic rows, transport digest, schema/data, foreign keys, integrity, rollback, sparse IDs and independent writes passed.");
}finally{
 try{await platform?.dispose();}finally{await rm(scratch,{recursive:true,force:true});}
}
