const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const ts=require('typescript');
const crypto=require('node:crypto');
function load(path,deps={}){
 const code=ts.transpileModule(fs.readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 const m={exports:{}};new Function('require','module','exports',code)(name=>{if(!(name in deps))throw Error('Unexpected import '+name);return deps[name];},m,m.exports);return m.exports;
}
const source='owner/repo',target='mirror-owner-repo',web='https://github.com/OpenSource-Vault/'+target+'/releases/tag/';
const batchTag='repovault-archive-123-1',partTag=batchTag+'-r456';
const sha='a'.repeat(64);
function fixture(change=()=>{}){
 const item={release_id:456,asset_id:789,size:10,sha256:sha,archive_tag:partTag,url:web+partTag};
 const batch={version:1,source,releases:[{id:456,tag_name:'v1'}],files:[],scope:{kind:'release_batch_index',selected_ids:[456],selected_asset:null},batch_results:[{release_id:456,state:'complete',parts:[{asset_id:null,bytes:10,state:'published',url:web+partTag,evidence:[item]}]}]};
 const snapshot={version:1,source,releases:[{id:456,tag_name:'v1'}],files:[{path:'assets/456/789',size:10,sha256:sha,asset:{id:789,size:10,name:'app.ipa'}}]};
 change({batch,snapshot,item});
 const bytes=[JSON.stringify(batch),JSON.stringify(snapshot)];
 const meta=(i)=>({id:i+100,name:'manifest.json',size:Buffer.byteLength(bytes[i]),state:'uploaded',digest:'sha256:'+crypto.createHash('sha256').update(bytes[i]).digest('hex')});
 const remote={id:12,name:'asset-456-789.bin',size:10,state:'uploaded',digest:'sha256:'+sha};
 const controls={missing:false,network:false,invalid:false,missingManifest:false,unrecorded:false};
 const fetch=async(url)=>{
  const u=new URL(url),p=u.pathname;
  if(p.endsWith('/'+target))return Response.json({id:123,full_name:'OpenSource-Vault/'+target,private:true,fork:false,archived:false,disabled:false,description:'RepoVault source: '+source});
  if(p.endsWith('/tags/'+batchTag))return Response.json({id:1,tag_name:batchTag,draft:false});
  if(p.endsWith('/tags/'+partTag))return controls.network?new Response('',{status:403}):Response.json({id:2,tag_name:partTag,draft:false});
  if(p.endsWith('/releases/1/assets'))return Response.json([meta(0)]);
  if(p.endsWith('/releases/2/assets'))return Response.json([...(controls.missingManifest?[]:[meta(1)]),...(controls.missing?[]:[{...remote,digest:controls.invalid?'sha256:'+'b'.repeat(64):remote.digest}])]);
  if(p.endsWith('/releases/assets/100'))return new Response(bytes[0]);
  if(p.endsWith('/releases/assets/101'))return new Response(bytes[1]);
  throw Error('Unexpected fetch '+url);
 };
 const api=load('src/inventory.ts',{'./resources':{},'./backup':{},'./targets':{inspectTarget:async()=>({state:'ready',source,target})},'./archives':{},'./monitor':{refs(){throw Error('Audit must not read Git refs');},compareRefs(){throw Error('Audit must not compare Git refs');}}});
 const env={GITHUB_READ_TOKEN:'x'.repeat(30),DB:{prepare(){return {bind(){return {async all(){return {success:true,results:controls.unrecorded?[]:[{archive_url:web+batchTag,release_id:controls.release??456,run_id:controls.run??123}]}}}}}}}};
 return {api,env,controls,fetch};
}
test('audit verifies recorded batch and actual linked snapshot metadata',async()=>{
 const old=global.fetch,f=fixture();global.fetch=f.fetch;
 try{
  const r=await f.api.auditArchive(f.env,1,source,target,'latest');
  assert.equal(r.state,'verified');
 }finally{global.fetch=old;}
});
test('audit distinguishes confirmed missing file from permission or digest uncertainty',async()=>{
 const old=global.fetch,f=fixture();global.fetch=f.fetch;
 const audit=()=>f.api.auditArchive(f.env,1,source,target,'latest');
 try{
  f.controls.missing=true;assert.equal((await audit()).state,'missing');
  f.controls.missing=false;f.controls.missingManifest=true;assert.equal((await audit()).state,'missing');
  f.controls.missingManifest=false;f.controls.invalid=true;assert.equal((await audit()).state,'review');
  f.controls.invalid=false;f.controls.network=true;assert.equal((await audit()).state,'review');
  f.controls.network=false;f.controls.unrecorded=true;assert.equal((await audit()).state,'not-recorded');
 }finally{global.fetch=old;}
});

test('wrong run or selected release is never classified as missing and cannot trigger repair',async t=>{
 const saved=global.fetch;t.after(()=>global.fetch=saved);
 for(const mismatch of [{run:124},{release:457}]){
  const f=fixture();global.fetch=f.fetch;
  Object.assign(f.controls,mismatch,{missing:true});
  assert.equal((await f.api.auditArchive(f.env,1,source,target,'latest')).state,'review');
 }
});
test('a moved tag, changed asset identity or inconsistent manifest requires review',async t=>{
 const saved=global.fetch;t.after(()=>global.fetch=saved);
 for(const change of [
  ({item})=>item.archive_release_id=3,
  ({item})=>item.archive_asset_id=13,
  ({batch})=>batch.batch_results[0].parts=[],
  ({snapshot})=>snapshot.files[0].sha256='b'.repeat(64),
  ({item})=>item.sha256=[sha]
 ]){
  const f=fixture(change);global.fetch=f.fetch;
  const audit=()=>f.api.auditArchive(f.env,1,source,target,'latest');
  assert.equal((await audit()).state,'review');
 }
 const f=fixture(({item})=>Object.assign(item,{archive_release_id:2,archive_asset_id:12}));
 global.fetch=f.fetch;
 assert.equal((await f.api.auditArchive(f.env,1,source,target,'latest')).state,'verified');
});

test("a missing object does not authorize a retry if the snapshot evidence conflicts",async t=>{
 const saved=global.fetch;t.after(()=>global.fetch=saved);
 for(const change of [
  ({snapshot})=>snapshot.scope={release_id:457,asset_id:null},
  ({snapshot})=>snapshot.releases.push({id:457,tag_name:"v2"}),
  ({snapshot})=>snapshot.files[0].asset.digest="sha256:"+"b".repeat(64),
  ({snapshot})=>snapshot.files.push(snapshot.files[0])
 ]){
  const f=fixture(change);f.controls.missing=true;global.fetch=f.fetch;
  assert.equal((await f.api.auditArchive(f.env,1,source,target,"latest")).state,"review");
 }
});

test("a missing first part cannot mask an unreadable second snapshot",async t=>{
 const old=global.fetch;t.after(()=>{global.fetch=old;});
 const tag=partTag+"-a790";
 const f=fixture(({batch,item})=>{
  batch.batch_results[0].parts.push({asset_id:790,bytes:10,state:"published",url:web+tag,
   evidence:[{...item,asset_id:790,archive_tag:tag,url:web+tag}]});
 });
 let checked=0;
 global.fetch=async url=>{
  if(new URL(url).pathname.endsWith("/tags/"+tag)){checked++;return new Response("",{status:403});}
  return f.fetch(url);
 };
 for(const key of ["missing","missingManifest"]){
  f.controls[key]=true;
  assert.equal((await f.api.auditArchive(f.env,1,source,target,"latest")).state,"review");
  f.controls[key]=false;
 }
 assert.equal(checked,2);
});
