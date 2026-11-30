const assert=require("node:assert/strict");
const {test}=require("node:test");
const fs=require("node:fs"),path=require("node:path");
const src=fs.readFileSync(path.join(__dirname,"../src/ui.ts"),"utf8");
const {HTML,JS}=new Function(src.replaceAll("export const ","const ")+"\nreturn {HTML,JS};")();
test("help navigation has unique mounted elements",()=>{
 for(const id of ["help-open","help-panel","help-title","help-search","help-content","help-notice","bulk-help"]){assert.equal(HTML.split('id="'+id+'"').length,2);}
 assert.ok(JS.includes('view!=="help"'));
 assert.ok(JS.includes('if(settingsView==="help"){helpBack();return;}'));
});
test("FAQ catalog has unique questions, complete topics and searchable import instructions",()=>{
 const prompt=JS.slice(JS.indexOf("const aiImportPrompt="),JS.indexOf("function clearBulkPreview"));
 const segment=JS.slice(JS.indexOf("const helpGroups="),JS.indexOf("function openHelp("));
 const {helpGroups,findHelp,helpFormat}=new Function(prompt+segment+"\nreturn {helpGroups,findHelp,helpFormat};")();
 assert.equal(helpGroups.length,7);
 const ids=helpGroups.flatMap(g=>g.items.map(i=>i[0]));
 assert.equal(ids.length,new Set(ids).size);assert.ok(ids.length>=30);
 for(const query of ["批量导入","发行","登录","LFS","Fork","恢复"])assert.ok(findHelp(query).length>0,query);
 assert.ok(findHelp("不存在的奇怪查询999").length===0);
 assert.ok(findHelp("提示词").some(x=>x.item[0]==="ai"));
 assert.ok(helpFormat.includes(";标签=标签1|标签2;方式=star;"));
});
