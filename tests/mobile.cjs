const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {test} = require("node:test");
const vm = require("node:vm");
function load(file, names) {
  const text=fs.readFileSync(path.join(__dirname,"..","src",file),"utf8");
  return new Function(text.replaceAll("export const ","const ")+"\nreturn {"+names.join(",")+"};")();
}
test("five navigation destinations, unique HTML IDs and valid frontend JavaScript",()=>{
  const {HTML,JS}=load("ui.ts",["HTML","JS"]);
  const ids=[...HTML.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
  const refs=[...JS.matchAll(/\$\("([^"]+)"\)/g)].map(m=>m[1]);
  const pages=[...HTML.matchAll(/data-page="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(new Set(ids).size,ids.length);
  assert.deepEqual(pages,["home","resources","mirrors","jobs","settings"]);
  for(const page of pages)assert.ok(ids.includes("page-"+page));
  for(const ref of refs)assert.ok(ids.includes(ref),"Missing element: "+ref);
  assert.doesNotThrow(()=>new vm.Script(JS));
});
test("install manifest, icon and service worker bypass private API",()=>{
  const {MANIFEST,ICON_PNG,SW}=load("pwa.ts",["MANIFEST","ICON_PNG","SW"]);
  const m=JSON.parse(MANIFEST);
  assert.equal(m.display,"standalone");
  assert.equal(m.scope,"/");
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
