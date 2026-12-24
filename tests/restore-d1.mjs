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
 const call=async(db,path,body,expected=200,bindings={})=>{
  const req=new Request("https://local.test/api/"+path,{
   method:body?"POST":"GET",body:body?JSON.stringify(body):undefined,
   headers:{"Content-Type":"application/json",Authorization:"Bearer "+key}
  });
  const result=await worker.fetch(req,{...bindings,DB:db,REPOVAULT_ACCESS_KEY:key});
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
 // A confirmed local job is sufficient to finish the queue without network I/O.
 const queueId=randomUUID();
 await source.prepare("UPDATE mirror_jobs SET run_id=123 WHERE id='old'").run();
 await source.prepare("INSERT INTO automation_queue(id,resource_id,source,target,strategy,retry_limit,phase,state,job_id,created_at,updated_at) VALUES(?,2,'example/missing','historical','code',0,'mirror','waiting','old',1,1)").bind(queueId).run();
 await source.prepare("INSERT INTO automation_attempts VALUES('old',?,1)").bind(queueId).run();
 await source.prepare("INSERT INTO automation_policies(queue_id,resource_id,updated_at,pending_digest) VALUES(?,2,1,'checked')").bind(queueId).run();
 const originalFetch=globalThis.fetch;
 let networkCalls=0;
 try{
  globalThis.fetch=async()=>{networkCalls++;throw Error("external fetch disabled")};
  const req=new Request("https://local.test/api/automation",{method:"POST",headers:{Authorization:"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify({action:"tick",id:queueId})});
  const result=await worker.fetch(req,{DB:source,REPOVAULT_ACCESS_KEY:key,GITHUB_ACTIONS_TOKEN:"offline",GITHUB_READ_TOKEN:"offline",GITHUB_MIRROR_ADMIN_TOKEN:"offline"});
  assert.equal(result.status,200);
  assert.equal((await result.json()).state,"completed");
 }finally{globalThis.fetch=originalFetch;}
 assert.equal(networkCalls,0);
 assert.equal(await source.prepare("SELECT release_digest FROM automation_policies").first("release_digest"),"checked");
 const found=await call(source,"automation?q=OLD");
 assert.equal(found.items[0].id,queueId);assert.equal(found.items[0].job_id,"");
 const history=await call(source,"automation?history="+queueId);
 assert.deepEqual(history.items,[{requestId:"old",createdAt:1,kind:"mirror",runId:123,status:"run-success"}]);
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
 assert.equal(plan.resourceConflicts,1);
 assert.match(plan.planSha256,/^[0-9a-f]{64}$/);
 const restore={backup,confirm:plan.sha256,planSha256:plan.planSha256};
 await call(target,"backup/restore",{...restore,confirm:"wrong"},400);
 // Replace a matching resource with another snapshot entry. The number
 // of additions and conflicts stays the same, but the approved rows change.
 await target.prepare("UPDATE resources SET upstream_url=? WHERE upstream_url=?").bind(missing,existing).run();
 const swapped=await call(target,"backup/preview",backup);
 assert.deepEqual([swapped.add,swapped.skip,swapped.resourceConflicts],[1,1,1]);
 assert.notEqual(swapped.planSha256,plan.planSha256);
 await call(target,"backup/restore",restore,400);
 assert.equal(await target.prepare("SELECT count(*) n FROM resources").first("n"),1);
 assert.equal(await target.prepare("SELECT count(*) n FROM library_preferences").first("n"),0);
 await target.prepare("UPDATE resources SET upstream_url=? WHERE upstream_url=?").bind(existing,missing).run();
 await target.prepare("CREATE TRIGGER fail_preferences BEFORE INSERT ON library_preferences BEGIN SELECT RAISE(ABORT,'rollback test'); END").run();
 await call(target,"backup/restore",restore,502);
 assert.equal((await call(target,"backup/preview",backup)).add,1);
 await target.prepare("DROP TRIGGER fail_preferences").run();
 const saved=await call(target,"backup/restore",restore);
 assert.deepEqual([saved.inserted,saved.preferencesInserted,saved.skipped],[1,2,1]);
 await call(target,"backup/restore",restore,400);
 const refreshed=await call(target,"backup/preview",backup);
 assert.equal(refreshed.add,0);assert.equal(refreshed.resourceConflicts,1);
 const repeated=await call(target,"backup/restore",{...restore,planSha256:refreshed.planSha256});
 assert.deepEqual([repeated.inserted,repeated.preferencesInserted],[0,0]);
 assert.equal(await target.prepare("SELECT notes FROM resources WHERE upstream_url=?").bind(existing).first("notes"),"preserve");
 assert.equal(await target.prepare("SELECT status FROM resources WHERE upstream_url=?").bind(missing).first("status"),"paused");
 for(const table of ["mirror_jobs","archive_jobs","automation_queue","automation_policies","login_sessions","knowledge_revisions"])
  assert.equal(await target.prepare("SELECT count(*) n FROM "+table).first("n"),0,table);
 const library=await call(target,"library/search?mode=mirror&status=paused&pinned=yes");
 assert.deepEqual(library.summary,{total:1,paused:1,pinned:1});
 assert.equal(library.resources[0].upstream_url,missing);
 assert.equal(library.resources[0].backed_up,0);
 const queue=await call(target,"automation?filter=attention");
 assert.equal(queue.counts.total,0);assert.deepEqual(queue.items,[]);
 const preview=await call(target,"knowledge",{action:"importPreview",bundle});
 await call(target,"knowledge",{action:"importConfirm",bundle,confirm:"wrong"},400);
 await target.prepare("CREATE TRIGGER fail_revision BEFORE INSERT ON knowledge_revisions WHEN NEW.revision=2 BEGIN SELECT RAISE(ABORT,'rollback revision'); END").run();
 await call(target,"knowledge",{action:"importConfirm",bundle,confirm:preview.confirm},502);
 assert.equal(await target.prepare("SELECT COUNT(*) n FROM knowledge_revisions").first("n"),0);
 await target.prepare("DROP TRIGGER fail_revision").run();
 const applied=await call(target,"knowledge",{action:"importConfirm",bundle,confirm:preview.confirm});
 assert.deepEqual([applied.inserted,applied.revisions],[1,2]);
 await call(target,"knowledge",{action:"importConfirm",bundle,confirm:preview.confirm},400);
 const second=await call(target,"knowledge",{action:"importPreview",bundle});
 assert.deepEqual([second.add,second.skip],[0,1]);
 assert.equal((await call(target,"knowledge",{action:"importConfirm",bundle,confirm:second.confirm})).inserted,0);
 const exported=JSON.parse((await call(target,"knowledge/export?format=json")).body);
 assert.deepEqual(exported,bundle);
 assert.equal(preview.sha256,bundle.sha256);assert.equal(applied.sha256,bundle.sha256);
 await call(target,"knowledge",{...note,expected:2,body:"local edit sentinel"});
 await call(target,"knowledge",{action:"importConfirm",bundle,confirm:second.confirm},400);
 assert.equal((await call(target,"knowledge/detail?id="+note.id)).note.body,"local edit sentinel");
 assert.ok(!JSON.stringify(await call(target,"backup")).includes("sentinel"));
 // Use the restored sandbox for a new, synthetic registration. A recording
 // transport replaces GitHub for this entire exercise, including retries.
 const input={url:"https://github.com/example/isolated",strategy:"code"};
 const candidate=await call(target,"automation",{...input,action:"preview"});
 const enqueue={...input,action:"enqueue",accept:true,confirm:candidate.target};
 await call(target,"automation",enqueue,400);
 const offline={GITHUB_ACTIONS_TOKEN:"local-test-actions-placeholder",GITHUB_READ_TOKEN:"offline",GITHUB_MIRROR_ADMIN_TOKEN:"offline"};
 const sent=[];
 try{
  globalThis.fetch=async(url,opts)=>{
   if(opts.method!=="POST")throw Error("unexpected read");
   sent.push(JSON.parse(opts.body).inputs.request_id);
   throw Error("lost reply");
  };
  const q=await call(target,"automation",enqueue,200,offline);
  const tick=()=>call(target,"automation",{action:"tick",id:q.id},200,offline);
  await target.prepare("CREATE TRIGGER fail_attempt BEFORE INSERT ON automation_attempts BEGIN SELECT RAISE(ABORT,'simulated ledger failure'); END").run();
  const rejected=await tick();
  assert.equal(rejected.state,"blocked");assert.equal(rejected.job_id,"");assert.deepEqual(sent,[]);
  assert.equal((await call(target,"automation?history="+q.id)).items.length,0);
  await target.prepare("DROP TRIGGER fail_attempt").run();
  const ready=await call(target,"automation",{action:"reconcile",id:q.id,confirm:candidate.target});
  assert.equal(ready.state,"ready");
  const stale=(await call(target,"automation")).items[0].controlVersion;
   assert.ok(stale);
   const waiting=await tick();
   const remove={action:"delete",id:q.id,confirm:candidate.target,accept:true};
   await call(target,"automation",{...remove,expected:stale},400);
  assert.equal(waiting.state,"waiting");assert.ok(waiting.job_id);
  assert.equal((await tick()).job_id,waiting.job_id);
  assert.deepEqual(sent,[waiting.job_id]);
  const evidence=await call(target,"automation?history="+q.id);
  assert.equal(evidence.items.length,1);assert.equal(evidence.items[0].status,"unknown");
  assert.equal(evidence.items[0].requestId,sent[0]);
  // Move the local retry clock forward. Ambiguous results must leave the
  // original request in place, even after manual reconciliation.
  await target.prepare("UPDATE automation_queue SET next_at=0 WHERE id=?").bind(q.id).run();
  const run={id:735,display_title:"RepoVault "+sent[0],path:".github/workflows/manual-mirror.yml",
   head_branch:"main",event:"workflow_dispatch",status:"completed",conclusion:"success",run_attempt:1};
  const reads=[];
  let matches=[run,{...run,id:736}],total=2;
  globalThis.fetch=async(url,opts)=>{
   if(opts.method==="POST"){sent.push("unexpected");throw Error("repeated dispatch");}
   reads.push(url);
   if(url.includes("/manual-mirror.yml/runs?"))return Response.json({total_count:total,workflow_runs:matches});
   if(url.endsWith("/runs/735"))return Response.json(run);
   throw Error("unexpected request");
  };
  const ambiguous=await tick();
  assert.equal(ambiguous.state,"blocked");assert.match(ambiguous.detail,/多个运行/);
  assert.equal(ambiguous.job_id,sent[0]);
  matches=[run];
  const truncated=await call(target,"automation",{action:"reconcile",id:q.id,confirm:candidate.target},200,offline);
  assert.equal(truncated.state,"blocked");assert.match(truncated.detail,/未完整读取/);
  assert.equal(truncated.job_id,sent[0]);assert.equal(sent.length,1);assert.equal(reads.length,2);
  total=1;
  const linked=await call(target,"automation",{action:"reconcile",id:q.id,confirm:candidate.target},200,offline);
  assert.equal(linked.job_id,sent[0]);assert.equal(linked.state,"waiting");
  const next=await tick();
  assert.equal(next.phase,"target");assert.equal(next.state,"ready");
  assert.equal(sent.length,1);assert.equal(reads.length,4);
  const resolved=await call(target,"automation?history="+q.id);
  assert.equal(resolved.items.length,1);assert.equal(resolved.items[0].requestId,sent[0]);
  assert.equal(resolved.items[0].runId,735);assert.equal(resolved.items[0].status,"run-success");
   const fresh=(await call(target,"automation")).items[0].controlVersion;
   assert.equal((await call(target,"automation",{...remove,expected:fresh})).ok,true);
   assert.equal((await call(target,"automation")).items.length,0);
   assert.equal(await target.prepare("SELECT COUNT(*) n FROM automation_attempts WHERE queue_id=?").bind(q.id).first("n"),1);
 }finally{globalThis.fetch=originalFetch;}
 console.log("Isolated D1 queue: failed ledger rollback, lost reply, ambiguous and truncated matches, reconciliation and single dispatch to simulated transport passed.");
 console.log("Local D1 x2: "+files.length+" migrations, changed plan with same counts, rollback, filtered restore counts, repeat restore, paused inserts, no task replay and independent knowledge round-trip passed.");
}finally{
 try{await platform?.dispose();}finally{await rm(scratch,{recursive:true,force:true});}
}
