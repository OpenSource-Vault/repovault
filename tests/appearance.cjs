const assert=require("node:assert/strict");
const {test}=require("node:test");
const fs=require("node:fs"),path=require("node:path");
const src=fs.readFileSync(path.join(__dirname,"../src/ui.ts"),"utf8");
const {HTML,JS,CSS}=new Function(src.replaceAll("export const ","const ")+"\nreturn {HTML,JS,CSS};")();
test("dashboard shortcuts and all four SVG navigation icons",()=>{
 const nav=HTML.split('<nav id="bottom-nav"')[1].split("</nav>")[0];
 assert.equal((nav.match(/<svg /g)||[]).length,4);
 for(const id of ["home-add","global-search","home-activity","home-pager","appearance","action-dialog"])assert.ok(HTML.includes('id="'+id+'"'));
 assert.ok(CSS.includes("data-theme=dark"));assert.ok(CSS.includes("data-theme=light"));
});
test("confirmation dialog cancels, blocks double prompts, and resolves explicit confirmation",async()=>{
 const segment=JS.slice(JS.indexOf("let actionResolve=null;"),JS.indexOf("function applyAppearance"));
 const handlers={},dialog={open:false,showModal(){this.open=true;},close(){this.open=false;handlers.close?.();},addEventListener(n,fn){handlers[n]=fn;}};
 const nodes={"action-dialog":dialog,"action-title":{},"action-message":{},"action-cancel":{focus(){}},"action-ok":{}};
 const {askAction,cancelAction}=new Function("$","window",segment+"\nreturn {askAction,cancelAction};")(id=>nodes[id],{});
 const a=askAction("Backup","test");assert.equal(dialog.open,true);assert.equal(await askAction("Duplicate","test"),false);
 nodes["action-cancel"].onclick();assert.equal(await a,false);assert.equal(dialog.open,false);
 const b=askAction("Backup","test");nodes["action-ok"].onclick();assert.equal(await b,true);
 const d=askAction("Backup","test");handlers.cancel({preventDefault(){}});assert.equal(await d,false);
 const e=askAction("Backup","test");cancelAction();assert.equal(await e,false);
});
test("appearance selection only changes a non-sensitive theme preference",()=>{
 const segment=JS.slice(JS.indexOf("function applyAppearance"),JS.indexOf('try{applyAppearance(localStorage'));
 const appearance={},document={documentElement:{dataset:{}}};
 const apply=new Function("$","document",segment+"\nreturn applyAppearance;")(()=>appearance,document);
 apply("dark");assert.equal(document.documentElement.dataset.theme,"dark");
 apply("light");assert.equal(document.documentElement.dataset.theme,"light");
 apply("system");assert.equal(document.documentElement.dataset.theme,undefined);
 apply("invalid");assert.equal(appearance.value,"system");
});

test("navigation merges saved and tasks while preserving separate screens",()=>{
 const nav=HTML.split('<nav id="bottom-nav"')[1].split("</nav>")[0];
 assert.ok(nav.includes('data-page="manage"'));assert.ok(!nav.includes('data-page="jobs"'));assert.ok(!nav.includes('data-page="mirrors"'));
 for(const id of ["manage-saved","manage-tasks","page-mirrors","page-jobs","choice-dialog","custom-color","custom-hex","palette-options"])assert.ok(HTML.includes('id="'+id+'"'));
});
test("whole compact row acts as one accessible button",()=>{
 const segment=JS.slice(JS.indexOf("function compactRow("),JS.indexOf("function resourceMatches("));
 const node=(tag,text,cls)=>({tag,text,cls,children:[],append(...xs){this.children.push(...xs);}});
 const create=new Function("el","iconNode",segment+"\nreturn compactRow;")(node,()=>node("svg"));
 let clicks=0;const card=create("project","details",()=>clicks++);assert.equal(card.tag,"button");assert.equal(card.type,"button");card.onclick();assert.equal(clicks,1);
 assert.ok(card.cls.includes("clickable-card"));
});
test("palette validates HEX and keeps dark/light preference independent",()=>{
 const segment=JS.slice(JS.indexOf("const palettes="),JS.indexOf("for(const [id,name,color] of palettes)"));
 const nodes={"custom-color":{},"custom-hex":{},"palette-options":{querySelectorAll(){return [];}}};
 const root={dataset:{theme:"dark"},style:{setProperty(k,v){this[k]=v;}}};
 const api=new Function("$","document","localStorage",segment+"\nreturn {applyPalette,validColor};")(id=>nodes[id],{documentElement:root},{setItem(){}});
 assert.equal(api.validColor("#ab1234"),true);assert.equal(api.validColor("url(https://evil.test)"),false);
 api.applyPalette("custom","#A2C9BB");assert.equal(root.dataset.theme,"dark");assert.equal(root.dataset.palette,"custom");assert.equal(root.style["--palette-seed"],"#a2c9bb");
 api.applyPalette("unknown","bad");assert.equal(root.dataset.palette,"mono");assert.equal(nodes["custom-hex"].value,"#a2c9bb");
});
