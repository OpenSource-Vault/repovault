const {identity,publishedRelease}=require("./fixtures/workflows.cjs");
const assert=require("node:assert/strict");
const {test}=require("node:test");
const {DatabaseSync}=require("node:sqlite");
const fs=require("node:fs"),os=require("node:os"),path=require("node:path");
const {execFileSync}=require("node:child_process");
const out=fs.mkdtempSync(path.join(os.tmpdir(),"repovault-archive-"));
execFileSync(process.execPath,[require.resolve("typescript/bin/tsc"),"--project","tsconfig.json","--noEmit","false","--module","commonjs","--moduleResolution","node","--outDir",out],{cwd:path.resolve(__dirname,"..")});
const {submitArchive,refreshArchive,listArchives,releaseCatalog,archiveProjects}=require(path.join(out,"archives.js"));
const {targetFor}=require(path.join(out,"jobs.js"));
const {register}=require(path.join(out,"resources.js"));
process.on("exit",()=>fs.rmSync(out,{recursive:true,force:true}));
async function fixture(t,backed=true){
 const raw=new DatabaseSync(":memory:");t.after(()=>raw.close());
 for(const name of ["0002_resources.sql","0003_mirror_jobs.sql","0012_automation.sql","0005_archive_jobs.sql","0006_archive_selection.sql"])raw.exec(fs.readFileSync(path.join(__dirname,"../migrations",name),"utf8"));
 const db={prepare(q){return {bind(...v){return {async run(){return {success:true,meta:{changes:Number(raw.prepare(q).run(...v).changes)}}},async all(){return {success:true,results:raw.prepare(q).all(...v)}}}}}}};
 await register(db,{url:"https://github.com/example/project",mode:"mirror"});
 const target=await targetFor("example/project");
 if(backed)raw.prepare("INSERT INTO mirror_jobs(id,resource_id,source,target,publish,state,conclusion) VALUES ('backup',1,'example/project',?,1,'completed','success')").run(target);
 const original=global.fetch;t.after(()=>{global.fetch=original});
 const env={DB:db,GITHUB_READ_TOKEN:"github_pat_mock_read_123456789",GITHUB_ACTIONS_TOKEN:"github_pat_mock_actions_123456789",GITHUB_MIRROR_ADMIN_TOKEN:"github_pat_mock_admin_123456789"};
 return {db,raw,env,target};
}
function mock(target,opts={}){
 let calls=0,id="";
 global.fetch=async(url,request)=>{
   if(request.method==="POST"){
     calls++;const data=JSON.parse(request.body);assert.equal(data.inputs.target,target);assert.equal(data.inputs.source,"example/project");id=data.inputs.request_id;
     if(opts.unknown)throw Error("uncertain");
     return Response.json({workflow_run_id:321});
   }
   if(url.includes("/workflows/"))return Response.json({workflow_runs:[{id:321,display_title:"RepoVault archive "+id}]});
   if(url.endsWith("/runs/321"))return Response.json({...identity("release-archive"),id:321,display_title:opts.mismatch?"wrong":"RepoVault archive "+id,status:"completed",conclusion:"success",run_attempt:1});
   if(url.endsWith("/actions/permissions"))return Response.json({enabled:!!opts.enabled});
   if(url.includes("/releases/tags/"))return opts.release?Response.json(publishedRelease("repovault-archive-321-1")):new Response(null,{status:404});
   return Response.json({id:123,full_name:"OpenSource-Vault/"+target,private:true,fork:false,archived:false,disabled:false,description:"RepoVault source: example/project"});
 };
 return ()=>calls;
}
test("archive needs successful Git backup",async t=>{
 const {env,target}=await fixture(t,false);const count=mock(target);
 await assert.rejects(submitArchive(env,{resourceId:1,publish:true,confirm:target}),/正式 Git 镜像/);assert.equal(count(),0);
});
test("archive requires target confirmation and disabled Actions",async t=>{
 const {env,target}=await fixture(t);let count=mock(target);
 await assert.rejects(submitArchive(env,{resourceId:1,publish:true,confirm:"wrong"}),/确认/);assert.equal(count(),0);
 count=mock(target,{enabled:true});
 await assert.rejects(submitArchive(env,{resourceId:1,publish:true,confirm:target}),/未就绪/);assert.equal(count(),0);
});
test("archive success must be independently confirmed in private release",async t=>{
 const {db,env,target}=await fixture(t);const count=mock(target,{release:true});
 const j=await submitArchive(env,{resourceId:1,publish:true,confirm:target});
 assert.equal(j.state,"submitted");await assert.rejects(submitArchive(env,{resourceId:1,publish:true,confirm:target}),/活动归档/);assert.equal(count(),1);
 const done=await refreshArchive(env,j.id);assert.equal(done.state,"completed");assert.match(done.archive_url,/releases\/tag\/repovault-archive-321-1$/);assert.equal((await listArchives(db))[0].archive_url,done.archive_url);
});
test("successful run without release does not claim saved files",async t=>{
 const {env,target}=await fixture(t);mock(target);
 const j=await submitArchive(env,{resourceId:1,publish:true,confirm:target});const done=await refreshArchive(env,j.id);
 assert.equal(done.conclusion,"success");assert.equal(done.archive_url,null);
});
test("unknown archive dispatch remains protected; exact correlation reconciles",async t=>{
 const {env,target}=await fixture(t);const count=mock(target,{unknown:true});
 const j=await submitArchive(env,{resourceId:1,publish:false});assert.equal(j.state,"unknown");
 await assert.rejects(submitArchive(env,{resourceId:1,publish:false}),/活动归档/);assert.equal(count(),1);
 assert.equal((await refreshArchive(env,j.id)).state,"completed");
});

test("selected release and asset scope is stored and dispatches only selected IDs",async t=>{
 const {db,env,target}=await fixture(t);const count=mock(target,{release:true});
 const j=await submitArchive(env,{resourceId:1,publish:true,confirm:target,releaseId:123,assetId:456});
 const row=(await listArchives(db))[0];assert.equal(row.release_id,123);assert.equal(row.asset_id,456);assert.equal(count(),1);
 await assert.rejects(submitArchive(env,{resourceId:1,publish:true,confirm:target,assetId:456}),/Invalid Release/);
});

test("batch selection dispatches bounded IDs and allows partial index confirmation",async t=>{
 const {env,target}=await fixture(t);let id="";
 global.fetch=async(url,opts)=>{
  if(opts.method==="POST"){const data=JSON.parse(opts.body);assert.equal(data.inputs.batch_ids,"123,456");assert.equal(data.inputs.release_id,"");id=data.inputs.request_id;return Response.json({workflow_run_id:321});}
  if(url.endsWith("/runs/321"))return Response.json({...identity("release-archive"),id:321,display_title:"RepoVault archive "+id,status:"completed",conclusion:"failure",run_attempt:1});
  if(url.endsWith("/actions/permissions"))return Response.json({enabled:false});
  if(url.includes("/releases/tags/"))return Response.json(publishedRelease("repovault-archive-321-1"));
  return Response.json({id:123,full_name:"OpenSource-Vault/"+target,private:true,fork:false,archived:false,disabled:false,description:"RepoVault source: example/project"});
 };
 await assert.rejects(submitArchive(env,{resourceId:1,publish:true,confirm:target,batchIds:[1,1]}),/Invalid batch/);
 const j=await submitArchive(env,{resourceId:1,publish:true,confirm:target,batchIds:[123,456]});
 const done=await refreshArchive(env,j.id);assert.equal(done.conclusion,"failure");assert.match(done.archive_url,/repovault-archive-321-1$/);
});

test("archive project list contains only eligible successful mirror records",async t=>{
 const {db,target}=await fixture(t);
 const result=await archiveProjects(db,0);
 assert.equal(result.projects.length,1);assert.equal(result.projects[0].target,target);
});
test("latest release resolves official stable release without assuming first list entry",async t=>{
 const {env}=await fixture(t);
 global.fetch=async url=>{assert.equal(url,"https://api.github.com/repos/example/project/releases/latest");return Response.json({id:88,draft:false,prerelease:false,tag_name:"v2.1",name:"Stable",published_at:"2026-11-01T00:00:00Z"});};
 const result=await releaseCatalog(env,1,0,1,true);
 assert.equal(result.latest.id,88);assert.equal(result.latest.tag,"v2.1");
});

test("a slow archive refresh cannot overwrite a confirmed manifest",async t=>{
 const {raw,env,target}=await fixture(t);
 mock(target);
 const job=await submitArchive(env,{resourceId:1,publish:true,confirm:target});
 global.fetch=async()=>{
  raw.prepare("UPDATE archive_jobs SET state='completed',conclusion='success',archive_url=? WHERE id=?").run("https://example.test/manifest",job.id);
  return Response.json({...identity("release-archive"),id:321,display_title:"RepoVault archive "+job.id,status:"in_progress",conclusion:null,run_attempt:1});
 };
 await assert.rejects(refreshArchive(env,job.id),/任务已更新/);
 const [saved]=await listArchives(env.DB);
 assert.equal(saved.state,"completed");assert.equal(saved.conclusion,"success");
 assert.equal(saved.archive_url,"https://example.test/manifest");
});

test("manual archive cannot dispatch over a locked queue reservation",async t=>{
 const {env,raw,target}=await fixture(t),count=mock(target);
 raw.prepare("INSERT INTO automation_queue(id,resource_id,source,target,strategy,retry_limit,phase,state,job_id,lock_id,created_at,updated_at) VALUES('q',1,'example/project',?,'latest',0,'archive','ready','reserved','owner',1,1)").run(target);
 await assert.rejects(submitArchive(env,{resourceId:1,publish:true,confirm:target}),/活动归档/);
 assert.equal(count(),0);
});

test("a rerun while inspecting a release cannot attach an earlier attempt or trigger a retry",async t=>{
 const {db,env,target}=await fixture(t);
 const posts=mock(target,{release:true});
 const job=await submitArchive(env,{resourceId:1,publish:true,confirm:target});
 const original=global.fetch;
 for(const conclusion of ["success","failure"]){
  let reads=0;
  global.fetch=async(url,opts)=>{
   if(!url.endsWith("/runs/321"))return original(url,opts);
   const run=await (await original(url,opts)).json();
   return Response.json(reads++?{...run,status:"in_progress",run_attempt:2,conclusion:null}:{...run,conclusion});
  };
  await assert.rejects(refreshArchive(env,job.id),/工作流已变化/);
  const [stored]=await listArchives(db);
  assert.equal(stored.state,"submitted");assert.equal(stored.archive_url,null);assert.equal(stored.run_id,321);
 }
 assert.equal(posts(),1);
});
test("empty or duplicate manifest metadata cannot prove a published release",async t=>{
 const {env,target}=await fixture(t);
 mock(target,{release:true});
 const job=await submitArchive(env,{resourceId:1,publish:true,confirm:target});
 const original=global.fetch;
 for(const corrupted of ["zero","duplicate","id"]){
  const release=publishedRelease("repovault-archive-321-1");
  if(corrupted==="duplicate")release.assets.push({...release.assets[0],id:998});
  if(corrupted==="zero")release.assets[0].size=0;
  if(corrupted==="id")release.id=-2;
  global.fetch=async(url,opts)=>url.includes("/releases/tags/")?Response.json(release):original(url,opts);
  const saved=await refreshArchive(env,job.id);assert.equal(saved.conclusion,"success");assert.equal(saved.archive_url,null);
 }
 global.fetch=original;
 assert.match((await refreshArchive(env,job.id)).archive_url,/321-1$/);
});

test("an archive with no terminal result cannot release its slot even if a manifest exists",async t=>{
 const {env,target,db}=await fixture(t);
 const calls=mock(target,{release:true}),input={resourceId:1,publish:true,confirm:target};
 const job=await submitArchive(env,input),fetchMock=global.fetch;
 global.fetch=async(url,opts)=>url.endsWith("/runs/321")?Response.json({
  ...identity("release-archive"),id:321,display_title:"RepoVault archive "+job.id,status:"completed",run_attempt:1,conclusion:null
 }):fetchMock(url,opts);
 await assert.rejects(refreshArchive(env,job.id),/结果未确认/);
 await assert.rejects(submitArchive(env,input),/已有活动归档/);
 assert.equal(calls(),1);
 const [saved]=await listArchives(db);
 assert.equal(saved.state,"submitted");assert.equal(saved.archive_url,null);
});

test("a late archive receipt cannot overwrite a different run confirmed by reconciliation",async t=>{
 const {env,db,raw,target}=await fixture(t);
 mock(target);
 const get=global.fetch;
 global.fetch=async(url,opts)=>{
  if(opts.method!=="POST")return get(url,opts);
  raw.prepare("UPDATE archive_jobs SET state='submitted',run_id=222 WHERE id=?").run(JSON.parse(opts.body).inputs.request_id);
  return Response.json({workflow_run_id:333});
 };
 const input={resourceId:1,publish:true,confirm:target};
 await assert.rejects(submitArchive(env,input),/回执与当前记录不符/);
 assert.equal((await listArchives(db))[0].run_id,222);
 await assert.rejects(submitArchive(env,input),/已有活动归档/);
});
