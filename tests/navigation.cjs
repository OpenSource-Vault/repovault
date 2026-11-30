const assert=require("node:assert/strict");
const {test}=require("node:test");
const fs=require("node:fs"),path=require("node:path");
const src=fs.readFileSync(path.join(__dirname,"../src/ui.ts"),"utf8");
const {HTML,JS,CSS}=new Function(src.replaceAll("export const ","const ")+"\nreturn {HTML,JS,CSS};")();
test("header search replaces logout; settings groups and overlay are unique",()=>{
 const header=HTML.split("</header>")[0];assert.ok(header.includes('id="global-search"'));assert.ok(!header.includes('id="logout"'));
 const account=HTML.split('id="account-panel"')[1].split("</section>")[0];for(const id of ["logout","configuration","session-info","backup-open","audit-open"])assert.ok(account.includes('id="'+id+'"'));
 for(const id of ["account-open","appearance-open","help-open","related-open","global-search-page","discover-form"])assert.equal(HTML.split('id="'+id+'"').length,2);
 assert.ok(!HTML.includes('id="resource-discover"'));assert.ok(!JS.includes('menuTile("全库搜索"'));assert.ok(CSS.includes("#global-search-page{position:fixed"));
 assert.ok(JS.includes('["backup","audit"].includes(settingsView)?"account":"main"'));
});
test("recent tasks expand in place to only three latest records",()=>{
 const segment=JS.slice(JS.indexOf("function renderHomeActivity(){"),JS.indexOf("function taskState(",JS.indexOf("function renderHomeActivity(){")));
 const children=[],attrs={},box={replaceChildren(){children.length=0;},append(x){children.push(x);}},toggle={setAttribute(k,v){attrs[k]=v;}};
 const jobs=[{source:"a",updated_at:"2026-11-01",publish:1},{source:"d",updated_at:"2026-11-04",publish:1},{source:"c",updated_at:"2026-11-03",publish:0},{source:"b",updated_at:"2026-11-02",publish:0}];
 const render=new Function("$","mirrorJobs","archiveJobs","taskKinds","compactRow","statusLabel","el","homeTasksExpanded",segment+"\nrenderHomeActivity();");
 const args=[id=>id==="home-tasks"?toggle:box,jobs,[],[["publish","推送"],["validate","验证"]],title=>({title,querySelector(){return{append(){}};}}),()=>({}),()=>({})];
 render(...args,false);assert.deepEqual(children.map(x=>x.title),["d"]);assert.equal(attrs["aria-expanded"],"false");
 render(...args,true);assert.deepEqual(children.map(x=>x.title),["d","c","b"]);assert.equal(attrs["aria-expanded"],"true");
 assert.ok(JS.includes('homeTasksExpanded=!homeTasksExpanded;renderHomeActivity();'));
});
test("all literal DOM references have unique HTML targets and browser script parses",()=>{
 const ids=[...HTML.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]);assert.equal(ids.length,new Set(ids).size);
 for(const match of JS.matchAll(/\$\("([^"]+)"\)/g))assert.ok(ids.includes(match[1]),match[1]);
 assert.doesNotThrow(()=>new Function(JS));
});

test("independent Index backup lives in resources, not settings",()=>{
 const resources=HTML.split('id="page-resources"')[1].split('id="page-manage"')[0];
 assert.ok(resources.includes('id="index-panel"'));assert.ok(!HTML.includes('id="index-open"'));
 assert.ok(JS.includes('menuTile("独立索引备份"'));assert.ok(JS.includes('resourceView!=="index"'));
});
