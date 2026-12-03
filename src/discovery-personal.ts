import {Database,InputError,normalize} from "./resources";
import {discoveryPreset,discoveryQuery,discoverPublic} from "./discovery";
type Row={kind:string;key:string;value:string;updated_at:number};
const now=()=>Math.floor(Date.now()/1000);
const limits:Record<string,number>={follow:30,saved:30,history:50,mark:100};
async function all<T>(db:Database,sql:string,...v:(string|number)[]){const r=await db.prepare(sql).bind(...v).all<T>();if(!r.success)throw Error("Discovery state read");return r.results;}
async function write(db:Database,sql:string,...v:(string|number)[]){const r=await db.prepare(sql).bind(...v).run();if(!r.success)throw Error("Discovery state write");return r.meta.changes;}
function owner(v:unknown){if(typeof v!=="string"||! /^[A-Za-z0-9][A-Za-z0-9-]{0,38}$/.test(v))throw new InputError("无效 GitHub 用户或组织");return v.toLowerCase();}
function query(v:unknown){
 if(typeof v!=="string"||v.length>1000)throw new InputError("搜索条件无效");
 const p=new URLSearchParams(v),allowed=new Set(["q","language","topic","owner","stars","since","sort","preset","category","seed"]);
 for(const k of p.keys())if(!allowed.has(k)||p.getAll(k).length!==1)throw new InputError("搜索条件无效");
 const plan=discoveryPreset(p);
 if(plan.kind==="similar")normalize({url:p.get("seed"),mode:"star"});else discoveryQuery(plan.p);
 p.sort();return p.toString();
}
async function get(db:Database,kind:string,key:string){return (await all<Row>(db,"SELECT * FROM discovery_personal WHERE kind=? AND key=?",kind,key))[0];}
async function put(db:Database,kind:string,key:string,value:unknown){
 const data=JSON.stringify(value);if(data.length>16000)throw new InputError("记录过长");
 // Enforce per-kind bounds even with concurrent requests; replace existing records only.
 const changed=await write(db,"INSERT INTO discovery_personal(kind,key,value,updated_at) SELECT ?,?,?,? WHERE EXISTS(SELECT 1 FROM discovery_personal WHERE kind=? AND key=?) OR (SELECT count(*) FROM discovery_personal WHERE kind=?)<? ON CONFLICT(kind,key) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at",kind,key,data,now(),kind,key,kind,limits[kind]);
 if(!changed)throw new InputError("已达到记录上限，请先清理旧记录");
}
export async function personalList(db:Database){
 const rows=await all<Row>(db,"SELECT * FROM discovery_personal ORDER BY updated_at DESC,kind,key LIMIT 210");
 return {items:rows.map(r=>({kind:r.kind,key:r.key,value:JSON.parse(r.value),updatedAt:r.updated_at})),limits};
}
export async function personalAction(db:Database,input:unknown,token?:string){
 if(!input||typeof input!=="object"||Array.isArray(input))throw new InputError("无效操作");
 const x=input as Record<string,unknown>;
 if(x.action==="follow"){
  const key=owner(x.owner);if(await get(db,"follow",key))return {ok:true};
  await put(db,"follow",key,{checkedAt:0,baseline:[],updates:[]});return {ok:true};
 }
 if(x.action==="save"||x.action==="history"){
  const key=query(x.query),kind=x.action==="save"?"saved":"history";
  const title=typeof x.title==="string"?x.title.trim().slice(0,80):"";
  await put(db,kind,key,{title:title||key});return {ok:true};
 }
 if(x.action==="mark"){
  const key=normalize({url:x.url,mode:"star"}).url;
  if(x.state!=="read"&&x.state!=="pending")throw new InputError("无效记录状态");
  await put(db,"mark",key,{state:x.state});return {ok:true};
 }
 if(x.action==="remove"){
  if(typeof x.kind!=="string"||!Object.hasOwn(limits,x.kind)||typeof x.key!=="string"||x.key.length>1000)throw new InputError("无效记录");
  await write(db,"DELETE FROM discovery_personal WHERE kind=? AND key=?",x.kind,x.key);return {ok:true};
 }
 if(x.action==="clearHistory"){
  if(x.confirm!==true)throw new InputError("请确认清除历史");await write(db,"DELETE FROM discovery_personal WHERE kind='history'");return {ok:true};
 }
 if(x.action==="ack"){
  const key=owner(x.owner),old=await get(db,"follow",key);if(!old)throw new InputError("尚未关注");
  const val=JSON.parse(old.value);val.updates=[];
  await write(db,"UPDATE discovery_personal SET value=?,updated_at=? WHERE kind='follow' AND key=? AND value=?",JSON.stringify(val),now(),key,old.value);return {ok:true};
 }
 if(x.action!=="check")throw new InputError("未知发现操作");
 const key=owner(x.owner),old=await get(db,"follow",key);if(!old)throw new InputError("请先关注");
 const val=JSON.parse(old.value),t=now();
 if(val.checkedAt&&t-val.checkedAt<300)throw new InputError("每个关注对象至少间隔5分钟检查");
 // One page only, explicit user action. A partial/failed response must not replace the baseline.
 const result=await discoverPublic(db,new URLSearchParams({owner:key,sort:"updated"}),token);
 if(result.incomplete)throw new InputError("GitHub 返回不完整，已保留原基线");
 const baseline=result.items.filter(r=>r.name.toLowerCase().startsWith(key+"/")).map(r=>({url:r.url,pushedAt:r.pushedAt,createdAt:r.createdAt}));
 if(baseline.length!==result.items.length||baseline.some(r=>!r.pushedAt||!Number.isFinite(Date.parse(r.pushedAt))))throw new InputError("关注对象结果异常");
 const previous=new Map<string,string>((val.baseline||[]).map((r:any)=>[r.url,r.pushedAt]));
 const updates=val.checkedAt?baseline.filter(r=>!previous.has(r.url)||previous.get(r.url)!==r.pushedAt).map(r=>({...r,reason:previous.has(r.url)?"推送时间变化":"进入最近20项"})):[];
 const pending=new Map<string,any>((val.updates||[]).map((r:any)=>[r.url,r]));for(const r of updates)pending.set(r.url,r);
 const next={checkedAt:t,baseline,updates:[...pending.values()].slice(-20),total:result.total};
 if(!await write(db,"UPDATE discovery_personal SET value=?,updated_at=? WHERE kind='follow' AND key=? AND value=?",JSON.stringify(next),t,key,old.value))throw new InputError("关注记录已变化，请重新读取");
 return {ok:true,first:!val.checkedAt,changes:updates.length,items:result.items,total:result.total};
}
