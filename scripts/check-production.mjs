// Public read-only deployment check; never accept credentials or redirects.
// --bundle exercises the compiled Worker with no credentials or database.
const bundle = process.argv.includes("--bundle") ? (await import("../dist/index.js")).default : null;
import assert from "node:assert/strict";
const origin="https://repovault.abyssinian-pulsar.workers.dev";
const version="2.0.0-rc.1";
async function get(path){
 if(bundle)return bundle.fetch(new Request("https://example.test"+path),{});
 const r=await fetch(origin+path,{method:"GET",redirect:"manual",cache:"no-store",signal:AbortSignal.timeout(10000)});
 if(r.status>=300&&r.status<400){await r.body?.cancel();throw Error(path+": redirect (possible Access gate); not verified");}
 return r;
}
const health=await get("/health");assert.equal(health.status,200,"public health unavailable");assert.equal(health.headers.get("cache-control"),"no-store");assert.deepEqual(await health.json(),{service:"repovault",version});console.log("Health version verified: "+version);
const app=await get("/app-info");assert.equal(app.status,200);assert.equal(app.headers.get("cache-control"),"no-store");assert.deepEqual(await app.json(),{service:"repovault",version,apiRevision:1,minimumClientApiRevision:1,authentication:"same-origin-session",privateOfflineCache:false});console.log("App compatibility metadata verified");
for(const [path,type] of [["/","text/html"],["/app.js","text/javascript"],["/style.css","text/css"],["/manifest.webmanifest","application/manifest+json"],["/sw.js","text/javascript"]]){
 const r=await get(path);assert.equal(r.status,200,path);assert.ok(r.headers.get("content-type")?.startsWith(type),path);
 assert.equal(r.headers.get("cache-control"),"no-store",path);assert.equal(r.headers.get("x-content-type-options"),"nosniff",path);assert.equal(r.headers.get("x-frame-options"),"DENY",path);assert.match(r.headers.get("content-security-policy")||"",/frame-ancestors 'none'/);
 const body=await r.text();if(path==="/app.js")assert.ok(body.includes("删除任务")&&body.includes("移出队列（不等待核对）"));if(path==="/")assert.ok(body.includes(version+" · 发布候选"));if(path==="/manifest.webmanifest")assert.equal(JSON.parse(body).display,"standalone");console.log(path+": asset and headers verified");
}
for(const path of ["/api/library","/api/discovery?q=swift","/api/discovery/personal","/api/automation","/api/catalog","/api/catalog/history","/api/knowledge","/api/ai-assist","/api/backup-overview","/api/recovery-evidence","/api/maintenance?scope=status"]){
 const r=await get(path);assert.equal(r.status,401,path+": expected anonymous denial");assert.equal(r.headers.get("cache-control"),"no-store");await r.body?.cancel();console.log(path+": anonymous denial verified");
}
