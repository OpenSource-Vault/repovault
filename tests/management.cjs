const assert=require("node:assert/strict");
const {test}=require("node:test");
const {DatabaseSync}=require("node:sqlite");
const fs=require("node:fs"),os=require("node:os"),path=require("node:path");
const {execFileSync}=require("node:child_process");
const out=fs.mkdtempSync(path.join(os.tmpdir(),"repovault-manage-"));
execFileSync(process.execPath,[require.resolve("typescript/bin/tsc"),"--project","tsconfig.json","--noEmit","false","--module","commonjs","--moduleResolution","node","--outDir",out],{cwd:path.resolve(__dirname,"..")});
const {bulkRegister,fetchMetadata,searchResources,operate}=require(path.join(out,"management.js"));
const {register}=require(path.join(out,"resources.js"));
const {JS}=require(path.join(out,"ui.js"));
process.on("exit",()=>fs.rmSync(out,{recursive:true,force:true}));
function fixture(t){
 const raw=new DatabaseSync(":memory:");t.after(()=>raw.close());
 for(const name of ["0002_resources.sql","0008_resource_management.sql"])raw.exec(fs.readFileSync(path.join(__dirname,"../migrations",name),"utf8"));
 const db={prepare(q){return {bind(...v){return {async run(){return {success:true,meta:{changes:Number(raw.prepare(q).run(...v).changes)}}},async all(){return {success:true,results:raw.prepare(q).all(...v)}}}}}}};
 const original=global.fetch;t.after(()=>{global.fetch=original});return {db,raw};
}
test("compiled browser script parses",()=>{assert.doesNotThrow(()=>new Function(JS));});
test("bulk validates whole batch; canonical duplicates do not overwrite",async t=>{
 const {db,raw}=fixture(t);
 await register(db,{url:"https://github.com/Example/A",mode:"star",notes:"keep"});
 const invalid=await bulkRegister(db,{urls:["https://github.com/example/b","https://evil.example/a"],mode:"mirror"});
 assert.equal(invalid.accepted,false);assert.equal(raw.prepare("SELECT COUNT(*) n FROM resources").get().n,1);
 const good=await bulkRegister(db,{urls:["https://github.com/example/a","https://github.com/Example/B.git","https://github.com/example/b"],mode:"mirror",category:"iOS"});
 assert.equal(good.inserted,1);assert.equal(good.duplicates,2);assert.equal(raw.prepare("SELECT notes FROM resources WHERE id=1").get().notes,"keep");
});
test("metadata validates public identity, caches facts without changing user's category",async t=>{
 const {db,raw}=fixture(t);await register(db,{url:"https://github.com/example/a",mode:"star",category:"Mine"});
 global.fetch=async(url,opts)=>{assert.equal(url,"https://api.github.com/repos/example/a");assert.equal(opts.headers.Authorization,undefined);return Response.json({private:false,full_name:"Example/A",description:"iPhone tool",language:"Swift",stargazers_count:15,topics:["ios"],license:{spdx_id:"MIT"}});};
 const m=await fetchMetadata(db,1);assert.equal(m.suggested_category,"iOS");assert.equal(raw.prepare("SELECT category FROM resources").get().category,"Mine");
 const rows=await searchResources(db,new URLSearchParams({q:"swift",mode:"star",category:"Mine",sort:"stars"}));assert.equal(rows.resources.length,1);assert.equal(rows.resources[0].stars,15);
});
test("full database search paginates with exact filters and literal keyword",async t=>{
 const {db}=fixture(t);for(let i=0;i<15;i++)await register(db,{url:"https://github.com/example/repo"+i,mode:"mirror",category:"tools"});
 const first=await searchResources(db,new URLSearchParams({mode:"mirror",category:"tools"}));assert.equal(first.resources.length,12);assert.equal(first.nextOffset,12);
 const second=await searchResources(db,new URLSearchParams({mode:"mirror",offset:"12"}));assert.equal(second.resources.length,3);assert.equal(second.nextOffset,null);
 assert.equal((await searchResources(db,new URLSearchParams({q:"%"}))).resources.length,0);
});
test("personal star needs explicit confirmation and optional credential",async t=>{
 const {db}=fixture(t);await register(db,{url:"https://github.com/example/a",mode:"star"});
 const x={kind:"star",action:"execute",confirm:"example/a"};await assert.rejects(operate({DB:db},1,x),/GITHUB_STAR_TOKEN/);
 global.fetch=async(url,opts)=>{assert.equal(url,"https://api.github.com/user/starred/example/a");assert.equal(opts.method,"PUT");return new Response(null,{status:204});};
 const env={DB:db,GITHUB_STAR_TOKEN:"github_pat_mock_star_123456789"};
 await assert.rejects(operate(env,1,{...x,confirm:"wrong"}),/确认/);assert.equal((await operate(env,1,x)).state,"confirmed");
});
test("fork submission only explicit, uncertain operation blocks duplicates",async t=>{
 const {db}=fixture(t);await register(db,{url:"https://github.com/example/a",mode:"fork"});
 let writes=0;
 global.fetch=async(url,opts)=>{if(opts.method==="POST"){writes++;assert.equal(JSON.parse(opts.body).organization,"OpenSource-Vault");return new Response(null,{status:202});}if(url.includes("/OpenSource-Vault/"))return new Response(null,{status:404});return Response.json({private:false,full_name:"example/a"});};
 const env={DB:db,GITHUB_MIRROR_ADMIN_TOKEN:"github_pat_mock_admin_123456789"},x={kind:"fork",action:"execute",confirm:"example/a"};
 assert.equal((await operate(env,1,x)).state,"submitted");await assert.rejects(operate(env,1,x),/已有 Fork/);assert.equal(writes,1);
});

test("structured AI import supports mixed categories, previews and configurable count",async t=>{
 const {db,raw}=fixture(t);
 const text=["https://github.com/example/a;分类=iOS;标签=Swift|工具;方式=收藏","https://github.com/example/b;分类=AI;标签=LLM|Python;方式=mirror"].join("\n");
 const preview=await bulkRegister(db,{text,limit:2,preview:true});
 assert.equal(preview.add,2);assert.equal(preview.items[0].tags,"Swift, 工具");assert.equal(preview.items[1].category,"AI");assert.equal(raw.prepare("SELECT COUNT(*) n FROM resources").get().n,0);
 const saved=await bulkRegister(db,{text,limit:2});assert.equal(saved.inserted,2);
 assert.equal(raw.prepare("SELECT mode FROM resources WHERE upstream_url LIKE '%/b'").get().mode,"mirror");
 assert.equal((await bulkRegister(db,{text,limit:2})).duplicates,2);
 await assert.rejects(bulkRegister(db,{text,limit:1}),/上限/);
 const bad=await bulkRegister(db,{text:text+"\nhttps://github.com/example/a;分类=冲突",limit:3});assert.equal(bad.accepted,false);
});
test("larger imports do not depend on SQL bind parameter count",async t=>{
 const {db}=fixture(t);const urls=Array.from({length:120},(_,i)=>"https://github.com/example/repo"+i);
 const result=await bulkRegister(db,{urls,mode:"star",limit:120});assert.equal(result.inserted,120);
});
