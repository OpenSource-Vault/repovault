const assert=require("node:assert/strict");
const {test}=require("node:test");
const {DatabaseSync}=require("node:sqlite");
const fs=require("node:fs"),os=require("node:os"),path=require("node:path");
const {execFileSync}=require("node:child_process");
const out=fs.mkdtempSync(path.join(os.tmpdir(),"repovault-monitor-"));
execFileSync(process.execPath,[require.resolve("typescript/bin/tsc"),"--project","tsconfig.json","--noEmit","false","--module","commonjs","--moduleResolution","node","--outDir",out],{cwd:path.resolve(__dirname,"..")});
const {compareRefs,monitorStatus,configureMonitor,checkNow,scheduledMonitor}=require(path.join(out,"monitor.js"));
const {targetFor,submitJob}=require(path.join(out,"jobs.js"));
const {register}=require(path.join(out,"resources.js"));
process.on("exit",()=>fs.rmSync(out,{recursive:true,force:true}));
const a="a".repeat(40),b="b".repeat(40);
async function fixture(t,backup=true){
  const raw=new DatabaseSync(":memory:");t.after(()=>raw.close());
  for(const name of ["0002_resources.sql","0003_mirror_jobs.sql","0012_automation.sql","0004_mirror_monitor.sql"])raw.exec(fs.readFileSync(path.join(__dirname,"../migrations",name),"utf8"));
  const db={prepare(q){return {bind(...v){return {async run(){return {success:true,meta:{changes:Number(raw.prepare(q).run(...v).changes)}}},async all(){return {success:true,results:raw.prepare(q).all(...v)}}}}}}};
  await register(db,{url:"https://github.com/example/project",mode:"mirror"});
  const target=await targetFor("example/project");
  raw.prepare("INSERT INTO mirror_jobs(id,resource_id,source,target,publish,state,conclusion) VALUES ('validate',1,'example/project',?,0,'completed','success')").run(target);
  if(backup)raw.prepare("INSERT INTO mirror_jobs(id,resource_id,source,target,publish,state,conclusion) VALUES ('backup',1,'example/project',?,1,'completed','success')").run(target);
  const original=global.fetch;t.after(()=>{global.fetch=original});
  const env={DB:db,GITHUB_READ_TOKEN:"github_pat_mock_read_123456789",GITHUB_ACTIONS_TOKEN:"github_pat_mock_actions_123456789",GITHUB_MIRROR_ADMIN_TOKEN:"github_pat_mock_admin_123456789"};
  return {db,raw,env,target};
}
function mock(target,{same=false,missing=false,partial=false}={}){
 let dispatches=0;
 global.fetch=async(url,opts)=>{
   if(opts.method==="POST"){dispatches++;assert.equal(JSON.parse(opts.body).inputs.publish,true);return Response.json({workflow_run_id:321});}
   if(url.endsWith("/actions/permissions"))return Response.json({enabled:false});
   if(url.includes("/matching-refs/")){
     const upstream=url.includes("/example/project/");
     if(upstream&&missing)return new Response(null,{status:404});
     if(url.endsWith("/tags"))return Response.json([]);
     if(upstream&&partial)return Response.json([],{headers:{Link:'<https://api.github.com/example?page=2>; rel="next"'}});
     if(upstream)assert.equal(opts.headers.Authorization,undefined);
     return Response.json([{ref:"refs/heads/main",object:{sha:upstream||same?a:b}},...(!upstream?[{ref:"refs/heads/old",object:{sha:b}}]:[])]);
   }
   return Response.json({id:123,full_name:"OpenSource-Vault/"+target,private:true,fork:false,archived:false,disabled:false,description:"RepoVault source: example/project"});
 };
 return ()=>dispatches;
}
test("ref comparison never treats removed upstream references as push candidates",()=>{
 assert.deepEqual(compareRefs(new Map([["main",a],["new",b]]),new Map([["main",b],["old",a]])),{added:1,changed:1,preserved:1});
});
test("default off and no scheduled network",async t=>{
 const {db,env}=await fixture(t);global.fetch=async()=>{throw Error("unexpected")};
 assert.equal((await monitorStatus(db,1)).mode,"off");await scheduledMonitor(env);
});
test("auto sync requires successful backup and explicit target",async t=>{
 const {db,target}=await fixture(t,false);await assert.rejects(configureMonitor(db,1,{mode:"sync",confirm:target}),/正式备份/);
});
test("manual check never dispatches, even when sync enabled",async t=>{
 const {db,env,target}=await fixture(t);await configureMonitor(db,1,{mode:"sync",confirm:target});
 const count=mock(target);const m=await checkNow(env,1);assert.equal(m.state,"changes");assert.equal(count(),0);
});
test("check mode and preserved target-only refs cannot dispatch",async t=>{
 const {db,env,target}=await fixture(t);await configureMonitor(db,1,{mode:"check"});
 const count=mock(target,{same:true});await scheduledMonitor(env);assert.equal((await monitorStatus(db,1)).state,"current");assert.equal(count(),0);
});
test("opt-in auto sync submits only once and honors off guard",async t=>{
 const {db,raw,env,target}=await fixture(t);await configureMonitor(db,1,{mode:"sync",confirm:target});
 const count=mock(target);await scheduledMonitor(env);assert.equal(count(),1);
 await scheduledMonitor(env);assert.equal(count(),1);
 await configureMonitor(db,1,{mode:"off"});raw.exec("UPDATE mirror_jobs SET state='completed',conclusion='success' WHERE state='submitted'");
 await assert.rejects(submitJob(db,env.GITHUB_ACTIONS_TOKEN,{resourceId:1,publish:true,confirm:target},{revision:1,checkedAt:1}),/Active job/);assert.equal(count(),1);
});
test("unavailable or partial upstream never dispatches",async t=>{
 const {db,env,target}=await fixture(t);await configureMonitor(db,1,{mode:"sync",confirm:target});
 let count=mock(target,{missing:true});assert.equal((await checkNow(env,1)).state,"check_failed");assert.equal(count(),0);
 count=mock(target,{partial:true});assert.equal((await checkNow(env,1)).state,"check_failed");assert.equal(count(),0);
});

test("anonymous 403 falls back to existing read token only for verified public repo",async t=>{
 const {db,env,target}=await fixture(t);
 let fallback=0;
 const base="https://api.github.com/repos/example/project";
 global.fetch=async(url,opts)=>{
  if(url===base)return Response.json({private:false,full_name:"example/project"});
  if(url.startsWith(base+"/")){if(!opts.headers.Authorization)return new Response(null,{status:403,headers:{"X-RateLimit-Remaining":"0"}});fallback++;assert.equal(opts.headers.Authorization,"Bearer "+env.GITHUB_READ_TOKEN);return Response.json(url.endsWith("/tags")?[]:[{ref:"refs/heads/main",object:{sha:a}}]);}
  if(url.endsWith("/actions/permissions"))return Response.json({enabled:false});
  if(url.includes("/matching-refs/"))return Response.json(url.endsWith("/tags")?[]:[{ref:"refs/heads/main",object:{sha:b}}]);
  return Response.json({id:123,full_name:"OpenSource-Vault/"+target,private:true,fork:false,archived:false,disabled:false,description:"RepoVault source: example/project"});
 };
 const result=await checkNow(env,1);assert.equal(result.state,"changes");assert.equal(fallback,2);
});
