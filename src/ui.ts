export const HTML = `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light dark"><title>RepoVault · 开源资源库</title><link rel="stylesheet" href="/style.css"><script src="/app.js" defer></script></head>
<body><header><div class="brand">RepoVault <small>DEV</small></div><button id="logout" hidden>退出</button></header>
<main><section class="intro"><p class="eyebrow">OPENSOURCE-VAULT</p><h1>你的开源资源库</h1><p>统一浏览组织仓库，查找项目与查看更新。</p></section>
<section id="login" class="panel"><h2>访问私有资源库</h2><label for="key">管理访问密钥</label><input id="key" type="password" autocomplete="off" placeholder="输入独立访问密钥"><button id="connect" class="primary">连接资源库</button><p class="muted">密钥仅用于本次页面会话，不是 GitHub Token。</p></section>
<p id="notice" role="status" aria-live="polite"></p>
<section id="dashboard" hidden><div class="stats"><div class="panel"><span>全部仓库</span><strong id="total">0</strong></div><div class="panel"><span>Fork</span><strong id="forks">0</strong></div><div class="panel"><span>镜像命名</span><strong id="mirrors">0</strong></div><div class="panel"><span>已归档</span><strong id="archived">0</strong></div></div>
<div class="toolbar"><h2>仓库列表</h2><button id="refresh">刷新</button></div><div class="filters"><input id="search" type="search" placeholder="搜索名称、描述、语言或标签" aria-label="搜索仓库"><select id="filter" aria-label="筛选类型"><option value="all">全部类型</option><option value="fork">Fork</option><option value="mirror">镜像命名</option><option value="other">其他仓库</option><option value="archived">已归档</option></select></div><p class="muted" id="count"></p><div id="list"></div><section class="registry"><div class="toolbar"><h2>我的资源登记</h2><button id="registry-refresh">刷新</button></div><div class="panel registration"><label for="source">GitHub 仓库链接</label><input id="source" type="url" placeholder="https://github.com/OWNER/REPO"><label for="mode">管理方式</label><select id="mode"><option value="star">收藏记录</option><option value="fork">Fork 计划</option><option value="mirror">独立镜像计划</option><option value="snapshot">历史快照计划</option></select><label for="category">分类</label><input id="category" maxlength="60" placeholder="例如 iOS、AI、工具"><label for="tags">标签（逗号分隔）</label><input id="tags" maxlength="300"><label for="notes">备注</label><textarea id="notes" maxlength="2000" rows="3"></textarea><label for="resource-status">管理状态</label><select id="resource-status"><option value="registered">正常登记</option><option value="paused">暂停管理</option></select><button class="primary" id="register">保存登记</button><button id="cancel-edit" hidden>取消编辑</button><p class="muted">仅登记计划，不创建 GitHub 仓库、不触发备份，也不执行 GitHub Star。</p></div><p id="registry-notice" role="status"></p><div class="filters"><button id="export-json">JSON 导出</button><button id="export-csv">CSV 导出</button><button id="export-md">Markdown 导出</button></div><div id="registry-list"></div><button id="registry-more" hidden>加载更多</button></section></section>
</main><footer>RepoVault · 资源登记开发预览 · 镜像命名不代表已验证备份</footer></body></html>`;

export const CSS = `
:root{color-scheme:light dark;--bg:#fafaf9;--panel:#fff;--text:#202020;--muted:#686868;--line:#e5e5e2;--accent:#222;--on:#fff}
@media(prefers-color-scheme:dark){:root{--bg:#212121;--panel:#2b2b2b;--text:#eee;--muted:#b0b0b0;--line:#444;--accent:#eee;--on:#222}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:16px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}header{position:sticky;top:0;background:var(--bg);border-bottom:1px solid var(--line);display:flex;justify-content:space-between;align-items:center;padding:14px max(18px,calc((100vw - 900px)/2))}.brand{font-weight:700;font-size:20px}small,.eyebrow{font-size:11px;letter-spacing:.1em;color:var(--muted)}main{max-width:900px;margin:auto;padding:24px 18px}.intro{margin:14px 0 30px}h1{font-size:clamp(26px,5vw,38px);line-height:1.2;margin:10px 0}h2{font-size:18px;margin:0 0 12px}p{margin:8px 0}.muted,.intro p,footer,.stats span{color:var(--muted);font-size:13px}.panel,.repo{padding:18px;border:1px solid var(--line);border-radius:16px;background:var(--panel)}button,input,select{font:inherit;color:inherit;background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:11px 14px;min-height:44px}button{cursor:pointer}.primary{background:var(--accent);color:var(--on);font-weight:600}#login{max-width:420px}#login input,#connect{display:block;width:100%;margin:8px 0 14px}.stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}.stats strong{display:block;font-size:30px;font-weight:600}.toolbar{display:flex;align-items:center;justify-content:space-between;margin:26px 0 12px}.toolbar h2{margin:0}.filters{display:flex;gap:8px}.filters input{flex:1;min-width:0}.repo{margin:10px 0;overflow-wrap:anywhere}.repo a{font-weight:650;color:inherit;text-decoration:none}.repo a:hover{text-decoration:underline}.tags{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}.tag{border:1px solid var(--line);border-radius:20px;padding:2px 9px;color:var(--muted);font-size:12px}footer{max-width:900px;margin:auto;padding:18px;text-align:center}[hidden]{display:none!important}textarea{font:inherit;color:inherit;background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:11px 14px;resize:vertical}.registration{display:grid;gap:8px}.registration label{font-size:13px;color:var(--muted)}.registry{margin-top:32px}button:disabled{opacity:.5}#notice{overflow-wrap:anywhere}@media(max-width:560px){.stats{grid-template-columns:repeat(2,minmax(0,1fr))}.filters{flex-direction:column}.panel,.repo{padding:14px}}
`;

export const JS = `
"use strict";
const $ = id => document.getElementById(id);
let key = "", repos = [], generation = 0, sessionEpoch = 0;
const mode = r => r.fork ? "fork" : r.full_name.split("/")[1].startsWith("mirror-") ? "mirror" : "other";
function el(tag,text,cls){const x=document.createElement(tag);if(text!==undefined)x.textContent=text;if(cls)x.className=cls;return x;}
function render(){
  $("total").textContent=repos.length;
  $("forks").textContent=repos.filter(r=>r.fork).length;
  $("mirrors").textContent=repos.filter(r=>mode(r)==="mirror").length;
  $("archived").textContent=repos.filter(r=>r.archived).length;
  const q=$("search").value.trim().toLowerCase(), filter=$("filter").value;
  const rows=repos.filter(r=>(filter==="all"||(filter==="archived"?r.archived:mode(r)===filter))&&[r.full_name,r.description,r.language,...r.topics].join(" ").toLowerCase().includes(q));
  rows.sort((a,b)=>(b.pushed_at||"").localeCompare(a.pushed_at||""));
  $("count").textContent="显示 "+rows.length+" / "+repos.length+" 个仓库";
  $("list").replaceChildren();
  if(!rows.length)$("list").append(el("p","没有符合条件的仓库","muted"));
  for(const r of rows){
    const card=el("article",undefined,"repo"), link=el("a",r.full_name.split("/")[1]);
    link.href="https://github.com/"+r.full_name;link.target="_blank";link.rel="noopener noreferrer";card.append(link);
    const tags=el("div",undefined,"tags");
    for(const t of [mode(r)==="mirror"?"镜像命名":r.fork?"Fork":"普通仓库",r.private?"Private":"Public",r.archived?"已归档":null,r.language,...r.topics].filter(Boolean))tags.append(el("span",t,"tag"));
    card.append(tags,el("p",r.description||"暂无项目简介","muted"),el("p","更新："+(r.pushed_at?r.pushed_at.slice(0,10):"未知")+" · "+(r.license?.spdx_id||"许可证未识别"),"muted"));
    $("list").append(card);
  }
}
async function load(){
  const g=++generation;$("notice").textContent="正在获取仓库…";$("connect").disabled=true;$("refresh").disabled=true;
  try{
    const response=await fetch("/api/repositories",{headers:{Authorization:"Bearer "+key},cache:"no-store"});
    const data=await response.json();if(g!==generation)return;
    if(!response.ok)throw Error(response.status===401?"访问密钥错误":response.status===503?"服务端尚未配置":"无法读取 GitHub 仓库");
    repos=data.repositories;$("login").hidden=true;$("dashboard").hidden=false;$("logout").hidden=false;$("notice").textContent="已连接";render();loadRegistry();
  }catch(e){if(g===generation)$("notice").textContent=e.message;}
  finally{if(g===generation){$("connect").disabled=false;$("refresh").disabled=false;}}
}
$("connect").onclick=()=>{sessionEpoch++;key=$("key").value;$("key").value="";load();};
$("refresh").onclick=load;
$("search").oninput=render;$("filter").onchange=render;
$("logout").onclick=()=>{generation++;sessionEpoch++;key="";repos=[];$("list").replaceChildren();resetRegistry();$("dashboard").hidden=true;$("logout").hidden=true;$("login").hidden=false;$("notice").textContent="已退出";$("connect").disabled=false;$("refresh").disabled=false;};

let registryGeneration=0, nextOffset=null, saving=false, editingId=null;
function clearEdit(){editingId=null;$("source").disabled=false;$("register").textContent="保存登记";$("cancel-edit").hidden=true;$("resource-status").value="registered";$("resource-status").disabled=true;for(const id of ["source","category","tags","notes"])$(id).value="";$("mode").value="star";}
function editResource(r){if(saving)return;editingId=r.id;$("source").value=r.upstream_url;$("source").disabled=true;$("mode").value=r.mode;$("category").value=r.category;$("tags").value=r.tags;$("notes").value=r.notes;$("resource-status").disabled=false;$("resource-status").value=r.status;$("register").textContent="保存修改";$("cancel-edit").hidden=false;$("source").scrollIntoView({block:"center"});}
$("resource-status").disabled=true;$("cancel-edit").onclick=()=>{if(!saving)clearEdit();};
function resetRegistry(){
  registryGeneration++;nextOffset=null;saving=false;clearEdit();
  $("registry-list").replaceChildren();$("registry-notice").textContent="";
  $("registry-more").hidden=true;$("register").disabled=false;
  for(const id of ["source","category","tags","notes"])$(id).value="";
  $("mode").value="star";
}
async function loadRegistry(append=false){
  const g=++registryGeneration, session=sessionEpoch, offset=append?nextOffset:0;
  if(offset===null)return;
  $("registry-more").hidden=true;
  $("registry-notice").textContent="读取登记记录…";
  try{
    const res=await fetch("/api/resources?offset="+offset,{headers:{Authorization:"Bearer "+key},cache:"no-store"});
    const data=await res.json();if(g!==registryGeneration||session!==sessionEpoch||!key)return;
    if(!res.ok)throw Error(res.status===503?"数据库尚未配置":"无法读取登记记录");
    if(!append)$("registry-list").replaceChildren();
    for(const r of data.resources){
      const card=el("article",undefined,"repo"), link=el("a",r.upstream_url);
      link.href=r.upstream_url;link.target="_blank";link.rel="noopener noreferrer";
      const labels={star:"收藏记录",fork:"Fork 计划",mirror:"独立镜像计划",snapshot:"快照计划"};
      card.append(link,el("p",(labels[r.mode]||r.mode)+" · "+r.category+" · "+(r.status==="paused"?"已暂停":"已登记"),"muted"),el("p",r.tags||"无标签","muted"),el("p",r.notes||"无备注"));
      const edit=el("button","编辑 / 暂停");edit.onclick=()=>editResource(r);card.append(edit);$("registry-list").append(card);
    }
    nextOffset=data.nextOffset;$("registry-more").hidden=nextOffset===null;
    $("registry-notice").textContent=$("registry-list").children.length?"":"尚未登记资源";
  }catch(e){if(g===registryGeneration&&session===sessionEpoch)$("registry-notice").textContent=e.message;}
}
async function saveResource(){
  if(saving||!key)return;
  const session=sessionEpoch;saving=true;$("register").disabled=true;
  try{
    const id=editingId;const data={status:$("resource-status").value,url:$("source").value,mode:$("mode").value,category:$("category").value.trim()||"other",tags:$("tags").value,notes:$("notes").value};
    const res=await fetch(id===null?"/api/resources":"/api/resources/"+id,{method:id===null?"POST":"PATCH",headers:{Authorization:"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify(data)});
    if(session!==sessionEpoch||!key)return;
    if(!res.ok)throw Error(res.status===409?"这个仓库已登记":res.status===503?"数据库尚未配置":res.status===400?"请检查仓库链接和字段长度":"保存失败");
    clearEdit();
    await loadRegistry();
    if(session===sessionEpoch)$("registry-notice").textContent="保存成功（未触发备份）";
  }catch(e){if(session===sessionEpoch)$("registry-notice").textContent=e.message;}
  finally{if(session===sessionEpoch){saving=false;$("register").disabled=false;}}
}
$("register").onclick=saveResource;$("registry-refresh").onclick=()=>loadRegistry();$("registry-more").onclick=()=>loadRegistry(true);

async function exportRegistry(format){
  if(!key)return;
  const session=sessionEpoch;
  try{
    const response=await fetch("/api/resources/export?format="+format,{headers:{Authorization:"Bearer "+key},cache:"no-store"});
    if(!response.ok)throw Error("导出失败，请检查数据库及记录数量");
    const blob=await response.blob();if(session!==sessionEpoch||!key)return;
    const url=URL.createObjectURL(blob), a=document.createElement("a");a.href=url;a.download="repovault."+format;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }catch(e){if(session===sessionEpoch)$("registry-notice").textContent=e.message;}
}
for(const format of ["json","csv","md"])$("export-"+format).onclick=()=>exportRegistry(format);
`;
