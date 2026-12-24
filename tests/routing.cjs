const {test}=require("node:test");
const assert=require("node:assert/strict");
const {readFileSync}=require("node:fs");
test("production binding, preview and trigger changes require explicit review",async()=>{
 const {checkTarget}=await import("../scripts/check-routing.mjs");
 const source=readFileSync("wrangler.toml","utf8");
 checkTarget(source);
 for(const config of [source.replace("repovault-db","test-db"),source.replace("preview_urls = false","preview_urls = true"),source.replace("workers_dev = true","workers_dev = false"),source+'\n[env.alt]',
   source.replace('REPOVAULT_PREVIEW_BUILD = "true"','REPOVAULT_PREVIEW_BUILD = "false"'),
   source.replace('AUTOMATION_SCHEDULER_ENABLED = "false"','AUTOMATION_SCHEDULER_ENABLED = "true"'),
   source+'\n[[previews.d1_databases]]\nbinding = "DB"']){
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

test("build metadata binds diagnostics to one commit and never exposes trigger details",async()=>{
 const {describeBuild,diagnose,localPreviewStatus}=await import("../scripts/diagnose-build.mjs");
 const id="11111111-2222-3333-4444-555555555555",sha="a".repeat(40);
 const meta={branch:"private-topic",repo_name:"repovault",provider_account_name:"OpenSource-Vault",commit_hash:sha,build_command:"npm ci",deploy_command:"npx wrangler preview --tag private",environment_variables:{private:"never"}};
 const request=async(url,options)=>{
  assert.equal(url.origin,"https://api.cloudflare.com");
  assert.ok(url.pathname.endsWith("/builds/builds/"+id));
  assert.equal(options.method,"GET");assert.equal(options.redirect,"error");
  return Response.json({success:true,result:{build_uuid:id,build_trigger_metadata:meta}});
 };
 assert.deepEqual(await describeBuild(id,"local",sha,request),{sourceVerified:true,branch:"other",buildCommand:"custom",deployCommand:"preview"});
 await assert.rejects(describeBuild(id,"local","b".repeat(40),request),/一致/);
 meta.provider_account_name="elsewhere";
 await assert.rejects(describeBuild(id,"local",sha,request),/一致/);
 const found=await diagnose(id,"local",async()=>Response.json({success:true,result:{lines:[[1,"Your Wrangler configuration is missing a previews block"]],truncated:false}}));
 assert.deepEqual(found.possibleCauses,["preview-config-missing"]);
 const status=await localPreviewStatus();
 assert.equal(status.previewUrls,false);assert.equal(status.hasD1,true);
 assert.equal(status.previewsBlock,true);assert.equal(status.previewHasD1,false);assert.equal(status.closedPreviewConfig,true);
});

test("current PR jobs pin reviewed Node 24 actions and keep publishing manual",()=>{
 const pins={
  "actions/checkout":"3d3c42e5aac5ba805825da76410c181273ba90b1",
  "actions/setup-node":"8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce",
  "actions/upload-artifact":"cf430e030ddbb5b0abf93d22962f4752f3646cd9",
  "actions/download-artifact":"9000827ccba6bdab643e8b6fd33ac0654aef8333"
 };
 const workflow=name=>readFileSync(".github/workflows/"+name+".yml","utf8").replaceAll("\r\n","\n");
 for(const name of ["verify-deploy","ui-browser","ios-candidate"]){
  const source=workflow(name);
  assert.doesNotMatch(source,/ACTIONS_ALLOW_USE_UNSECURE_NODE_VERSION|FORCE_JAVASCRIPT_ACTIONS_TO_NODE24/);
  const uses=[...source.matchAll(/^\s*(?:- )?uses: (\S+)@(\S+)/gm)];
  assert.ok(uses.length>=2);
  for(const [,action,sha] of uses)assert.equal(sha,pins[action],action);
  assert.equal(uses.filter(([,a])=>a==="actions/checkout").length,source.match(/persist-credentials: false/g)?.length);
  if(name!=="ios-candidate"){
   assert.doesNotMatch(source,/^  push:/m);
   assert.equal(uses.filter(([,a])=>a==="actions\/setup-node").length,source.match(/node-version: "24"\n +package-manager-cache: false/g)?.length);
  }
 }
 const ios=workflow("ios-candidate"),[build,publish]=ios.split("\n  publish:");
 assert.match(build,/actions\/upload-artifact@[\s\S]+actions\/download-artifact@[\s\S]+shasum -a 256 -c SHA256SUMS.txt/);
 assert.doesNotMatch(build,/contents: write|gh release create/);
 assert.match(build,/&download-candidate[\s\S]+skip-decompress: true\s+digest-mismatch: error/);
 assert.match(build,/&extract-candidate[\s\S]+sorted\(archive.namelist\(\)\) != sorted\(expected\)/);
 assert.match(publish,/\*download-candidate\s+- \*extract-candidate[\s\S]+sha256sum -c SHA256SUMS.txt/);
 assert.ok(publish.includes("github.event_name == 'workflow_dispatch' && inputs.publish_candidate && github.ref == 'refs/heads/main'"));
 assert.ok(workflow("verify-deploy").includes("github.event_name == 'workflow_dispatch' && inputs.deploy && github.ref == 'refs/heads/main'"));
});
