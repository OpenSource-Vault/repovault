import assert from "node:assert/strict";
import ui from "./ui-fixture.cjs";
import {createServer} from "node:http";
import {chromium,webkit} from "playwright";
const {HTML,JS,CSS}=ui;
const row={id:1,upstream_url:"https://github.com/example/project",mode:"star",category:"开发 / iOS",tags:"Swift, AI",notes:"测试备注",status:"registered",created_at:"2026-11-30 00:00:00",language:"Swift",stars:5,checked_at:"2026-11-30",description:"Example project",license:"MIT",topics:"ios",suggested_category:"iOS",pinned:0,backed_up:0};
const state={total:1,categories:[{name:"开发 / iOS",count:1,icon:"📱"}],tags:[{name:"Swift",count:1,color:"blue"},{name:"AI",count:1,color:"teal"}],icons:["📁","📱","🛠️"],colors:["gray","teal","blue"]};
let writes=0;
const server=createServer((req,res)=>{
 const url=new URL(req.url,"http://localhost");
 const response=(body,type="application/json")=>{res.writeHead(200,{"content-type":type});res.end(type==="application/json"?JSON.stringify(body):body);};
 if(req.method!=="GET"){writes++;res.writeHead(403);res.end("{}");return;}
 if(url.pathname==="/")return response(HTML,"text/html; charset=utf-8");
 if(url.pathname==="/app.js")return response(JS,"text/javascript; charset=utf-8");
 if(url.pathname==="/style.css")return response(CSS,"text/css; charset=utf-8");
 if(url.pathname==="/api/session")return response({duration_days:7,expires_at:1900000000});
 if(url.pathname==="/api/repositories")return response({repositories:[]});
 if(url.pathname==="/api/resources")return response({resources:[row],nextOffset:null});
 if(url.pathname==="/api/automation")return response({items:[],dispatches:0,limit:10,configured:true,scheduled:false,policies:[],events:[],indexConfigured:false,barkConfigured:false});
 if(url.pathname==="/api/library")return response(state);
 if(url.pathname==="/api/library/search"||url.pathname==="/api/resources/search")return response({resources:[row],nextOffset:null});
 if(url.pathname==="/api/jobs")return response({jobs:[]});
 if(url.pathname==="/api/archives")return response({jobs:[]});
 if(url.pathname.endsWith("/operations"))return response({operations:[]});
 if(url.pathname.endsWith("/metadata"))return response({metadata:row});
 if(url.pathname==="/sw.js")return response("","text/javascript");
 if(url.pathname.startsWith("/api/"))return response({});
 res.writeHead(404);res.end();
});
await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
const engine=process.env.UI_ENGINE==="webkit"?webkit:chromium;
const browser=await engine.launch({headless:true});
const base="http://127.0.0.1:"+server.address().port;
try{
 for(const [width,height,scheme] of [[390,844,"light"],[375,667,"dark"],[1024,768,"light"]]){
  const context=await browser.newContext({viewport:{width,height},colorScheme:scheme,serviceWorkers:"block"}),page=await context.newPage(),errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.goto(base);await page.getByText("已登记资源",{exact:true}).waitFor();
  await page.locator('button[data-page="resources"]').click();await page.locator(".library-item").waitFor();
  assert.equal(await page.locator(".category-tile").count(),1);
  assert.equal(await page.locator(".library-subpage").isVisible(),false);
  assert.equal(await page.locator(".library-row input[type=checkbox]").isVisible(),false);
  assert.equal(await page.locator(".library-filter").isVisible(),false);
  await page.getByRole("button",{name:"筛选",exact:true}).click();assert.equal(await page.locator(".library-filter").isVisible(),true);
  await page.getByRole("button",{name:"应用筛选",exact:true}).click();await page.locator(".library-item").waitFor();
  await page.getByRole("button",{name:"管理分类",exact:true}).click();await page.getByRole("heading",{name:"管理分类",exact:true}).waitFor();
  await page.getByRole("button",{name:"编辑",exact:true}).click();await page.getByRole("heading",{name:"编辑分类",exact:true}).waitFor();
  assert.equal(await page.locator(".icon-picker button").count(),3);
  await page.getByRole("button",{name:"删除分类并迁移资源",exact:true}).click();await page.getByRole("heading",{name:"删除分类",exact:true}).waitFor();
  await page.getByRole("button",{name:"‹ 返回资源库",exact:true}).click();
  await page.getByRole("button",{name:"管理标签",exact:true}).click();await page.getByRole("heading",{name:"管理标签",exact:true}).waitFor();
  await page.getByRole("button",{name:"‹ 返回资源库",exact:true}).click();
  await page.getByRole("button",{name:"选择",exact:true}).click();await page.locator(".library-row input[type=checkbox]").check();
  await page.getByRole("button",{name:"更多操作",exact:true}).click();await page.getByRole("button",{name:"全部置顶",exact:true}).waitFor();await page.getByRole("button",{name:"导出 CSV",exact:true}).waitFor();await page.getByRole("button",{name:"‹ 返回资源库",exact:true}).click();
  await page.getByRole("button",{name:"批量编辑",exact:true}).click();await page.getByRole("heading",{name:"批量编辑",exact:true}).waitFor();
  await page.getByRole("button",{name:"‹ 返回资源库",exact:true}).click();
  await page.getByRole("button",{name:"取消选择",exact:true}).click();await page.locator(".library-item").waitFor();
  await page.locator(".library-item").click();await page.getByRole("heading",{name:"资源详情",exact:true}).waitFor();
  await page.getByRole("button",{name:"‹ 返回资源库",exact:true}).click();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"horizontal overflow "+width);
  await page.locator('button[data-page="manage"]').click();await page.getByRole("heading",{name:"备份与管理",exact:true}).waitFor();
  await page.getByRole("button",{name:/自动化备份/}).click();await page.getByRole("heading",{name:"新建首次备份",exact:true}).waitFor();await page.getByText("尚无自动化任务。").waitFor();await page.getByRole("heading",{name:"站内通知",exact:true}).waitFor();
  await page.locator('button[data-page="settings"]').click();await page.locator("#settings-data-shortcut").waitFor();
  await page.locator("#help-open").click();await page.locator("#help-search").waitFor();
  assert.deepEqual(errors,[]);await context.close();
  console.log("Browser smoke passed: "+width+"x"+height+" "+scheme);
 }
 assert.equal(writes,0,"browser smoke must not submit mutations");
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
