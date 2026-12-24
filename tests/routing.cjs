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
