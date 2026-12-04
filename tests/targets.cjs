const assert=require("node:assert/strict");
const {test}=require("node:test");
const {DatabaseSync}=require("node:sqlite");
const fs=require("node:fs"),os=require("node:os"),path=require("node:path");
const {execFileSync}=require("node:child_process");
const out=fs.mkdtempSync(path.join(os.tmpdir(),"repovault-targets-"));
execFileSync(process.execPath,[require.resolve("typescript/bin/tsc"),"--project","tsconfig.json","--noEmit","false","--module","commonjs","--moduleResolution","node","--outDir",out],{cwd:path.resolve(__dirname,"..")});
const {inspectTarget,prepareTarget}=require(path.join(out,"targets.js"));
const {targetFor}=require(path.join(out,"jobs.js"));
const {register}=require(path.join(out,"resources.js"));
process.on("exit",()=>fs.rmSync(out,{recursive:true,force:true}));
const token="github_pat_mock_admin_123456789";
async function fixture(t,validated=true){
  const raw=new DatabaseSync(":memory:");t.after(()=>raw.close());
  for(const name of ["0002_resources.sql","0003_mirror_jobs.sql"])raw.exec(fs.readFileSync(path.join(__dirname,"../migrations",name),"utf8"));
  const db={prepare(q){return {bind(...v){return {async run(){return {success:true,meta:{changes:Number(raw.prepare(q).run(...v).changes)}}},async all(){return {success:true,results:raw.prepare(q).all(...v)}}}}}}};
  await register(db,{url:"https://github.com/example/project",mode:"mirror"});
  const target=await targetFor("example/project"),description="RepoVault source: example/project";
  if(validated)raw.prepare("INSERT INTO mirror_jobs(id,resource_id,source,target,publish,state,conclusion) VALUES ('check',1,'example/project',?,0,'completed','success')").run(target);
  const original=global.fetch;t.after(()=>{global.fetch=original});
  return {db,target,description,repo:{id:123,full_name:"OpenSource-Vault/"+target,private:true,fork:false,archived:false,disabled:false,description}};
}
test("missing admin credential returns manual target details without network",async t=>{
  const {db,target}=await fixture(t);global.fetch=async()=>{throw Error("unexpected fetch")};
  const x=await inspectTarget(db,undefined,1);assert.equal(x.state,"not_configured");assert.equal(x.target,target);
});
test("private empty creation followed by disable and read-back",async t=>{
  const {db,target,description,repo}=await fixture(t);let created=false,enabled=true,writes=[];
  global.fetch=async(url,opts)=>{
    assert.equal(opts.headers.Authorization,"Bearer "+token);
    if(opts.method==="POST"){assert.equal(url,"https://api.github.com/orgs/OpenSource-Vault/repos");const b=JSON.parse(opts.body);assert.equal(b.name,target);assert.equal(b.description,description);assert.equal(b.private,true);assert.equal(b.auto_init,false);created=true;writes.push("create");return Response.json(repo,{status:201});}
    if(opts.method==="PUT"){assert.ok(url.endsWith("/actions/permissions"));assert.deepEqual(JSON.parse(opts.body),{enabled:false});enabled=false;writes.push("disable");return new Response(null,{status:204});}
    if(url.endsWith("/actions/permissions"))return Response.json({enabled});
    return created?Response.json(repo):new Response(null,{status:404});
  };
  assert.equal((await prepareTarget(db,token,1,{confirm:target})).state,"ready");
  assert.equal((await prepareTarget(db,token,1,{confirm:target})).state,"ready");
  assert.deepEqual(writes,["create","disable"]);
});
test("conflicting target never modified",async t=>{
  const {db,target,repo}=await fixture(t);let calls=0;
  global.fetch=async(url,opts)=>{calls++;assert.equal(opts.method,"GET");return Response.json({...repo,description:"unrelated"});};
  await assert.rejects(prepareTarget(db,token,1,{confirm:target}),/身份冲突/);assert.equal(calls,1);
});
test("requires explicit confirmation and prior successful validation",async t=>{
  const {db,target}=await fixture(t,false);global.fetch=async()=>{throw Error("unexpected fetch")};
  await assert.rejects(prepareTarget(db,token,1,{confirm:"wrong"}),/确认/);
  await assert.rejects(prepareTarget(db,token,1,{confirm:target}),/验证/);
});
test("failure disabling actions is not ready",async t=>{
  const {db,target,repo}=await fixture(t);
  global.fetch=async(url,opts)=>opts.method==="PUT"?new Response(null,{status:403}):Response.json(url.endsWith("/actions/permissions")?{enabled:true}:repo);
  await assert.rejects(prepareTarget(db,token,1,{confirm:target}),/关闭 Actions 失败/);
});
test("create conflict stops without further mutation",async t=>{
  const {db,target}=await fixture(t);let writes=0;
  global.fetch=async(url,opts)=>{if(opts.method==="POST"){writes++;return new Response(null,{status:422});}assert.equal(opts.method,"GET");return new Response(null,{status:404});};
  await assert.rejects(prepareTarget(db,token,1,{confirm:target}),/创建未确认/);assert.equal(writes,1);
});

test("public creation requires consent and distinct marker; visibility mismatch never changes an existing repository",async t=>{const {db,target,repo,description}=await fixture(t);let created=false,enabled=true,writes=[];const pub={...repo,private:false,description:description+"; visibility: public"};global.fetch=async(url,opts)=>{if(opts.method==="POST"){const b=JSON.parse(opts.body);assert.equal(b.private,false);assert.equal(b.description,pub.description);created=true;writes.push("create");return Response.json(pub,{status:201});}if(opts.method==="PUT"){enabled=false;writes.push("disable");return new Response(null,{status:204});}if(url.endsWith("/actions/permissions"))return Response.json({enabled});return created?Response.json(pub):new Response(null,{status:404});};await assert.rejects(prepareTarget(db,token,1,{confirm:target,visibility:"public"}),/公开/);assert.equal(writes.length,0);const result=await prepareTarget(db,token,1,{confirm:target,visibility:"public",publicConsent:true});assert.equal(result.visibility,"public");assert.equal(result.state,"ready");assert.equal((await inspectTarget(db,token,1)).visibility,"public");await assert.rejects(prepareTarget(db,token,1,{confirm:target}),/身份冲突/);assert.deepEqual(writes,["create","disable"]);});
