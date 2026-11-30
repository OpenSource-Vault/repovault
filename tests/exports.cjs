const {test}=require('node:test');
const assert=require('node:assert/strict');
const {DatabaseSync}=require('node:sqlite');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const out=fs.mkdtempSync(path.join(os.tmpdir(),'registry-export-'));
execFileSync(process.execPath,[require.resolve('typescript/bin/tsc'),'--target','ES2022','--module','commonjs','--lib','ES2022,WebWorker','--strict','--outDir',out,'src/resources.ts'],{cwd:path.resolve(__dirname,'..')});
const {register,updateResource,exportResources,listResources}=require(path.join(out,'resources.js'));
process.on('exit',()=>fs.rmSync(out,{recursive:true,force:true}));
function db(){const d=new DatabaseSync(':memory:');d.exec(fs.readFileSync(path.join(__dirname,'../migrations/0002_resources.sql'),'utf8'));return {prepare(q){return {bind(...v){return {async run(){return {success:true,meta:{changes:Number(d.prepare(q).run(...v).changes)}}},async all(){return {success:true,results:d.prepare(q).all(...v)}}}}}}};}
const input={url:'https://github.com/Test/Project',mode:'mirror',category:'iOS',tags:'one,two',notes:'test'};
test('edit and pause without changing source',async()=>{const d=db();await register(d,input);assert.equal(await updateResource(d,1,{...input,url:'https://github.com/other/project',status:'paused',notes:'new'}),true);const x=(await listResources(d,0)).resources[0];assert.equal(x.upstream_url,'https://github.com/test/project');assert.equal(x.status,'paused');assert.equal(x.notes,'new');assert.equal(await updateResource(d,2,{...input,status:'registered'}),false);});
test('reject bad ID and status',async()=>{const d=db();await assert.rejects(updateResource(d,0,{...input,status:'paused'}));await assert.rejects(updateResource(d,1,{...input,status:'deleted'}));});
test('JSON export',async()=>{const d=db();await register(d,input);const out=await exportResources(d,'json');assert.equal(JSON.parse(out.body).resources[0].mode,'mirror');});
test('CSV formula and quote escaping',async()=>{const d=db();await register(d,{...input,notes:'=1+1,"test"'});const out=await exportResources(d,'csv');assert.ok(out.body.includes('"\'=1+1,""test"""'));});
test('Markdown text escape and no raw HTML',async()=>{const d=db();await register(d,{...input,notes:'<script>\n# test'});const out=await exportResources(d,'md');assert.ok(out.body.includes('\\<script\\> \\# test'));});
test('export limit rejects rather than truncating',async()=>{const d=db();for(let i=0;i<1001;i++)await register(d,{...input,url:'https://github.com/test/repo'+i});await assert.rejects(exportResources(d,'json'),/Export limit/);await assert.rejects(exportResources(d,'html'),/Invalid export format/);});
