const assert=require("node:assert/strict");
const {test}=require("node:test");
const fs=require("node:fs"),path=require("node:path");
const {HTML,JS,CSS}=require("./ui-fixture.cjs");
test("header search replaces logout; settings groups and overlay are unique",()=>{
 const header=HTML.split("</header>")[0];assert.ok(!header.includes('id="global-search"'));assert.ok(!header.includes('id="logout"'));
 const account=HTML.split('id="account-panel"')[1].split("</section>")[0];for(const id of ["logout","configuration","session-info"])assert.ok(account.includes('id="'+id+'"'));
 for(const id of ["account-open","appearance-open","help-open","related-open","global-search-page","discover-form"])assert.equal(HTML.split('id="'+id+'"').length,2);
 assert.ok(!HTML.includes('id="resource-discover"'));assert.ok(!JS.includes('menuTile("全库搜索"'));assert.ok(CSS.includes("#global-search-page{position:fixed"));
 assert.ok(!account.includes('id="backup-open"'));assert.ok(!account.includes('id="audit-open"'));
});
test("recent tasks expand in place to only three latest records",()=>{
 const segment=JS.slice(JS.indexOf("function renderHomeActivity(){"),JS.indexOf("function taskState(",JS.indexOf("function renderHomeActivity(){")));
 const children=[],attrs={},box={replaceChildren(){children.length=0;},append(x){children.push(x);}},toggle={setAttribute(k,v){attrs[k]=v;}};
 const jobs=[{source:"a",updated_at:"2026-11-01",publish:1},{source:"d",updated_at:"2026-11-04",publish:1},{source:"c",updated_at:"2026-11-03",publish:0},{source:"b",updated_at:"2026-11-02",publish:0}];
 const render=new Function("$","mirrorJobs","archiveJobs","taskKinds","compactRow","statusLabel","el","iconNode","homeTasksExpanded",segment+"\nrenderHomeActivity();");
 const args=[id=>id==="home-tasks"?toggle:box,jobs,[],[["publish","推送"],["validate","验证"]],title=>({title,prepend(icon){this.icon=icon;},querySelector(){return{append(){}};}}),()=>({}),()=>({}),name=>name];
 render(...args,false);assert.deepEqual(children.map(x=>x.title),["d"]);assert.equal(attrs["aria-expanded"],"false");
 render(...args,true);assert.deepEqual(children.map(x=>x.title),["d","c","b"]);assert.equal(attrs["aria-expanded"],"true");
 assert.deepEqual(children.map(x=>x.icon),["fork","fork","fork"]);
 args[2]=[{source:"release",updated_at:"2026-11-05"}];render(...args,false);
 assert.equal(children[0].icon,"archive");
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

test("one main entry per global action and grouped management tools",()=>{
 assert.equal(HTML.match(/id="home-discovery"/g).length,1);
 for(const id of ["home-add","home-bulk","home-library","home-manage","global-search","backup-open","audit-open","index-history-open","inventory-open","coverage-open","sync-status-open"])assert.ok(!HTML.includes('id="'+id+'"'),id);
 assert.ok(HTML.includes('<summary>核验与恢复</summary>'));assert.ok(HTML.includes('<summary>资源工具</summary>'));
 assert.ok(JS.includes('managedTaxonomy("category")'));assert.ok(JS.includes('managedTaxonomy("tag")'));
 assert.ok(!JS.includes('btn("项目发现",()=>openOnlineDiscovery'));assert.ok(!JS.includes('btn("更多",toolMenu'));
 assert.equal((JS.match(/menuTile\("独立索引备份"/g)||[]).length,1);
});

test("shared design system and separated automation destinations preserve task controls",()=>{
 assert.ok(HTML.includes('app-disclosure home-org-stats'));assert.ok(HTML.includes('app-disclosure home-org-browse'));
 assert.ok(CSS.includes("align-items:center;justify-content:center;text-align:center"));
 assert.ok(CSS.includes(".app-disclosure>summary::-webkit-details-marker"));
 assert.ok(JS.includes('const views={single:form,batch:batchForm,control,notifications}'));
 assert.ok(JS.includes('control.append(searchForm,list)'));
 assert.ok(JS.includes('root.append(state,form,batchForm,control,notifications)'));
 assert.ok(HTML.includes('id="manage-runtime"'));assert.ok(HTML.includes('id="manage-backup"'));assert.ok(HTML.includes('<summary>发行与同步</summary>'));assert.ok(JS.includes('managedResource("automation",()=>openAutomation(key))'));assert.ok(JS.includes('btn("个人知识库",'));assert.ok(CSS.includes('.library-primary-tools>.catalog-entry{grid-column:auto'));
 for(const name of ["单项备份","批量备份","任务控制","站内通知"])assert.ok(JS.includes(name));
 for(const action of ['action:"pause"','action:"resume"','action:"skip"','action:"reconcile"','action:"restoreSkipped"'])assert.ok(JS.includes(action));
 assert.ok(!JS.includes('el("h3","持久任务队列")'));
});

test("scoped refresh and late resource reads do not reset dynamic subpages",()=>{
 assert.ok(JS.includes('resourceView==="library"?libraryRefresh?.():resourceView==="discovery"?onlineDiscoveryRefresh?.()'));
 assert.ok(JS.includes('if(currentPage==="resources"&&resourceView==="all")renderResource()'));
 assert.ok(JS.includes('saveSearch.hidden=true;results.setAttribute("aria-busy","true")'));
 assert.ok(JS.includes('libraryEpoch++;onlineDiscoveryEpoch++;automationEpoch++;'));
 assert.ok(CSS.includes('env(safe-area-inset-left)'));
});
