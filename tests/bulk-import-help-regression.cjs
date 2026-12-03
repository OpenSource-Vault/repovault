const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");
const vm = require("node:vm");
const cache = new Map();
function load(name) {
  if (cache.has(name)) return cache.get(name).exports;
  const source = fs.readFileSync(path.join(__dirname, "../src", name + ".ts"), "utf8");
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const mod = { exports: {} }; cache.set(name, mod);
  vm.runInThisContext("(function(require,module,exports){" + js + "\n})")(p => p.startsWith(".") ? load(path.posix.normalize(path.posix.join(path.posix.dirname(name),p))) : require(p), mod, mod.exports);
  return mod.exports;
}
const {bulkRegister,parseImportLine} = load("management");
function db(existing=[]) {
  let writes=0;
  return { get writes(){return writes}, prepare(){return {bind(){return {
    async all(){return {success:true,results:existing.map(url=>({url}))}},
    async run(){writes++;return {success:true,meta:{changes:1}}}
  }}}}};
}
const row="https://github.com/A/One;分类=工具;标签=AI|CLI;方式=star;备注=测试";
test("batch: fenced CRLF, prefixes, full-width separators, root normalization", async()=>{
  const d=db();
  const text="\uFEFF"+String.fromCharCode(96).repeat(3)+"text\r\n1. https://github.com/A/One/releases/tag/v1；分类＝工具；标签＝AI｜CLI；方式＝star；备注＝测试\r\n"+String.fromCharCode(96).repeat(3);
  const r=await bulkRegister(d,{text,preview:true});
  assert.equal(r.accepted,true); assert.equal(r.items[0].url,"https://github.com/a/one");
  assert.equal(r.items[0].tags,"AI, CLI"); assert.equal(d.writes,0);
});
test("batch: flattened structured rows separate without swallowing last record",async()=>{
  const r=await bulkRegister(db(),{text:row+"https://github.com/B/Two/tree/main;分类=other;备注=待核实",preview:true});
  assert.equal(r.accepted,true);assert.equal(r.items.length,2);assert.equal(r.items[0].notes,"测试");assert.equal(r.items[1].url,"https://github.com/b/two");assert.ok(r.warnings.length);
});
test("batch: non-GitHub URL and framing skipped, source row diagnostics preserved",async()=>{
  const r=await bulkRegister(db(),{text:"以下是整理结果：\nhttps://t.me/example\n"+row,preview:true});
  assert.equal(r.accepted,true);assert.equal(r.items.length,1);assert.equal(r.warnings.length,2);
  const bad=await bulkRegister(db(),{text:"\nhttps://t.me/example\nhttps://github.com/a/b;unknown=x",preview:true});
  assert.equal(bad.accepted,false);assert.equal(bad.invalid[0].index,3);
});
test("batch: duplicate canonical rows and existing data do not overwrite",async()=>{
  const d=db(["https://github.com/a/one"]);
  const r=await bulkRegister(d,{text:row+"\n"+row.replace("/A/One","/a/one.git"),preview:true});
  assert.equal(r.accepted,true);assert.equal(r.items.length,1);assert.equal(r.add,0);assert.equal(r.duplicates,2);assert.equal(d.writes,0);
});
test("batch: conflicting fields and invalid mode block writes",async()=>{
  const d=db();
  for(const text of [row+"\n"+row.replace("工具","其他"),row.replace("方式=star","方式=bad")]){
    assert.equal((await bulkRegister(d,{text})).accepted,false);
  }
  assert.equal(d.writes,0);
});
test("batch: Markdown link and several bare URLs",async()=>{
  assert.equal(parseImportLine("[项目](https://github.com/A/One/blob/main/README.md)",{}).url,"https://github.com/a/one");
  const r=await bulkRegister(db(),{text:"https://github.com/a/one https://github.com/b/two",preview:true});
  assert.equal(r.accepted,true);assert.equal(r.items.length,2);
});
test("batch: reject non-repo routes and lookalike hosts",async()=>{
  assert.throws(()=>parseImportLine("https://github.com/topics/ios",{}));
  assert.throws(()=>parseImportLine("https://github.com.evil.example/a/b",{}));
  assert.throws(()=>parseImportLine("https://github.com/a/b/ bad",{}));
});
test("batch: no importable URLs and limit are safe",async()=>{
  const d=db();
  assert.equal((await bulkRegister(d,{text:"https://t.me/example"})).accepted,false);
  await assert.rejects(bulkRegister(d,{text:row+"\n"+row,limit:1}));
  assert.equal(d.writes,0);
});
test("help: browser JS parses and exact multiline prompt is preserved",()=>{
  const {JS}=load("ui");
  new vm.Script(JS);
  const prompt=JSON.parse(JS.match(/const aiImportPrompt=(.*?);\n/)[1]);
  assert.ok(prompt.includes("\n\n输出格式：\n"));
  assert.ok(prompt.includes("所有结果放在同一个纯文本代码块中。"));
  assert.ok(prompt.endsWith("代码块之外不要输出任何内容。"));
  const groups=JSON.parse(JS.match(/const helpGroups=(.*?);\n/)[1]);
  assert.equal(groups.reduce((n,g)=>n+g.items.length,0),43);
  assert.ok(groups[0].items.some(i=>i[0]==="workflow"));
});
