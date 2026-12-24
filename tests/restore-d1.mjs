// Local D1 only. No production config, remote binding, real user input or GitHub token.
import assert from "node:assert/strict";
import {mkdtemp,readFile,readdir,rm,writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {randomUUID} from "node:crypto";
import wrangler from "wrangler";
import worker from "../dist/index.js";

const scratch=await mkdtemp(join(tmpdir(),"repovault-d1-"));
const configPath=join(scratch,"isolated.json");
const key=randomUUID();
const bindings=["SOURCE","TARGET"].map(binding=>({binding,database_name:"local-"+binding.toLowerCase(),database_id:randomUUID()}));
let platform;
try{
 await writeFile(configPath,JSON.stringify({name:"repovault-restore-test",compatibility_date:"2025-01-01",d1_databases:bindings}));
 platform=await wrangler.getPlatformProxy({configPath,persist:false,remoteBindings:false});
 const {SOURCE:source,TARGET:target}=platform.env;
 const files=(await readdir("migrations")).filter(f=>f.endsWith(".sql")).sort();
 for(const file of files){
  const sql=wrangler.unstable_splitSqlQuery(await readFile(join("migrations",file),"utf8"));
  for(const db of [source,target])await db.batch(sql.map(statement=>db.prepare(statement)));
 }
 const call=async(db,path,body,expected=200)=>{
  const req=new Request("https://local.test/api/"+path,{
   method:body?"POST":"GET",body:body?JSON.stringify(body):undefined,
   headers:{"Content-Type":"application/json",Authorization:"Bearer "+key}
  });
  const result=await worker.fetch(req,{DB:db,REPOVAULT_ACCESS_KEY:key});
  assert.equal(result.status,expected,path+" status "+result.status);
  return result.json();
 };
 const existing="https://github.com/example/existing",missing="https://github.com/example/missing";
 await source.prepare("INSERT INTO resources(upstream_url,mode,notes) VALUES(?,'star','from source'),(?,'mirror','pending')").bind(existing,missing).run();
 await source.prepare("INSERT INTO library_preferences VALUES('tag','Swift','blue'),('pin',?,'1')").bind(missing).run();
 await source.prepare("INSERT INTO mirror_jobs(id,resource_id,source,target,publish,state,conclusion) VALUES('old',2,'example/missing','historical',1,'completed','success')").run();
 await target.prepare("INSERT INTO resources(upstream_url,mode,notes) VALUES(?,'star','preserve')").bind(existing).run();
 const note={action:"save",id:randomUUID(),expected:0,title:"Local note",body:"private sentinel",resource_url:missing,kind:"note",state:"unread",favorite:0,related:[]};
 await call(source,"knowledge",note);
 await call(source,"knowledge",{...note,expected:1,body:"revised sentinel"});
 const backup=await call(source,"backup");
 const bundle=JSON.parse((await call(source,"knowledge/export?format=json")).body);
 assert.equal(bundle.payload.rows.length,2);
 assert.ok(!JSON.stringify(backup).includes("sentinel"));
 await call(target,"backup/preview",bundle,400);
 await call(target,"knowledge",{action:"importPreview",bundle:backup},400);
 const tampered=structuredClone(backup);
 tampered.payload.tables.resources[0].notes="changed";
 await call(target,"backup/preview",tampered,400);
 const plan=await call(target,"backup/preview",backup);
 assert.deepEqual([plan.add,plan.skip,plan.preferencesAdd],[1,1,2]);
 const restore={backup,confirm:plan.sha256};
 await call(target,"backup/restore",{...restore,confirm:"wrong"},400);
 await target.prepare("CREATE TRIGGER fail_preferences BEFORE INSERT ON library_preferences BEGIN SELECT RAISE(ABORT,'rollback test'); END").run();
 await call(target,"backup/restore",restore,502);
 assert.equal((await call(target,"backup/preview",backup)).add,1);
 await target.prepare("DROP TRIGGER fail_preferences").run();
 const saved=await call(target,"backup/restore",restore);
 assert.deepEqual([saved.inserted,saved.preferencesInserted,saved.skipped],[1,2,1]);
 const repeated=await call(target,"backup/restore",restore);
 assert.deepEqual([repeated.inserted,repeated.preferencesInserted],[0,0]);
 assert.equal(await target.prepare("SELECT notes FROM resources WHERE upstream_url=?").bind(existing).first("notes"),"preserve");
 assert.equal(await target.prepare("SELECT status FROM resources WHERE upstream_url=?").bind(missing).first("status"),"paused");
 for(const table of ["mirror_jobs","archive_jobs","automation_queue","automation_policies","login_sessions","knowledge_revisions"])
  assert.equal(await target.prepare("SELECT count(*) n FROM "+table).first("n"),0,table);
 const queue=await call(target,"automation?filter=attention");
 assert.equal(queue.counts.total,0);assert.deepEqual(queue.items,[]);
 const preview=await call(target,"knowledge",{action:"importPreview",bundle});
 const applied=await call(target,"knowledge",{action:"importConfirm",bundle,confirm:preview.confirm});
 assert.deepEqual([applied.inserted,applied.revisions],[1,2]);
 const second=await call(target,"knowledge",{action:"importPreview",bundle});
 assert.deepEqual([second.add,second.skip],[0,1]);
 const exported=JSON.parse((await call(target,"knowledge/export?format=json")).body);
 assert.deepEqual(exported,bundle);
 assert.ok(!JSON.stringify(await call(target,"backup")).includes("sentinel"));
 console.log("Local D1 x2: "+files.length+" migrations, rollback, repeat restore, paused inserts, no task replay and independent knowledge round-trip passed.");
}finally{
 try{await platform?.dispose();}finally{await rm(scratch,{recursive:true,force:true});}
}
