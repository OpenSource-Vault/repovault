// Run with no credentials. Optional second pass via a trusted local vault-sync
// checkout uses its offline restore commands without invoking gh or any API.
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {existsSync,lstatSync,mkdirSync,mkdtempSync,readdirSync,readFileSync,renameSync,rmSync,writeFileSync} from "node:fs";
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
 git(upstream,"switch","-c","stable");
 // Keep an independent commit reachable only through a non-default branch.
 const branchPayload=Buffer.from([9,7,5,3,1]);
 writeFileSync(join(upstream,"stable.bin"),branchPayload);
 git(upstream,"add","stable.bin");git(upstream,"commit","-m","stable-only");
 git(upstream,"switch","main");
 writeFileSync(join(upstream,"sample.bin"),Buffer.from([1,2,3]));
 git(upstream,"commit","-am","update");git(upstream,"tag","v2");
 // A release can be reachable only through its annotated tag after a
 // temporary branch has been removed. Normal main/stable checkouts miss it.
 git(upstream,"switch","--detach","v1");
 const retired=Buffer.from("tag-only release\n");
 writeFileSync(join(upstream,"retired.txt"),retired);
 git(upstream,"add","retired.txt");git(upstream,"commit","-m","retired");
 git(upstream,"tag","-a","retired-v1","-m","release without branch");
 const retiredCommit=git(upstream,"rev-parse","HEAD").toString().trim();
 git(upstream,"switch","main");
 assert.equal(git(upstream,"branch","--contains",retiredCommit).length,0);
 const head=git(upstream,"symbolic-ref","HEAD").toString().trim();
 const expected=refs(upstream);
 assert.equal(expected.size,5);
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
 assert.equal(git(restored,"symbolic-ref","HEAD").toString().trim(),head);
 // Read actual checked-out files after both the original and the mirror have
 // moved away. A shared object store could otherwise hide an incomplete copy.
 const checkout=join(scratch,"checkout");
 git(scratch,"clone","--no-local","--",restored,checkout);
 git(checkout,"config","--remove-section","remote.origin");
 assert.deepEqual(readFileSync(join(checkout,"sample.bin")),Buffer.from([1,2,3]));
 git(checkout,"checkout","--detach","v1");
 assert.deepEqual(readFileSync(join(checkout,"sample.bin")),payload);
 git(checkout,"checkout","--detach","retired-v1");
 assert.deepEqual(readFileSync(join(checkout,"retired.txt")),retired);
 assert.equal(git(checkout,"rev-parse","HEAD").toString().trim(),retiredCommit);
 // A portable bundle should restore into an empty repository. Incremental
 // bundles need a base commit and must fail that independent check.
 const bundle=join(scratch,"full.bundle"),incremental=join(scratch,"delta.bundle");
 git(restored,"bundle","create",bundle,"--all");
 git(restored,"bundle","create",incremental,"v1..main");
 const baseBundle=join(scratch,"base.bundle");
 git(restored,"bundle","create",baseBundle,"refs/tags/v1");
 const empty=join(scratch,"empty.git"),portable=join(scratch,"bundle-copy.git");
 git(scratch,"init","--bare",empty);
 git(empty,"bundle","verify",bundle);
 assert.throws(()=>git(empty,"bundle","verify",incremental),e=>Number.isInteger(e.status)&&e.status!==0);
 // Restore only the base tag, then fetch the incremental branch into the
 // isolated bare repository. Neither step can use an origin or alternates.
 git(empty,"fetch","--no-tags",baseBundle,"refs/tags/v1:refs/tags/v1");
 git(empty,"bundle","verify",incremental);
 git(empty,"fetch","--no-tags",incremental,"refs/heads/main:refs/heads/recovered");
 renameSync(incremental,join(scratch,"gone.delta"));
 renameSync(baseBundle,join(scratch,"gone.base"));
 assert.equal(git(empty,"remote").length,0);
 assert.equal(existsSync(join(empty,"objects","info","alternates")),false);
 git(empty,"fsck","--full","--strict");
 assert.equal(refs(empty).get("refs/heads/recovered"),expected.get("refs/heads/main"));
 assert.deepEqual(git(empty,"show","v1:sample.bin"),payload);
 assert.deepEqual(git(empty,"show","refs/heads/recovered:sample.bin"),Buffer.from([1,2,3]));
 const broken=join(scratch,"truncated.bundle");
 writeFileSync(broken,readFileSync(bundle).subarray(0,-36));
 assert.throws(()=>clone(broken,join(scratch,"broken.git")),e=>Number.isInteger(e.status)&&e.status!==0);
 clone(bundle,portable);
 git(portable,"config","--remove-section","remote.origin");
 renameSync(bundle,join(scratch,"detached.bundle"));
 git(portable,"fsck","--strict","--full");
 assert.deepEqual(refs(portable),snapshot);
 assert.deepEqual(git(portable,"show","stable:stable.bin"),branchPayload);
 assert.deepEqual(git(portable,"show","retired-v1:retired.txt"),retired);
 assert.equal(git(portable,"rev-parse","retired-v1^{commit}").toString().trim(),retiredCommit);
 assert.deepEqual(git(portable,"show","v1:sample.bin"),payload);
 assert.equal(git(portable,"symbolic-ref","HEAD").toString().trim(),head);
 git(restored,"repack","-ad");
 const packs=join(restored,"objects","pack");
 const pack=join(packs,readdirSync(packs).find(file=>file.endsWith(".pack")));
 const hidden=join(scratch,"missing.pack");
 renameSync(pack,hidden);
 try{
  assert.throws(()=>git(restored,"fsck","--full","--strict"),e=>Number.isInteger(e.status)&&e.status!==0);
 }finally{renameSync(hidden,pack);}
 git(restored,"fsck","--full","--strict");
 assert.deepEqual(git(restored,"show","v1:sample.bin"),payload);
 assert.equal(git(restored,"cat-file","-t","v1").toString().trim(),"tag");
 git(restored,"update-ref","-d","refs/tags/v2");
 git(restored,"update-ref","refs/heads/stable",expected.get("refs/heads/main"));
 assert.deepEqual(compareRefs(expected,refs(restored)),{added:1,changed:1,preserved:1});
 console.log("Offline Git: fsck, 2 branches, 4 tags, HEAD, branch-only and tag-only commits, full and base + incremental bundles, missing base and truncation rejected, detached checkout, missing pack, binary blob, missing and moved refs passed");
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
 function restoreFromSync(){
  python("-c","import sys; sys.path.insert(0,sys.argv[1]); import remote_archive; assert remote_archive.restore(sys.argv[2],sys.argv[3])==3",sync,incoming,output);
 }
 function restore(){
  const raw=read("manifest.json",assets.at(-1)),data=JSON.parse(raw);
  const checked=verify(data);
  assert.equal(checked.kind,"snapshot");assert.equal(checked.assets.length,3);
  const mapping=archivePresentation(data,tag,target).assets;
  assert.deepEqual(mapping.map(a=>a.storedName),names.slice(0,3));
  const bytes=checked.assets.map((a,i)=>read(mapping[i].storedName,assets.find(m=>m.id===a.archive_asset_id)));
  // Reconstruct using numeric IDs only. Display names never become paths.
  if(sync){
   restoreFromSync();
  }else{
   mkdirSync(output);
   writeFileSync(join(output,"manifest.json"),raw,{flag:"wx"});
   checked.assets.forEach((a,i)=>{
    const dest=join(output,"assets",String(a.release_id),String(a.asset_id));
    mkdirSync(dirname(dest),{recursive:true});writeFileSync(dest,bytes[i],{flag:"wx"});
   });
  }
 }
 // A second release can have the same display filename. It must map to
 // its own numeric path even when its bytes and remote asset ID differ.
 const again=Buffer.from([6,5,4,3,2,1,0]),otherTag="repovault-archive-18-1-r8";
 const second={version:1,source,releases:[{id:8,tag_name:"v2"}],files:[{...files[0],path:"assets/8/5",asset:{...files[0].asset,id:5},sha256:sha(again)}]};
 const otherDirectory=join(scratch,"release2");
 mkdirSync(otherDirectory);
 const secondMeta=[again,Buffer.from(JSON.stringify(second))].map((bytes,i)=>{
  const name=i?"manifest.json":"Build-1.ipa";
  writeFileSync(join(otherDirectory,name),bytes,{flag:"wx"});
  return {id:51+i,name,size:bytes.length,digest:"sha256:"+sha(bytes),state:"uploaded"};
 });
 const secondRow={...row,id:18,tag_name:otherTag};
 const otherFile=verify(second,secondMeta,secondRow).assets[0];
 assert.equal(otherFile.archive_asset_id,51);assert.equal(otherFile.release_id,8);
 assert.throws(()=>verify(second,assets,secondRow),/摘要/);
 for(const other of ["repovault-archive-17-2-r8","repovault-archive-17-2-r7-a1"])
  assert.throws(()=>verify(manifest,assets,{...row,tag_name:other}),/发行范围/);
 assert.throws(()=>verify(manifest,assets.map(a=>({...a,id:1}))),/重复/);
 assert.throws(()=>verify({...manifest,scope:{kind:"release_batch_index"}}),/索引/);
 assert.throws(()=>verify({...manifest,source:"other/project"}),/来源/);
 const scoped=structuredClone(manifest);
 scoped.scope={release_id:7,asset_id:null};
 scoped.files[0].asset.digest="sha256:"+files[0].sha256;
 assert.equal(verify(scoped).assets.length,3);
 for(const scope of [{release_id:8,asset_id:null},{release_id:7,asset_id:1},{release_id:"7",asset_id:null}])
  assert.throws(()=>verify({...scoped,scope}),/发行范围/);
 const singleTag={...row,tag_name:tag+"-a1"};
 const single={...scoped,files:[scoped.files[0]],scope:{release_id:7,asset_id:1}};
 assert.equal(verify(single,[assets[0],assets[3]],singleTag).assets[0].asset_id,1);
 assert.throws(()=>verify({...single,files:[]},[assets[3]],singleTag),/发行范围/);
 scoped.files[0].asset.digest="sha256:"+sha(again);
 assert.throws(()=>verify(scoped),/原始附件摘要/);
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
   writeFileSync(path,invalid);assert.throws(restore,/SHA-256/);
   if(sync&&i!==3)assert.throws(restoreFromSync,e=>e.status===1&&e.stderr.toString().includes("Missing or corrupt object"));
   assert.equal(existsSync(output),false);
  }
  writeFileSync(path,original);
 }
 // Substitute a valid object from a different release with identical name
 // and size. File existence and size alone must not suffice for a restore.
 // Verify by identity, independently of GitHub's response order. A
 // matching display name does not authorize a duplicate or moved remote ID.
 const reverse=[...assets].reverse();
 assert.deepEqual(verify(manifest,reverse),verify(manifest));
 const alias=structuredClone(reverse);
 alias[1].id=alias[2].id;
 assert.throws(()=>verify(manifest,alias));
 const firstPath=join(incoming,names[0]);
 assert.equal(again.length,payloads[0].length);
 writeFileSync(firstPath,readFileSync(join(otherDirectory,names[0])));
 assert.throws(restore,/SHA-256/);
 if(sync)assert.throws(restoreFromSync,e=>e.status===1&&e.stderr.toString().includes("Missing or corrupt object"));
 assert.equal(existsSync(output),false);
 writeFileSync(firstPath,payloads[0]);
 const missing=join(incoming,names[2]),aside=join(scratch,"aside");
 // Correctly formed zero-byte files still have a digest and an identity.
 writeFileSync(missing,Buffer.from([0]));
 assert.throws(restore,/SHA-256/);assert.equal(existsSync(output),false);
 writeFileSync(missing,Buffer.alloc(0));
 renameSync(missing,aside);assert.throws(restore,/ENOENT/);assert.equal(existsSync(output),false);renameSync(aside,missing);
 restore();
 assert.throws(restore,e=>sync?e.status===1&&e.stderr.toString().includes("FileExistsError"):e.code==="EEXIST");
 renameSync(incoming,join(scratch,"removed"));
 const recovered=JSON.parse(readFileSync(join(output,"manifest.json")));
 assert.deepEqual(recovered,manifest);
 for(const [i,f] of recovered.files.entries()){
  const bytes=readFileSync(join(output,f.path));
  assert.deepEqual(bytes,payloads[i]);assert.equal(sha(bytes),f.sha256);
 }
 const secondOut=join(scratch,"files2");
 if(sync){
  python("-c","import sys; sys.path.insert(0,sys.argv[1]); import remote_archive; assert remote_archive.restore(sys.argv[2],sys.argv[3])==1",sync,otherDirectory,secondOut);
 }else{
  const location=join(secondOut,"assets",String(otherFile.release_id),String(otherFile.asset_id));
  const bytes=readFileSync(join(otherDirectory,archivePresentation(second,otherTag,target).assets[0].storedName));
  assert.equal(bytes.length,otherFile.size);assert.equal(sha(bytes),otherFile.sha256);
  mkdirSync(dirname(location),{recursive:true});writeFileSync(location,bytes,{flag:"wx"});
 }
 renameSync(otherDirectory,join(scratch,"removed2"));
 assert.deepEqual(readFileSync(join(secondOut,"assets","8","5")),again);
 assert.deepEqual(readFileSync(join(output,"assets","7","1")),payloads[0]);
 console.log("Offline Release: 4 files, 2 releases with same filename, asset order, duplicate IDs, empty file, upstream digest and cross-release substitution checked, original and legacy names, SHA-256, scope, tamper, truncation, missing and overwrite checks passed");
}

try{
 const out=join(scratch,"compiled");
 execFileSync(process.execPath,[require.resolve("typescript/bin/tsc"),"--project","tsconfig.json","--noEmit","false","--module","commonjs","--moduleResolution","node","--outDir",out],{env,timeout:60000});
 gitDrill(require(join(out,"monitor.js")).compareRefs);
 releaseDrill(require(join(out,"inventory.js")));
 if(sync)console.log("Local vault-sync compatibility: restore.py and remote_archive.restore passed");
}finally{rmSync(scratch,{recursive:true,force:true});}
