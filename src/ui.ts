export const HTML = `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="color-scheme" content="light dark"><meta name="theme-color" content="#212121"><meta name="apple-mobile-web-app-capable" content="yes"><link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" href="/icon-192.png"><title>RepoVault · 开源资源库</title><link rel="stylesheet" href="/style.css"><script src="/app.js" defer></script></head>
<body><header><div class="brand">RepoVault <small>DEV</small></div><button id="logout" hidden>退出</button></header>
<main><section class="intro"><p class="eyebrow">OPENSOURCE-VAULT</p><h1>你的开源资源库</h1><p>统一浏览组织仓库，查找项目与查看更新。</p></section>
<section id="login" class="panel"><h2>访问私有资源库</h2><label for="key">管理访问密钥</label><input id="key" type="password" autocomplete="off" placeholder="输入独立访问密钥"><button id="connect" class="primary">连接资源库</button><p class="muted">密钥仅用于本次页面会话，不是 GitHub Token。</p></section>
<p id="notice" role="status" aria-live="polite"></p>
<section id="dashboard" hidden><section id="page-home" class="page"><div class="stats"><div class="panel"><span>全部仓库</span><strong id="total">0</strong></div><div class="panel"><span>Fork</span><strong id="forks">0</strong></div><div class="panel"><span>镜像命名</span><strong id="mirrors">0</strong></div><div class="panel"><span>已归档</span><strong id="archived">0</strong></div></div>
<div class="toolbar"><h2>仓库列表</h2><button id="refresh">刷新</button></div><div class="filters"><input id="search" type="search" placeholder="搜索名称、描述、语言或标签" aria-label="搜索仓库"><select id="filter" aria-label="筛选类型"><option value="all">全部类型</option><option value="fork">Fork</option><option value="mirror">镜像命名</option><option value="other">其他仓库</option><option value="archived">已归档</option></select></div><p class="muted" id="count"></p><div id="list"></div></section><section id="page-resources" class="registry page" hidden><div class="toolbar"><h2>我的资源登记</h2><button id="registry-refresh">刷新</button></div><div class="panel registration"><label for="source">GitHub 仓库链接</label><input id="source" type="url" placeholder="https://github.com/OWNER/REPO"><label for="mode">管理方式</label><select id="mode"><option value="star">收藏记录</option><option value="fork">Fork 计划</option><option value="mirror">独立镜像计划</option><option value="snapshot">历史快照计划</option></select><label for="category">分类</label><input id="category" maxlength="60" placeholder="例如 iOS、AI、工具"><label for="tags">标签（逗号分隔）</label><input id="tags" maxlength="300"><label for="notes">备注</label><textarea id="notes" maxlength="2000" rows="3"></textarea><label for="resource-status">管理状态</label><select id="resource-status"><option value="registered">正常登记</option><option value="paused">暂停管理</option></select><button class="primary" id="register">保存登记</button><button id="cancel-edit" hidden>取消编辑</button><p class="muted">仅登记计划，不创建 GitHub 仓库、不触发备份，也不执行 GitHub Star。</p></div><p id="registry-notice" role="status"></p><div class="filters"><button id="export-json">JSON 导出</button><button id="export-csv">CSV 导出</button><button id="export-md">Markdown 导出</button></div><div id="registry-list"></div><button id="registry-more" hidden>加载更多</button></section><section id="page-mirrors" class="registry page" hidden><div class="toolbar"><h2>独立镜像</h2><button id="mirrors-refresh">刷新</button></div><p class="muted">这里展示已加载资源中的镜像登记；可以验证克隆，但登记不代表备份成功。</p><div id="mirrors-list"></div><button id="mirrors-more" hidden>加载更多资源</button></section><section id="page-jobs" class="registry page" hidden><div class="toolbar"><h2>镜像任务中心</h2><button id="jobs-refresh">读取任务</button></div><p class="muted">先验证克隆；正式发布需已创建并绑定的私有目标。任务接受不代表成功备份。</p><p id="jobs-notice" role="status"></p><div id="jobs-list"></div><div class="toolbar"><h2>发行附件归档</h2><button id="archive-refresh">读取归档</button></div><p class="muted">每次最多512 MiB、99个附件；验证不等于持久备份。独立历史快照不覆盖旧文件。</p><p id="archive-notice" role="status"></p><div id="archive-list"></div></section><section id="page-settings" class="registry page" hidden><h2>设置与连接</h2><div class="panel"><p>服务连接诊断（不显示密钥）</p><div id="configuration"></div><button id="config-refresh">检查连接</button></div><div class="panel install"><h2>添加到主屏幕</h2><p>iPhone：Safari 分享菜单 → 添加到主屏幕。安装后仍需访问密钥，资源及密钥不离线缓存。</p><p class="muted">Android 或桌面浏览器可使用浏览器提供的安装入口（如支持）。</p></div><div class="panel install"><h2>相关项目</h2><p><a href="https://github.com/OpenSource-Vault/repovault" target="_blank" rel="noopener noreferrer">RepoVault</a></p><p><a href="https://github.com/OpenSource-Vault/vault-sync" target="_blank" rel="noopener noreferrer">Vault Sync</a></p><p><a href="https://github.com/OpenSource-Vault/opensource-index" target="_blank" rel="noopener noreferrer">OpenSource Index</a></p></div></section><nav id="bottom-nav" aria-label="主导航"><button data-page="home" aria-current="page"><span aria-hidden="true">⌂</span>首页</button><button data-page="resources"><span aria-hidden="true">▤</span>资源库</button><button data-page="mirrors"><span aria-hidden="true">◇</span>镜像</button><button data-page="jobs"><span aria-hidden="true">◷</span>任务</button><button data-page="settings"><span aria-hidden="true">⚙</span>设置</button></nav></section>
</main><footer>RepoVault · 资源登记开发预览 · 镜像命名不代表已验证备份</footer></body></html>`;

export const CSS = `
:root{color-scheme:light dark;--bg:#fafaf9;--panel:#fff;--text:#202020;--muted:#686868;--line:#e5e5e2;--accent:#222;--on:#fff}
@media(prefers-color-scheme:dark){:root{--bg:#212121;--panel:#2b2b2b;--text:#eee;--muted:#b0b0b0;--line:#444;--accent:#eee;--on:#222}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:16px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}header{position:sticky;top:0;background:var(--bg);border-bottom:1px solid var(--line);display:flex;justify-content:space-between;align-items:center;padding:14px max(18px,calc((100vw - 900px)/2))}.brand{font-weight:700;font-size:20px}small,.eyebrow{font-size:11px;letter-spacing:.1em;color:var(--muted)}main{max-width:900px;margin:auto;padding:24px 18px}.intro{margin:14px 0 30px}h1{font-size:clamp(26px,5vw,38px);line-height:1.2;margin:10px 0}h2{font-size:18px;margin:0 0 12px}p{margin:8px 0}.muted,.intro p,footer,.stats span{color:var(--muted);font-size:13px}.panel,.repo{padding:18px;border:1px solid var(--line);border-radius:16px;background:var(--panel)}button,input,select{font:inherit;color:inherit;background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:11px 14px;min-height:44px}button{cursor:pointer}.primary{background:var(--accent);color:var(--on);font-weight:600}#login{max-width:420px}#login input,#connect{display:block;width:100%;margin:8px 0 14px}.stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}.stats strong{display:block;font-size:30px;font-weight:600}.toolbar{display:flex;align-items:center;justify-content:space-between;margin:26px 0 12px}.toolbar h2{margin:0}.filters{display:flex;gap:8px}.filters input{flex:1;min-width:0}.repo{margin:10px 0;overflow-wrap:anywhere}.repo a{font-weight:650;color:inherit;text-decoration:none}.repo a:hover{text-decoration:underline}.tags{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}.tag{border:1px solid var(--line);border-radius:20px;padding:2px 9px;color:var(--muted);font-size:12px}footer{max-width:900px;margin:auto;padding:18px;text-align:center}[hidden]{display:none!important}textarea{font:inherit;color:inherit;background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:11px 14px;resize:vertical}.registration{display:grid;gap:8px}.registration label{font-size:13px;color:var(--muted)}.registry{margin-top:32px}body:has(#dashboard:not([hidden])){padding-bottom:calc(78px + env(safe-area-inset-bottom))}#bottom-nav{position:fixed;z-index:5;bottom:0;left:0;right:0;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;padding:8px max(12px,calc((100vw - 600px)/2)) calc(8px + env(safe-area-inset-bottom));background:var(--panel);border-top:1px solid var(--line)}#bottom-nav button{border:0;background:transparent;color:var(--muted);font-size:12px;min-width:0;padding:4px 2px;display:grid;justify-items:center;gap:2px}#bottom-nav button span{font-size:22px;line-height:1.1}#bottom-nav button[aria-current="page"]{background:var(--bg);color:var(--text);font-weight:700}.page.registry{margin-top:0}.install{margin-top:12px}.install a{color:inherit}.repo button{margin-top:8px;margin-right:8px}button:disabled{opacity:.5}#notice{overflow-wrap:anywhere}@media(max-width:560px){.stats{grid-template-columns:repeat(2,minmax(0,1fr))}.filters{flex-direction:column}.panel,.repo{padding:14px}}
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
    const options={headers:{Authorization:"Bearer "+key},cache:"no-store"};
    const auth=await fetch("/api/configuration",options);
    if(g!==generation)return;
    if(!auth.ok)throw Error(auth.status===401?"访问密钥错误":auth.status===503?"服务端尚未配置":"无法验证访问权限");
    $("login").hidden=true;$("dashboard").hidden=false;$("logout").hidden=false;$("notice").textContent="已连接";
    loadRegistry();loadJobs();
    const response=await fetch("/api/repositories",options);
    const data=await response.json();if(g!==generation)return;
    if(!response.ok){
      for(const id of ["total","forks","mirrors","archived"])$(id).textContent="—";
      $("list").replaceChildren();
      const messages={invalid_token:"GitHub Token 无效或已过期 (401)",permission_denied:"GitHub 拒绝授权 (403)：检查组织审批及仓库权限",rate_limited:"GitHub API 请求达到限制",organization_unavailable:"GitHub 组织不可访问 (404)",upstream_error:"GitHub 服务返回异常",invalid_response:"GitHub 返回格式异常",invalid_token_format:"GitHub 读取密钥格式不正确（请检查是否粘贴了完整 Token，而非名称或 Bearer 前缀）",request_timeout:"GitHub 请求超时",request_failed:"Worker 请求 GitHub 失败（尚未收到 HTTP 响应）",redirect_rejected:"GitHub 跳转地址未通过安全校验",redirect_limit:"GitHub 跳转次数过多",invalid_json:"GitHub 响应不是有效 JSON",pagination_limit:"仓库数量超过读取上限",network_or_response_error:"GitHub 响应处理异常"};
      throw Error((response.status===503?"GitHub 读取令牌尚未配置":messages[data.code]||"无法读取 GitHub 仓库")+(Number.isInteger(data.upstreamStatus)?" [HTTP "+data.upstreamStatus+"]":"")+"；仍可使用本地资源库");
    }
    repos=data.repositories;render();
  }catch(e){if(g===generation)$("notice").textContent=e.message;}
  finally{if(g===generation){$("connect").disabled=false;$("refresh").disabled=false;}}
}
$("connect").onclick=()=>{sessionEpoch++;key=$("key").value;$("key").value="";load();};
$("refresh").onclick=load;
$("search").oninput=render;$("filter").onchange=render;
$("logout").onclick=()=>{generation++;sessionEpoch++;key="";repos=[];$("list").replaceChildren();resetRegistry();resetJobs();showPage("home");$("configuration").replaceChildren();$("dashboard").hidden=true;$("logout").hidden=true;$("login").hidden=false;$("notice").textContent="已退出";$("connect").disabled=false;$("refresh").disabled=false;};

let registryGeneration=0, nextOffset=null, saving=false, editingId=null, registryRows=[];
function clearEdit(){editingId=null;$("source").disabled=false;$("register").textContent="保存登记";$("cancel-edit").hidden=true;$("resource-status").value="registered";$("resource-status").disabled=true;for(const id of ["source","category","tags","notes"])$(id).value="";$("mode").value="star";}
function editResource(r){if(saving)return;editingId=r.id;$("source").value=r.upstream_url;$("source").disabled=true;$("mode").value=r.mode;$("category").value=r.category;$("tags").value=r.tags;$("notes").value=r.notes;$("resource-status").disabled=false;$("resource-status").value=r.status;$("register").textContent="保存修改";$("cancel-edit").hidden=false;$("source").scrollIntoView({block:"center"});}
$("resource-status").disabled=true;$("cancel-edit").onclick=()=>{if(!saving)clearEdit();};
function resetRegistry(){
  registryGeneration++;nextOffset=null;saving=false;registryRows=[];renderMirrors();clearEdit();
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
    if(!append){$("registry-list").replaceChildren();registryRows=[];}registryRows.push(...data.resources);
    for(const r of data.resources){
      const card=el("article",undefined,"repo"), link=el("a",r.upstream_url);
      link.href=r.upstream_url;link.target="_blank";link.rel="noopener noreferrer";
      const labels={star:"收藏记录",fork:"Fork 计划",mirror:"独立镜像计划",snapshot:"快照计划"};
      card.append(link,el("p",(labels[r.mode]||r.mode)+" · "+r.category+" · "+(r.status==="paused"?"已暂停":"已登记"),"muted"),el("p",r.tags||"无标签","muted"),el("p",r.notes||"无备注"));
      const edit=el("button","编辑 / 暂停");edit.onclick=()=>{showPage("resources");editResource(r);};card.append(edit);if(r.mode==="mirror"&&r.status==="registered"){const start=el("button","验证镜像");start.onclick=()=>submitMirror(r.id,false);card.append(start);}$("registry-list").append(card);
    }
    nextOffset=data.nextOffset;$("registry-more").hidden=nextOffset===null;renderMirrors();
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
let jobsEpoch=0, jobBusy=false;
let archiveEpoch=0,archiveBusy=false;
function resetJobs(){jobsEpoch++;archiveEpoch++;archiveBusy=false;$("archive-list").replaceChildren();$("archive-notice").textContent="";jobBusy=false;$("jobs-list").replaceChildren();$("jobs-notice").textContent="";}
async function jobRequest(path,body){
  const opts={headers:{Authorization:"Bearer "+key},cache:"no-store"};
  if(body!==undefined){opts.method="POST";opts.headers["Content-Type"]="application/json";opts.body=JSON.stringify(body);}
  const res=await fetch(path,opts),data=await res.json();
  if(!res.ok)throw Error(data.error||"任务请求失败");
  return data;
}
async function loadJobs(){
  const session=sessionEpoch,seq=++jobsEpoch;
  try{
    const data=await jobRequest("/api/jobs");
    if(session!==sessionEpoch||seq!==jobsEpoch||!key)return;
    $("jobs-list").replaceChildren();
    const seenBackups=new Set();
    for(const j of data.jobs){
      const card=el("article",undefined,"repo");
      card.append(el("strong",j.source),el("p","目标："+j.target,"muted"),el("p",(j.publish?"正式推送":"仅验证")+" · "+({dispatching:"提交中",submitted:"已受理",unknown:"待核实",rejected:"请求被拒绝",completed:"已结束"}[j.state]||j.state)+(j.conclusion?" / "+j.conclusion:""),"muted"),el("p","任务 ID："+j.id,"muted"));
      if(!j.run_id){const a=el("a","查看 GitHub 工作流记录");a.href="https://github.com/OpenSource-Vault/vault-sync/actions/workflows/manual-mirror.yml";a.target="_blank";a.rel="noopener noreferrer";card.append(a);}if(j.run_id){const a=el("a","查看 GitHub Actions");a.href="https://github.com/OpenSource-Vault/vault-sync/actions/runs/"+j.run_id;a.target="_blank";a.rel="noopener noreferrer";card.append(a);}
      if(["submitted","unknown","dispatching"].includes(j.state)){const b=el("button","核对运行状态");b.onclick=()=>refreshMirror(j.id);card.append(b);}
      if(!j.publish&&j.state==="completed"&&j.conclusion==="success"){const prepare=el("button","检查 / 准备目标");prepare.onclick=()=>prepareMirrorTarget(j);card.append(prepare);const b=el("button","正式推送");b.onclick=()=>submitMirror(j.resource_id,true,j.target);card.append(b);}
      if(j.publish&&j.state==="completed"&&j.conclusion==="success"&&!seenBackups.has(j.resource_id)){seenBackups.add(j.resource_id);const a=el("button","备份 Release 附件");a.onclick=()=>submitRelease(j);card.append(a);const link=el("a","历史发行归档");link.href="https://github.com/OpenSource-Vault/"+j.target+"/releases";link.target="_blank";link.rel="noopener noreferrer";card.append(link);}
      $("jobs-list").append(card);
    }
    $("jobs-notice").textContent=data.jobs.length?"":"暂无镜像任务";loadArchives();
  }catch(e){if(session===sessionEpoch&&seq===jobsEpoch)$("jobs-notice").textContent=e.message;}
}
async function loadArchives(){
 const session=sessionEpoch,seq=++archiveEpoch;
 try{
  const data=await jobRequest("/api/archives");
  if(session!==sessionEpoch||seq!==archiveEpoch||!key)return;
  $("archive-list").replaceChildren();
  for(const j of data.jobs){
   const card=el("article",undefined,"repo");
   card.append(el("strong",j.source),el("p",(j.publish?"持久归档":"仅下载验证")+" · "+j.state+(j.conclusion?" / "+j.conclusion:""),"muted"),el("p",j.archive_url?"已确认发布及清单存在":j.state==="completed"?"尚未确认持久归档（可能没有 Release 或查询失败）":"需核对运行结果","muted"));
   const log=el("a","查看 GitHub Actions");log.href=j.run_id?"https://github.com/OpenSource-Vault/vault-sync/actions/runs/"+j.run_id:"https://github.com/OpenSource-Vault/vault-sync/actions/workflows/release-archive.yml";log.target="_blank";log.rel="noopener noreferrer";card.append(log);
   if(j.archive_url){const a=el("a","打开备份文件");a.href=j.archive_url;a.target="_blank";a.rel="noopener noreferrer";card.append(a);}
   if(["submitted","unknown","dispatching"].includes(j.state)||(j.publish&&j.state==="completed"&&j.conclusion==="success"&&!j.archive_url)){const b=el("button","核对归档");b.onclick=()=>refreshRelease(j.id);card.append(b);}
   $("archive-list").append(card);
  }
  $("archive-notice").textContent=data.jobs.length?"":"暂无发行归档任务";
 }catch(e){if(session===sessionEpoch&&seq===archiveEpoch)$("archive-notice").textContent=e.message;}
}
async function submitRelease(j){
 if(!key||archiveBusy)return;
 const session=sessionEpoch;
 const confirmation=prompt("确认有权备份公开发行附件；最多512 MiB，消耗 Actions 额度，保留独立 Release 历史。输入完整目标："+j.target)||"";
 if(confirmation!==j.target)return;
 archiveBusy=true;
 try{const result=await jobRequest("/api/archives",{resourceId:j.resource_id,publish:true,confirm:confirmation});if(session!==sessionEpoch)return;await loadArchives();if(session===sessionEpoch)$("archive-notice").textContent="归档任务："+result.state+"；核对后才确认发布。";}
 catch(e){if(session===sessionEpoch)$("archive-notice").textContent=e.message;}
 finally{if(session===sessionEpoch)archiveBusy=false;}
}
async function refreshRelease(id){
 if(!key||archiveBusy)return;
 const session=sessionEpoch;archiveBusy=true;
 try{await jobRequest("/api/archives/"+id+"/refresh",{});if(session===sessionEpoch)await loadArchives();}
 catch(e){if(session===sessionEpoch)$("archive-notice").textContent=e.message;}
 finally{if(session===sessionEpoch)archiveBusy=false;}
}
$("archive-refresh").onclick=loadArchives;
async function prepareMirrorTarget(job){
  if(!key||jobBusy)return;
  const session=sessionEpoch;jobBusy=true;
  try{
    const path="/api/targets/"+job.resource_id;
    let t=await jobRequest(path);if(session!==sessionEpoch||!key)return;
    if(t.state==="not_configured"){ $("jobs-notice").textContent="自动建仓未配置管理令牌。可手动创建私有空仓库，描述："+t.description+"，关闭 Actions。";return; }
    if(t.state==="ready"){ $("jobs-notice").textContent="目标身份正确，Actions 已关闭；仍须配置推送令牌。";return; }
    if(t.state==="identity_conflict"){ $("jobs-notice").textContent="目标身份冲突，禁止修改或推送。";return; }
    const confirmName=prompt("将准备独立私有目标并关闭其 Actions。确认有权备份，输入完整目标名称："+t.target)||"";
    if(confirmName!==t.target)return;
    t=await jobRequest(path,{confirm:confirmName});
    if(session===sessionEpoch)$("jobs-notice").textContent=t.state==="ready"?"目标准备完成，Actions 已关闭；仍须配置推送令牌。":"目标未就绪，请检查。";
  }catch(e){if(session===sessionEpoch)$("jobs-notice").textContent=e.message;}
  finally{if(session===sessionEpoch)jobBusy=false;}
}
async function submitMirror(id,publish,target){
  if(!key||jobBusy)return;
  const session=sessionEpoch;let confirmation="";
  if(publish){confirmation=prompt("确认有权备份且目标私有仓库已配置。输入完整目标名称："+target)||"";if(confirmation!==target)return;}
  else if(!confirm("启动一次 GitHub Actions 验证？可能消耗组织额度，不会推送代码。"))return;
  jobBusy=true;
  try{const j=await jobRequest("/api/jobs",{resourceId:id,publish,confirm:confirmation});if(session!==sessionEpoch)return;await loadJobs();if(session===sessionEpoch)$("jobs-notice").textContent="任务状态："+j.state+"；请核对实际运行结果。";}
  catch(e){if(session===sessionEpoch)$("jobs-notice").textContent=e.message;}
  finally{if(session===sessionEpoch)jobBusy=false;}
}
async function refreshMirror(id){
  if(!key||jobBusy)return;
  const session=sessionEpoch;jobBusy=true;
  try{await jobRequest("/api/jobs/"+id+"/refresh",{});if(session===sessionEpoch)await loadJobs();}
  catch(e){if(session===sessionEpoch)$("jobs-notice").textContent=e.message;}
  finally{if(session===sessionEpoch)jobBusy=false;}
}
$("jobs-refresh").onclick=loadJobs;

const pages=["home","resources","mirrors","jobs","settings"];
function showPage(page){
  if(!pages.includes(page))return;
  for(const name of pages)$("page-"+name).hidden=name!==page;
  for(const b of $("bottom-nav").querySelectorAll("button[data-page]")){
    if(b.dataset.page===page)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current");
  }
  if(page==="mirrors")renderMirrors();
  if(page==="settings"&&key)loadConfiguration();
  window.scrollTo(0,0);
}
function renderMirrors(){
  const list=$("mirrors-list");list.replaceChildren();
  for(const r of registryRows.filter(r=>r.mode==="mirror")){
    const card=el("article",undefined,"repo");
    card.append(el("strong",r.upstream_url),el("p",r.category+" · "+(r.status==="paused"?"已暂停":"已登记 · 查看监控与任务状态"),"muted"));
    const edit=el("button","编辑登记");edit.onclick=()=>{showPage("resources");editResource(r);};card.append(edit);
    if(r.status==="registered"){const mon=el("div",undefined,"muted");const status=el("p","尚未读取监控状态");mon.append(status);const inspect=el("button","监控设置");inspect.onclick=()=>showMonitor(r,mon);const check=el("button","检查更新");check.onclick=()=>runMonitor(r,mon,true);card.append(mon,inspect,check);const verify=el("button","验证镜像");verify.onclick=()=>{showPage("jobs");submitMirror(r.id,false);};card.append(verify);}
    list.append(card);
  }
  if(!list.children.length)list.append(el("p","已加载的资源中暂无镜像登记","muted"));
  $("mirrors-more").hidden=nextOffset===null;
}
async function runMonitor(r,box,check){
  const session=sessionEpoch;try{
    box.textContent="正在查询…";
    const m=await jobRequest("/api/monitor/"+r.id+(check?"/check":""),check?{}:undefined);
    if(session!==sessionEpoch||!key||!box.isConnected)return;
    displayMonitor(box,m);
  }catch(e){if(session===sessionEpoch&&box.isConnected)box.textContent=e.message;}
}
function displayMonitor(box,m){
  const states={unchecked:"未检查",checking:"检查中",current:"引用已覆盖",changes:"发现差异",busy:"已有任务",blocked:"需要人工处理",submitted:"已尝试提交",check_failed:"检查失败"};
  const modes={off:"关闭",check:"自动检查",sync:"自动同步"};
  box.replaceChildren(el("p","监控："+modes[m.mode]+" · "+(states[m.state]||m.state),"muted"),el("p",m.detail||"尚无检查结果","muted"));
  box.append(el("p",m.backedUp?"最近正式备份任务成功":"最近正式备份尚未确认成功","muted"));
  if(!m.schedulerAvailable)box.append(el("p","自动调度未启用 · 可手动检查和同步","muted"));
  if(m.checked_at)box.append(el("p","最近检查："+new Date(m.checked_at*1000).toLocaleString(),"muted"));
}
async function showMonitor(r,box){
  if(!key||jobBusy)return;
  const session=sessionEpoch;jobBusy=true;
  try{
    const url="/api/monitor/"+r.id,m=await jobRequest(url);
    if(session!==sessionEpoch||!box.isConnected)return;
    displayMonitor(box,m);
    if(m.backedUp){const sync=el("button","立即同步");sync.onclick=()=>{showPage("jobs");submitMirror(r.id,true,m.target);};box.append(sync);}
    for(const [mode,label] of (m.schedulerAvailable?[["off","关闭监控"],["check","仅自动检查"],["sync","自动同步"]]:[["off","关闭监控"]])){
      const b=el("button",label);
      b.onclick=async()=>{
        if(!key||jobBusy)return;
        let confirmation="";
        if(mode==="sync"){confirmation=prompt("自动同步可能消耗 Actions 额度；不会强制覆盖或删除。输入完整目标名称："+m.target)||"";if(confirmation!==m.target)return;}
        jobBusy=true;
        try{const next=await jobRequest(url,{mode,confirm:confirmation});if(session===sessionEpoch&&box.isConnected)displayMonitor(box,next);}
        catch(e){if(session===sessionEpoch&&box.isConnected)box.append(el("p",e.message,"muted"));}
        finally{if(session===sessionEpoch)jobBusy=false;}
      };box.append(b);
    }
  }catch(e){if(session===sessionEpoch&&box.isConnected)box.textContent=e.message;}
  finally{if(session===sessionEpoch)jobBusy=false;}
}
let configurationSequence=0;
async function loadConfiguration(){
  const session=sessionEpoch, seq=++configurationSequence;
  $("configuration").textContent="正在实际检测服务连接…";
  $("config-refresh").disabled=true;
  try{
    const res=await fetch("/api/diagnostics",{headers:{Authorization:"Bearer "+key},cache:"no-store"});
    const data=await res.json();if(session!==sessionEpoch||seq!==configurationSequence||!key)return;
    if(!res.ok)throw Error("无法执行连接检测");
    $("configuration").replaceChildren();
    const messages={query_failed:"数据库查询失败",invalid_token_format:"令牌格式异常",invalid_token:"令牌无效或过期",permission_denied:"权限不足",rate_limited:"请求受限",organization_unavailable:"组织不可访问",request_failed:"请求失败",request_timeout:"请求超时",redirect_rejected:"跳转安全校验失败",workflow_read_failed:"无法读取工作流",workflow_not_active:"工作流未启用",invalid_workflow:"工作流响应异常"};
    for(const [name,value,success] of [["D1 数据库",data.database,"查询正常（未验证写入）"],["GitHub 读取令牌",data.githubRead,"读取正常 · "+data.githubRead.count+" 个仓库"],["Actions 任务令牌",data.githubActions,"工作流读取正常（未验证触发权限）"]]){
      const detail=value.state==="ok"?success:value.state==="missing"?"未配置":"检测失败 · "+(messages[value.code]||value.code||"未知原因")+(Number.isInteger(value.httpStatus)?" (HTTP "+value.httpStatus+")":"");
      $("configuration").append(el("p",name+"："+detail));
    }
    $("configuration").append(el("p","最近检查："+new Date(data.checkedAt).toLocaleString(),"muted"));
  }catch(e){if(session===sessionEpoch&&seq===configurationSequence&&key)$("configuration").textContent=e.message;}
  finally{if(seq===configurationSequence)$("config-refresh").disabled=false;}
}
for(const b of $("bottom-nav").querySelectorAll("button[data-page]"))b.onclick=()=>showPage(b.dataset.page);
$("mirrors-refresh").onclick=()=>loadRegistry();
$("mirrors-more").onclick=()=>loadRegistry(true);
$("config-refresh").onclick=loadConfiguration;
if("serviceWorker" in navigator&&window.isSecureContext)navigator.serviceWorker.register("/sw.js").catch(()=>{});
`;
