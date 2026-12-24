import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import ui from "./ui-fixture.cjs";
import {createServer} from "node:http";
import {chromium,webkit} from "playwright";
const {HTML,JS,CSS}=ui;
const row={id:1,upstream_url:"https://github.com/example/project",mode:"star",category:"开发 / iOS",tags:"Swift, AI",notes:"测试备注",status:"registered",created_at:"2026-11-30 00:00:00",language:"Swift",stars:5,checked_at:"2026-11-30",description:"Example project",license:"MIT",topics:"ios",suggested_category:"iOS",pinned:0,backed_up:0};
const state={total:1,modes:{star:1,fork:0,mirror:0,snapshot:0},categories:[{name:"开发 / iOS",count:1,icon:"📱"}],tags:[{name:"Swift",count:1,color:"blue"},{name:"AI",count:1,color:"teal"}],icons:["📁","📱","🛠️"],colors:["gray","teal","blue"]};
const note={id:"12345678-1234-4123-8123-123456789abc",revision:2,title:"测试知识笔记",body:"Markdown 原文",resource_url:row.upstream_url,kind:"guide",state:"reading",favorite:1,related:[],updated_at:"2026-12-03T00:00:00.000Z"};
let writes=0,redirectSession=false,redirectFollowed=0;
const server=createServer((req,res)=>{
 const url=new URL(req.url,"http://localhost");
 const response=(body,type="application/json")=>{res.writeHead(200,{"content-type":type});res.end(type==="application/json"?JSON.stringify(body):body);};
 if(req.method==="POST"&&url.pathname==="/api/backup/preview")return response({sha256:"b".repeat(64),planSha256:"c".repeat(64),createdAt:"2026-12-20T11:20:00Z",add:2,skip:3,resourceConflicts:1,preferencesAdd:1,preferencesSkip:1,preferenceConflicts:1,counts:{resources:5,library_preferences:2,mirror_jobs:2,archive_jobs:1},restoreStatus:"paused",history:"reference_only"});
 if(req.method==="POST"&&url.pathname==="/api/recovery-plan")return response({target:"mirror-example-covered",confirm:"a".repeat(64),versions:[{id:7,tag:"v7",assets:[{id:8},{id:9}]}],stats:{versions:1,assets:2,bytes:100,unknownDigest:0,oversized:[],withinBudget:true}});
 if(req.method!=="GET"){writes++;res.writeHead(403);res.end("{}");return;}
 if(url.pathname==="/")return response(HTML,"text/html; charset=utf-8");
 if(url.pathname==="/app.js")return response(JS,"text/javascript; charset=utf-8");
 if(url.pathname==="/style.css")return response(CSS,"text/css; charset=utf-8");
 if(url.pathname==="/api/session"&&redirectSession){res.writeHead(302,{location:"/access-login"});res.end();return;}
 if(url.pathname==="/access-login"){redirectFollowed++;return response("Access login","text/html");}
 if(url.pathname==="/api/session")return response({duration_days:7,expires_at:1900000000});
 if(url.pathname==="/app-info")return response({service:"repovault",version:"2.0.0-rc.1",apiRevision:1,minimumClientApiRevision:1,authentication:"same-origin-session",privateOfflineCache:false});
 if(url.pathname==="/api/maintenance")return response({report:{format:"repovault-maintenance-report",schemaVersion:1,scope:url.searchParams.get("scope"),version:"2.0.0-rc.1",finishedAt:"2026-12-03T00:00:00.000Z",checks:{business:{state:"ok",detail:"模拟只读预检",counts:{rows:2}},independent:{state:"unknown",detail:"真实恢复待验证"}},configuration:{automation:false,monitor:false,monthlyCatalog:true,ai:false},boundaries:["只读检查"]},sha256:"a".repeat(64)});
 if(url.pathname==="/api/knowledge")return response({items:[note],nextOffset:null,limits:{notes:100,revisions:30}});
 if(url.pathname==="/api/knowledge/detail")return response({note,history:[note,{...note,revision:1,body:"历史内容"}]});
 if(url.pathname==="/api/repositories")return response({repositories:[]});
 if(url.pathname==="/api/resources")return response({resources:[row],nextOffset:null});
 if(url.pathname==="/api/automation"){
  if(url.searchParams.has("history")){
   assert.equal(req.method,"GET");
   const previous=url.searchParams.has("before");
   return response({items:[{kind:previous?"validate":"archive",runId:previous?41:42,createdAt:previous?1797991200:1797994800,
     requestId:previous?"11111111-2222-3333-4444-555555555555":"22222222-3333-4444-5555-666666666666",
     status:previous?"run-success":"manifest-pending"}],nextBefore:previous?null:45});
  }
  const data={items:[{id:"q1",source:"example/paused",target:"mirror-example-paused",state:"paused",phase:"validate",strategy:"latest",detail:"测试暂停",next_at:0},{id:"q2",source:"example/done",target:"mirror-example-done",state:"completed",phase:"done",strategy:"code",detail:"测试完成",next_at:0}],head:{id:"q1",source:"example/paused",state:"paused"},serialHead:"q1",dispatches:3,limit:10,configured:true,scheduled:false,policies:[{queue_id:"q1",background:1,interval_sec:0}],events:[],indexConfigured:false,barkConfigured:false};
  data.counts={total:2,pending:1,attention:1};
  data.batches=[{batch_id:"batch-77",completed:6,skipped:1,total:10}];
  if(["attention","pending"].includes(url.searchParams.get("filter")))data.items=data.items.slice(0,1);
  const term=url.searchParams.get("q")?.toLowerCase();
  if(term)data.items=data.items.filter(item=>item.source.includes(term)||item.target.includes(term));
  return response(data);
 }
 if(url.pathname==="/api/discovery/personal")return response({items:[],limits:{follow:30,saved:30,history:50,mark:100}});
 if(url.pathname==="/api/discovery"&&url.searchParams.get("q")==="failure"){res.writeHead(503,{"content-type":"application/json"});res.end(JSON.stringify({error:"模拟搜索不可用"}));return;}
 if(url.pathname==="/api/discovery")return response({items:[{url:"https://github.com/example/discovery",name:"example/discovery",description:"Public sample",language:"Swift",stars:42,topics:["ios"],pushedAt:"2026-12-01",license:"MIT",fork:false,existing:false}],total:1,page:1,nextPage:null,incomplete:false,basis:url.searchParams.get("preset")==="popular"?"近期活跃热门 · 按累计星标排序":url.searchParams.get("preset")==="similar"?"共同主题 ios":"普通搜索"});
 if(url.pathname==="/api/catalog")return response({month:"2026-12",previousMonth:"2026-11",scheduled:true,changed:true,replaceable:true,confirm:"a".repeat(64),rows:[{name:"Catalog sample",url:"https://github.com/example/project",category:"开发 / iOS",tags:["Swift","AI"],description:"人工用途说明",status:"registered",coverage:"collected-only",mirror:null,releases:"https://github.com/example/project/releases",archive:null,lastArchiveRecord:null}],diff:{added:1,removed:1,addedLines:["新目录"],removedLines:["旧目录"]}});
 if(url.pathname==="/api/catalog/history")return response({entries:[{sha:"c".repeat(40),date:"2026-11-30",url:"https://github.com/OpenSource-Vault/opensource-index/commit/"+"c".repeat(40)}],nextPage:null});
 if(url.pathname==="/api/catalog/export")return response({body:"# catalog sample",type:"text/markdown",extension:"md"});
 if(url.pathname==="/api/library")return response(state);
 if(url.pathname==="/api/library/search"||url.pathname==="/api/resources/search")return response({resources:[row],nextOffset:null});
 if(url.pathname==="/api/jobs")return response({jobs:[]});
 if(url.pathname==="/api/archives")return response({jobs:[{id:"archive-1",source:"example/archive",state:"completed",publish:1,conclusion:"success",archive_url:null}]});
 if(url.pathname==="/api/inventory-projects")return response({projects:[{resource_id:1,source:"example/covered",target:"mirror-example-covered"}],nextOffset:null});
 if(url.pathname==="/api/backup-overview")return response({used:2,automaticLimit:10,automaticRemaining:8,active:1,paused:1,blocked:0,archiveActive:0,mirrorActive:0,manifestPending:3,failedArchives:1,limits:{selectedVersions:8,selectedAssets:200},note:"本地额度，不是账户账单"});
 if(url.pathname==="/api/inventory")return response({body:{source:"example/covered",target:"mirror-example-covered",repositoryId:22,code:{state:"default_ref_verified",defaultBranch:"main",sha:"a".repeat(40)},records:[{id:21,state:"metadata_verified",kind:"snapshot",assets:[{release_id:7,asset_id:8,size:50,sha256:"a".repeat(64),archive_release_id:21,archive_asset_id:32,url:"https://github.com/OpenSource-Vault/mirror-example-covered/releases/tag/repovault-archive-1-1-r7"}]}],nextPage:null,limitReached:false}});
 if(url.pathname==="/api/archive-catalog/1"){
  if(url.searchParams.get("release")==="7")return response({source:"example/covered",release:7,assets:[{id:8,name:"matched.ipa",size:50,digest:"a".repeat(64)},{id:9,name:"missing.ipa",size:50,digest:"b".repeat(64)}],next:null});
  if(url.searchParams.get("release")==="10")return response({source:"example/covered",release:10,assets:[{id:11,name:"unknown.ipa",size:100,digest:null}],next:null});
  return response({source:"example/covered",releases:[{id:7,tag:"v7"},{id:10,tag:"v10"}],next:null});
 }
 if(url.pathname==="/api/reference-coverage")return response({source:"example/covered",target:"mirror-example-covered",repositoryId:22,state:"unknown"});
 if(url.pathname==="/api/recovery-evidence")return response({state:"workflow_passed",runId:Number(url.searchParams.get("run")),kind:url.searchParams.get("kind"),tag:url.searchParams.get("tag"),sha:"a".repeat(40),source:"example/covered",target:"mirror-example-covered",note:"历史恢复步骤通过，不代表当前完整性",checkedAt:"2026-12-03T00:00:00Z",attempt:1,url:"https://github.com/OpenSource-Vault/vault-sync/actions/runs/123/attempts/1"});

 if(url.pathname.endsWith("/operations"))return response({operations:[]});
 if(url.pathname.endsWith("/identity"))return response({source:row.upstream_url.slice("https://github.com/".length),kind:"source_visible",reason:"发现源码或工程文件",fileCount:5,sourceFiles:3,sha:"a".repeat(40),branch:"main",latest:null});
 if(url.pathname.endsWith("/metadata"))return response({metadata:row});
 if(url.pathname==="/sw.js")return response("","text/javascript");
 if(url.pathname.startsWith("/api/"))return response({});
 res.writeHead(404);res.end();
});
await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
const engine=process.env.UI_ENGINE==="webkit"?webkit:chromium;
const browser=await engine.launch({headless:true});
const base="http://127.0.0.1:"+server.address().port;
// Local feeds only. A failing mirror read must leave archive history usable.
async function knowledgeRestoreFlow(page,width,check){
 const notes=[
  {...note,title:"SwiftUI 布局与安全区",body:"横屏时检查侧栏和键盘避让，保留筛选位置。"},
  {...note,title:"离线恢复清单",body:"核对镜像分支、发行附件与导出摘要。",id:"2"+note.id.slice(1),kind:"note",state:"done",favorite:0},
  {...note,title:"阅读计划",body:"整理项目文档。",id:"3"+note.id.slice(1),kind:"usage",state:"unread",favorite:0},
  {...note,title:"旧版本记录",body:"example-"+"x".repeat(180),id:"4"+note.id.slice(1),kind:"release",state:"archived",favorite:0}
 ];
 const payload={format:"repovault-knowledge",schemaVersion:1,rows:notes.flatMap(n=>[{...n,revision:1},n])};
 const sha256=createHash("sha256").update(JSON.stringify(payload)).digest("hex");
 const valid=JSON.stringify({payload,sha256}),file={name:"notes.json",mimeType:"application/json",buffer:Buffer.from(valid)};
 const plan={add:3,skip:1,revisions:6,sha256,confirm:"a".repeat(64)};
 let previews=0,writes=0,release;
 const wait=new Promise(resolve=>{release=resolve;});
 const route=async r=>{
  if(r.request().method()==="GET"){
   if(new URL(r.request().url()).pathname!=="/api/knowledge")return r.fallback();
   return r.fulfill({json:{items:notes,nextOffset:null}});
  }
  const req=r.request().postDataJSON();
  assert.equal(req.bundle.sha256,sha256);
  if(req.action==="importPreview"){
   const n=++previews;
   if(n===1)await wait;
   return r.fulfill({json:n===2?{...plan,revisions:9}:plan});
  }
  assert.equal(req.action,"importConfirm");assert.equal(req.confirm,plan.confirm);
  return r.fulfill({json:{sha256,inserted:3,skipped:1,revisions:++writes===1?5:6}});
 };
 await page.route("**/api/knowledge*",route);
 await page.locator('button[data-page="resources"]').click();
 await page.getByRole("button",{name:"个人知识库",exact:true}).click();
 const lib=page.locator(".knowledge-panel:visible"),cards=lib.locator(".note-card");
 const button=name=>lib.getByRole("button",{name,exact:true});
 await cards.nth(3).waitFor();await page.evaluate(()=>window.scrollTo(0,0));await check("knowledge");
 assert.equal(await cards.evaluateAll(nodes=>Math.abs(nodes[0].offsetTop-nodes[1].offsetTop)<2),width>=760);
 await lib.getByRole("group",{name:"本页阅读状态"}).getByText("阅读中",{exact:true}).click();
 assert.equal(await cards.count(),1);
 await button("打开笔记").click();await lib.locator(".knowledge-body").first().waitFor();
 await button("‹ 返回知识库").click();await cards.first().waitFor();assert.equal(await cards.count(),1);
 await button("导入知识库备份").click();
 const input=lib.getByLabel("选择 JSON 备份"),raw=lib.getByLabel("粘贴知识库 JSON 备份");
 const preview=button("预览导入"),apply=button("确认导入缺失笔记");
 // A slow disk read must not replace an edit made after the user picked a file.
 await input.evaluate((node,text)=>{
  const data=new DataTransfer(),file=new File([text],"slow.json",{type:"application/json"});
  data.items.add(file);node.files=data.files;
  node.files[0].arrayBuffer=()=>new Promise(resolve=>{window.finishKnowledgeRead=()=>resolve(new TextEncoder().encode(text).buffer);});
  node.dispatchEvent(new Event("change"));
 },valid);
 await raw.fill("{}");
 await page.evaluate(()=>window.finishKnowledgeRead());
 assert.equal(await raw.inputValue(),"{}");
 await raw.fill(valid.replace("SwiftUI","SwiftX"));await preview.click();
 await lib.getByText(/SHA-256 不匹配/).waitFor();assert.equal(previews,0);
 await raw.fill(valid);
 const pending=page.waitForRequest("**/api/knowledge");
 await preview.click();const req=await pending;
 await raw.fill("{}");release();await (await req.response()).finished();
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
 assert.ok(await apply.isDisabled());assert.equal(await lib.locator(".plan-row").count(),0);
 await input.setInputFiles(file);await preview.click();await lib.getByText(/预览范围与备份不符/).waitFor();
 assert.ok(await apply.isDisabled());
 await preview.click();await lib.locator(".plan-row").waitFor();
 await input.setInputFiles({...file,buffer:Buffer.alloc(1048577)});
 await lib.getByText(/文件超过/).waitFor();assert.equal(await raw.inputValue(),"");
 assert.ok(await apply.isDisabled());assert.ok(await preview.isDisabled());
 await input.setInputFiles(file);await preview.click();await lib.getByText(/核验通过 · 请确认/).waitFor();
 await page.evaluate(()=>window.scrollTo(0,document.body.scrollHeight));await check("knowledge-plan");
 await apply.click();await page.locator("#action-cancel").click();assert.equal(writes,0);
 await apply.click();await page.locator("#action-ok").click();await lib.getByText(/回执与预览不符/).waitFor();
 assert.ok(await apply.isDisabled());assert.equal(writes,1);
 await preview.click();await apply.click();await page.locator("#action-ok").click();
 await lib.getByText(/已导入 3 条笔记、6 个版本/).waitFor();assert.equal(writes,2);
 assert.ok(await apply.isDisabled());assert.equal(await raw.inputValue(),"");
 await page.unroute("**/api/knowledge*",route);
}
async function profileAndArchiveFlow(page,width,check){
 let wrongProfile=true;
 await page.route("**/api/resources/1/identity",r=>r.fulfill({json:{
  source:wrongProfile?"example/different":"example/swift-notes",kind:"source_visible",fileCount:160,sourceFiles:96,branch:"main",sha:"9abcde".repeat(6)+"aa21",
  reason:"发现源码或工程文件，仍需核对许可证。",latest:{tag:"v3.2.1",assets:4,prerelease:true}
 }}));
 await page.locator('button[data-page="home"]').click();
 await page.locator("#home-recent").getByText("example/swift-notes").click();
 const profile=page.locator(".resource-profile:visible");
 await profile.waitFor();await page.evaluate(()=>window.scrollTo(0,0));await check("resource");
 const layout=await profile.evaluate(node=>{
  const [a,b]=Array.from(node.querySelectorAll(".detail-group"),n=>n.getBoundingClientRect());
  return {sameRow:Math.abs(a.top-b.top)<2,difference:Math.abs(a.width-b.width),
   hero:node.querySelector(".detail-hero").offsetWidth,available:node.clientWidth};
 });
 assert.equal(layout.sameRow,width>=760);
 assert.ok(layout.difference<=2&&layout.hero>=layout.available-2);
 await profile.getByRole("button",{name:"识别仓库类型"}).click();
 await profile.getByText(/项目身份或文件统计变化/).waitFor();
 assert.equal(await profile.locator(".profile-chart").count(),0);
 wrongProfile=false;
 await profile.getByRole("button",{name:"识别仓库类型"}).click();
 await profile.getByRole("heading",{name:"可见源码 / 工程文件"}).waitFor();
 await profile.getByText("160 个文件").waitFor();
 assert.equal(await profile.locator(".profile-chart span").evaluateAll(ns=>ns.map(n=>n.style.flexGrow).join(",")),"96,64");
 await profile.locator(".profile-identity").evaluate(n=>n.scrollIntoView({block:"center"}));
 await check("identity");
 await page.unroute("**/api/resources/1/identity");
 const source="example/swift-notes",project={source,target:"mirror-example-swift-notes",resource_id:1};
 const versions=Array.from({length:22},(_,i)=>({id:500-i,tag:"v3."+Math.floor((21-i)/4)+"."+(21-i)%4,name:["离线同步与搜索","阅读模式","平板布局","常规更新"][i%4],published:"2026-12-"+(24-i)}));
 const assets=["SwiftNotes-Universal.ipa","SwiftNotes-iPad.zip","Documents.tar.gz","Source-"+"x".repeat(76)+".zip","notes.md"].map((name,i)=>({
  id:80+i,name,size:[384,128,620,512,0][i]*1048576,digest:i%2?null:"a".repeat(64)
 }));
 let wrong=false;
 await page.route("**/api/archive-projects?*",r=>r.fulfill({json:{projects:[project],nextOffset:null}}));
 await page.route("**/api/archive-catalog/1?*",r=>{
  const q=new URL(r.request().url()).searchParams,n=Number(q.get("page")),release=Number(q.get("release"));
  if(q.has("latest"))return r.fulfill({json:{source,latest:versions[0]}});
  if(release)return r.fulfill({json:{source,release:wrong?1:release,assets,next:null}});
  return r.fulfill({json:{source,releases:n===1?versions.slice(0,20):versions.slice(20),next:n===1?2:null}});
 });
 await page.locator('button[data-page="manage"]').click();
 const menu=page.locator("#manage-primary"),screen=page.locator("#archive-screen"),back=page.locator("#job-back");
 if(!await menu.isVisible())await page.getByText("发行与同步",{exact:true}).click();
 await menu.getByRole("button",{name:/发行归档/}).click();
 await screen.getByRole("button",{name:/swift-notes/}).click();
 await screen.getByRole("button",{name:/指定版本/}).click();
 const boxes=screen.getByRole("checkbox");
 await boxes.first().check();await boxes.nth(2).check();
 await page.evaluate(()=>window.scrollTo(0,0));await check("versions");
 await screen.getByRole("button",{name:"下一页"}).click();
 const ver=screen.getByRole("button",{name:new RegExp("^"+versions[20].tag)});
 await ver.waitFor();
 await boxes.first().check();
 await ver.click();
 const chart=screen.getByRole("group",{name:"本页附件大小"});
 await chart.waitFor();
 assert.equal(await chart.locator(".page-band span").evaluateAll(ns=>ns.map(n=>n.style.flexGrow).join(",")),"4,1");
 await check("files");
 assert.ok(await screen.locator(".file-record").evaluateAll((cards,w)=>(Math.abs(cards[0].getBoundingClientRect().top-cards[1].getBoundingClientRect().top)<2)===(w>=760),width));
 assert.equal(await screen.locator(".file-meter span").evaluateAll(ns=>ns.map(n=>n.style.width).join(",")),"75%,25%,100%,100%,0%");
 assert.ok(await screen.getByRole("button",{name:/超限 Documents/}).isDisabled());
 assert.ok(await screen.getByRole("button",{name:/备份 Source-/}).isEnabled());
 await chart.getByRole("button",{name:/超限/}).click();
 assert.equal(await screen.locator(".file-record:visible").count(),1);
 await screen.getByText(/附件 #82/).click();
 await screen.locator("pre:visible").waitFor();
 await check("oversize");
 await back.click();await ver.waitFor();
 assert.ok(await boxes.first().isChecked());
 assert.equal(await screen.locator(".version-picked button").count(),3);
 await screen.getByRole("button",{name:"上一页"}).click();
 await screen.getByText("第 1 页 · 20 个版本").waitFor();
 assert.ok(await boxes.first().isChecked());
 await screen.locator(".version-picked button").first().click();
 assert.equal(await boxes.first().isChecked(),false);
 if(width===390){
  for(let i=0;i<19;i++)if(i!==2)await boxes.nth(i).check();
  await boxes.nth(19).click();
  assert.equal(await boxes.nth(19).isChecked(),false);
  await screen.getByText(/已选 20 版/).waitFor();
  assert.equal(await screen.locator(".version-picked button").count(),20);
 }
 await back.click();
 await screen.getByRole("button",{name:/仅最新正式版/}).click();
 await screen.getByRole("button",{name:"查看附件"}).click();await chart.waitFor();
 await back.click();await screen.getByRole("button",{name:"查看附件"}).waitFor();
 wrong=true;
 await screen.getByRole("button",{name:"查看附件"}).click();
 await screen.getByText(/项目或发行版本已变化/).waitFor();
 assert.equal(await screen.locator(".file-record").count(),0);
 assert.equal(await screen.getByRole("button",{name:/备份/}).count(),0);
 wrong=false;await screen.getByRole("button",{name:"重新读取"}).click();await chart.waitFor();
 await page.unroute("**/api/archive-projects?*");await page.unroute("**/api/archive-catalog/1?*");
 await page.locator('button[data-page="settings"]').click();
}

async function discoveryAndInventoryFlow(page,width,check){
 const position=locator=>locator.evaluate(node=>window.scrollBy(0,node.getBoundingClientRect().top-94));
 const items=["swift-notes","offline-reader","layout-inspector","archive-tools","swift-search","docs"].map((name,i)=>({
  name:"example/"+name,url:"https://github.com/example/"+name,topics:["ios"],pushedAt:"2026-12-01",license:"MIT",fork:false,
  description:["支持离线检索与标签的轻量笔记。","为平板优化的开源电子书阅读器。","检查多窗口下的布局和文字尺寸。","管理不同版本的归档文件与校验记录。","在本地资源中快速查找关键词。","面向开发者的使用指南。"][i],
  language:["Swift","TypeScript","Swift","Python","Swift","HTML"][i],stars:3860-520*i,existing:i===1||i===3,mode:"mirror"
 }));
 let discoveries=0;
 await page.route("**/api/discovery?*",r=>{
  discoveries++;
  const next=new URL(r.request().url()).searchParams.get("page")==="2";
  return r.fulfill({json:{items:next?[{...items[0],name:"example/another",url:"https://github.com/example/another"}]:items,
   basis:"近期活跃热门 · 按累计星标排序",page:next?2:1,total:7,nextPage:next?null:2}});
 });
 await page.locator('button[data-page="home"]').click();
 await page.locator("#home-discovery").click();
 await page.getByRole("button",{name:"近期活跃热门",exact:true}).click();
 const discovery=page.locator("#online-discovery-panel"),chart=discovery.getByRole("group",{name:"本页项目分布"});
 await chart.waitFor();
 assert.equal(await chart.locator(".page-band span").evaluateAll(ns=>ns.map(n=>n.style.flexGrow).join(",")),"4,2");
 await page.evaluate(()=>window.scrollTo(0,0));
 await check("explore");
 await position(discovery.locator(".discovery-insights"));
 await check("discovery");
 const select=discovery.getByRole("checkbox",{name:"选择 example/swift-notes",exact:true});
 await select.check();await chart.getByRole("button",{name:/已登记/}).click();
 assert.equal(await discovery.locator(".discovery-card:visible").count(),2);
 assert.equal(await discovery.locator(".discovery-card:visible input:disabled").count(),2);
 assert.equal(discoveries,1);
 await page.locator("#registry-refresh").click();
 await chart.locator("button[aria-pressed=true]").filter({hasText:"已登记"}).waitFor();
 assert.equal(discoveries,2);
 await chart.getByRole("button",{name:/未登记/}).click();
 assert.ok(await select.isChecked());
 await discovery.getByRole("button",{name:"下一页"}).click();
 await discovery.getByRole("checkbox",{name:"选择 example/another"}).check();
 await discovery.getByRole("button",{name:/查看已选 2/}).click();
 assert.equal(await page.evaluate(()=>document.activeElement.textContent),"预览并登记所选项目");
 await discovery.getByRole("button",{name:"上一页"}).click();
 await select.waitFor();assert.ok(await select.isChecked());
 await page.waitForFunction(()=>document.activeElement===document.querySelector("#online-discovery-panel [role=status]"));
 assert.ok(await chart.evaluate(n=>n.getBoundingClientRect().top>40&&n.getBoundingClientRect().bottom<innerHeight));
 await discovery.getByRole("button",{name:"清空选择"}).click();
 assert.equal(await select.isChecked(),false);
 await page.unroute("**/api/discovery?*");
 let reads=0;
 const release={id:7,tag:"v1.4.2"},file={release_id:7,release_tag:release.tag,asset_id:8,name:"RepoVault-iOS-universal.zip",size:89128960,sha256:"b".repeat(64),
  url:"https://github.com/OpenSource-Vault/mirror-example-covered/releases/tag/repovault-archive-1-1-r7"};
 const record={id:21,kind:"snapshot",state:"metadata_verified",tag:"repovault-archive-1-1-r7",releases:[release],assets:[file]};
 const records=[record,{...record,id:22,kind:"batch_index",tag:"repovault-archive-1-1",assets:[]},
  {id:23,kind:"unknown",tag:"repovault-archive-2-1",state:"unknown",releases:[],assets:[],reason:"附件摘要无法核对，请检查清单。"},
  {id:24,kind:"unknown",tag:"repovault-archive-3-1",state:"draft",releases:[],assets:[]}];
 await page.route("**/api/inventory?*",r=>{
  reads++;
  const p=Number(new URL(r.request().url()).searchParams.get("page"));
  return r.fulfill({json:{body:{repositoryId:p===1?22:23,source:"example/covered",target:"mirror-example-covered",page:p,nextPage:2,
   code:{state:"default_ref_verified",defaultBranch:"main",sha:"ac01bdcc670e"+"a".repeat(28)},records},
   counts:{verified:2,drafts:1,unknown:1,assets:1,bytes:file.size},
   display:{21:{assets:[{releaseId:7,assetId:8,storedName:"asset-7-8-"+"x".repeat(85)+".bin",url:file.url+"/download"}]}}}});
 });
 await page.locator('button[data-page="manage"]').click();
 const tools=page.locator("#manage-tools");
 if(!await tools.isVisible())await page.getByText("核验与恢复",{exact:true}).click();
 await tools.getByRole("button",{name:/备份清单/}).click();
 const panel=page.locator("#inventory-panel");
 await panel.getByRole("button",{name:/example\/covered/}).click();
 const stats=panel.getByRole("group",{name:"本页归档状态"}),search=panel.getByRole("searchbox");
 await stats.waitFor();await page.evaluate(()=>window.scrollTo(0,0));
 assert.ok(await stats.locator("button").evaluateAll(buttons=>buttons.every(b=>b.getBoundingClientRect().height>=44&&b.getBoundingClientRect().width>=44)));
 assert.ok(await panel.locator(".inventory-record").evaluateAll((cards,w)=>(Math.abs(cards[0].offsetTop-cards[1].offsetTop)<2)===(w>=760),width));
 assert.equal(await stats.locator(".page-band span").evaluateAll(ns=>ns.map(n=>n.style.flexGrow).join(",")),"1,1,2");
 assert.equal(await panel.locator(".inventory-total strong").innerText(),"85 MiB");
 await check("inventory");
 await stats.getByRole("button",{name:/待复核/}).click();
 assert.equal(await panel.locator(".inventory-record:visible").count(),2);
 assert.equal(await panel.locator(".inventory-record:visible a").count(),0);
 await search.fill("iOS");await panel.getByText(/本页没有匹配记录/).waitFor();
 await stats.getByRole("button",{name:/本页/}).click();
 assert.equal(await panel.locator(".inventory-record:visible").count(),1);
 await search.fill("ASSET-7-8");await panel.getByText(/RepoVault-iOS-universal/).click();
 await panel.getByRole("link",{name:"下载已核验附件"}).waitFor();
 await position(search);
 await check("inventory-file");
 assert.equal(reads,1);
 await panel.getByRole("button",{name:"下一页"}).click();
 await panel.getByText(/项目或镜像身份已变化/).waitFor();
 assert.equal(await panel.getByRole("button",{name:/保存本页/}).count(),0);
 assert.equal(await panel.locator(".inventory-record").count(),0);
 await page.getByRole("button",{name:"‹ 返回项目列表",exact:true}).click();
 await panel.getByRole("button",{name:/example\/covered/}).waitFor();
 await page.getByRole("button",{name:"‹ 返回管理",exact:true}).click();
 await tools.waitFor();
 await page.unroute("**/api/inventory?*");
 await page.locator('button[data-page="settings"]').click();
}

async function taskAndRestoreFlow(page,width,check){
 let archives=Array.from({length:15},(_,i)=>({
  id:"request-"+(100+i),source:"example/"+(["swift-notes","offline-reader","layout-inspector","http-toolkit"][i]||"project-"+i),
  target:"mirror-example-"+i,publish:1,state:i===3?"unknown":"completed",run_id:i===3?null:8421-i,
  updated_at:"2026-12-20 12:"+String(59-i).padStart(2,"0")+":00",
  conclusion:i===3?null:i===1||i===4?"failure":"success",archive_url:i===0||i===3||i===4?null:"https://github.com/OpenSource-Vault/mirror-example-"+i+"/releases/tag/repovault-archive-"+(8421-i)+"-1"
 }));
 await page.route("**/api/jobs",r=>r.fulfill({status:503,json:{error:"模拟镜像读取失败"}}));
 await page.route("**/api/archives",r=>r.fulfill({json:{jobs:archives}}));
 await page.locator('button[data-page="manage"]').click();
 await page.getByText("任务记录",{exact:true}).click();
 await page.locator("#manage-tasks").getByRole("button",{name:/代码备份/}).click();
 await page.locator("#job-feed").filter({hasText:"模拟镜像读取失败"}).waitFor();
 await page.locator("#job-back").click();
 await page.locator("#manage-tasks").getByRole("button",{name:/发行归档历史/}).click();
 const tabs=page.locator("#job-tabs"),items=page.locator("#archive-list .task-row"),query=page.locator("#job-query");
 await items.nth(11).waitFor();
 await page.locator("#job-feed").waitFor({state:"hidden"});
 assert.deepEqual(await tabs.locator("strong").allTextContents(),["15","2","11","1","1"]);
 assert.deepEqual(await tabs.locator(".task-band span").evaluateAll(nodes=>nodes.map(n=>Number(n.style.flexGrow))),[2,11,1,1]);
 await check("tasks");
 await tabs.getByRole("button",{name:/待核对/}).click();
 assert.equal(await items.count(),2);
 await query.fill("request-103");
 assert.equal(await items.count(),1);
 await items.first().click();
 await page.locator(".task-lead").filter({hasText:"勿重复提交"}).waitFor();
 await check("task-detail");
 await page.locator("#job-back").click();
 assert.equal(await query.inputValue(),"request-103");
 assert.equal(await tabs.getByRole("button",{name:/待核对/}).getAttribute("aria-pressed"),"true");
 await query.fill("not-found");
 await page.locator("#archive-list").getByRole("button",{name:"清除筛选"}).click();
 await page.locator("#job-pager").getByText("下一页").click();
 assert.equal(await items.count(),3);
 await items.last().click();
 archives=archives.slice(0,8);
 await page.locator("#jobs-refresh").click();
 await page.locator("#archive-notice").filter({hasText:"不在近期列表"}).waitFor();
 assert.equal(await items.count(),8);
 assert.equal(await tabs.isVisible(),true);
 if(width===390){
  const pending={...archives[0],id:"pending",state:"submitted",conclusion:null};
  let release,reads=0;
  const gate=new Promise(resolve=>{release=resolve;});
  archives=[pending];
  await page.route("**/api/archives/pending/refresh",async r=>{
   reads++;await gate;
   archives=[{...pending,state:"completed",conclusion:"success"}];
   await r.fulfill({json:archives[0]});
  });
  const started=page.waitForRequest("**/api/archives/pending/refresh");
  await page.locator("#jobs-refresh").click();await started;
  await items.first().click();
  await page.getByRole("button",{name:"核对归档",exact:true}).click();
  await page.locator("#archive-notice").filter({hasText:"正在核对归档"}).waitFor();
  release();
  await page.locator(".task-lead").getByText("清单待核对").waitFor();
  await page.locator("#archive-notice").waitFor({state:"hidden"});
  assert.equal(reads,1);
 }
 await page.locator('button[data-page="settings"]').click();
 await page.locator("#settings-data-shortcut").click();
 const file=page.locator("#backup-file"),preview=page.locator("#backup-preview"),restore=page.locator("#backup-restore");
 const select=()=>file.setInputFiles({name:"snapshot.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({sha256:"b".repeat(64),payload:{format:"repovault-backup",schemaVersion:2}}))});
 await select();
 if(width===390){
  for(const patch of [{planSha256:null},{sha256:"e".repeat(64)},{add:44}]){
   await page.route("**/api/backup/preview",async r=>{const result=await r.fetch();await r.fulfill({json:{...await result.json(),...patch}});},{times:1});
   await preview.click();
   await page.locator("#backup-notice").filter({hasText:"预检范围或校验值不一致"}).waitFor();
   assert.equal(await restore.isDisabled(),true);
   assert.equal(await page.locator(".recovery-summary").count(),0);
   await select();
  }
 }
 await preview.click();
 await page.locator(".restore-conflicts").waitFor();
 assert.deepEqual(await page.locator(".plan-bar").evaluateAll(bars=>bars.map(b=>[...b.children].map(c=>Number(c.style.flexGrow)))),[[2,3],[1,1]]);
 assert.equal(await page.locator("#backup-steps [aria-current]").textContent(),"确认恢复");
 await page.evaluate(()=>window.scrollTo(0,0));
 await check("backup");
 await page.locator(".recovery-summary").evaluate(n=>window.scrollBy(0,n.getBoundingClientRect().top-65));
 await check("plan");
 assert.equal(await page.locator("#backup-filename").textContent(),"snapshot.json");
 if(width===390){
  // Intercept confirmation locally. A changed server plan invalidates the old preview.
  let submitted;
  await page.route("**/api/backup/restore",r=>{
   submitted=r.request().postDataJSON();
   return r.fulfill({status:400,json:{error:"恢复范围已变化，请重新预检"}});
  });
  await restore.click();
  await page.getByText(/将补入 2 条资源、1 项配置/).waitFor();
  await page.locator("#action-ok").click();
  await page.locator("#backup-notice").filter({hasText:"恢复范围已变化"}).waitFor();
  assert.equal(submitted.planSha256,"c".repeat(64));
  assert.equal(await restore.isDisabled(),true);
  assert.equal(await page.locator(".plan-bar").count(),0);
  assert.equal(await page.locator("#backup-steps [aria-current]").textContent(),"核对范围");
 }
 await file.setInputFiles([]);
 assert.equal(await restore.isDisabled(),true);
 assert.equal(await page.locator(".plan-bar").count(),0);
}
// A separate local data set exercises aggregation, drill-down, and paging.
// The capture never needs an account, a remote project, or a write request.
async function overviewFlow(width,height,scheme){
 const context=await browser.newContext({viewport:{width,height},colorScheme:scheme,serviceWorkers:"block"});
 const page=await context.newPage(),errors=[];
 page.setDefaultTimeout(12000);
 page.on("pageerror",err=>errors.push(err.message));
 const cats=[["开发 / iOS",10,"📱"],["开发",5,"🛠️"],["设计",10,"🎨"],["效率工具",7,"⚡"],["文档",5,"📚"],["学习",3,"💻"],["其他",2,"📁"]].map(([name,count,icon])=>({name,count,icon}));
 const list=cats.flatMap(c=>Array(c.count).fill(c.name));
 const modes={star:16,fork:9,mirror:12,snapshot:5};
 const names=["swift-notes","layout-inspector","offline-reader"];
 const rows=list.map((category,i)=>({...row,id:i+1,category,mode:i<16?"star":i<25?"fork":i<37?"mirror":"snapshot",
  tags:i%2?"Swift":"Swift, AI",status:i===1?"paused":"registered",pinned:i===0||i===4?1:0,
  upstream_url:"https://github.com/example/"+(names[i]||(i===15?"design-"+"x".repeat(88):"project-"+i))}));
 let empty=false;
 await page.route("**/api/library",route=>route.fulfill({json:empty?{...state,total:0,categories:[],tags:[],modes:{star:0,fork:0,mirror:0,snapshot:0}}:{...state,total:rows.length,categories:cats,modes}}));
 await page.route("**/api/library/search?*",route=>{
  const q=new URL(route.request().url()).searchParams,offset=Number(q.get("offset")),c=q.get("category");
  const found=empty?[]:rows.filter(r=>(!q.get("status")||q.get("status")===r.status)&&(!q.get("pinned")||r.pinned)&&(!q.get("mode")||q.get("mode")===r.mode)&&(!c||r.category===c||r.category.startsWith(c+" / ")));
  return route.fulfill({json:{resources:found.slice(offset,offset+12),summary:{total:found.length,paused:found.filter(r=>r.status==="paused").length,pinned:found.filter(r=>r.pinned).length},nextOffset:found.length>offset+12?offset+12:null}});
 });
 const check=async name=>{
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+" overflow "+width);
  if(process.env.UI_SCREENSHOTS)await page.screenshot({path:process.env.UI_SCREENSHOTS+"/"+name+"-"+process.env.UI_ENGINE+"-"+width+".png",animations:"disabled"});
 };
 await page.goto(base);
 const panel=page.locator(".library-breakdown");
 await panel.getByRole("button",{name:"独立镜像，12 个资源"}).waitFor();
 assert.equal(await panel.locator("circle").count(),4);
 await page.locator("#home-recent").getByText("example/swift-notes").waitFor();
 assert.equal(await page.locator("#home-recent").evaluate(n=>n.getBoundingClientRect().left>document.querySelector("#home-library-summary").getBoundingClientRect().right),width>=760);
 await check("dashboard");
 await panel.getByRole("button",{name:"一级分类"}).click();
 await panel.getByRole("button",{name:"开发，15 个资源"}).waitFor();
 assert.equal(await panel.locator(".segment-track").count(),4);
 await check("categories");
 await panel.getByRole("button",{name:"下一组"}).click();
 await panel.getByRole("button",{name:"其他，2 个资源"}).waitFor();
 await panel.getByRole("button",{name:"上一组"}).click();
 await panel.getByRole("button",{name:"开发，15 个资源"}).click();
 await page.locator(".library-item").first().waitFor();
 assert.equal(await page.locator(".library-item").count(),12);
 await page.getByText("分类：开发 ×",{exact:true}).waitFor();
 await page.getByText("已暂停",{exact:true}).filter({visible:true}).first().waitFor();
 await check("library");
 const summary=page.locator(".library-summary");
 assert.deepEqual(await summary.locator("strong").allTextContents(),["15","1","2"]);
 await summary.getByRole("button",{name:/暂停/}).click();
 await page.getByText("状态：已暂停 ×",{exact:true}).waitFor();
 await summary.getByRole("button",{name:/暂停/,pressed:true}).waitFor();
 assert.equal(await page.locator(".library-item").count(),1);
 await summary.getByRole("button",{name:/暂停/}).click();
 await summary.getByRole("button",{name:/置顶/}).click();
 await summary.getByRole("button",{name:/置顶/,pressed:true}).waitFor();
 assert.equal(await page.locator(".library-item").count(),2);
 await summary.getByRole("button",{name:/置顶/}).click();
 await summary.getByRole("button",{name:/置顶/,pressed:false}).waitFor();
 const tools=page.locator(".drill-tools");
 assert.equal(await tools.getAttribute("open"),null);
 await tools.locator("summary").first().click();
 await page.getByRole("button",{name:"批量导入",exact:true}).waitFor();
 await tools.locator("summary").first().click();
 await page.locator(".library-browse>.pager").getByRole("button",{name:"下一页"}).click();
 await page.locator(".library-browse>.pager").getByText("第 2 页").waitFor();
 assert.equal(await page.locator(".library-item").count(),3);
 assert.equal(await page.locator(".library-browse>.section-head").evaluate(n=>document.activeElement===n),true);
 await page.locator(".library-item").first().click();await page.getByRole("button",{name:"‹ 返回资源库",exact:true}).click();
 await page.locator("#registry-refresh").click();
 await page.locator(".library-browse>.pager").getByText("第 2 页").waitFor();
 await page.getByRole("button",{name:"‹ 返回工作台",exact:true}).click();
 await panel.getByRole("button",{name:"保存方式"}).click();
 await panel.getByRole("button",{name:"独立镜像，12 个资源"}).click();
 await page.locator(".library-item").first().waitFor();
 assert.equal(await page.locator(".library-modebar [aria-pressed=true]").getAttribute("data-mode"),"mirror");
 assert.equal(await page.locator(".library-item").count(),12);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"long repository name");
 await page.locator('button[data-page="manage"]').click();
 await page.locator("#manage-runtime").waitFor();
 assert.equal(await page.locator(".manage-disclosure>summary .section-symbol").count(),7);
 await check("manage");
 await page.locator("#manage-backup>summary").click();
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"expanded backup menu");
 await page.locator("#manage-backup>summary").click();
 await page.locator('button[data-page="settings"]').click();
 assert.equal(await page.locator("#settings-main .section-symbol").count(),6);
 await check("settings");
 await knowledgeRestoreFlow(page,width,check);
 await profileAndArchiveFlow(page,width,check);
 await discoveryAndInventoryFlow(page,width,check);
 await taskAndRestoreFlow(page,width,check);
 if(width===390){
  empty=true;await page.reload();
  await page.getByText(/登记资源后，这里会显示/).waitFor();
  assert.equal(await panel.locator("circle").count(),0);
 }
 assert.deepEqual(errors,[]);await context.close();
 console.log("Overview drill-down passed: "+width+"x"+height+" "+scheme);
}

try{
 for(const viewport of [[390,844,"light"],[375,667,"dark"],[1024,768,"light"],[320,640,"light"],[768,1024,"light"]])await overviewFlow(...viewport);
 for(const [width,height,scheme] of [[390,844,"light"],[375,667,"dark"],[1024,768,"light"]]){
  const context=await browser.newContext({viewport:{width,height},colorScheme:scheme,serviceWorkers:"block"}),page=await context.newPage(),errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.goto(base);await page.getByText("已登记资源",{exact:true}).waitFor();
  await page.locator("#home-activity").getByText("清单待核对",{exact:true}).waitFor();
  assert.equal(await page.locator("#home-activity").getByText("执行成功").count(),0);
  await page.locator("#home-recent").getByText("example/project",{exact:true}).waitFor();
  if(process.env.UI_SCREENSHOTS)await page.screenshot({path:process.env.UI_SCREENSHOTS+"/home-"+process.env.UI_ENGINE+"-"+width+".png",animations:"disabled"});
  assert.ok(await page.locator(".dashboard-metric").evaluateAll(nodes=>nodes.every(n=>{const r=n.getBoundingClientRect(),t=n.querySelector("strong").getBoundingClientRect();return Math.abs(r.x+r.width/2-t.x-t.width/2)<2&&getComputedStyle(n).textAlign==="center";})));for(const selector of [".home-org-stats",".home-org-browse"]){const d=page.locator(selector);assert.equal(await d.getAttribute("open"),null);assert.equal(await d.locator("summary").evaluate(n=>getComputedStyle(n).listStyleType),"none");await d.locator("summary").click();assert.notEqual(await d.getAttribute("open"),null);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await d.locator("summary").click();}
  await page.locator("#home-recent").getByText("example/project",{exact:true}).click();await page.getByRole("heading",{name:"资源详情",exact:true}).waitFor();assert.equal(await page.locator(".detail-group").count(),2);assert.equal(await page.locator(".detail-group").first().locator(".detail-group-row").count(),2);await page.locator(".project-metadata-group").getByRole("button",{name:"获取 / 更新项目资料"}).waitFor();assert.ok(await page.locator(".detail-group").evaluateAll(nodes=>nodes.every(n=>parseFloat(getComputedStyle(n).borderTopWidth)>0)));await page.getByRole("button",{name:/‹ 返回/}).filter({visible:true}).first().click();await page.locator("#page-home").waitFor();await page.locator("#home-discovery").click();await page.getByRole("heading",{name:"项目发现",exact:true}).waitFor();const advancedSummary=page.locator(".discovery-form > details > summary");assert.equal(await advancedSummary.evaluate(n=>getComputedStyle(n).listStyleType),"none");assert.ok(await advancedSummary.evaluate(n=>getComputedStyle(n,"::after").backgroundImage.includes("linear-gradient")));await advancedSummary.click();assert.equal(await advancedSummary.evaluate(n=>n.parentElement.open),true);await advancedSummary.click();assert.equal(await advancedSummary.evaluate(n=>n.parentElement.open),false);await page.getByRole("button",{name:"近期活跃热门",exact:true}).click();await page.getByText("近期活跃热门 · 按累计星标排序",{exact:true}).waitFor();await page.getByText("项目预览",{exact:true}).click();await page.getByRole("button",{name:"查找相似项目",exact:true}).click();await page.getByText("共同主题 ios",{exact:true}).waitFor();await page.getByRole("searchbox",{name:"GitHub 项目关键词"}).fill("swift");await page.getByRole("button",{name:"搜索 GitHub",exact:true}).click();await page.getByText("example/discovery",{exact:true}).waitFor();await page.locator("#registry-refresh").click();await page.getByText("example/discovery",{exact:true}).waitFor();assert.equal(await page.getByRole("searchbox",{name:"GitHub 项目关键词"}).inputValue(),"swift");await page.getByRole("searchbox",{name:"GitHub 项目关键词"}).fill("failure");await page.getByRole("button",{name:"搜索 GitHub",exact:true}).click();await page.getByText("模拟搜索不可用",{exact:true}).waitFor();assert.equal(await page.locator(".discovery-insights").isVisible(),false);assert.equal(await page.getByRole("button",{name:"收藏当前搜索",exact:true}).isVisible(),false);await page.getByRole("button",{name:"重试搜索",exact:true}).click();await page.getByText("模拟搜索不可用",{exact:true}).waitFor();await page.getByRole("searchbox",{name:"GitHub 项目关键词"}).fill("swift");await page.getByRole("button",{name:"搜索 GitHub",exact:true}).click();await page.getByText("example/discovery",{exact:true}).waitFor();await page.getByRole("checkbox",{name:"选择 example/discovery"}).check();await page.getByText("已选择 1 个项目（最多100个，可跨页）").waitFor();assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await page.getByRole("button",{name:"关注",exact:true}).click();await page.getByRole("heading",{name:"我的关注",exact:true}).waitFor();await page.getByRole("button",{name:"记录",exact:true}).click();await page.getByRole("heading",{name:"收藏的搜索",exact:true}).waitFor();const historySwitch=page.getByRole("switch",{name:"本次页面记录搜索历史"});assert.equal(await historySwitch.isChecked(),false);assert.ok((await historySwitch.boundingBox()).height<=28);await historySwitch.check();assert.equal(await historySwitch.isChecked(),true);await historySwitch.uncheck();assert.equal(await historySwitch.isChecked(),false);assert.equal(await page.locator(".discovery-record-settings .ui-setting-row").evaluate(n=>getComputedStyle(n).display),"flex");await page.getByRole("button",{name:"‹ 返回上一页",exact:true}).click();await page.locator("#page-home").waitFor();await page.locator('button[data-page="resources"]').click();await page.locator(".library-item").waitFor();assert.equal(await page.locator("#page-resources").getByRole("button",{name:"项目发现",exact:true}).count(),0);assert.equal(await page.getByRole("button",{name:"更多",exact:true}).count(),0);await page.getByRole("searchbox",{name:"搜索资源"}).fill("example");await page.getByRole("button",{name:"搜索",exact:true}).click();await page.locator(".library-item").waitFor();await page.getByRole("button",{name:"＋ 添加",exact:true}).click();await page.getByRole("heading",{name:"添加资源",exact:true}).waitFor();const modeTrigger=page.locator("#mode + .choice-trigger");await modeTrigger.click();assert.equal(await modeTrigger.getAttribute("aria-expanded"),"true");assert.equal(await page.locator("#choice-dialog").evaluate(d=>d.previousElementSibling.classList.contains("choice-trigger")&&getComputedStyle(d).position==="static"),true);assert.equal(await page.locator("#choice-options .choice-option").count(),4);await page.locator("#choice-options").getByRole("button",{name:"独立镜像计划"}).click();assert.equal(await page.locator("#mode").inputValue(),"mirror");await modeTrigger.click();await page.locator("#choice-cancel").click();assert.equal(await modeTrigger.getAttribute("aria-expanded"),"false");await page.locator("#resource-extra summary").click();assert.equal(await page.locator("#resource-extra").evaluate(d=>d.open),true);await page.locator("#resource-extra summary").click();await page.getByRole("button",{name:"‹ 返回上一页",exact:true}).click();await page.locator(".library-item").waitFor();assert.equal(await page.getByRole("searchbox",{name:"搜索资源"}).inputValue(),"example");await page.locator("#registry-refresh").click();await page.locator(".library-item").waitFor();assert.equal(await page.getByRole("searchbox",{name:"搜索资源"}).inputValue(),"example");await page.getByText("分类与标签",{exact:true}).click();
  assert.equal(await page.locator(".category-tile").count(),1);
  assert.equal(await page.locator(".library-subpage").isVisible(),false);
  const toolBounds=await page.locator(".library-primary-tools > button").evaluateAll(nodes=>nodes.map(n=>({x:n.getBoundingClientRect().x,y:n.getBoundingClientRect().y,w:n.getBoundingClientRect().width})));assert.equal(toolBounds.length,4);assert.ok(Math.abs(toolBounds[2].y-toolBounds[3].y)<2&&Math.abs(toolBounds[2].w-toolBounds[3].w)<2&&toolBounds[2].x<toolBounds[3].x);await page.getByRole("button",{name:"个人知识库",exact:true}).click();await page.getByRole("heading",{name:"个人知识库",exact:true}).waitFor();
  await page.getByText("测试知识笔记",{exact:true}).waitFor();await page.getByRole("button",{name:"打开笔记",exact:true}).click();await page.locator(".knowledge-panel > pre").filter({hasText:"Markdown 原文"}).waitFor();
  await page.getByText("版本历史 · 2 个版本",{exact:true}).click();await page.getByText(/v1 · 2026/).click();await page.getByText("历史内容",{exact:true}).waitFor();
  await page.getByRole("button",{name:"编辑笔记",exact:true}).click();await page.getByLabel("Markdown 内容",{exact:true}).fill("未保存");
  await page.getByRole("button",{name:"保存新版本",exact:true}).click();await page.locator("#action-cancel").click();
  assert.equal(await page.locator(".knowledge-panel [role=status]").textContent(),"");
  assert.equal(await page.getByLabel("Markdown 内容",{exact:true}).inputValue(),"未保存");
  await page.getByRole("button",{name:"‹ 返回知识库",exact:true}).click();await page.getByRole("heading",{name:"放弃修改",exact:true}).waitFor();await page.locator("#action-ok").click();
  await page.getByRole("button",{name:"AI 资料整理",exact:true}).click();await page.getByLabel("公开 GitHub 仓库",{exact:true}).waitFor();assert.equal(await page.getByRole("button",{name:"在线 AI 生成（需已启用）",exact:true}).isEnabled(),false);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"knowledge mobile layout overflow");
  await page.getByRole("button",{name:"‹ 返回资源库",exact:true}).click();await page.locator(".library-item").waitFor();

  await page.getByRole("button",{name:"项目索引",exact:true}).click();
  await page.getByRole("heading",{name:"项目分类与镜像索引",exact:true}).waitFor();
  await page.getByText("Catalog sample",{exact:true}).waitFor();
  await page.getByLabel("索引标签").selectOption("Swift");
  await page.getByText("符合筛选 1 / 1 项",{exact:true}).waitFor();
  await page.locator(".catalog-diff summary").click();await page.getByText("新目录",{exact:true}).waitFor();
  await page.getByText("目录更新历史",{exact:true}).click();await page.getByRole("button",{name:"读取历史",exact:true}).click();
  await page.getByRole("link",{name:/cccccccccccc/}).waitFor();
  await page.getByRole("button",{name:"确认刷新 GitHub 目录",exact:true}).click();
  await page.getByRole("heading",{name:"确认更新项目目录",exact:true}).waitFor();
  await page.getByRole("button",{name:"取消",exact:true}).click();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"catalog horizontal overflow "+width);
  await page.getByRole("button",{name:"‹ 返回资源库",exact:true}).click();await page.locator(".library-item").waitFor();
  assert.equal(await page.getByRole("searchbox",{name:"搜索资源"}).inputValue(),"example");

  assert.equal(await page.locator(".library-row input[type=checkbox]").isVisible(),false);
  assert.equal(await page.locator(".library-filter").isVisible(),false);
  await page.getByRole("button",{name:"筛选",exact:true}).click();assert.equal(await page.locator(".library-filter").isVisible(),true);
  await page.getByRole("button",{name:"应用筛选",exact:true}).click();await page.locator(".library-item").waitFor();
  await page.locator('button[data-page="manage"]').click();await page.getByText("资源工具",{exact:true}).click();assert.equal(await page.locator("#manage-resource-tools>button").count(),4);await page.getByRole("button",{name:/分类管理/}).click();await page.getByRole("heading",{name:"管理分类",exact:true}).waitFor();assert.equal(await page.locator('button[data-page="manage"]').getAttribute("aria-current"),"page");await page.getByRole("button",{name:"编辑",exact:true}).click();await page.getByRole("heading",{name:"编辑分类",exact:true}).waitFor();assert.equal(await page.locator(".icon-picker button").count(),3);await page.getByRole("button",{name:"删除分类并迁移资源",exact:true}).click();await page.getByRole("heading",{name:"删除分类",exact:true}).waitFor();await page.getByRole("button",{name:"‹ 返回上一级",exact:true}).click();await page.getByRole("heading",{name:"编辑分类",exact:true}).waitFor();await page.getByRole("button",{name:"‹ 返回上一级",exact:true}).click();await page.getByRole("button",{name:"‹ 返回管理",exact:true}).click();await page.getByRole("heading",{name:"备份与管理",exact:true}).waitFor();await page.getByRole("button",{name:/标签管理/}).click();await page.getByRole("heading",{name:"管理标签",exact:true}).waitFor();await page.getByRole("button",{name:"‹ 返回管理",exact:true}).click();await page.getByText("核验与恢复",{exact:true}).click();await page.locator("#manage-tools").waitFor();
  await page.getByRole("button",{name:/项目备份完整性/}).click();await page.getByText("自动提交 2 / 10 · 剩余 8",{exact:true}).waitFor();
  assert.equal(await page.getByRole("heading",{name:"项目备份完整性",exact:true}).count(),1);
  assert.equal(await page.locator(".budget-meter [data-used=true]").count(),2);
  assert.deepEqual(await page.locator(".budget-stats strong").allTextContents(),["1","1","0","3"]);
  if(process.env.UI_SCREENSHOTS)await page.screenshot({path:process.env.UI_SCREENSHOTS+"/budget-"+process.env.UI_ENGINE+"-"+width+".png",animations:"disabled"});
  await page.getByRole("button",{name:/example\/covered/}).click();await page.getByText("附件 1 / 3 已核验 · 33%",{exact:true}).waitFor();
  await page.getByText("未找到匹配 1 · 待核验 1",{exact:true}).waitFor();
  assert.equal(await page.getByLabel("续备 v10",{exact:true}).count(),0);
  await page.getByText("Git 引用待核验",{exact:true}).waitFor();
  assert.equal(await page.locator(".coverage-bar").count(),1,"unknown Git coverage has no progress bar");
  await page.getByRole("button",{name:"‹ 返回项目 / 停止扫描"}).click();
  await page.route("**/api/reference-coverage?*",route=>route.fulfill({json:{
   source:"example/covered",target:"mirror-example-covered",repositoryId:22,state:"different",
   branches:{total:8,matched:7,missing:1,changed:0,preserved:0},tags:{total:12,matched:9,missing:1,changed:2,preserved:3}
  }}));
  await page.getByRole("button",{name:/example\/covered/}).click();
  await page.getByText("分支 7 / 8 匹配",{exact:true}).waitFor();
  assert.deepEqual(await page.locator(".coverage-bar").evaluateAll(bars=>bars.map(b=>Array.from(b.children,c=>Number(c.style.flexGrow)))),[[7,1],[9,1,2],[1,1,1]]);
  assert.equal(await page.getByRole("button",{name:"独立恢复验证 ›"}).count(),1);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  if(process.env.UI_SCREENSHOTS){
   await page.locator(".coverage-comparison").evaluate(item=>window.scrollBy({top:item.getBoundingClientRect().top-64,behavior:"instant"}));
   await page.screenshot({path:process.env.UI_SCREENSHOTS+"/coverage-"+process.env.UI_ENGINE+"-"+width+".png",animations:"disabled"});
  }
  await page.getByRole("button",{name:"选择前8个明确未匹配版本",exact:true}).click();
  const versionFilters=page.getByRole("group",{name:"按附件状态筛选发行版"});
  await versionFilters.getByRole("button",{name:"待核验"}).click();
  assert.equal(await page.locator(".release-coverage:visible").count(),1);
  assert.match(await page.locator(".release-coverage:visible summary").textContent(),/^v10 /);
  await versionFilters.getByRole("button",{name:"未匹配"}).click();
  assert.equal(await page.getByLabel("续备 v7",{exact:true}).isChecked(),true);
  await versionFilters.getByRole("button",{name:"全部版本"}).click();
  assert.equal(await page.locator(".release-coverage:visible").count(),2);
  await page.getByRole("button",{name:"预检续备范围（1）",exact:true}).click();
  await page.getByRole("heading",{name:"续备范围预检",exact:true}).waitFor();await page.getByRole("button",{name:"确认提交此批续备",exact:true}).click();await page.getByRole("heading",{name:"确认续备",exact:true}).waitFor();await page.locator("#action-cancel").click();
  await page.getByRole("button",{name:"独立恢复验证 ›",exact:true}).click();await page.getByLabel("恢复运行编号",{exact:true}).fill("123");await page.getByRole("button",{name:"核对历史恢复运行",exact:true}).click();await page.getByText("指定历史恢复工作流已通过",{exact:true}).waitFor();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"recovery mobile overflow");
  const evidence=page.locator(".proof-result"),runField=page.getByLabel("恢复运行编号",{exact:true}),verify=page.getByRole("button",{name:"核对历史恢复运行",exact:true});
  assert.match(await evidence.locator("a").getAttribute("href"),/123\/attempts\/1$/);
  await runField.fill("456");
  assert.equal(await evidence.textContent(),"");
  let releaseRequest;
  const gate=new Promise(resolve=>{releaseRequest=resolve;});
  await page.route("**/api/recovery-evidence?*",async route=>{await gate;await route.continue();},{times:1});
  const pending=page.waitForRequest("**/api/recovery-evidence?*");
  await verify.click();await pending;
  await page.getByLabel("恢复类型",{exact:true}).selectOption("release");
  await page.getByLabel("实际归档 tag",{exact:true}).fill("repovault-archive-1-1-r7");
  const stale=page.waitForResponse("**/api/recovery-evidence?*");
  releaseRequest();await stale;
  await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
  assert.equal(await evidence.textContent(),"","previous Git proof cannot populate a release request");
  assert.equal(await verify.isEnabled(),true);
  await runField.fill("123");await verify.click();await evidence.getByText(/发行附件 · repovault-archive-1-1-r7/).waitFor();
  if(process.env.UI_SCREENSHOTS){
   await evidence.evaluate(item=>window.scrollBy({top:item.getBoundingClientRect().bottom-innerHeight+100,behavior:"instant"}));
   await page.screenshot({path:process.env.UI_SCREENSHOTS+"/proof-"+process.env.UI_ENGINE+"-"+width+".png",animations:"disabled"});
  }
  await page.getByLabel("实际归档 tag",{exact:true}).fill("repovault-archive-1-1-r8");
  assert.equal(await evidence.textContent(),"");
  await page.getByRole("button",{name:"独立恢复验证 ›",exact:true}).click();
  assert.equal(await page.locator(".recovery-proof").count(),0);
  await page.getByRole("button",{name:"‹ 返回上一页",exact:true}).click();await page.getByRole("heading",{name:"备份与管理",exact:true}).waitFor();
  if(!await page.locator("#manage-tools").isVisible())await page.getByText("核验与恢复",{exact:true}).click();
  await page.getByRole("button",{name:/导出资料/}).click();await page.getByRole("heading",{name:"导出资料",exact:true}).waitFor();await page.getByRole("button",{name:"‹ 返回上一页",exact:true}).click();await page.locator('button[data-page="resources"]').click();await page.locator(".library-item").waitFor();
  await page.getByRole("button",{name:"选择",exact:true}).click();await page.locator(".library-row input[type=checkbox]").check();
  await page.getByRole("button",{name:"更多操作",exact:true}).click();await page.getByRole("button",{name:"全部置顶",exact:true}).waitFor();await page.getByRole("button",{name:"导出 CSV",exact:true}).waitFor();await page.getByRole("button",{name:"‹ 返回资源库",exact:true}).click();
  await page.getByRole("button",{name:"批量编辑",exact:true}).click();await page.getByRole("heading",{name:"批量编辑",exact:true}).waitFor();
  await page.getByRole("button",{name:"‹ 返回资源库",exact:true}).click();
  await page.getByRole("button",{name:"取消选择",exact:true}).click();await page.locator(".library-item").waitFor();
  await page.locator(".library-item").click();await page.getByRole("heading",{name:"资源详情",exact:true}).waitFor();
  await page.getByRole("button",{name:"编辑资料 / 暂停管理",exact:true}).click();await page.getByRole("heading",{name:"编辑资源",exact:true}).waitFor();await page.getByRole("button",{name:"‹ 返回上一页",exact:true}).click();await page.getByRole("heading",{name:"资源详情",exact:true}).waitFor();await page.getByRole("button",{name:"识别仓库类型",exact:true}).click();await page.getByRole("heading",{name:"可见源码 / 工程文件",exact:true}).waitFor();
  await page.getByRole("button",{name:"‹ 返回资源库",exact:true}).click();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"horizontal overflow "+width);
  await page.locator('button[data-page="manage"]').click();await page.getByRole("heading",{name:"备份与管理",exact:true}).waitFor();
  assert.equal(await page.locator("#manage-runtime").getAttribute("open"),null);await page.locator("#manage-runtime > summary").click();await page.locator("#manage-runtime-status").getByText(/滚动24小时自动提交/).waitFor();await page.locator("#manage-runtime > summary").click();assert.equal(await page.locator("#manage-backup").getAttribute("open"),null);await page.locator("#manage-backup > summary").click();assert.equal(await page.locator("#manage-backup-menu > button").count(),4);await page.getByText("发行与同步",{exact:true}).click();assert.equal(await page.locator("#manage-primary > button").count(),2);assert.equal(await page.locator("#manage-primary").isVisible(),true);assert.equal(await page.getByRole("textbox",{name:"批量仓库地址"}).count(),0);assert.equal(await page.getByRole("heading",{name:"新建首次备份",exact:true}).count(),0);assert.equal(await page.getByText("example/paused",{exact:true}).isVisible(),false);
  await page.locator("#manage-backup-menu").getByRole("button",{name:/单项备份/}).click();await page.getByRole("heading",{name:"单项备份",exact:true}).waitFor();assert.equal(await page.locator("#page-manage").isVisible(),false);assert.equal(await page.locator('button[data-page="manage"]').getAttribute("aria-current"),"page");await page.getByRole("heading",{name:"新建首次备份",exact:true}).waitFor();const singleVisibility=page.getByLabel("目标仓库可见性",{exact:true});assert.equal(await singleVisibility.inputValue(),"private");await singleVisibility.selectOption("public");assert.equal(await singleVisibility.inputValue(),"public");assert.equal(await page.getByRole("textbox",{name:"批量仓库地址"}).count(),0);await page.getByRole("button",{name:"‹ 返回管理",exact:true}).click();await page.getByRole("heading",{name:"备份与管理",exact:true}).waitFor();assert.equal(await page.locator("#manage-backup-menu").isVisible(),true);await page.locator("#manage-backup-menu").getByRole("button",{name:/批量备份/}).click();await page.getByRole("heading",{name:"批量备份",exact:true}).waitFor();assert.equal(await page.locator("#page-manage").isVisible(),false);assert.equal(await page.locator('button[data-page="manage"]').getAttribute("aria-current"),"page");await page.getByRole("heading",{name:"批量串行备份",exact:true}).waitFor();await page.getByRole("textbox",{name:"批量仓库地址"}).waitFor();const batchVisibility=page.getByLabel("批量目标仓库可见性");assert.equal(await batchVisibility.inputValue(),"private");await batchVisibility.selectOption("public");assert.equal(await batchVisibility.inputValue(),"public");const consent=page.getByRole("checkbox",{name:"明确允许这些项目在后台串行执行"});assert.equal(await consent.isChecked(),false);assert.ok((await consent.boundingBox()).width<=24);await consent.check();assert.equal(await consent.isChecked(),true);await page.locator(".backup-form:visible .form-disclosure summary").click();const indexSwitch=page.getByRole("switch",{name:"成功后保存私有 Index 快照"});await indexSwitch.check();assert.equal(await indexSwitch.isChecked(),true);assert.ok((await indexSwitch.boundingBox()).height<=28);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await page.getByRole("button",{name:"‹ 返回管理",exact:true}).click();await page.getByRole("heading",{name:"备份与管理",exact:true}).waitFor();assert.equal(await page.locator("#manage-backup-menu").isVisible(),true);await page.locator("#manage-backup-menu").getByRole("button",{name:/任务控制/}).click();await page.getByRole("heading",{name:"任务控制",exact:true}).waitFor();assert.equal(await page.locator("#page-manage").isVisible(),false);assert.equal(await page.locator('button[data-page="manage"]').getAttribute("aria-current"),"page");await page.getByText("example/paused",{exact:true}).waitFor();
  await page.locator(".queue-advice").getByText(/已暂停。恢复后/).waitFor();
  assert.equal(await page.locator(".quota-dial strong").textContent(),"7");
  assert.equal(await page.locator(".quota-dial circle").last().getAttribute("stroke-dasharray"),"7 10");
  const batches=page.getByText("批次摘要 · 1",{exact:true});
  await batches.click();
  await page.getByText("完成 6 / 10 · 跳过 1 · 未结束 3",{exact:true}).waitFor();
  assert.deepEqual(await page.locator(".batch-bar span").evaluateAll(b=>b.map(n=>Number(n.style.flexGrow))),[6,1,3]);
  await batches.click();
  const queueFilters=page.getByRole("group",{name:"筛选任务"});
  const reviewFilter=queueFilters.getByRole("button",{name:"需留意 1"});
  await reviewFilter.click();
  await page.locator('.queue-filters button[aria-pressed="true"]').filter({hasText:"需留意 1"}).waitFor();
  assert.equal(await page.locator(".task-disclosure").count(),1);
  await page.getByRole("button",{name:"刷新状态",exact:true}).click();
  await page.waitForFunction(()=>!document.querySelector(".automation-overview-head button").disabled);
  assert.equal(await reviewFilter.getAttribute("aria-pressed"),"true");
  await queueFilters.getByRole("button",{name:"全部 2"}).click();
  await page.waitForFunction(()=>document.querySelectorAll(".task-disclosure").length===2);
  const taskSearch=page.getByRole("searchbox",{name:"搜索任务"});
  await taskSearch.fill("MIRROR-EXAMPLE-DONE");
  await taskSearch.press("Enter");
  await page.locator(".queue-results").filter({hasText:"本页 1 项"}).waitFor();
  await page.getByText("example/done",{exact:true}).waitFor();
  assert.equal(await page.locator(".task-disclosure").count(),1);
  await page.getByRole("button",{name:"刷新状态",exact:true}).click();
  await page.waitForFunction(()=>!document.querySelector(".automation-overview-head button").disabled);
  assert.equal(await taskSearch.inputValue(),"MIRROR-EXAMPLE-DONE");
  await taskSearch.fill("x".repeat(150));await taskSearch.press("Enter");
  await page.locator(".queue-results").filter({hasText:"没有匹配"}).waitFor();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await page.getByRole("search",{name:"查找队列任务"}).getByRole("button",{name:"清除"}).click();
  await page.waitForFunction(()=>document.querySelectorAll(".task-disclosure").length===2);
  assert.equal(await taskSearch.inputValue(),"");
  const runtimeHeading=page.locator(".automation-overview-head h3");
  assert.equal(await runtimeHeading.evaluate(h=>h.offsetHeight<=parseFloat(getComputedStyle(h).fontSize)*2),true,"runtime heading must fit one line");
  if(process.env.UI_SCREENSHOTS){
   await page.evaluate(()=>window.scrollTo(0,0));
   await page.screenshot({path:process.env.UI_SCREENSHOTS+"/queue-"+process.env.UI_ENGINE+"-"+width+".png",animations:"disabled"});
  }
  assert.equal(await page.getByRole("button",{name:"恢复队列",exact:true}).count(),0);await page.locator(".task-disclosure").filter({hasText:"example/paused"}).locator("summary").first().click();await page.getByRole("button",{name:"恢复队列",exact:true}).waitFor();
  const ledger=page.locator(".task-disclosure").filter({hasText:"example/paused"}).locator(".request-history");
  await ledger.locator("summary").click();
  await ledger.getByText("运行成功，清单待确认",{exact:true}).waitFor();
  await ledger.getByRole("button",{name:"查看更早记录"}).click();
  await ledger.getByText("运行 #41",{exact:true}).waitFor();
  assert.equal(await ledger.locator(".attempt").count(),2);
  assert.equal(await ledger.getByRole("button",{name:"复制编号"}).count(),2);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  if(process.env.UI_SCREENSHOTS){
   await ledger.evaluate(item=>{
    const target=innerHeight>=750?item.closest(".task-disclosure"):item;
    window.scrollBy({top:target.getBoundingClientRect().top-62,behavior:"instant"});
   });
   await page.screenshot({path:process.env.UI_SCREENSHOTS+"/attempts-"+process.env.UI_ENGINE+"-"+width+".png",animations:"disabled"});
  }
  await ledger.locator("summary").click();
  await page.locator(".task-disclosure").filter({hasText:"example/paused"}).getByText("自动化设置",{exact:true}).click();const bgSwitch=page.getByRole("switch",{name:"允许后台推进"});assert.equal(await bgSwitch.isChecked(),true);await bgSwitch.uncheck();assert.equal(await bgSwitch.isChecked(),false);
  await page.locator(".task-disclosure").filter({hasText:"example/paused"}).getByText("有未保存的设置，仅在当前任务页保留。",{exact:true}).waitFor();
  await page.getByRole("button",{name:"刷新状态",exact:true}).click();
  await page.waitForFunction(()=>!document.querySelector(".automation-overview-head button").disabled);
  await bgSwitch.waitFor();
  assert.equal(await bgSwitch.isChecked(),false,"a refresh must preserve a local draft");
  assert.equal(await page.getByRole("switch",{name:"发行优先"}).isEnabled(),true);assert.equal(await page.locator(".task-disclosure:visible .automation-settings-group .automation-switch:visible").count(),4);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.equal(await page.getByText("example/done",{exact:true}).isVisible(),false,"completed history must stay hidden in both engines");await page.getByText("已完成与跳过 · 1",{exact:true}).click();await page.getByText("example/done",{exact:true}).waitFor();await page.getByRole("button",{name:"‹ 返回管理",exact:true}).click();await page.getByRole("heading",{name:"备份与管理",exact:true}).waitFor();assert.equal(await page.locator("#manage-backup-menu").isVisible(),true);await page.locator("#manage-backup-menu").getByRole("button",{name:/站内通知/}).click();await page.getByRole("heading",{name:"站内通知",exact:true}).waitFor();assert.equal(await page.locator("#page-manage").isVisible(),false);assert.equal(await page.locator('button[data-page="manage"]').getAttribute("aria-current"),"page");await page.getByText("暂无通知",{exact:true}).waitFor();await page.getByRole("button",{name:"‹ 返回管理",exact:true}).click();assert.equal(await page.locator("#page-manage").isVisible(),true);await page.getByRole("heading",{name:"备份与管理",exact:true}).waitFor();
  await page.locator('button[data-page="settings"]').click();await page.locator("#settings-data-shortcut").waitFor();await page.locator("#settings-data-shortcut").click();await page.getByRole("heading",{name:"数据备份与恢复",exact:true}).waitFor();
  await page.locator("#backup-file").setInputFiles({name:"repovault-knowledge.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({payload:{format:"repovault-knowledge"}}))});
  await page.locator("#backup-preview").click();
  await page.locator("#backup-notice").filter({hasText:/私人知识文件/}).waitFor();
  assert.equal(await page.locator("#backup-restore").isDisabled(),true);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await page.locator("#backup-file").setInputFiles({name:"snapshot.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({sha256:"b".repeat(64),payload:{format:"repovault-backup",schemaVersion:2}}))});
  await page.locator("#backup-preview").click();
  const conflict=page.locator(".restore-conflicts").filter({hasText:"1 条资源、1 项配置"});
  await conflict.waitFor();
  assert.equal(await page.locator("#backup-restore").isEnabled(),true);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  if(process.env.UI_SCREENSHOTS){
   await conflict.evaluate(item=>window.scrollBy({top:item.closest(".recovery-summary").getBoundingClientRect().top-64,behavior:"instant"}));
   await page.screenshot({path:process.env.UI_SCREENSHOTS+"/conflicts-"+process.env.UI_ENGINE+"-"+width+".png",animations:"disabled"});
  }
  await page.locator("#backup-file").setInputFiles([]);
  assert.equal(await page.locator("#backup-restore").isDisabled(),true);
  assert.equal(await conflict.count(),0);
  await page.getByRole("button",{name:"‹ 返回设置",exact:true}).click();await page.locator("#settings-data-shortcut").waitFor();
  await page.locator("#account-open").click();
  await page.locator("#session-security summary").click();await page.locator("#revoke-key").fill("example-only-very-long-secret-1234567890");
  await page.locator("#revoke-all").click();await page.getByRole("dialog").waitFor();
  await page.locator("#action-cancel").click();assert.equal(await page.locator("#revoke-key").inputValue(),"");
  await page.locator("#maintenance-recovery").click();await page.getByText("业务快照预检 · 本次检查通过",{exact:true}).waitFor();
  await page.getByText("独立恢复与真实验收 · 未确认",{exact:true}).waitFor();
  assert.equal(await page.locator("#maintenance-download").isEnabled(),true);
  await page.locator("#settings-back").click();assert.equal(await page.locator("#maintenance-download").isEnabled(),false);
  await page.locator("#help-open").click();await page.locator("#help-search").waitFor();
  await page.locator("#settings-back").click();
  await page.locator("#appearance-open").click();
  await page.getByText("当前以浏览器网页运行",{exact:true}).waitFor();
  assert.equal(await page.locator("#app-install").isVisible(),false);
  await page.locator("#settings-back").click();await page.locator("#related-open").click();
  await page.locator("#app-version-check").click();
  await page.getByText("服务器 2.0.0-rc.1 · API r1 · 与当前网页一致",{exact:true}).waitFor();
  redirectSession=true;
  await page.evaluate(()=>window.dispatchEvent(new Event("online")));
  await page.getByText("访问验证未完成。请通过原网站登录，未自动重发任何请求。",{exact:true}).waitFor();
  assert.equal(await page.locator("#related-panel").isVisible(),true);
  redirectSession=false;assert.equal(redirectFollowed,0,"API must not follow access redirect");
  await page.locator("#connection-retry").click();
  await page.locator("#connection-banner").waitFor({state:"hidden"});
  await page.evaluate(()=>{Object.defineProperty(navigator,"onLine",{value:false,configurable:true});window.dispatchEvent(new Event("offline"));});
  await page.locator("#connection-banner").waitFor();
  const result=await page.evaluate(async()=>{try{await transport("/api/catalog/refresh",{method:"POST",body:"{}"});return "unexpected";}catch(e){return e.message;}});
  assert.equal(result,"当前离线，未发送请求");
  await page.evaluate(()=>{delete navigator.onLine;window.dispatchEvent(new Event("online"));});
  await page.locator("#connection-banner").waitFor({state:"hidden"});
  assert.equal(await page.locator("#related-panel").isVisible(),true);
  if(width<800){await page.setViewportSize({width:844,height:390});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"landscape horizontal overflow");}
  assert.deepEqual(errors,[]);await context.close();
  console.log("Browser smoke passed: "+width+"x"+height+" "+scheme);
 }
 assert.equal(writes,0,"browser smoke must not submit mutations");
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
