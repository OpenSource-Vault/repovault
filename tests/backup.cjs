const assert=require("node:assert/strict");
const {test}=require("node:test");
const {DatabaseSync}=require("node:sqlite");
const fs=require("node:fs"),os=require("node:os"),path=require("node:path");
const {execFileSync}=require("node:child_process");
const out=fs.mkdtempSync(path.join(os.tmpdir(),"repovault-backup-"));
execFileSync(process.execPath,[require.resolve("typescript/bin/tsc"),"--project","tsconfig.json","--noEmit","false","--module","commonjs","--moduleResolution","node","--outDir",out],{cwd:path.resolve(__dirname,"..")});
const {exportBackup,indexSnapshot,previewRestore,restoreBackup,checksum,auditEvent,auditRoute,listAudit}=require(path.join(out,"backup.js"));
const {register}=require(path.join(out,"resources.js"));
const worker=require(path.join(out,"index.js")).default;
process.on("exit",()=>fs.rmSync(out,{recursive:true,force:true}));
function fixture(t){
 const raw=new DatabaseSync(":memory:");t.after(()=>raw.close());
 for(const name of fs.readdirSync(path.join(__dirname,"../migrations")).filter(x=>x.endsWith(".sql")).sort())raw.exec(fs.readFileSync(path.join(__dirname,"../migrations",name),"utf8"));
 const db={prepare(q){return {bind(...v){return {async run(){return {success:true,meta:{changes:Number(raw.prepare(q).run(...v).changes)}}},async all(){return {success:true,results:raw.prepare(q).all(...v)}}}}}}};
 return {raw,db};
}
test("backup includes business history but excludes login credentials",async t=>{
 const {raw,db}=fixture(t);
 await register(db,{url:"https://github.com/example/a",mode:"mirror",notes:"important"});
 raw.exec("INSERT INTO login_sessions(token_hash,created_at,expires_at,duration_days) VALUES('never-export-secret',1,999999,7)");
 raw.exec("INSERT INTO mirror_jobs(id,resource_id,source,target,publish,state,conclusion) VALUES('old',1,'example/a','mirror-example',1,'completed','success')");
 const backup=await exportBackup(db);
 assert.equal(backup.sha256,await checksum(backup.payload));assert.equal(Object.keys(backup.payload.tables).length,9);
 assert.equal(backup.payload.tables.resources[0].notes,"important");
 assert.equal(backup.payload.tables.mirror_jobs[0].conclusion,"success");
 assert(!JSON.stringify(backup).includes("never-export-secret"));assert(!Object.hasOwn(backup.payload.tables,"login_sessions"));
});
test("restore never overwrites resources or replays successful history",async t=>{
 const source=fixture(t),dest=fixture(t);
 await register(source.db,{url:"https://github.com/example/a",mode:"mirror",notes:"original"});
 await register(source.db,{url:"https://github.com/example/b",mode:"fork",notes:"restored"});
 source.raw.exec("INSERT INTO mirror_jobs(id,resource_id,source,target,publish,state,conclusion) VALUES('old',1,'example/a','mirror-example',1,'completed','success')");
 await register(dest.db,{url:"https://github.com/example/a",mode:"star",notes:"keep"});
 const backup=await exportBackup(source.db),preview=await previewRestore(dest.db,backup);
 assert.equal(preview.add,1);assert.equal(preview.skip,1);assert.equal(preview.counts.mirror_jobs,1);
 const result=await restoreBackup(dest.db,{backup,confirm:preview.sha256});
 assert.equal(result.inserted,1);assert.equal(result.skipped,1);
 assert.equal(dest.raw.prepare("SELECT notes FROM resources WHERE upstream_url LIKE '%/a'").get().notes,"keep");
 const added=dest.raw.prepare("SELECT notes,status FROM resources WHERE upstream_url LIKE '%/b'").get();
 assert.equal(added.notes,"restored");assert.equal(added.status,"paused");
 assert.equal(dest.raw.prepare("SELECT COUNT(*) n FROM mirror_jobs").get().n,0);
 assert.equal((await restoreBackup(dest.db,{backup,confirm:preview.sha256})).inserted,0);
});
test("invalid digest, duplicate resource and foreign tables reject before writes",async t=>{
 const {db,raw}=fixture(t);await register(db,{url:"https://github.com/example/a",mode:"star"});
 const backup=await exportBackup(db);backup.payload.tables.resources[0].notes="modified";
 await assert.rejects(previewRestore(db,backup),/SHA-256/);
 backup.payload.tables.resources.push({...backup.payload.tables.resources[0],id:2});backup.sha256=await checksum(backup.payload);
 await assert.rejects(restoreBackup(db,{backup,confirm:backup.sha256}),/重复/);
 backup.payload.tables.resources.pop();backup.payload.tables.login_sessions=[];backup.sha256=await checksum(backup.payload);
 await assert.rejects(previewRestore(db,backup),/表集合/);
 assert.equal(raw.prepare("SELECT COUNT(*) n FROM resources").get().n,1);
});
test("backup limits refuse partial export",async t=>{
 const {db,raw}=fixture(t);
 raw.exec("WITH RECURSIVE n(x) AS (VALUES(1) UNION ALL SELECT x+1 FROM n WHERE x<2001) INSERT INTO audit_events(kind,resource_id,detail) SELECT 'test',0,'test' FROM n");
 await assert.rejects(exportBackup(db),/2000/);
});
test("audit pagination and route allowlist exclude session and arbitrary paths",async t=>{
 const {db}=fixture(t);
 for(let i=0;i<35;i++)await auditEvent(db,"resource_register",0,"HTTP 201");
 const a=await listAudit(db,0);assert.equal(a.events.length,30);assert.equal((await listAudit(db,a.next)).events.length,5);
 assert.equal(auditRoute("/api/session","POST"),null);assert.equal(auditRoute("/api/resources","GET"),null);
 assert.deepEqual(auditRoute("/api/resources/7/operations","POST"),{kind:"resources_operations",id:7});
});
test("backup and restore APIs require authorization; cross-origin mutation denied",async t=>{
 const {db}=fixture(t),secret="sample-very-long-access-key-1234567890",env={DB:db,REPOVAULT_ACCESS_KEY:secret},base="https://example.test";
 const h={Authorization:"Bearer "+secret};
 assert.equal((await worker.fetch(new Request(base+"/api/backup"),env)).status,401);
 const res=await worker.fetch(new Request(base+"/api/backup",{headers:h}),env);assert.equal(res.status,200);
 assert.equal(res.headers.get("cache-control"),"no-store");assert.match(res.headers.get("content-disposition"),/attachment/);
 const backup=await res.json();
 const foreign=await worker.fetch(new Request(base+"/api/backup/restore",{method:"POST",headers:{...h,Origin:"https://evil.test","Content-Type":"application/json"},body:JSON.stringify({backup,confirm:backup.sha256})}),env);
 assert.equal(foreign.status,403);
 const preview=await worker.fetch(new Request(base+"/api/backup/preview",{method:"POST",headers:{...h,"Content-Type":"application/json"},body:JSON.stringify(backup)}),env);
 assert.equal(preview.status,200);
 const restore=await worker.fetch(new Request(base+"/api/backup/restore",{method:"POST",headers:{...h,"Content-Type":"application/json"},body:JSON.stringify({backup,confirm:backup.sha256})}),env);
 assert.equal(restore.status,200);
 assert.equal((await listAudit(db,0)).events[0].kind,"backup_restore");
});

test("Index preview uses exact backup payload and stable content fingerprint",async t=>{
 const {db,raw}=fixture(t);await register(db,{url:"https://github.com/example/a",mode:"star",notes:"中文"});
 const first=await indexSnapshot(db),next=await indexSnapshot(db);
 assert.equal(first.contentSha256,next.contentSha256);
 assert.equal(first.backup.sha256,await checksum(first.backup.payload));
 assert.equal(first.bytes,Buffer.byteLength(JSON.stringify(first.backup)));
 assert.equal(first.counts.resources,1);assert.equal(first.totalRows,1);
 raw.exec("UPDATE resources SET notes='changed'");
 assert.notEqual((await indexSnapshot(db)).contentSha256,first.contentSha256);
 const preview=await previewRestore(db,first.backup);assert.equal(preview.skip,1);
});
test("Index snapshot endpoint is authorized and no-store",async t=>{
 const {db}=fixture(t),secret="sample-very-long-access-key-1234567890",env={DB:db,REPOVAULT_ACCESS_KEY:secret};
 const url="https://example.test/api/index-snapshot";
 assert.equal((await worker.fetch(new Request(url),env)).status,401);
 const res=await worker.fetch(new Request(url,{headers:{Authorization:"Bearer "+secret}}),env);
 assert.equal(res.status,200);assert.equal(res.headers.get("cache-control"),"no-store");
 const data=await res.json();assert.match(data.contentSha256,/^[a-f0-9]{64}$/);assert.equal(data.totalRows,0);
});

test("backup query avoids D1 compound SELECT limit while retaining one statement",async t=>{
 const {db}=fixture(t);let calls=0;
 const wrapped={prepare(sql){calls++;if(sql.includes("UNION ALL")){
  const inner=[...sql.matchAll(/FROM \((.*?)\)(?= UNION ALL SELECT name,row_json FROM| LIMIT)/g)];
  assert.equal(inner.length,3);for(const group of inner)assert.equal(group[1].split(" UNION ALL ").length,3);
  assert.equal(sql.replace(/FROM \(.*?\)(?= UNION ALL SELECT name,row_json FROM| LIMIT)/g,"FROM group").split(" UNION ALL ").length,3);
 }return db.prepare(sql);}};
 const data=await indexSnapshot(wrapped);assert.equal(calls,1);assert.equal(Object.keys(data.counts).length,9);
});

test("Index sync creates once, verifies bytes, and reuses existing content",async t=>{
 const {db}=fixture(t);await register(db,{url:"https://github.com/example/a",mode:"star",notes:"中文"});
 const {syncIndex,indexConnection}=require(path.join(out,"index-sync.js"));
 const env={DB:db,GITHUB_INDEX_TOKEN:"sample-index-token-1234567890123"},snapshot=await indexSnapshot(db);
 const input={confirm:"OpenSource-Vault/opensource-index",createdAt:snapshot.backup.payload.createdAt,sha256:snapshot.backup.sha256,contentSha256:snapshot.contentSha256};
 const base="https://api.github.com/repos/OpenSource-Vault/opensource-index",file="snapshots/"+input.contentSha256+".json",sha="a".repeat(40);let writes=0,stored=null;
 const old=global.fetch;t.after(()=>global.fetch=old);
 global.fetch=async(url,opt)=>{
  assert.equal(opt.redirect,"manual");assert.equal(opt.headers.Authorization,"Bearer "+env.GITHUB_INDEX_TOKEN);
  if(url===base)return Response.json({id:1476913773,full_name:"OpenSource-Vault/opensource-index",private:true,visibility:"private",fork:false,archived:false,disabled:false,default_branch:"main"});
  if(url===base+"/contents/README.md?ref=main")return Response.json({});
  if(url===base+"/contents/"+file+"?ref=main")return stored?Response.json(stored):new Response(null,{status:404});
  if(url===base+"/contents/"+file&&opt.method==="PUT"){writes++;const body=JSON.parse(opt.body);assert.equal(body.branch,"main");assert.equal(body.sha,undefined);assert.deepEqual(JSON.parse(Buffer.from(body.content,"base64").toString()),snapshot.backup);stored={type:"file",path:file,encoding:"base64",content:body.content,size:Buffer.from(body.content,"base64").length,sha};return Response.json({commit:{sha}},{status:201});}
  throw Error("Unexpected URL "+url);
 };
 assert.equal((await indexConnection(env)).state,"ready");
 assert.equal((await syncIndex(env,input)).state,"saved");assert.equal((await syncIndex(env,input)).state,"unchanged");assert.equal(writes,1);
});
test("Index sync rejects missing token, changed preview, public target",async t=>{
 const {db,raw}=fixture(t);const {syncIndex}=require(path.join(out,"index-sync.js"));
 await register(db,{url:"https://github.com/example/a",mode:"star"});
 const s=await indexSnapshot(db),input={confirm:"OpenSource-Vault/opensource-index",createdAt:s.backup.payload.createdAt,sha256:s.backup.sha256,contentSha256:s.contentSha256};
 await assert.rejects(syncIndex({DB:db},input),/GITHUB_INDEX_TOKEN/);
 const env={DB:db,GITHUB_INDEX_TOKEN:"sample-index-token-1234567890123"};
 const old=global.fetch;t.after(()=>global.fetch=old);let calls=0;
 global.fetch=async()=>{calls++;return Response.json({id:1476913773,full_name:"OpenSource-Vault/opensource-index",private:false,visibility:"public",fork:false,archived:false,disabled:false,default_branch:"main"});};
 await assert.rejects(syncIndex(env,input),/禁止上传/);assert.equal(calls,1);
 raw.exec("UPDATE resources SET notes='changed'");
 await assert.rejects(syncIndex(env,input),/数据已变化/);assert.equal(calls,1);
});
test("Index sync APIs reject unauthorized and cross-origin writes",async t=>{
 const {db}=fixture(t),secret="sample-very-long-access-key-1234567890",env={DB:db,REPOVAULT_ACCESS_KEY:secret};
 const base="https://example.test";
 assert.equal((await worker.fetch(new Request(base+"/api/index-connection"),env)).status,401);
 const res=await worker.fetch(new Request(base+"/api/index-connection",{headers:{Authorization:"Bearer "+secret}}),env);assert.equal((await res.json()).state,"missing");
 const post=await worker.fetch(new Request(base+"/api/index-sync",{method:"POST",headers:{Authorization:"Bearer "+secret,Origin:"https://evil.test","Content-Type":"application/json"},body:"{}"}),env);assert.equal(post.status,403);
});
