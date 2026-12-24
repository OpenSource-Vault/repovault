const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const ts=require('typescript');
const {DatabaseSync}=require('node:sqlite');
function load(path,deps={}){
 const code=ts.transpileModule(fs.readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 const m={exports:{}};new Function('require','module','exports',code)(name=>{if(!(name in deps))throw Error('Unexpected import '+name);return deps[name];},m,m.exports);return m.exports;
}
function setup(){
 const sqlite=new DatabaseSync(':memory:');
 sqlite.exec("CREATE TABLE resources (id INTEGER PRIMARY KEY, upstream_url TEXT UNIQUE COLLATE NOCASE,mode TEXT,category TEXT,tags TEXT,notes TEXT,status TEXT DEFAULT 'registered'); CREATE TABLE mirror_monitor(resource_id INTEGER,mode TEXT); CREATE TABLE mirror_jobs(id TEXT,state TEXT,run_id INTEGER,conclusion TEXT,resource_id INTEGER,source TEXT,target TEXT,publish INTEGER); CREATE TABLE archive_jobs(id TEXT,release_id INTEGER,asset_id INTEGER,state TEXT,run_id INTEGER,conclusion TEXT,resource_id INTEGER,source TEXT,target TEXT,publish INTEGER);");
 for(const path of ['migrations/0012_automation.sql','migrations/0013_automation_policies.sql','migrations/0014_queue_management.sql','migrations/0018_queue_delete.sql','migrations/0019_target_visibility.sql'])sqlite.exec(fs.readFileSync(path,'utf8'));
 const db={prepare(sql){return {bind(...args){return {async all(){return {success:true,results:sqlite.prepare(sql).all(...args)};},async run(){return {success:true,meta:sqlite.prepare(sql).run(...args)};}};}};},async batch(statements){sqlite.exec('BEGIN');try{const r=[];for(const s of statements)r.push(await s.all());sqlite.exec('COMMIT');return r;}catch(e){sqlite.exec('ROLLBACK');throw e;}}};
 const resources=load('src/resources.ts');
 const api=load('src/automation.ts',{'./resources':resources,'./jobs':{targetFor:async s=>'mirror-'+s.replace('/','-')},'./targets':{},'./archives':{},'./automation-support':{processEvent:async()=>({state:'idle'}),listEvents:async()=>[],barkKey:()=>false}});
 const env={DB:db,GITHUB_ACTIONS_TOKEN:'test',GITHUB_MIRROR_ADMIN_TOKEN:'test',GITHUB_READ_TOKEN:'test',GITHUB_INDEX_TOKEN:'test',AUTOMATION_SCHEDULER_ENABLED:'true'};
 const base={urls:['https://github.com/owner/a','https://github.com/owner/b','https://github.com/OWNER/A.git'],strategy:'latest',retryLimit:2,background:true,indexSync:true,interval:86400};
 return {sqlite,api,env,base};
}
test('batch preview deduplicates in input order without writes; explicit confirmation atomically enqueues policies',async()=>{
 const {sqlite,api,env,base}=setup();
 const p=await api.automationAction(env,{...base,action:'batchPreview'});
 assert.deepEqual(p.items.map(x=>x.source),['owner/a','owner/b']);
 assert.equal(sqlite.prepare('SELECT count(*) n FROM resources').get().n,0);
 await assert.rejects(api.automationAction(env,{...base,action:'batchEnqueue',accept:true,confirm:['wrong']}),/确认/);
 const r=await api.automationAction(env,{...base,action:'batchEnqueue',accept:true,confirm:p.items.map(x=>x.target)});
 assert.deepEqual(r.items.map(x=>x.source),['owner/a','owner/b']);
 assert.deepEqual(sqlite.prepare('SELECT source FROM automation_queue ORDER BY rowid').all().map(x=>x.source),['owner/a','owner/b']);
 assert.equal(sqlite.prepare('SELECT count(*) n FROM automation_policies WHERE background=1 AND interval_sec=86400 AND index_sync=1').get().n,2);
 await assert.rejects(api.automationAction(env,{...base,action:'batchPreview'}),/未结束/);
 sqlite.close();
});
test('batch requires explicit background consent and refuses implicit conversion of existing local favorites',async()=>{
 const {sqlite,api,env,base}=setup();
 await assert.rejects(api.automationAction(env,{...base,background:false,action:'batchPreview'}),/后台授权/);
 await assert.rejects(api.automationAction(env,{...base,strategy:'once',action:'batchPreview'}),/一次性/);
 sqlite.prepare("INSERT INTO resources(upstream_url,mode) VALUES (?, 'star')").run('https://github.com/owner/b');
 await assert.rejects(api.automationAction(env,{...base,action:'batchPreview'}),/已有资源/);
 assert.equal(sqlite.prepare('SELECT count(*) n FROM automation_queue').get().n,0);
 sqlite.close();
});
test('waiting, paused and blocked head prevent later manual and scheduled dispatch',async()=>{
 const {sqlite,api,env,base}=setup();
 const p=await api.automationAction(env,{...base,action:'batchPreview'});
 const r=await api.automationAction(env,{...base,action:'batchEnqueue',accept:true,confirm:p.items.map(x=>x.target)});
 const [a,b]=r.items;
 for(const state of ['waiting','paused','blocked','retry']){
  sqlite.prepare('UPDATE automation_queue SET state=?,next_at=? WHERE id=?').run(state,Math.floor(Date.now()/1000)+3600,a.id);
  assert.deepEqual(await api.scheduledAutomation(env),{state:'waiting-head'});
  await assert.rejects(api.automationAction(env,{action:'tick',id:b.id}),/串行队列/);
 }
 sqlite.prepare("UPDATE automation_queue SET state='completed' WHERE id=?").run(a.id);
 sqlite.prepare("UPDATE automation_queue SET state='paused' WHERE id=?").run(b.id);
 assert.deepEqual(await api.scheduledAutomation(env),{state:'waiting-head'});
 sqlite.close();
});
test('database transaction rolls back whole batch on late conflict',async()=>{
 const {sqlite,api,env,base}=setup();
 const p=await api.automationAction(env,{...base,action:'batchPreview'});
 const batch=env.DB.batch;
 env.DB.batch=async stmts=>{
  sqlite.prepare("INSERT INTO resources(upstream_url,mode) VALUES (?, 'star')").run('https://github.com/owner/b');
  return batch(stmts);
 };
 await assert.rejects(api.automationAction(env,{...base,action:'batchEnqueue',accept:true,confirm:p.items.map(x=>x.target)}),/未确认/);
 assert.equal(sqlite.prepare('SELECT count(*) n FROM automation_queue').get().n,0);
 assert.equal(sqlite.prepare('SELECT count(*) n FROM automation_policies').get().n,0);
 assert.deepEqual(sqlite.prepare('SELECT upstream_url FROM resources').all().map(x=>x.upstream_url),['https://github.com/owner/b']);
 sqlite.close();
});

test('safe skip preserves evidence, reordering is limited to untouched entries, batch event deduplicates',async()=>{
 const {sqlite,api,env,base}=setup();
 const p=await api.automationAction(env,{...base,action:'batchPreview'});
 const r=await api.automationAction(env,{...base,action:'batchEnqueue',accept:true,confirm:p.items.map(x=>x.target)});
 const [a,b]=r.items;
 assert.equal(a.batch_id,r.batchId);
 await api.automationAction(env,{action:'reorder',id:b.id,otherId:a.id,confirm:b.target});
 assert.equal(sqlite.prepare('SELECT id FROM automation_queue ORDER BY CASE WHEN serial_rank>0 THEN serial_rank ELSE rowid END').get().id,b.id);
 sqlite.prepare("UPDATE automation_queue SET state='blocked',job_id='unknown-job' WHERE id=?").run(b.id);
 await assert.rejects(api.automationAction(env,{action:'skip',id:b.id,confirm:b.target,accept:true}),/未知结果/);
 await assert.rejects(api.automationAction(env,{action:'reorder',id:b.id,otherId:a.id,confirm:b.target}),/尚未开始/);
 sqlite.prepare("INSERT INTO mirror_jobs VALUES ('unknown-job','completed',123,'failure',?,?,?,0)").run(b.resource_id,b.source,b.target);
 await api.automationAction(env,{action:'skip',id:b.id,confirm:b.target,accept:true});
 assert.equal(sqlite.prepare('SELECT job_id FROM automation_queue WHERE id=?').get(b.id).job_id,'unknown-job');
 await assert.rejects(api.automationAction(env,{action:'restoreSkipped',id:b.id,confirm:b.target}),/当前串行队列/);
 await api.automationAction(env,{action:'skip',id:a.id,confirm:a.target,accept:true});
 const event=sqlite.prepare("SELECT state,detail FROM automation_events WHERE id=?").get('batch:'+r.batchId);
 assert.equal(event.state,'batch_review');
 assert.match(event.detail,/跳过 2/);
 assert.equal(sqlite.prepare("SELECT count(*) n FROM automation_events").get().n,1);
 await api.automationAction(env,{action:'restoreSkipped',id:b.id,confirm:b.target});
 assert.equal(sqlite.prepare("SELECT state,batch_result FROM automation_queue WHERE id=?").get(b.id).state,'blocked');
 assert.equal(sqlite.prepare("SELECT batch_result FROM automation_queue WHERE id=?").get(b.id).batch_result,'skipped');
 sqlite.close();
});

test('blocked unknown archive can be detached without losing its durable request; later queue head is released',async()=>{
 const {sqlite,api,env,base}=setup();
 const p=await api.automationAction(env,{...base,action:'batchPreview'});
 const {items:[a,b]}=await api.automationAction(env,{...base,action:'batchEnqueue',accept:true,confirm:p.items.map(x=>x.target)});
 sqlite.prepare("UPDATE automation_queue SET phase='archive',state='blocked',job_id='unknown-archive' WHERE id=?").run(a.id);
 sqlite.prepare("INSERT INTO automation_attempts VALUES ('unknown-archive',?,?)").run(a.id,Math.floor(Date.now()/1000));
 await assert.rejects(api.automationAction(env,{action:'skip',id:a.id,confirm:a.target,accept:true}),/未知结果/);
 await assert.rejects(api.automationAction(env,{action:'detach',id:a.id,confirm:a.target}),/确认/);
 sqlite.prepare("UPDATE automation_queue SET lock_id='active' WHERE id=?").run(a.id);
 await assert.rejects(api.automationAction(env,{action:'detach',id:a.id,confirm:a.target,accept:true}),/执行锁/);
 sqlite.prepare("UPDATE automation_queue SET lock_id='' WHERE id=?").run(a.id);
 const detached=await api.automationAction(env,{action:'detach',id:a.id,confirm:a.target,accept:true});
 assert.equal(detached.skipped,1);assert.equal(detached.state,'blocked');assert.equal(detached.job_id,'unknown-archive');
 assert.equal((await api.automationList(env)).serialHead,b.id);
 assert.equal((await api.automationList(env)).dispatches,1);
 await api.automationAction(env,{action:'delete',id:a.id,confirm:a.target,accept:true});
 assert.equal((await api.automationList(env)).items.some(q=>q.id===a.id),false);
 assert.equal(sqlite.prepare("SELECT job_id FROM automation_queue WHERE id=?").get(a.id).job_id,'unknown-archive');
 assert.equal(sqlite.prepare("SELECT background FROM automation_policies WHERE queue_id=?").get(a.id).background,0);
 assert.equal((await api.automationList(env)).dispatches,1);
 await assert.rejects(api.automationAction(env,{action:'restoreSkipped',id:a.id,confirm:a.target}),/已删除/);
 await assert.rejects(api.automationAction(env,{...base,urls:[base.urls[0]],action:'batchPreview'}),/未结束/);
 sqlite.close();
});
test('delete untouched queued task allows new task for same resource, preserves batch ledger and never steals locks',async()=>{
 const {sqlite,api,env,base}=setup();
 const p=await api.automationAction(env,{...base,action:'batchPreview'});
 const {items:[a,b]}=await api.automationAction(env,{...base,action:'batchEnqueue',accept:true,confirm:p.items.map(x=>x.target)});
 await assert.rejects(api.automationAction(env,{action:'delete',id:a.id,confirm:a.target}),/确认/);
 sqlite.prepare("UPDATE automation_queue SET lock_id='active' WHERE id=?").run(a.id);
 await assert.rejects(api.automationAction(env,{action:'delete',id:a.id,confirm:a.target,accept:true}),/正在执行/);
 sqlite.prepare("UPDATE automation_queue SET lock_id='' WHERE id=?").run(a.id);
 await api.automationAction(env,{action:'delete',id:a.id,confirm:a.target,accept:true});
 assert.equal((await api.automationList(env)).serialHead,b.id);
 assert.equal(sqlite.prepare("SELECT batch_result FROM automation_queue WHERE id=?").get(a.id).batch_result,'skipped');
 assert.equal(sqlite.prepare("SELECT count(*) n FROM resources").get().n,2);
 const next=await api.automationAction(env,{...base,urls:[base.urls[0]],action:'batchPreview'});
 await api.automationAction(env,{...base,urls:[base.urls[0]],action:'batchEnqueue',accept:true,confirm:next.items.map(x=>x.target)});
 assert.equal((await api.automationList(env)).items.length,2);
 sqlite.close();
});

test('public queue requires explicit consent and records visibility; legacy default remains private',async()=>{const {sqlite,api,env,base}=setup();const p=await api.automationAction(env,{...base,visibility:'public',action:'batchPreview'});assert.equal(p.items[0].visibility,'public');const body={...base,visibility:'public',action:'batchEnqueue',accept:true,confirm:p.items.map(x=>x.target)};await assert.rejects(api.automationAction(env,body),/公开/);const r=await api.automationAction(env,{...body,publicConsent:true});assert.ok(r.items.every(i=>i.target_visibility==='public'));sqlite.close();});

test('queue pages pin an old periodic lock and show policies for precisely the visible rows',async t=>{
 const {sqlite,api,env,base}=setup();t.after(()=>sqlite.close());
 for(let i=0;i<6;i++){
  const input={...base,urls:Array.from({length:18},(_,k)=>"https://github.com/owner/repo-"+i+"-"+k)};
  const p=await api.automationAction(env,{...input,action:'batchPreview'});
  await api.automationAction(env,{...input,action:'batchEnqueue',accept:true,confirm:p.items.map(x=>x.target)});
 }
 sqlite.exec("UPDATE automation_queue SET state='completed',phase='done',lock_id='old' WHERE rowid=108");
 const first=await api.automationList(env);
 assert.equal(first.counts.pending,107);
 assert.equal(first.counts.attention,1);
 assert.equal(first.items[0].lock_id,"old");
 assert.equal(first.items[1].id,first.serialHead);
 assert.equal(first.nextOffset,100);
 const last=await api.automationList(env,first.nextOffset);
 assert.equal(last.nextOffset,null);assert.equal(last.items.length,8);
 assert.equal(new Set([...first.items,...last.items].map(q=>q.id)).size,108);
 for(const page of [first,last])assert.deepEqual(page.policies.map(p=>p.queue_id).sort(),page.items.map(q=>q.id).sort());
 const review=await api.automationList(env,0,"attention");
 assert.deepEqual(review.items.map(q=>q.id),[first.items[0].id]);
 const pending=await api.automationList(env,0,"pending");
 assert.equal(pending.items.length,100);
 assert.deepEqual(pending.items.map(q=>q.id),[...first.items.slice(1),last.items[0]].map(q=>q.id));
 assert.equal(pending.lockOwner.id,review.items[0].id);
 assert.equal(pending.counts.total,108);assert.equal(pending.counts.pending,107);
 const wanted=last.items[4];
 const hit=await api.automationList(env,0,"pending"," "+wanted.target.toUpperCase()+" ");
 assert.deepEqual(hit.items.map(q=>q.id),[wanted.id]);
 assert.equal(hit.counts.total,108);
 assert.equal(hit.nextOffset,null);
 assert.equal((await api.automationList(env,0,"all","%")).items.length,0);
 assert.equal((await api.automationList(env,0,"attention",wanted.source)).items.length,0);
 await assert.rejects(api.automationList(env,0,"all","a".repeat(161)),/搜索/);
 await assert.rejects(api.automationList(env,0,"unknown"),/筛选/);
 await assert.rejects(api.automationList(env,-100),/分页/);
});

test('stale controls cannot affect a different request in the same second or disable its policy',async t=>{
 const {sqlite,api,env,base}=setup();t.after(()=>sqlite.close());
 const p=await api.automationAction(env,{...base,action:'batchPreview'});
 const {items:[a]}=await api.automationAction(env,{...base,action:'batchEnqueue',accept:true,confirm:p.items.map(x=>x.target)});
 const read=async()=>(await api.automationList(env)).items.find(i=>i.id===a.id);
 const change=job=>sqlite.prepare("UPDATE automation_queue SET phase='archive',state='blocked',job_id=? WHERE id=?").run(job,a.id);
 change('first');
 const expected=(await read()).controlVersion;
 assert.ok(expected);
 change('second');
 const request={id:a.id,confirm:a.target,accept:true,expected};
 for(const action of ['detach','delete','reconcile','pause','resume','skip','restoreSkipped']){
  await assert.rejects(api.automationAction(env,{...request,action}),/刷新队列/);
 }
 const original=env.DB.batch;
 env.DB.batch=async statements=>{change('third');return original(statements);};
 await assert.rejects(api.automationAction(env,{...request,expected:(await read()).controlVersion,action:'delete'}),/已变化/);
 const current=await read();
 assert.equal(current.job_id,'third');assert.equal(current.skipped,0);
 assert.equal(sqlite.prepare('SELECT background FROM automation_policies WHERE queue_id=?').get(a.id).background,1);
 const moved=await api.automationAction(env,{...request,expected:current.controlVersion,action:'detach'});
 assert.equal(moved.skipped,1);assert.equal(moved.job_id,'third');
});
