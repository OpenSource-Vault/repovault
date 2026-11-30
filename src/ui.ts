export const HTML = `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light dark"><title>RepoVault · 开源资源库</title><link rel="stylesheet" href="/style.css"><script src="/app.js" defer></script></head>
<body><header><div class="brand">RepoVault <small>DEV</small></div><button id="logout" hidden>退出</button></header>
<main><section class="intro"><p class="eyebrow">OPENSOURCE-VAULT</p><h1>你的开源资源库</h1><p>统一浏览组织仓库，查找项目与查看更新。</p></section>
<section id="login" class="panel"><h2>访问私有资源库</h2><label for="key">管理访问密钥</label><input id="key" type="password" autocomplete="off" placeholder="输入独立访问密钥"><button id="connect" class="primary">连接资源库</button><p class="muted">密钥仅用于本次页面会话，不是 GitHub Token。</p></section>
<p id="notice" role="status" aria-live="polite"></p>
<section id="dashboard" hidden><div class="stats"><div class="panel"><span>全部仓库</span><strong id="total">0</strong></div><div class="panel"><span>Fork</span><strong id="forks">0</strong></div><div class="panel"><span>镜像命名</span><strong id="mirrors">0</strong></div><div class="panel"><span>已归档</span><strong id="archived">0</strong></div></div>
<div class="toolbar"><h2>仓库列表</h2><button id="refresh">刷新</button></div><div class="filters"><input id="search" type="search" placeholder="搜索名称、描述、语言或标签" aria-label="搜索仓库"><select id="filter" aria-label="筛选类型"><option value="all">全部类型</option><option value="fork">Fork</option><option value="mirror">镜像命名</option><option value="other">其他仓库</option><option value="archived">已归档</option></select></div><p class="muted" id="count"></p><div id="list"></div></section>
</main><footer>RepoVault · 只读开发预览 · 镜像命名不代表已验证备份</footer></body></html>`;

export const CSS = `
:root{color-scheme:light dark;--bg:#fafaf9;--panel:#fff;--text:#202020;--muted:#686868;--line:#e5e5e2;--accent:#222;--on:#fff}
@media(prefers-color-scheme:dark){:root{--bg:#212121;--panel:#2b2b2b;--text:#eee;--muted:#b0b0b0;--line:#444;--accent:#eee;--on:#222}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:16px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}header{position:sticky;top:0;background:var(--bg);border-bottom:1px solid var(--line);display:flex;justify-content:space-between;align-items:center;padding:14px max(18px,calc((100vw - 900px)/2))}.brand{font-weight:700;font-size:20px}small,.eyebrow{font-size:11px;letter-spacing:.1em;color:var(--muted)}main{max-width:900px;margin:auto;padding:24px 18px}.intro{margin:14px 0 30px}h1{font-size:clamp(26px,5vw,38px);line-height:1.2;margin:10px 0}h2{font-size:18px;margin:0 0 12px}p{margin:8px 0}.muted,.intro p,footer,.stats span{color:var(--muted);font-size:13px}.panel,.repo{padding:18px;border:1px solid var(--line);border-radius:16px;background:var(--panel)}button,input,select{font:inherit;color:inherit;background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:11px 14px;min-height:44px}button{cursor:pointer}.primary{background:var(--accent);color:var(--on);font-weight:600}#login{max-width:420px}#login input,#connect{display:block;width:100%;margin:8px 0 14px}.stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}.stats strong{display:block;font-size:30px;font-weight:600}.toolbar{display:flex;align-items:center;justify-content:space-between;margin:26px 0 12px}.toolbar h2{margin:0}.filters{display:flex;gap:8px}.filters input{flex:1;min-width:0}.repo{margin:10px 0;overflow-wrap:anywhere}.repo a{font-weight:650;color:inherit;text-decoration:none}.repo a:hover{text-decoration:underline}.tags{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}.tag{border:1px solid var(--line);border-radius:20px;padding:2px 9px;color:var(--muted);font-size:12px}footer{max-width:900px;margin:auto;padding:18px;text-align:center}[hidden]{display:none!important}button:disabled{opacity:.5}#notice{overflow-wrap:anywhere}@media(max-width:560px){.stats{grid-template-columns:repeat(2,minmax(0,1fr))}.filters{flex-direction:column}.panel,.repo{padding:14px}}
`;

export const JS = `
"use strict";
const $ = id => document.getElementById(id);
let key = "", repos = [], generation = 0;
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
    repos=data.repositories;$("login").hidden=true;$("dashboard").hidden=false;$("logout").hidden=false;$("notice").textContent="已连接";render();
  }catch(e){if(g===generation)$("notice").textContent=e.message;}
  finally{if(g===generation){$("connect").disabled=false;$("refresh").disabled=false;}}
}
$("connect").onclick=()=>{key=$("key").value;$("key").value="";load();};
$("refresh").onclick=load;
$("search").oninput=render;$("filter").onchange=render;
$("logout").onclick=()=>{generation++;key="";repos=[];$("list").replaceChildren();$("dashboard").hidden=true;$("logout").hidden=true;$("login").hidden=false;$("notice").textContent="已退出";$("connect").disabled=false;$("refresh").disabled=false;};
`;
