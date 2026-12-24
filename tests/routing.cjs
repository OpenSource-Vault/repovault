const {test}=require("node:test");
const assert=require("node:assert/strict");
const {readFileSync}=require("node:fs");
test("production binding, preview and trigger changes require explicit review",async()=>{
 const {checkTarget}=await import("../scripts/check-routing.mjs");
 const source=readFileSync("wrangler.toml","utf8");
 checkTarget(source);
 for(const config of [source.replace("repovault-db","test-db"),source.replace("preview_urls = false","preview_urls = true"),source.replace("workers_dev = true","workers_dev = false"),source+'\n[env.alt]']){
   assert.throws(()=>checkTarget(config));
 }
 const hotfix=readFileSync(".github/workflows/deploy-queue-hotfix.yml","utf8");
 assert.doesNotMatch(hotfix,/^  (push|pull_request):/m);
 assert.match(hotfix,/uses: .\/.github\/workflows\/verify-deploy.yml/);
});
test("anonymous gate checks reject public responses and unexpected redirects",async()=>{
 const {checkGate}=await import("../scripts/check-routing.mjs");
 const login="https://rapid-rain-15a9.cloudflareaccess.com/cdn-cgi/access/login/repovault.abyssinian-pulsar.workers.dev";
 checkGate(Response.redirect(login+"?test=1"));
 assert.throws(()=>checkGate(new Response("ok")));
 for(const url of [login.replace("https","http"),login.replace(".com/",".com.example.org/"),login+"-other"]){
   assert.throws(()=>checkGate(Response.redirect(url)));
 }
});

test("build log diagnostics use read-only pagination and only emit fixed classifications",async()=>{
 const {diagnose}=await import("../scripts/diagnose-build.mjs");
 const id="11111111-2222-3333-4444-555555555555";
 let calls=0;
 const read=async(url,options)=>{
  calls++;
  assert.equal(url.origin,"https://api.cloudflare.com");
  assert.ok(url.pathname.endsWith("/builds/builds/"+id+"/logs"));
  assert.equal(options.method,"GET");assert.equal(options.redirect,"error");
  if(calls===1)return Response.json({success:true,result:{lines:[[0,"npx wrangler versions upload --message private-data"]],truncated:true,cursor:"next&more"}});
  assert.equal(url.searchParams.get("cursor"),"next&more");
  return Response.json({success:true,result:{lines:[[1,"Permission denied: private-data"]],truncated:false}});
 };
 await assert.rejects(diagnose("../invalid","local",read),/UUID/);
 await assert.rejects(diagnose(id,"",read),/未配置/);
 assert.equal(calls,0);
 assert.deepEqual(await diagnose(id,"local",read),{pages:2,lines:2,wranglerMentions:["versions upload"],possibleCauses:["authorization"]});
 await assert.rejects(diagnose(id,"local",async()=>new Response("private-data",{status:403})),/^Error: Cloudflare 日志访问失败 HTTP 403$/);
 await assert.rejects(diagnose(id,"local",async()=>Response.json({success:true,result:{lines:[],cursor:"repeat",truncated:true}})),/分页/);
});
