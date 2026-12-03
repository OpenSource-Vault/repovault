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
function fixture(){
 const item={release_id:456,asset_id:789,size:10,sha256:sha,archive_tag:partTag,url:web+partTag};
 const batch={version:1,source,releases:[{id:456,tag_name:'v1'}],files:[],scope:{kind:'release_batch_index',selected_ids:[456],selected_asset:null},batch_results:[{release_id:456,state:'complete',parts:[{asset_id:null,bytes:10,state:'published',url:web+partTag,evidence:[item]}]}]};
 const snapshot={version:1,source,releases:[{id:456,tag_name:'v1'}],files:[{path:'assets/456/789',size:10,sha256:sha,asset:{id:789,size:10,name:'app.ipa'}}]};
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
 const env={GITHUB_READ_TOKEN:'x'.repeat(30),DB:{prepare(){return {bind(){return {async all(){return {success:true,results:controls.unrecorded?[]:[{archive_url:web+batchTag}]}}}}}}}};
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
