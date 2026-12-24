// Run with no credentials. Optional second pass via a trusted local vault-sync
// checkout uses its offline restore commands without invoking gh or any API.
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {existsSync,lstatSync,mkdirSync,mkdtempSync,readFileSync,renameSync,rmSync,writeFileSync} from "node:fs";
import {createRequire} from "node:module";
import {tmpdir} from "node:os";
import {dirname,join,resolve} from "node:path";

const require=createRequire(import.meta.url);
const scratch=mkdtempSync(join(tmpdir(),"repovault-artifacts-"));
const env={PATH:process.env.PATH,SYSTEMROOT:process.env.SYSTEMROOT,HOME:scratch,USERPROFILE:scratch,TMPDIR:scratch,TMP:scratch,TEMP:scratch,
 GIT_CONFIG_NOSYSTEM:"1",GIT_CONFIG_GLOBAL:join(scratch,"empty"),GIT_TERMINAL_PROMPT:"0",GIT_ALLOW_PROTOCOL:"file",
 GIT_AUTHOR_NAME:"Offline",GIT_COMMITTER_NAME:"Offline",GIT_AUTHOR_EMAIL:"test@example.invalid",GIT_COMMITTER_EMAIL:"test@example.invalid"};
const run=(bin,args)=>execFileSync(bin,args,{env,cwd:scratch,timeout:30000,stdio:["ignore","pipe","pipe"]});
const git=(repo,...args)=>run("git",["-C",repo,...args]);
const sha=bytes=>createHash("sha256").update(bytes).digest("hex");
const sync=process.argv[2]?resolve(process.argv[2],"scripts"):null;
const python=(...args)=>run(process.platform==="win32"?"python":"python3",["-I","-B",...args]);

function gitDrill(compareRefs){
 const upstream=join(scratch,"upstream"),mirror=join(scratch,"mirror.git"),restored=join(scratch,"offline.git");
 const refs=repo=>new Map(git(repo,"for-each-ref","--format=%(refname) %(objectname)","refs/heads","refs/tags")
  .toString().trim().split(/\r?\n/).map(line=>line.split(" ")));
 const clone=(source,dest)=>git(scratch,"clone","--mirror","--no-local","--",source,dest);
 git(scratch,"init","-b","main",upstream);
 const payload=Buffer.from([0,0xff,0,13,10,1]);
 writeFileSync(join(upstream,"sample.bin"),payload);
 git(upstream,"add","sample.bin");git(upstream,"commit","-m","binary");
 git(upstream,"tag","-a","v1","-m","annotated");
 git(upstream,"branch","stable");
 writeFileSync(join(upstream,"sample.bin"),Buffer.from([1,2,3]));
 git(upstream,"commit","-am","update");git(upstream,"tag","v2");
 const expected=refs(upstream);
 assert.equal(expected.size,4);
 clone(upstream,mirror);
 git(mirror,"config","--remove-section","remote.origin");
 git(mirror,"tag","repovault-archive-1-1");
 // A retained archive tag is extra, never a match for a missing upstream ref.
 const snapshot=refs(mirror);
 assert.deepEqual(compareRefs(expected,snapshot),{added:0,changed:0,preserved:1});
 renameSync(upstream,join(scratch,"disconnected"));
 git(mirror,"fsck","--full","--strict");
 if(sync)python(join(sync,"restore.py"),mirror,restored);
 else clone(mirror,restored);
 git(restored,"config","--remove-section","remote.origin");
 renameSync(mirror,join(scratch,"disconnected.git"));
 assert.equal(git(restored,"remote").length,0);
 assert.equal(existsSync(join(restored,"objects","info","alternates")),false);
 git(restored,"fsck","--full","--strict");
 assert.deepEqual(refs(restored),snapshot);
 assert.deepEqual(git(restored,"show","v1:sample.bin"),payload);
 assert.equal(git(restored,"cat-file","-t","v1").toString().trim(),"tag");
 git(restored,"update-ref","-d","refs/tags/v2");
 git(restored,"update-ref","refs/heads/stable",expected.get("refs/heads/main"));
 assert.deepEqual(compareRefs(expected,refs(restored)),{added:1,changed:1,preserved:1});
 console.log("Offline Git: fsck, 2 branches, 3 tags, binary blob, missing and moved refs passed");
}

function releaseDrill({verifyManifest,archivePresentation}){
 const source="example/offline",target="mirror-example-offline",tag="repovault-archive-17-2-r7";
 const row={id:17,tag_name:tag,draft:false},incoming=join(scratch,"release"),output=join(scratch,"files");
 mkdirSync(incoming);
 const payloads=[Buffer.from([0,1,2,0xff,0,13,10]),Buffer.from("离线附件\n","utf8"),Buffer.alloc(0)];
 const files=payloads.map((bytes,i)=>({
  path:"assets/7/"+(i+1),asset:{id:i+1,name:["Build-1.ipa","说明.txt","empty.dat"][i],size:bytes.length},
  size:bytes.length,sha256:sha(bytes),...(i===0?{archive_name:"Build-1.ipa"}:{})
 }));
 const manifest={version:1,source,releases:[{id:7,tag_name:"v1"}],files};
 const names=["Build-1.ipa","asset-7-2.bin","asset-7-3.bin","manifest.json"];
 const assets=[...payloads,Buffer.from(JSON.stringify(manifest))].map((bytes,i)=>{
  writeFileSync(join(incoming,names[i]),bytes,{flag:"wx"});
  return {id:i+41,name:names[i],size:bytes.length,digest:"sha256:"+sha(bytes),state:"uploaded"};
 });
 const verify=(data,meta=assets,release=row)=>verifyManifest(source,target,release,meta,data);
 function read(name,meta){
  const path=join(incoming,name);
  if(!lstatSync(path).isFile())throw Error("expected regular file");
  const bytes=readFileSync(path);
  if(bytes.length!==meta.size||"sha256:"+sha(bytes)!==meta.digest)throw Error("size or SHA-256 mismatch");
  return bytes;
 }
 function restore(){
  const raw=read("manifest.json",assets.at(-1)),data=JSON.parse(raw);
  const checked=verify(data);
  assert.equal(checked.kind,"snapshot");assert.equal(checked.assets.length,3);
  const mapping=archivePresentation(data,tag,target).assets;
  const bytes=checked.assets.map((a,i)=>read(mapping[i].storedName,assets.find(m=>m.id===a.archive_asset_id)));
  // Reconstruct using numeric IDs only. Display names never become paths.
  if(sync){
   python("-c","import sys; sys.path.insert(0,sys.argv[1]); import remote_archive; assert remote_archive.restore(sys.argv[2],sys.argv[3])==3",sync,incoming,output);
  }else{
   mkdirSync(output);
   writeFileSync(join(output,"manifest.json"),raw,{flag:"wx"});
   checked.assets.forEach((a,i)=>{
    const dest=join(output,"assets",String(a.release_id),String(a.asset_id));
    mkdirSync(dirname(dest),{recursive:true});writeFileSync(dest,bytes[i],{flag:"wx"});
   });
  }
 }
 for(const other of ["repovault-archive-17-2-r8","repovault-archive-17-2-r7-a1"])
  assert.throws(()=>verify(manifest,assets,{...row,tag_name:other}),/发行范围/);
 assert.throws(()=>verify(manifest,assets.map(a=>({...a,id:1}))),/重复/);
 assert.throws(()=>verify({...manifest,scope:{kind:"release_batch_index"}}),/索引/);
 assert.throws(()=>verify({...manifest,source:"other/project"}),/来源/);
 const badDigest=structuredClone(manifest);badDigest.files[0].sha256=[files[0].sha256];
 assert.throws(()=>verify(badDigest),/摘要/);
 for(const name of ["../escape","NUL.bin","C:\\test","manifest.json"]){
  const bad=structuredClone(manifest);bad.files[0].archive_name=bad.files[0].asset.name=name;
  assert.throws(()=>verify(bad),/文件名/);
 }
 for(const i of [0,1,3]){
  const path=join(incoming,names[i]),original=readFileSync(path),corrupt=Buffer.from(original);
  corrupt[0]^=1;
  for(const invalid of [corrupt,original.subarray(1)]){
   writeFileSync(path,invalid);assert.throws(restore,/SHA-256/);assert.equal(existsSync(output),false);
  }
  writeFileSync(path,original);
 }
 const missing=join(incoming,names[2]),aside=join(scratch,"aside");
 renameSync(missing,aside);assert.throws(restore,/ENOENT/);assert.equal(existsSync(output),false);renameSync(aside,missing);
 restore();
 assert.throws(restore); // cannot overwrite an existing destination
 renameSync(incoming,join(scratch,"removed"));
 const recovered=JSON.parse(readFileSync(join(output,"manifest.json")));
 assert.deepEqual(recovered,manifest);
 for(const [i,f] of recovered.files.entries()){
  const bytes=readFileSync(join(output,f.path));
  assert.deepEqual(bytes,payloads[i]);assert.equal(sha(bytes),f.sha256);
 }
 console.log("Offline Release: 3 files, original and legacy names, SHA-256, scope, tamper, truncation, missing and overwrite checks passed");
}

try{
 const out=join(scratch,"compiled");
 execFileSync(process.execPath,[require.resolve("typescript/bin/tsc"),"--project","tsconfig.json","--noEmit","false","--module","commonjs","--moduleResolution","node","--outDir",out],{env,timeout:60000});
 gitDrill(require(join(out,"monitor.js")).compareRefs);
 releaseDrill(require(join(out,"inventory.js")));
 if(sync)console.log("Local vault-sync compatibility: restore.py and remote_archive.restore passed");
}finally{rmSync(scratch,{recursive:true,force:true});}
