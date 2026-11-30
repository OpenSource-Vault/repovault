const assert=require("node:assert/strict");
const {test}=require("node:test");
const fs=require("node:fs"),path=require("node:path");
const src=fs.readFileSync(path.join(__dirname,"../src/ui.ts"),"utf8");
const {HTML,JS,CSS}=new Function(src.replaceAll("export const ","const ")+"\nreturn {HTML,JS,CSS};")();
test("dashboard shortcuts and all five SVG navigation icons",()=>{
 const nav=HTML.split('<nav id="bottom-nav"')[1].split("</nav>")[0];
 assert.equal((nav.match(/<svg /g)||[]).length,5);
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
