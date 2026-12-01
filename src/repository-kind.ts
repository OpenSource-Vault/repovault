import {Database,InputError} from "./resources";
import {publicGithub} from "./public-github";
type Entry={path:string;type:string};
const SOURCE=/\.(swift|m|mm|h|c|cpp|cc|cs|kt|kts|java|go|rs|py|rb|php|js|jsx|ts|tsx|vue|svelte|dart|lua|sh|ps1|scala|r|zig|sol|html|css|scss)$/i;
const PROJECT=/(^|\/)(package\.json|Cargo\.toml|go\.mod|Package\.swift|project\.pbxproj|build\.gradle(?:\.kts)?|pyproject\.toml|CMakeLists\.txt)$/i;
const DOC=/\.(md|markdown|rst|txt|adoc|pdf|png|jpe?g|gif|webp|svg|ico|avif)$/i;
const META=/(^|\/)(LICENSE(?:[.-][^/]*)?|COPYING|NOTICE|\.gitignore|\.gitattributes|\.nojekyll)$/i;
export function classifyRepository(entries:Entry[],complete:boolean,releaseAssets:boolean|null){
 if(!complete||!Array.isArray(entries)||entries.length>10000||entries.some(e=>!e||typeof e.path!=="string"||!["blob","tree","commit"].includes(e.type)))return {kind:"unknown",sourceFiles:0,fileCount:0,reason:"默认分支文件树读取不完整，不能判断源码是否公开"};
 const files=entries.filter(e=>e.type==="blob"),source=files.filter(e=>SOURCE.test(e.path)||PROJECT.test(e.path)),submodule=entries.some(e=>e.type==="commit");
 if(source.length)return {kind:"source_visible",sourceFiles:source.length,fileCount:files.length,reason:"发现源码或工程文件；不代表完整源码或具有开源许可证"};
 if(submodule||!files.length||files.some(e=>!DOC.test(e.path)&&!META.test(e.path)))return {kind:"unknown",sourceFiles:0,fileCount:files.length,reason:"存在子模块、空树或未识别文件，需人工核查"};
 if(releaseAssets===true)return {kind:"release_only",sourceFiles:0,fileCount:files.length,reason:"默认分支仅发现文档和媒体，公开发行版含附件；建议重点备份发行文件"};
 if(releaseAssets===false)return {kind:"documentation",sourceFiles:0,fileCount:files.length,reason:"默认分支仅发现文档和媒体，已检查的最新发行列表无附件"};
 return {kind:"unknown",sourceFiles:0,fileCount:files.length,reason:"未确认发行元数据，暂不区分文档与发行仓库"};
}
async function read(res:Response,max:number){
 if(!res.ok)throw Error("GitHub metadata unavailable");
 const reader=res.body?.getReader();if(!reader)throw Error("Missing body");
 let n=0,s="";const decoder=new TextDecoder("utf-8",{fatal:true});
 try{while(true){const x=await reader.read();if(x.done)break;n+=x.value.byteLength;if(n>max){await reader.cancel();throw Error("Read bound");}s+=decoder.decode(x.value,{stream:true});}return JSON.parse(s+decoder.decode());}finally{reader.releaseLock();}
}
export async function inspectRepository(db:Database,id:number,token?:string){
 if(!Number.isSafeInteger(id)||id<1)throw new InputError("无效资源");
 const rows=await db.prepare("SELECT upstream_url FROM resources WHERE id=?").bind(id).all<{upstream_url:string}>();
 if(!rows.success||rows.results.length!==1)throw new InputError("资源不存在");
 const url=rows.results[0].upstream_url,source=url.slice("https://github.com/".length);
 if(url!=="https://github.com/"+source||! /^[a-z0-9][a-z0-9-]{0,38}\/[a-z0-9_.-]{1,100}$/.test(source))throw new InputError("资源地址异常");
 try{
  const repo=await read(await publicGithub(source,"",token),65536);
  if(repo.private!==false||repo.full_name?.toLowerCase()!==source||typeof repo.default_branch!=="string"||!repo.default_branch||repo.default_branch.length>255)throw Error("Identity");
  const commit=await read(await publicGithub(source,"/commits/"+encodeURIComponent(repo.default_branch),token),1048576);
  if(!/^[0-9a-f]{40}$/.test(commit.sha||"")||! /^[0-9a-f]{40}$/.test(commit.commit?.tree?.sha||""))throw Error("Commit");
  const tree=await read(await publicGithub(source,"/git/trees/"+commit.commit.tree.sha+"?recursive=1",token),2097152);
  let latest:any=null,hasAssets:boolean|null=null;
  try{
   const rr=await read(await publicGithub(source,"/releases?per_page=1&page=1",token),524288);
   if(!Array.isArray(rr)||rr.length>1)throw Error("Release list");
   if(!rr.length)hasAssets=false;
   else{
    const r=rr[0];
    if(!Number.isSafeInteger(r.id)||r.id<1||r.draft!==false||typeof r.tag_name!=="string"||!Array.isArray(r.assets)||r.assets.length>=100)throw Error("Release");
    if(r.assets.length)hasAssets=true; // one observed release cannot prove absence across history
    latest={tag:r.tag_name.slice(0,200),assets:r.assets.length,prerelease:r.prerelease===true};
   }
  }catch{}
  return {...classifyRepository(tree.tree,tree.truncated===false,hasAssets),source,branch:repo.default_branch,sha:commit.sha,latest,checkedAt:new Date().toISOString()};
 }catch{return {...classifyRepository([],false,null),source,branch:"",sha:"",latest:null,checkedAt:new Date().toISOString()};}
}
