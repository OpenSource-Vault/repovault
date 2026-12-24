const {identity,publishedJob}=require("./fixtures/workflows.cjs");
const assert = require("node:assert/strict");
const {test}=require("node:test");
const {DatabaseSync}=require("node:sqlite");
const fs=require("node:fs"),os=require("node:os"),path=require("node:path");
const {execFileSync}=require("node:child_process");
const out=fs.mkdtempSync(path.join(os.tmpdir(),"repovault-jobs-"));
execFileSync(process.execPath,[require.resolve("typescript/bin/tsc"),"--project","tsconfig.json","--noEmit","false","--module","commonjs","--moduleResolution","node","--outDir",out],{cwd:path.resolve(__dirname,"..")});
const {submitJob,refreshJob,targetFor,listJobs}=require(path.join(out,"jobs.js"));
const {register}=require(path.join(out,"resources.js"));
process.on("exit",()=>fs.rmSync(out,{recursive:true,force:true}));
const token="github_pat_mock_test_actions_123456789";
const input={resourceId:1,publish:false};
async function fixture(t){
  const raw=new DatabaseSync(":memory:");
  t.after(()=>raw.close());
  for(const name of ["0002_resources.sql","0003_mirror_jobs.sql","0012_automation.sql"])raw.exec(fs.readFileSync(path.join(__dirname,"../migrations",name),"utf8"));
  const db={prepare(q){return {bind(...v){return {async run(){return {success:true,meta:{changes:Number(raw.prepare(q).run(...v).changes)}}},async all(){return {success:true,results:raw.prepare(q).all(...v)}}}}}}};
  await register(db,{url:"https://github.com/example/project",mode:"mirror"});
  const original=global.fetch;t.after(()=>{global.fetch=original});
  return {db,raw};
}
function successDispatch(){return Response.json({workflow_run_id:123})}
test("dispatch stores real run ID and trims token; duplicate cannot send",async t=>{
  const {db}=await fixture(t);let calls=0;
  global.fetch=async(url,opts)=>{calls++;assert.equal(opts.headers.Authorization,"Bearer "+token);assert.equal(opts.method,"POST");const body=JSON.parse(opts.body);assert.equal(body.inputs.publish,false);assert.equal(body.inputs.source,"example/project");assert.equal(body.inputs.target,await targetFor("example/project"));assert.match(body.inputs.request_id,/^[0-9a-f-]{36}$/);return successDispatch()};
  const job=await submitJob(db," "+token+"\n",input);
  assert.equal(job.state,"submitted");assert.equal(job.run_id,123);
  await assert.rejects(submitJob(db,token,input),/Active job/);assert.equal(calls,1);
});
test("invalid token and paused resource cannot create a job",async t=>{
  const {db,raw}=await fixture(t);global.fetch=async()=>{throw Error("must not fetch")};
  await assert.rejects(submitJob(db,"Bearer "+token,input),/Invalid Actions token/);
  raw.exec("UPDATE resources SET status='paused'");
  await assert.rejects(submitJob(db,token,input),/Active mirror/);
  assert.equal((await listJobs(db)).length,0);
});
test("uncertain submission blocks retry and reconciles exact ID",async t=>{
  const {db}=await fixture(t);global.fetch=async()=>{throw Error("network")};
  const job=await submitJob(db,token,input);assert.equal(job.state,"unknown");
  await assert.rejects(submitJob(db,token,input),/Active job/);
  global.fetch=async(url)=>url.includes("/workflows/")?Response.json({workflow_runs:[{id:321,display_title:"RepoVault "+job.id}]}):Response.json({id:321,display_title:"RepoVault "+job.id,status:"completed",conclusion:"success"});
  const result=await refreshJob(db,token,job.id);assert.equal(result.state,"completed");assert.equal(result.run_id,321);assert.equal((await listJobs(db))[0].conclusion,"success");
});
test("explicit rejection permits a new attempt",async t=>{
  const {db}=await fixture(t);global.fetch=async()=>new Response(null,{status:403});
  assert.equal((await submitJob(db,token,input)).state,"rejected");
  global.fetch=async()=>successDispatch();
  assert.equal((await submitJob(db,token,input)).state,"submitted");
});
test("publish requires matching confirmation and successful validation",async t=>{
  const {db}=await fixture(t);const target=await targetFor("example/project");
  global.fetch=async()=>successDispatch();
  await assert.rejects(submitJob(db,token,{...input,publish:true,confirm:"wrong"}),/Confirm exact/);
  await assert.rejects(submitJob(db,token,{...input,publish:true,confirm:target}),/Successful validation/);
  const job=await submitJob(db,token,input);
  global.fetch=async()=>Response.json({id:123,display_title:"RepoVault "+job.id,status:"completed",conclusion:"success"});
  await refreshJob(db,token,job.id);
  global.fetch=async(url,opts)=>{assert.equal(JSON.parse(opts.body).inputs.publish,true);return Response.json({workflow_run_id:124})};
  assert.equal((await submitJob(db,token,{...input,publish:true,confirm:target})).run_id,124);
});
test("mismatched remote title cannot change local job",async t=>{
  const {db}=await fixture(t);global.fetch=async()=>successDispatch();
  const job=await submitJob(db,token,input);
  global.fetch=async()=>Response.json({id:123,display_title:"unrelated",status:"completed",conclusion:"success"});
  await assert.rejects(refreshJob(db,token,job.id),/Run identity mismatch/);
  assert.equal((await listJobs(db))[0].state,"submitted");
});

test("204 accepted without run ID still blocks duplicate submission",async t=>{const {db}=await fixture(t);global.fetch=async(url,opts)=>{assert.equal(JSON.parse(opts.body).return_run_details,true);return new Response(null,{status:204});};const j=await submitJob(db,token,input);assert.equal(j.state,"submitted");assert.equal(j.run_id,null);await assert.rejects(submitJob(db,token,input),/Active job/);});
test("lookup exposes safe status without raw upstream error",async t=>{const {db}=await fixture(t);global.fetch=async()=>{throw Error("network")};const j=await submitJob(db,token,input);global.fetch=async()=>new Response("private detail",{status:403});await assert.rejects(refreshJob(db,token,j.id),/HTTP 403/);assert.equal((await listJobs(db))[0].state,"unknown");});

test("successful validation-only run cannot certify a formal push",async t=>{
 const {db,raw}=await fixture(t),target=await targetFor("example/project");
 raw.prepare("INSERT INTO mirror_jobs(id,resource_id,source,target,publish,state,conclusion) VALUES('verified',1,'example/project',?,0,'completed','success')").run(target);
 global.fetch=async()=>successDispatch();
 const j=await submitJob(db,token,{resourceId:1,publish:true,confirm:target});
 global.fetch=async url=>url.includes("/attempts/")?Response.json(publishedJob(123,1,"skipped")):Response.json({...identity("manual-mirror"),id:123,display_title:"RepoVault "+j.id,status:"completed",conclusion:"success",run_attempt:1});
 assert.equal((await refreshJob(db,token,j.id)).conclusion,"publish_unverified");
});
test("formal push success requires successful publish step in exact run attempt",async t=>{
 const {db,raw}=await fixture(t),target=await targetFor("example/project");
 raw.prepare("INSERT INTO mirror_jobs(id,resource_id,source,target,publish,state,conclusion) VALUES('verified',1,'example/project',?,0,'completed','success')").run(target);
 global.fetch=async()=>successDispatch();
 const j=await submitJob(db,token,{resourceId:1,publish:true,confirm:target});
 global.fetch=async url=>url.includes("/attempts/2/jobs")?Response.json(publishedJob(123,2,"success")):Response.json({...identity("manual-mirror"),id:123,display_title:"RepoVault "+j.id,status:"completed",conclusion:"success",run_attempt:2});
 assert.equal((await refreshJob(db,token,j.id)).conclusion,"success");
});

test("unknown delivery correlates across pages on the fixed workflow and never follows Link URLs",async t=>{
 const {db}=await fixture(t);
 let posts=0,reads=0;
 global.fetch=async()=>{posts++;throw Error("interrupted");};
 const job=await submitJob(db,token,input);
 const run={id:314,display_title:"RepoVault "+job.id,status:"completed",conclusion:"success",event:"workflow_dispatch",head_branch:"main",path:".github/workflows/manual-mirror.yml"};
 global.fetch=async(url,opts)=>{
  assert.equal(opts.method??"GET","GET");
  assert.equal(new URL(url).origin,"https://api.github.com");
  reads++;
  if(url.endsWith("page=1"))return Response.json({workflow_runs:[]},{headers:{link:'<https://example.invalid/>; rel="next"'}});
  if(url.endsWith("page=2"))return Response.json({workflow_runs:[run]});
  assert.match(url,/runs\/314$/);return Response.json(run);
 };
 assert.equal((await refreshJob(db,token,job.id)).run_id,314);
 assert.equal(reads,3);assert.equal(posts,1);
});
test("ambiguous page matches, rate limits and unrelated workflows cannot confirm delivery",async t=>{
 const {db}=await fixture(t);
 global.fetch=async()=>new Response(null,{status:429});
 const job=await submitJob(db,token,input);
 assert.equal(job.state,"unknown");assert.match(job.detail,/限流/);
 const first={display_title:"RepoVault "+job.id,id:9};
 global.fetch=async url=>url.endsWith("page=1")?Response.json({workflow_runs:[first]},{headers:{link:'<ignored>; rel="next"'}}):Response.json({workflow_runs:[{...first,id:10}]});
 await assert.rejects(refreshJob(db,token,job.id),/多个运行/);
 global.fetch=async url=>url.includes("workflows")?Response.json({workflow_runs:[first]}):Response.json({...first,path:".github/workflows/other.yml",status:"completed",conclusion:"success"});
 await assert.rejects(refreshJob(db,token,job.id),/工作流路径/);
 global.fetch=async()=>new Response(null,{status:403});
 await assert.rejects(refreshJob(db,token,job.id),/权限/);
 await assert.rejects(submitJob(db,token,input),/Active job/);
 assert.equal((await listJobs(db))[0].state,"unknown");
});

test("stale attempts, missing identity and a live rerun never confirm a mirror publish",async t=>{
 const {db,raw}=await fixture(t),target=await targetFor("example/project");
 raw.prepare("INSERT INTO mirror_jobs(id,resource_id,source,target,publish,state,conclusion) VALUES('check',1,'example/project',?,0,'completed','success')").run(target);
 global.fetch=async()=>successDispatch();
 const j=await submitJob(db,token,{...input,publish:true,confirm:target});
 const run={...identity("manual-mirror"),id:123,display_title:"RepoVault "+j.id,status:"completed",conclusion:"success",run_attempt:2};
 let current=run,job=publishedJob(123,2),reads=0;
 global.fetch=async(url,opts)=>{
  assert.equal(opts.method??"GET","GET");
  if(url.includes("/attempts/2/jobs"))return Response.json(job);
  return Response.json(current);
 };
 for(const patch of [{run_id:124},{run_attempt:1},{head_sha:"c".repeat(40)},{status:"in_progress"}]){
  job=publishedJob(123,2);Object.assign(job.jobs[0],patch);
  await assert.rejects(refreshJob(db,token,j.id),/镜像作业/);
 }
 current={...run,repository:null};
 await assert.rejects(refreshJob(db,token,j.id),/正式运行/);
 job=publishedJob(123,2);
 global.fetch=async url=>Response.json(url.includes("/jobs")?job:reads++?{...run,run_attempt:3,status:"queued"}:run);
 await assert.rejects(refreshJob(db,token,j.id),/工作流已变化/);
 const saved=(await listJobs(db)).find(x=>x.id===j.id);
 assert.equal(saved.state,"submitted");assert.equal(saved.conclusion,null);assert.equal(saved.run_id,123);
});

test("an unconfirmed outcome or a rerun after failure keeps the original mirror reservation",async t=>{
 const {db,raw}=await fixture(t),target=await targetFor("example/project");
 raw.prepare("INSERT INTO mirror_jobs(id,resource_id,source,target,publish,state,conclusion) VALUES('validated',1,'example/project',?,0,'completed','success')").run(target);
 let posts=0;
 global.fetch=async()=>{posts++;return successDispatch();};
 const args={...input,publish:true,confirm:target},job=await submitJob(db,token,args);
 const run={...identity("manual-mirror"),id:123,display_title:"RepoVault "+job.id,status:"completed",run_attempt:1};
 for(const conclusion of [null,"",["success"],"unknown"]){
  global.fetch=async()=>Response.json({...run,conclusion});
  await assert.rejects(refreshJob(db,token,job.id),/结果未确认/);
 }
 let reads=0;
 global.fetch=async(_,opts)=>{
  if(opts.method==="POST"){posts++;return successDispatch();}
  return Response.json(reads++?{...run,status:"queued",run_attempt:2,conclusion:null}:{...run,conclusion:"failure"});
 };
 await assert.rejects(refreshJob(db,token,job.id),/工作流已变化/);
 await assert.rejects(submitJob(db,token,args),/Active job/);
 assert.equal(posts,1);
 assert.equal((await listJobs(db)).find(j=>j.id===job.id).state,"submitted");
 global.fetch=async()=>Response.json({...run,run_attempt:2,conclusion:"cancelled"});
 assert.equal((await refreshJob(db,token,job.id)).conclusion,"cancelled");
});

test("ambiguous run pagination keeps the unknown reservation and can later reconcile without resending",async t=>{
 const {db}=await fixture(t);
 global.fetch=async()=>{throw Error("lost");};
 const job=await submitJob(db,token,input);
 const hit={id:41,display_title:"RepoVault "+job.id,status:"completed",conclusion:"success"};
 const other={id:42,display_title:"other"};
 const page=(total_count,workflow_runs,next=false)=>Response.json({total_count,workflow_runs},next?{headers:{link:'<ignored>; rel="next"'}}:{});
 for(const [pages,reason] of [
  [[page(2,[hit])],/未完整/],
  [[page(2,[hit],true),page(2,[hit])],/重叠/],
  [[page(2,[other],true),page(3,[hit])],/总数发生变化/],
  [[page(2,[hit,null])],/编号或标题/],
  [[page(2,[hit,{...other,display_title:"  "}])],/编号或标题/],
  [[page(undefined,[hit,...Array.from({length:99},(_,i)=>({...other,id:100+i}))])],/未完整/],
  [[page(-1,[hit])],/运行总数/]
 ]){
  global.fetch=async()=>pages.shift();
  await assert.rejects(refreshJob(db,token,job.id),reason);
  assert.equal((await listJobs(db))[0].state,"unknown");
  await assert.rejects(submitJob(db,token,input),/Active job/);
 }
 const responses=[page(2,[other],true),page(2,[hit]),Response.json(hit)];
 global.fetch=async(url,opts)=>{assert.equal(opts.method??"GET","GET");return responses.shift();};
 assert.equal((await refreshJob(db,token,job.id)).run_id,41);
 assert.equal(responses.length,0);
});
test("late uncertain mirror response reports the already correlated run",async t=>{
 const {db,raw}=await fixture(t);
 global.fetch=async(_,opts)=>{
  raw.prepare("UPDATE mirror_jobs SET state='submitted',run_id=125 WHERE id=?").run(JSON.parse(opts.body).inputs.request_id);
  throw Error("lost reply");
 };
 const saved=await submitJob(db,token,input);
 assert.equal(saved.run_id,125);assert.equal(saved.state,"submitted");
 await assert.rejects(submitJob(db,token,input),/Active job/);
});
