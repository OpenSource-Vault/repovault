import {Database,InputError,normalize} from "./resources";
import {targetFor} from "./jobs";
type Row={upstream_url:string;mode:string;category:string;tags:string;status:string;mirror_target:string|null;archive_target:string|null;archive_url:string|null};
type Description={name?:string;category?:string;description?:string};
export const START="<!-- repovault:catalog:start -->",END="<!-- repovault:catalog:end -->";
export function monthWindow(date:Date){
 return date.getUTCDate()<=7&&date.getUTCHours()===0&&date.getUTCMinutes()<5;
}
function plain(s:string){return s.replace(/[\x00-\x1f\x7f]/g," ").replace(/[&<>]/g,x=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[x]!)).replace(/[\\|`*_\[\]#!()]/g,x=>"\\"+x).trim();}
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
 const res=await db.prepare("SELECT r.upstream_url,r.mode,r.category,r.tags,r.status,(SELECT m.target FROM mirror_jobs m WHERE m.resource_id=r.id AND m.source=substr(r.upstream_url,20) AND m.publish=1 AND m.state='completed' AND m.conclusion='success' ORDER BY m.updated_at DESC,m.id DESC LIMIT 1) mirror_target,(SELECT a.target FROM archive_jobs a WHERE a.resource_id=r.id AND a.source=substr(r.upstream_url,20) AND a.publish=1 AND a.state='completed' AND a.conclusion='success' AND a.archive_url IS NOT NULL ORDER BY a.updated_at DESC,a.id DESC LIMIT 1) archive_target,(SELECT a.archive_url FROM archive_jobs a WHERE a.resource_id=r.id AND a.source=substr(r.upstream_url,20) AND a.publish=1 AND a.state='completed' AND a.conclusion='success' AND a.archive_url IS NOT NULL ORDER BY a.updated_at DESC,a.id DESC LIMIT 1) archive_url FROM resources r ORDER BY r.upstream_url LIMIT 1001").bind().all<Row>();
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
  const summary=d.description?plain(d.description):"用途待核实"+(r.tags.trim()?"；登记标签："+plain(r.tags):"");
  list.push("| **"+name+"** | [原仓库]("+url+") | "+(backed?"[打开镜像]("+mirror+")":"—")+" | "+releases+" | "+summary+(r.status==="paused"?"（已暂停）":"")+" |");
 }
 const order=["已镜像项目","仅收藏项目","其他登记项目"],out=["<!-- repovault:month:"+month+" -->","更新月份："+month+" · 已有成功代码镜像记录 "+mirrors+" 项 · 全部登记 "+rows.length+" 项","","## 目录",""];
 for(const section of order)if(groups.has(section))out.push("- ["+section+"](#"+section+")");
 out.push("- [维护说明](#维护说明)","");
 for(const section of order){
  const g=groups.get(section);if(!g)continue;
  out.push("## "+section,"");
  for(const [category,items] of [...g.entries()].sort(([a],[b])=>a.localeCompare(b,"zh-CN"))){
   out.push("### "+category,"","| 名称 | 原始仓库 | 私有镜像 | 安装包 / 发行版 | 功能说明 |","| --- | --- | --- | --- | --- |",...items,"");
  }
 }
 if(!rows.length)out.push("当前暂无登记项目。","");
 out.push("镜像及归档入口来自已记录的成功任务，不代表当前远端完整性或全部历史版本已核验。项目用途来自人工维护的说明文件，未知项目不自动编造描述。","");
 return out.join("\n");
}
export function managedCatalog(raw:string,month:string,body?:string){
 const a=raw.indexOf(START),b=raw.indexOf(END);
 if(a<0||b<=a||raw.indexOf(START,a+START.length)>=0||raw.indexOf(END,b+END.length)>=0)throw new InputError("索引保护标记缺失或重复，拒绝覆盖");
 const inner=raw.slice(a+START.length,b),old=inner.match(/<!-- repovault:month:(\d{4}-\d{2}) -->/g);
 if(old&&old.length!==1)throw new InputError("索引月份标记重复");
 if(old&&old[0].slice(-11,-4)>=month)return null;
 return body===undefined?raw:raw.slice(0,a+START.length)+"\n"+body+"\n"+raw.slice(b);
}
