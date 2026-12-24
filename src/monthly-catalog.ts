import {Database,InputError,normalize} from "./resources";
import {targetFor} from "./jobs";
type Row={upstream_url:string;mode:string;category:string;tags:string;status:string;mirror_target:string|null;archive_target:string|null;archive_url:string|null;archive_updated_at?:string|null};
type Description={name?:string;category?:string;description?:string};
export const START="<!-- repovault:catalog:start -->",END="<!-- repovault:catalog:end -->";
export function monthWindow(date:Date){
 return date.getUTCDate()<=7&&date.getUTCHours()===0&&date.getUTCMinutes()<5;
}
function plain(s:string){return s.replace(/[\x00-\x1f\x7f]/g," ").replace(/[&<>]/g,x=>x==="&"?"&amp;":x==="<"?"&lt;":"&gt;").replace(/[\\|`*_\[\]#!()]/g,x=>"\\"+x).trim();}
function label(s:string){return s.replace(/[\x00-\x1f\x7f]/g," ").replace(/[^\p{L}\p{N} /·与及-]/gu,"").trim().slice(0,80)||"其他";}
export function descriptions(raw:string):Record<string,Description>{
 const x=JSON.parse(raw);
 if(!x||typeof x!=="object"||Array.isArray(x)||Object.keys(x).length>1000)throw new InputError("索引说明文件格式异常");
 const out:Record<string,Description>=Object.create(null);
 for(const [url,v] of Object.entries(x)){
  const key=normalize({url,mode:"star"}).url;
  if(key!==url||!v||typeof v!=="object"||Array.isArray(v))throw new InputError("索引说明项目格式异常");
  const d=v as Record<string,unknown>;
  if(Object.keys(d).some(k=>!["name","category","description"].includes(k))||Object.values(d).some(v=>typeof v!=="string"||v.length>500))throw new InputError("索引说明字段无效");
  out[key]=d as Description;
 }
 return out;
}
export async function catalogRows(db:Database){
 const res=await db.prepare("SELECT r.upstream_url,r.mode,r.category,r.tags,r.status,(SELECT m.target FROM mirror_jobs m WHERE m.resource_id=r.id AND m.source=substr(r.upstream_url,20) AND m.publish=1 AND m.state='completed' AND m.conclusion='success' ORDER BY m.updated_at DESC,m.id DESC LIMIT 1) mirror_target,(SELECT a.target FROM archive_jobs a WHERE a.resource_id=r.id AND a.source=substr(r.upstream_url,20) AND a.publish=1 AND a.state='completed' AND a.conclusion='success' AND a.archive_url IS NOT NULL ORDER BY a.updated_at DESC,a.id DESC LIMIT 1) archive_target,(SELECT a.archive_url FROM archive_jobs a WHERE a.resource_id=r.id AND a.source=substr(r.upstream_url,20) AND a.publish=1 AND a.state='completed' AND a.conclusion='success' AND a.archive_url IS NOT NULL ORDER BY a.updated_at DESC,a.id DESC LIMIT 1) archive_url,(SELECT a.updated_at FROM archive_jobs a WHERE a.resource_id=r.id AND a.source=substr(r.upstream_url,20) AND a.publish=1 AND a.state='completed' AND a.conclusion='success' AND a.archive_url IS NOT NULL ORDER BY a.updated_at DESC,a.id DESC LIMIT 1) archive_updated_at FROM resources r ORDER BY r.upstream_url LIMIT 1001").bind().all<Row>();
 if(!res.success||res.results.length>1000)throw new InputError("资源索引读取不完整或超过1000项，保留旧目录");
 return res.results;
}
export async function renderCatalog(rows:Row[],desc:Record<string,Description>,month:string){
 if(!/^\d{4}-\d{2}$/.test(month))throw new InputError("无效月份");
 const groups=new Map<string,Map<string,string[]>>();let mirrors=0;
 const seen=new Set<string>();
 for(const r of rows){
  const url=normalize({url:r.upstream_url,mode:"star"}).url;
  if(url!==r.upstream_url||seen.has(url))throw new InputError("索引资源地址异常");
  seen.add(url);
  const source=url.slice("https://github.com/".length),expected=await targetFor(source),d=desc[url]||{};
  const backed=r.mirror_target===expected,mirror="https://github.com/OpenSource-Vault/"+expected;
  if(backed)mirrors++;
  const section=backed?"已镜像项目":r.mode==="star"?"仅收藏项目":"其他登记项目";
  const category=label(d.category||r.category);
  const group=groups.get(section)||new Map<string,string[]>();groups.set(section,group);
  const list=group.get(category)||[];group.set(category,list);
  const archive=r.archive_target===expected&&r.archive_url?.startsWith(mirror+"/releases/tag/")&&/^repovault-archive-[0-9]+-[0-9]+$/.test(r.archive_url.slice((mirror+"/releases/tag/").length))?r.archive_url:null;
  const releases=backed?"[镜像 Releases]("+mirror+"/releases)"+(archive?" · [最近归档]("+archive+")":""):"[上游 Releases]("+url+"/releases)";
  const name=plain(d.name||source.split("/")[1]);
  const summary=(d.description?plain(d.description):"用途待核实")+(r.tags.trim()?"；标签："+plain(r.tags):"")+(archive&&validDate(r.archive_updated_at)?"；最近归档记录："+plain(r.archive_updated_at!):"");
  list.push("| **"+name+"** | [原仓库]("+url+") | "+(backed?"[打开镜像]("+mirror+")":"—")+" | "+releases+" | "+summary+(r.status==="paused"?"（已暂停）":"")+" |");
 }
 const order=["已镜像项目","仅收藏项目","其他登记项目"],out=["<!-- repovault:month:"+month+" -->","更新月份："+month+" · 已有成功代码镜像记录 "+mirrors+" 项 · 全部登记 "+rows.length+" 项","","## 目录",""];
 for(const section of order){const g=groups.get(section);if(!g)continue;out.push("- ["+section+"](#"+section+")");for(const category of [...g.keys()].sort((a,b)=>a.localeCompare(b,"zh-CN")))out.push("  - ["+plain(category)+"](#"+await categoryAnchor(section,category)+")");}
 out.push("- [维护说明](#维护说明)","");
 for(const section of order){
  const g=groups.get(section);if(!g)continue;
  out.push("## "+section,"");
  for(const [category,items] of [...g.entries()].sort(([a],[b])=>a.localeCompare(b,"zh-CN"))){
   out.push("<a name=\""+await categoryAnchor(section,category)+"\"></a>","### "+category,"","| 名称 | 原始仓库 | 镜像仓库 | 安装包 / 发行版 | 功能说明 |","| --- | --- | --- | --- | --- |",...items,"");
  }
 }
 if(!rows.length)out.push("当前暂无登记项目。","");
 out.push("镜像及归档入口来自已记录的成功任务，不代表当前远端完整性或全部历史版本已核验。项目用途来自人工维护的说明文件，未知项目不自动编造描述。","");
 return out.join("\n");
}
export function managedCatalog(raw:string,month:string,body?:string,allowSameMonth=false){
 if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month))throw new InputError("无效月份");
 const a=raw.indexOf(START),b=raw.indexOf(END);
 if(a<0||b<=a||raw.indexOf(START,a+START.length)>=0||raw.indexOf(END,b+END.length)>=0)throw new InputError("索引保护标记缺失或重复，拒绝覆盖");
 const inner=raw.slice(a+START.length,b),old=inner.match(/<!-- repovault:month:(\d{4}-\d{2}) -->/g);
 if((inner.match(/repovault:month:/g)||[]).length!==1||!old||old.length!==1||!/^<!-- repovault:month:[0-9]{4}-(0[1-9]|1[0-2]) -->$/.test(old[0]))
  throw new InputError("索引月份标记缺失、重复或无效，拒绝覆盖");
 if(old){const prior=old[0].slice(-11,-4);if(prior>month||(!allowSameMonth&&prior===month))return null;}
 return body===undefined?raw:raw.slice(0,a+START.length)+"\n"+body+"\n"+raw.slice(b);
}

async function categoryAnchor(section:string,category:string){
 const hash=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(section+"\0"+category));
 return "catalog-"+Array.from(new Uint8Array(hash).slice(0,12),x=>x.toString(16).padStart(2,"0")).join("");
}
function validDate(v:unknown):v is string{return typeof v==="string"&&/^\d{4}-\d{2}-\d{2}(?:[ T]\d{2}:\d{2}:\d{2}(?:\.\d+)?Z?)?$/.test(v)&&Number.isFinite(Date.parse(v));}
function clean(v:string,max=500){return v.replace(/[\x00-\x1f\x7f]/g," ").trim().slice(0,max);}
export async function catalogEntries(rows:Row[],desc:Record<string,Description>){
 const seen=new Set<string>();
 const out=[];
 for(const r of rows){
  const url=normalize({url:r.upstream_url,mode:"star"}).url;
  if(url!==r.upstream_url||seen.has(url))throw new InputError("索引资源地址异常");
  seen.add(url);
  const source=url.slice(19),expected=await targetFor(source),d=desc[url]||{};
  const mirror=r.mirror_target===expected?"https://github.com/OpenSource-Vault/"+expected:null;
  const prefix=mirror?mirror+"/releases/tag/":"";
  const archive=mirror&&r.archive_target===expected&&r.archive_url?.startsWith(prefix)&&/^repovault-archive-[0-9]+-[0-9]+$/.test(r.archive_url.slice(prefix.length))?r.archive_url:null;
  out.push({url,name:clean(d.name||source.split("/")[1],100),category:clean(d.category||r.category,60)||"其他",tags:[...new Set(r.tags.split(/[,，|｜;]/).map(v=>clean(v,60)).filter(Boolean))].sort(),description:clean(d.description||"用途待核实"),mode:r.mode,status:r.status,coverage:archive?"mirror-and-archive-recorded":mirror?"mirror-recorded":r.mode==="star"&&!r.mirror_target&&!r.archive_target?"collected-only":"unverified",mirror,releases:(mirror||url)+"/releases",archive,lastArchiveRecord:archive&&validDate(r.archive_updated_at)?r.archive_updated_at:null});
 }
 return out.sort((a,b)=>a.category.localeCompare(b.category,"zh-CN")||a.url.localeCompare(b.url));
}
export type CatalogEntry=Awaited<ReturnType<typeof catalogEntries>>[number];
export async function exportCatalog(entries:CatalogEntry[],format:string){
 const cols=["name","url","category","tags","description","mode","status","coverage","mirror","releases","archive","lastArchiveRecord"] as const;
 const warning="历史任务记录不代表远端实时存在、全部发行版本或附件字节已核验；不含私人备注字段。";
 if(format==="json")return {body:JSON.stringify({schemaVersion:1,warning,rows:entries},null,2),type:"application/json",extension:"json"};
 if(format==="csv"){
  const cell=(v:unknown)=>{let s=Array.isArray(v)?v.join(" | "):String(v??"");if(/^\s*[=+\-@]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';};
  return {body:[cols.join(","),...entries.map(r=>cols.map(k=>cell(r[k])).join(","))].join("\r\n")+"\r\n",type:"text/csv;charset=utf-8",extension:"csv"};
 }
 if(format!=="md")throw new InputError("不支持的目录格式");
 const groups=new Map<string,CatalogEntry[]>();
 for(const r of entries){const group=groups.get(r.category)||[];group.push(r);groups.set(r.category,group);}
 const lines=["# 项目分类与镜像索引","",warning,"","## 分类目录",""];
 for(const [name,items] of groups)lines.push("- ["+plain(name)+"](#"+await categoryAnchor("export",name)+")（"+items.length+"）");
 for(const [name,items] of groups){
  lines.push("","<a name=\""+await categoryAnchor("export",name)+"\"></a>","## "+plain(name),"","| 项目 | 标签 | 镜像 | 发行版 | 状态 | 最近归档 | 用途 |","| --- | --- | --- | --- | --- | --- | --- |");
  for(const r of items)lines.push("| ["+plain(r.name)+"]("+r.url+") | "+plain(r.tags.join(" / "))+" | "+(r.mirror?"[镜像]("+r.mirror+")":"—")+" | [Releases]("+r.releases+")"+(r.archive?" · [最近归档]("+r.archive+")":"")+" | "+plain(r.coverage)+" | "+plain(r.lastArchiveRecord||"未知")+" | "+plain(r.description)+" |");
 }
 return {body:lines.join("\n")+"\n",type:"text/markdown;charset=utf-8",extension:"md"};
}
