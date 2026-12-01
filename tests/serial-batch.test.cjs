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
 sqlite.exec("CREATE TABLE resources (id INTEGER PRIMARY KEY, upstream_url TEXT UNIQUE COLLATE NOCASE,mode TEXT,category TEXT,tags TEXT,notes TEXT,status TEXT DEFAULT 'registered'); CREATE TABLE mirror_monitor(resource_id INTEGER,mode TEXT);");
 for(const path of ['migrations/0012_automation.sql','migrations/0013_automation_policies.sql'])sqlite.exec(fs.readFileSync(path,'utf8'));
 const db={prepare(sql){return {bind(...args){return {async all(){return {success:true,results:sqlite.prepare(sql).all(...args)};},async run(){return {success:true,meta:sqlite.prepare(sql).run(...args)};}};}};},async batch(statements){sqlite.exec('BEGIN');try{const r=[];for(const s of statements)r.push(await s.run());sqlite.exec('COMMIT');return r;}catch(e){sqlite.exec('ROLLBACK');throw e;}}};
 const resources=load('src/resources.ts');
 const api=load('src/automation.ts',{'./resources':resources,'./jobs':{targetFor:async s=>'mirror-'+s.replace('/','-')},'./targets':{},'./archives':{},'./automation-support':{processEvent:async()=>({state:'idle'})}});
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
