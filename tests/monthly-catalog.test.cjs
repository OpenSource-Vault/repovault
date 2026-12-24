const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const ts=require('typescript');
const {DatabaseSync}=require('node:sqlite');
function load(path,deps={}){
 const code=ts.transpileModule(fs.readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 const m={exports:{}};new Function('require','module','exports',code)(name=>{if(!(name in deps))throw Error('Unexpected import '+name);return deps[name];},m,m.exports);return m.exports;
}
const resources=load('src/resources.ts');
const targetFor=async s=>'mirror-'+s.replace('/','-');
const catalog=load('src/monthly-catalog.ts',{'./resources':resources,'./jobs':{targetFor}});
test('monthly window and protected content are idempotent and preserve manual sections',()=>{
 assert.equal(catalog.monthWindow(new Date('2027-01-01T00:00:00Z')),true);
 assert.equal(catalog.monthWindow(new Date('2027-01-07T00:04:59Z')),true);
 assert.equal(catalog.monthWindow(new Date('2027-01-08T00:00:00Z')),false);
 assert.equal(catalog.monthWindow(new Date('2027-01-01T00:05:00Z')),false);
 const old='intro\n'+catalog.START+'\n<!-- repovault:month:2026-12 -->\nold\n'+catalog.END+'\nfooter';
 assert.equal(catalog.managedCatalog(old,'2026-12'),null);
 assert.equal(catalog.managedCatalog(old,'2026-11'),null);
 const next=catalog.managedCatalog(old,'2027-01','<!-- repovault:month:2027-01 -->\nnew');
 assert.equal(next,'intro\n'+catalog.START+'\n<!-- repovault:month:2027-01 -->\nnew\n'+catalog.END+'\nfooter');
 assert.throws(()=>catalog.managedCatalog('manual only','2027-01'),/保护标记/);
 assert.throws(()=>catalog.managedCatalog(old+catalog.START,'2027-01'),/保护标记/);
});
test('read-only SQL selects genuine successful publish records and excludes notes',async()=>{
 const s=new DatabaseSync(':memory:');
 s.exec("CREATE TABLE resources(id INTEGER PRIMARY KEY,upstream_url TEXT,mode TEXT,category TEXT,tags TEXT,status TEXT,notes TEXT); CREATE TABLE mirror_jobs(id TEXT,resource_id INTEGER,source TEXT,target TEXT,publish INTEGER,state TEXT,conclusion TEXT,updated_at TEXT); CREATE TABLE archive_jobs(id TEXT,resource_id INTEGER,source TEXT,target TEXT,publish INTEGER,state TEXT,conclusion TEXT,updated_at TEXT,archive_url TEXT);");
 s.exec("INSERT INTO resources VALUES (1,'https://github.com/owner/a','mirror','工具','iOS','registered','PRIVATE NOTE'),(2,'https://github.com/owner/b','star','工具','标签','registered','PRIVATE NOTE'); INSERT INTO mirror_jobs VALUES ('1',1,'owner/a','mirror-owner-a',1,'completed','success','2026-12-01'),('2',1,'owner/a','wrong-target',1,'completed','failure','2026-12-02'),('3',2,'owner/b','mirror-owner-b',0,'completed','success','2026-12-02'); INSERT INTO archive_jobs VALUES ('4',1,'owner/a','mirror-owner-a',1,'completed','success','2026-12-01','https://github.com/OpenSource-Vault/mirror-owner-a/releases/tag/repovault-archive-12-1');");
 const db={prepare(sql){return {bind(){return {async all(){return {success:true,results:s.prepare(sql).all()}}}}}}};
 const rows=await catalog.catalogRows(db);
 assert.equal(rows[0].mirror_target,'mirror-owner-a');
 assert.equal(rows[1].mirror_target,null);
 assert.equal('notes' in rows[0],false);
 const desc=catalog.descriptions(JSON.stringify({'https://github.com/owner/a':{name:'A',category:'工具',description:'真实说明 | <script>'}}));
 const md=await catalog.renderCatalog(rows,desc,'2027-01');
 assert.match(md,/已镜像项目/);assert.match(md,/仅收藏项目/);assert.match(md,/打开镜像/);
 assert.match(md,/最近归档/);assert.match(md,/用途待核实/);
 assert.match(md,/&lt;script&gt;/);assert.doesNotMatch(md,/PRIVATE NOTE|wrong-target|mirror-owner-b/);
 assert.equal((md.match(/\[打开镜像\]/g)||[]).length,1);
 s.close();
});
test('remote catalog write reconciles exact content, skips same month and refuses unmarked files',async()=>{
 const original=global.fetch;
 const sync=load('src/index-sync.ts',{'./resources':resources,'./inventory':{},'./backup':{},'./monthly-catalog':catalog});
 let remote='manual\n'+catalog.START+'\n<!-- repovault:month:2026-12 -->\n'+catalog.END+'\nfooter',writes=0;
 const file=(path,raw)=>new Response(JSON.stringify({type:'file',path,encoding:'base64',content:Buffer.from(raw).toString('base64'),sha:'a'.repeat(40),size:Buffer.byteLength(raw)}));
 global.fetch=async(url,opts)=>{
  const path=new URL(url).pathname;
  if(path.endsWith('/opensource-index'))return new Response(JSON.stringify({id:1476913773,full_name:'OpenSource-Vault/opensource-index',private:true,visibility:'private',fork:false,archived:false,disabled:false,default_branch:'main'}));
  if(path.endsWith('catalog-descriptions.json'))return file('progress/catalog-descriptions.json','{}');
  if(path.endsWith('progress/README.md')){
   if(opts.method==='PUT'){writes++;const b=JSON.parse(opts.body);assert.equal(b.sha,'a'.repeat(40));assert.equal(b.branch,'main');remote=Buffer.from(b.content,'base64').toString('utf8');return new Response('{}');}
   return file('progress/README.md',remote);
  }
  throw Error('unexpected URL '+url);
 };
 try{
  const env={MONTHLY_CATALOG_ENABLED:'true',GITHUB_INDEX_TOKEN:'a'.repeat(30),DB:{prepare(){return {bind(){return {async all(){return {success:true,results:[]}}}}}}}};
  const date=new Date('2027-01-01T00:00:00Z');
  assert.equal((await sync.monthlyCatalog(env,date)).state,'saved');
  assert.equal((await sync.monthlyCatalog(env,date)).state,'current');
  assert.equal(writes,1);assert.match(remote,/manual/);assert.match(remote,/footer/);
  remote='unmanaged';await assert.rejects(sync.monthlyCatalog(env,date),/保护标记/);
  assert.equal(writes,1);
 }finally{global.fetch=original;}
});

test("missing, malformed and duplicate month markers cannot overwrite curated text",()=>{
 for(const marker of ["","<!-- repovault:month:2026-00 -->","<!-- repovault:month:2026-2 -->","<!-- repovault:month:2026-12 --> <!-- repovault:month:bad -->"]){
  const raw=catalog.START+marker+"manual text"+catalog.END;
  for(const manual of [false,true])assert.throws(()=>catalog.managedCatalog(raw,"2027-01","new",manual),/月份标记/);
 }
});
