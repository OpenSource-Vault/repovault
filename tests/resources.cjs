const {test}=require('node:test');
const assert=require('node:assert/strict');
const {DatabaseSync}=require('node:sqlite');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const out=fs.mkdtempSync(path.join(os.tmpdir(),'registry-'));
execFileSync(process.execPath,[require.resolve('typescript/bin/tsc'),'--target','ES2022','--module','commonjs','--lib','ES2022,WebWorker','--strict','--outDir',out,'src/resources.ts'],{cwd:path.resolve(__dirname,'..')});
const {normalize,register,listResources,readInput}=require(path.join(out,'resources.js'));
process.on('exit',()=>fs.rmSync(out,{recursive:true,force:true}));
const input={url:'https://github.com/Example/Project.git',mode:'mirror',notes:"x'); DROP TABLE resources; --"};
function db(){ const sql=new DatabaseSync(':memory:');sql.exec(fs.readFileSync(path.join(__dirname,'../migrations/0002_resources.sql'),'utf8')); return {prepare(q){return {bind(...v){return {async run(){return {success:true,meta:{changes:Number(sql.prepare(q).run(...v).changes)}}},async all(){return {success:true,results:sql.prepare(q).all(...v)}}}}}}}; }
test('canonical URL',()=>assert.equal(normalize(input).url,'https://github.com/example/project'));
test('reject external and malformed URL',()=>{for(const url of ['https://evil.example/a/b','https://github.com@evil.example/a/b','https://github.com/a/..','https://github.com/a/b/issues'])assert.throws(()=>normalize({...input,url}));});
test('reject invalid mode',()=>assert.throws(()=>normalize({...input,mode:'delete'})));
test('SQL insert, duplicate and bound notes',async()=>{let d=db();assert.equal(await register(d,input),true);assert.equal(await register(d,{...input,url:'https://github.com/example/project'}),false);let a=await listResources(d,0);assert.equal(a.resources.length,1);assert.equal(a.resources[0].notes,input.notes);assert.equal(a.resources[0].status,'registered');});
test('pagination',async()=>{let d=db();for(let i=0;i<101;i++)await register(d,{...input,url:'https://github.com/a/repo'+i});let a=await listResources(d,0);assert.equal(a.resources.length,100);assert.equal(a.nextOffset,100);assert.equal((await listResources(d,100)).resources.length,1);});
test('JSON size and syntax',async()=>{let req=body=>new Request('https://example.test',{method:'POST',headers:{'Content-Type':'application/json'},body});assert.deepEqual(await readInput(req('{"x":1}')),{x:1});await assert.rejects(readInput(req('x'.repeat(16385))));await assert.rejects(readInput(req('{')));});
