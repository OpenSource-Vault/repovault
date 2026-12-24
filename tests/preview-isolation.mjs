// Exercise the pinned Wrangler preview path against a loopback API only.
// The child has no inherited Cloudflare credentials, account, project or proxy.
import assert from "node:assert/strict";
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import {createServer} from "node:http";
import {cp,mkdtemp,readFile,rm,writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join,resolve} from "node:path";
import {pathToFileURL} from "node:url";
import {checkTarget} from "../scripts/check-routing.mjs";

const source=await readFile("wrangler.toml","utf8");
checkTarget(source);
const cwd=await mkdtemp(join(tmpdir(),"repovault-preview-"));
const account="0".repeat(32);
const parent="/accounts/"+account+"/workers/workers/offline";
const root=parent+"/previews/local";
const preview={id:"local",slug:"local",name:"local",urls:[]};
const unexpected=[];
let packet;
const api=createServer(async(req,res)=>{
 const reply=(result)=>{res.setHeader("content-type","application/json");res.end(JSON.stringify({result,success:true,errors:[],messages:[]}));};
 try{
  if(req.method==="GET"&&req.url===parent)return reply({previews_base_config:{}});
  if(req.method==="GET"&&req.url===root)return reply(preview);
  if(req.method==="GET"&&req.url===root+"/deployments/latest")return reply({env:{}});
  if(req.method==="POST"&&req.url===root+"/deployments"&&!packet){
   const chunks=[];
   for await(const chunk of req)chunks.push(chunk);
   packet=await new Response(Buffer.concat(chunks),{headers:{"content-type":req.headers["content-type"]}}).formData();
   return reply({id:"local-check",urls:[]});
  }
  unexpected.push(req.method+" "+req.url);
 }catch{unexpected.push("invalid upload");}
 res.writeHead(400);res.end();
});
try{
 await new Promise((ok,fail)=>api.once("error",fail).listen(0,"127.0.0.1",ok));
 const port=api.address().port;
 await cp("src",join(cwd,"src"),{recursive:true});
 const config=source.replace('name = "repovault"','name = "offline"').replace("repovault-db","offline-db").replace(/database_id = .+/,'database_id = "00000000-0000-0000-0000-000000000000"');
 await writeFile(join(cwd,"local-only.cjs"),`
  const socket=require("node:net").Socket.prototype,connect=socket.connect;
  socket.connect=function(...args){
   const options=Array.isArray(args[0])?args[0][0]:args[0];
   if(options?.host!=="127.0.0.1"||Number(options.port)!==${port})throw Error("Preview test denied an external connection");
   return connect.apply(this,args);
  };`);
 const env={PATH:process.env.PATH,SYSTEMROOT:process.env.SYSTEMROOT,TEMP:cwd,TMP:cwd,TMPDIR:cwd,HOME:cwd,USERPROFILE:cwd,
  APPDATA:cwd,LOCALAPPDATA:cwd,XDG_CONFIG_HOME:cwd,WRANGLER_SEND_METRICS:"false",CI:"true",
  CLOUDFLARE_API_BASE_URL:"http://127.0.0.1:"+port,CLOUDFLARE_ACCOUNT_ID:account,CLOUDFLARE_API_TOKEN:"offline-fixture"};
 const invoke=(...args)=>promisify(execFile)(process.execPath,["--require",join(cwd,"local-only.cjs"),resolve("node_modules/wrangler/wrangler-dist/cli.js"),"preview","--name","local",...args],{cwd,env,timeout:60000});
 // Reproduce the previous branch failure, then exercise the ordinary CLI path
 // with the new config, no preview URL and no remote base bindings.
 await writeFile(join(cwd,"wrangler.toml"),config.split("[previews.define]")[0]);
 await assert.rejects(invoke("--ignore-base-config","--json"),error=>error.code===1&&/missing a previews block/i.test(error.stdout+error.stderr));
 assert.equal(packet,undefined);
 await writeFile(join(cwd,"wrangler.toml"),config);
 const {stdout}=await invoke();
 assert.match(stdout,/no active URLs/i);
 assert.deepEqual(unexpected,[]);
 assert.ok(packet);
 const metadata=JSON.parse(packet.get("metadata"));
 const vars={REPOVAULT_PREVIEW:"true",MONITOR_SCHEDULER_ENABLED:"false",AUTOMATION_SCHEDULER_ENABLED:"false",MONTHLY_CATALOG_ENABLED:"false",AI_ASSIST_ENABLED:"false"};
 assert.deepEqual(metadata.env,Object.fromEntries(Object.entries(vars).map(([name,text])=>[name,{type:"plain_text",text}])));
 assert.equal(metadata.triggers,undefined);
 const entry=packet.getAll("files").find(f=>f.name===metadata.main_module);
 assert.ok(entry);
 const file=join(cwd,"preview.mjs");
 await writeFile(file,await entry.text());
 const {default:worker}=await import(pathToFileURL(file).href);
 // The compile-time guard must short circuit before even reading a binding.
 const touched=[];
 const bindings=new Proxy({},{get(_,key){touched.push(key);throw Error("Unexpected environment access");}});
 for(const [method,path] of [["GET","/"],["GET","/health"],["GET","/app.js"],["GET","/api/backup"],["POST","/api/automation"],["POST","/api/session"]]){
  const response=await worker.fetch(new Request("https://local.test"+path,{method}),bindings);
  assert.equal(response.status,403,path);
  assert.equal(response.headers.get("cache-control"),"no-store");
  assert.equal(await response.text(),"");
 }
 await worker.scheduled({},bindings);
 assert.deepEqual(touched,[]);
 // Also check the runtime marker on the ordinary production dry-run bundle.
 const main=(await import("../dist/index.js")).default;
 const marked=new Proxy({REPOVAULT_PREVIEW:"true"},{get(obj,key){
  if(key==="REPOVAULT_PREVIEW")return obj.REPOVAULT_PREVIEW;
  throw Error("Unexpected binding read");
 }});
 assert.equal((await main.fetch(new Request("https://local.test/health"),marked)).status,403);
 await main.scheduled({},marked);
 assert.equal((await main.fetch(new Request("https://local.test/health"),{})).status,200);
 console.log("Local Wrangler preview: compiled worker denied 6 routes, no binding reads or scheduler work, only disabled feature flags and preview marker supplied.");
}finally{
 api.closeAllConnections();api.close();
 await rm(cwd,{recursive:true,force:true});
}
