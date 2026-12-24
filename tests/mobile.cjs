const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {test} = require("node:test");
const vm = require("node:vm");
function load(file, names) {
  const text=fs.readFileSync(path.join(__dirname,"..","src",file),"utf8");
  return new Function(text.replaceAll("export const ","const ")+"\nreturn {"+names.join(",")+"};")();
}
test("four navigation destinations, unique HTML IDs and valid frontend JavaScript",()=>{
  const {HTML,JS}=require("./ui-fixture.cjs");
  const ids=[...HTML.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
  const refs=[...JS.matchAll(/\$\("([^"]+)"\)/g)].map(m=>m[1]);
  const pages=[...HTML.matchAll(/data-page="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(new Set(ids).size,ids.length);
  assert.deepEqual(pages,["home","resources","manage","settings"]);
  for(const page of pages)assert.ok(ids.includes("page-"+page));
  for(const ref of refs)assert.ok(ids.includes(ref),"Missing element: "+ref);
  assert.doesNotThrow(()=>new vm.Script(JS));
});
test("install manifest, icon and service worker bypass private API",()=>{
  const {MANIFEST,ICON_PNG,SW,ICON}=load("pwa.ts",["MANIFEST","ICON_PNG","SW","ICON"]);
  const m=JSON.parse(MANIFEST);
  assert.equal(m.display,"standalone");
  assert.equal(m.scope,"/");
  assert.ok(m.icons.some(x=>x.src==="/icon-192.png?v=2"));assert.ok(ICON.includes(">GitHub</text>"));
  const png=Buffer.from(ICON_PNG,"base64");
  assert.equal(png.readUInt32BE(16),192);
  assert.equal(png.readUInt32BE(20),192);
  const listeners={};
  const self={location:{origin:"https://example.test"},addEventListener:(n,fn)=>listeners[n]=fn};
  let fetches=0, intercepted=0;
  new Function("self","URL","fetch","Response",SW)(self,URL,()=>{fetches++;return Promise.resolve(new Response("ok"));},Response);
  for(const [method,mode,url] of [["GET","navigate","https://example.test/api/resources"],["GET","cors","https://example.test/"],["POST","navigate","https://example.test/"],["GET","navigate","https://other.test/"],["GET","navigate","https://example.test/"]])listeners.fetch({request:{method,mode,url},respondWith:()=>intercepted++});
  assert.equal(intercepted,1);
  assert.equal(fetches,1);
  assert.ok(!SW.includes("caches."));
});

test("offline home returns a private no-store shell and never caches or replays writes",async()=>{
  const {SW}=load("pwa.ts",["SW"]),listeners={};
  const self={location:{origin:"https://example.test"},addEventListener:(name,fn)=>listeners[name]=fn};
  let calls=0;
  new Function("self","URL","fetch","Response",SW)(self,URL,async()=>{calls++;throw Error("offline");},Response);
  let reply;
  for(const [method,suffix] of [["POST",""],["GET","?key=private"],["GET","api/session"]]){
    listeners.fetch({request:{method,mode:"navigate",url:self.location.origin+"/"+suffix},respondWith:()=>assert.fail("must bypass")});
  }
  listeners.fetch({request:{method:"GET",mode:"navigate",url:self.location.origin+"/"},respondWith:r=>reply=r});
  const response=await reply;
  assert.equal(calls,1);assert.equal(response.status,503);
  assert.equal(response.headers.get("Cache-Control"),"no-store");
  assert.match(response.headers.get("Content-Security-Policy"),/default-src 'none'/);
  const html=await response.text();
  assert.match(html,/重新连接/);assert.doesNotMatch(html,/private|<script|<form/i);
});
