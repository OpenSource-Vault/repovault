export const CORE = `
"use strict";
const $ = id => document.getElementById(id);
const iconPaths={"home":"M3 10 12 3l9 7v11h-6v-7H9v7H3z","library":"M4 4h4v16H4z M10 4h4v16h-4z M16 5l4-1 3 15-4 1z","bookmark":"M6 3h12v18l-6-4-6 4z","clock":"M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18 M12 7v5l3 2","settings":"M12 3v3m0 12v3M3 12h3m12 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2 M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12","plus":"M12 5v14M5 12h14","list":"M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01","grid":"M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z","download":"M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4","search":"M10 4a6 6 0 1 0 0 12 6 6 0 0 0 0-12 M15 15l5 5","star":"m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9z","fork":"M6 4v6q0 6 6 6v4M18 4v6q0 6-6 6 M4 3h4v4H4z M16 3h4v4h-4z M10 18h4v4h-4z","mirror":"M8 8h12v12H8z M16 8V4H4v12h4","archive":"M3 4h18v5H3z M5 9v11h14V9m-9 4h4","check":"M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18 M8 12l3 3 5-6","chevron":"m9 6 6 6-6 6"};
Object.assign(iconPaths,{"refresh":"M20 10a8 8 0 1 0-1 6 M20 4v6h-6","folder":"M3 5h7l2 2h9v12H3z","phone":"M7 3h10v18H7z M11 18h2","tools":"M4 20 14 10 M14 10a5 5 0 0 0 6-6l-4 4-4-4a5 5 0 0 0 2 6 M4 4l5 5","monitor":"M3 4h18v13H3z M12 17v4m-4 0h8","globe":"M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18 M3 12h18 M12 3q8 9 0 18 M12 3q-8 9 0 18","brain":"M8 5a4 4 0 0 1 4-2v18a4 4 0 0 1-4-3 4 4 0 0 1-3-6 4 4 0 0 1 3-7 M16 5a4 4 0 0 0-4-2m4 2a4 4 0 0 1 3 7 4 4 0 0 1-3 6 4 4 0 0 1-4 3","book":"M3 4q5-1 9 2 4-3 9-2v16q-5-1-9 2-4-3-9-2z M12 6v16","game":"M7 7h10q3 0 4 6l1 4q-1 3-4 1l-3-3H9l-3 3q-3 2-4-1l1-4q1-6 4-6 M7 10v5m-2-2.5h4m7-1h.01m3 2h.01","lock":"M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3","palette":"M12 3a9 9 0 1 0 0 18h2a2 2 0 0 0 0-4h-1a2 2 0 0 1 0-4h4a4 4 0 0 0 4-4q-2-6-9-6 M7 9h.01 M10 6h.01 M15 6h.01","bolt":"M13 2 4 14h7l-1 8 10-12h-8z","puzzle":"M3 8h5V3h5q-2 5 3 5h5v5q-5-2-5 3v5h-5q2-5-3-5H3z","tag":"M3 3h8l10 10-8 8L3 11z M7 7h.01","pin":"M9 3h6l-1 6 4 4v2H6v-2l4-4z M12 15v6","filter":"M4 6h16 M7 12h10 M10 18h4"});
function iconNode(name){const ns="http://www.w3.org/2000/svg",s=document.createElementNS(ns,"svg"),p=document.createElementNS(ns,"path");for(const [k,v] of Object.entries({viewBox:"0 0 24 24",fill:"none",stroke:"currentColor","stroke-width":"1.65","stroke-linecap":"round","stroke-linejoin":"round","aria-hidden":"true"}))s.setAttribute(k,v);p.setAttribute("d",iconPaths[name]||iconPaths.grid);s.append(p);return s;}
let authenticated=false, sessionInfo=null, repos = [], generation = 0, sessionEpoch = 0, authBusy=false;
let connectionState="checking";
function connectionStatus(state){
 connectionState=state;
 const banner=$("connection-banner"),message=$("connection-message");
 const messages={checking:"正在验证连接…",offline:"网络已断开。当前页面可能已过时；联网后重新核对，不自动提交任务。",unreachable:"暂时无法连接服务器。请检查网络后重新核对。",access:"访问验证未完成。请通过原网站登录，未自动重发任何请求。"};
 banner.hidden=state==="ready";message.textContent=messages[state]||"";
 $("connection-retry").disabled=state==="checking";
}
async function transport(path,options={}){
 const url=new URL(path,location.origin),method=(options.method||"GET").toUpperCase(),write=method!=="GET"&&method!=="HEAD",epoch=sessionEpoch;
 if(url.origin!==location.origin||!url.pathname.startsWith("/api/")&&url.pathname!=="/app-info")throw Error("不受支持的服务地址");
 if(navigator.onLine===false){connectionStatus("offline");throw Error("当前离线，未发送请求");}
 const opts={...options,cache:"no-store",credentials:"same-origin",redirect:"manual"};
 let response;
 try{response=await fetch(url.href,opts);}
 catch(e){
  if(epoch===sessionEpoch)connectionStatus(navigator.onLine===false?"offline":"unreachable");
  throw Error(write?"请求结果未确认，请先核对实际状态，不要重复提交":"网络连接失败，请重试");
 }
 const type=response.headers.get("content-type")||"";
 if(response.type==="opaqueredirect"||response.status>=300&&response.status<400||!type.toLowerCase().includes("json")&&!type.toLowerCase().startsWith("text/csv")&&!type.toLowerCase().startsWith("text/markdown")){
  if(epoch===sessionEpoch)connectionStatus("access");
  throw Error(write?"服务响应未确认，请登录后先核对结果":"服务器返回非预期响应，请检查访问验证");
 }
 if(epoch===sessionEpoch)connectionStatus(navigator.onLine===false?"offline":response.status>=500?"unreachable":"ready");
 return response;
}

const mode = r => r.fork ? "fork" : r.full_name.split("/")[1].startsWith("mirror-") ? "mirror" : "other";
function el(tag,text,cls){const x=document.createElement(tag);if(text!==undefined)x.textContent=text;if(cls)x.className=cls;return x;}
let homePage=0,homeTasksExpanded=false;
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
  for(const r of paginate(rows,homePage,$("home-pager"),p=>{homePage=p;render();})){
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
    const options={headers:{},cache:"no-store"};
    const auth=await transport("/api/session",options);
    if(g!==generation)return;
    if(!auth.ok){if(auth.status===401){resetLogin("登录已过期，请重新输入访问密钥");return;}throw Error(auth.status===503?"服务端尚未配置":"无法验证访问权限");}
    sessionInfo=await auth.json();if(g!==generation)return;authenticated=true;displaySession();
    $("login").hidden=true;$("dashboard").hidden=false;$("logout").hidden=false;$("notice").textContent="";$("home-connection").textContent="已连接";$("home-connection").className="state-label success";
    loadRegistry(false,false);loadJobs();renderDashboardLibrary();
    const response=await apiFetch("/api/repositories",options);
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
function displaySession(){
 const info=$("session-info");if(!sessionInfo){info.textContent="尚未登录";return;}
 info.textContent=(sessionInfo.duration_days?sessionInfo.duration_days+" 天登录":"本次浏览器会话（最长12小时）")+" · 到期："+new Date(sessionInfo.expires_at*1000).toLocaleString();
}
function resetLogin(message){
 closeChoice();
 cancelAction();closeGlobalSearch(false);resetBackup();homePage=0;homeTasksExpanded=false;$("home-connection").textContent="未读取";$("home-connection").className="state-label";$("home-activity").replaceChildren();$("home-pager").replaceChildren();
 generation++;sessionEpoch++;authenticated=false;sessionInfo=null;repos=[];$("list").replaceChildren();resetRegistry();resetJobs();showPage("home");$("configuration").replaceChildren();$("dashboard").hidden=true;$("logout").hidden=true;$("login").hidden=false;$("notice").textContent=message;$("connect").disabled=false;$("refresh").disabled=false;$("key").value="";$("revoke-key").value="";$("revoke-notice").textContent="";$("session-security").open=false;displaySession();
}
$("login-duration").onchange=()=>{$("login-custom").hidden=$("login-duration").value!=="custom";};
async function connect(){
 if(authBusy)return;
 const duration=$("login-duration").value,days=duration==="custom"?Number($("login-days").value):Number(duration);
 if(!Number.isInteger(days)||days<0||days>90||(duration==="custom"&&days<1)){$("notice").textContent="请输入1至90天";return;}
 const value=$("key").value;if(value.length<32||value.length>1017){$("notice").textContent="访问密钥须为32至1017字符";return;}
 $("key").value="";authBusy=true;$("connect").disabled=true;$("notice").textContent="正在登录…";
 try{
  const res=await transport("/api/session",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({key:value,days}),cache:"no-store"});
  if(!res.ok){const data=await res.json();throw Error(data.error||"登录失败");}
  sessionEpoch++;await load();
 }catch(e){$("notice").textContent=e.message;}
 finally{authBusy=false;$("connect").disabled=false;}
}
async function logout(){
 if(authBusy)return;authBusy=true;$("logout").disabled=true;
 try{
  const res=await transport("/api/session",{method:"DELETE",cache:"no-store"});
  if(!res.ok)throw Error("退出未确认，请重试");
  resetLogin("已退出 · 登录会话已撤销");
 }catch(e){$("notice").textContent=e.message;}
 finally{authBusy=false;$("logout").disabled=false;}
}
async function revokeAll(){
 if(authBusy||!authenticated)return;
 const session=sessionEpoch,value=$("revoke-key").value;
 $("revoke-key").value="";
 if(value.length<32||value.length>1017){$("revoke-notice").textContent="请输入有效访问密钥";return;}
 authBusy=true;$("revoke-all").disabled=true;
 try{
  if(!await askAction("撤销全部应用登录","确认退出所有 RepoVault 应用会话？不会取消备份或撤销 Cloudflare/GitHub 凭据。")||session!==sessionEpoch||!authenticated)return;
  const res=await transport("/api/session/revoke-all",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({key:value,confirm:"revoke-all-sessions"}),cache:"no-store"});
  if(session!==sessionEpoch)return;
  if(!res.ok)throw Error("撤销未确认，请核对登录状态或重新输入密钥。");
  const data=await res.json();if(data.revoked!==true)throw Error("撤销未确认");
  resetLogin("已撤销全部应用登录会话，请重新登录");
 }catch(e){if(session===sessionEpoch)$("revoke-notice").textContent=e.message;}
 finally{authBusy=false;$("revoke-all").disabled=false;}
}
$("revoke-all").onclick=revokeAll;
async function apiFetch(path,options){
 const session=sessionEpoch;
 const response=await transport(path,options);
 if(response.status===401&&authenticated&&session===sessionEpoch)resetLogin("登录已过期，请重新输入访问密钥");
 return response;
}
async function restoreLogin(){
 if(authBusy)return;
 if(navigator.onLine===false){connectionStatus("offline");return;}
 connectionStatus("checking");const session=sessionEpoch;
 authBusy=true;$("connect").disabled=true;
 try{
  const res=await transport("/api/session",{cache:"no-store"});
  if(session!==sessionEpoch)return;
  if(res.ok){if(authenticated){const info=await res.json();if(session!==sessionEpoch||!authenticated)return;sessionInfo=info;displaySession();}else await load();}
  else if(res.status===401&&authenticated)resetLogin("登录已过期，请重新输入访问密钥");
  else if(res.status!==401)$("notice").textContent=authenticated?"暂时无法检查登录状态，保留当前页面，请稍后重试":"无法检查登录状态，请重新登录";
 }catch{if(session===sessionEpoch)$("notice").textContent=authenticated?"连接暂时中断，保留当前页面，请稍后重试":"暂时无法连接，请重试";}
 finally{authBusy=false;$("connect").disabled=false;}
}
$("connect").onclick=connect;
$("key").onkeydown=e=>{if(e.key==="Enter")connect();};
$("refresh").onclick=load;
$("search").oninput=()=>{homePage=0;render();};$("filter").onchange=()=>{homePage=0;render();};
$("logout").onclick=logout;
let registryGeneration=0, nextOffset=null, saving=false, editingId=null, registryRows=[];
function clearEdit(){ $("resource-extra").open=false;editingId=null;$("source").disabled=false;$("register").textContent="保存登记";$("cancel-edit").hidden=true;$("resource-status").value="registered";$("resource-status").disabled=true;for(const id of ["source","category","tags","notes"])$(id).value="";$("mode").value="star";}
function editResource(r){if(saving)return;editingId=r.id;openResource("form");$("resource-extra").open=true;$("source").value=r.upstream_url;$("source").disabled=true;$("mode").value=r.mode;$("category").value=r.category;$("tags").value=r.tags;$("notes").value=r.notes;$("resource-status").disabled=false;$("resource-status").value=r.status;$("register").textContent="保存修改";$("cancel-edit").hidden=false;$("source").scrollIntoView({block:"center"});}
$("resource-status").disabled=true;$("cancel-edit").onclick=()=>{if(!saving){clearEdit();returnResource();}};
function resetRegistry(){
  managementBusy=false;discoverEpoch++;$("bulk-urls").value="";$("bulk-category").value="";clearBulkPreview();$("bulk-limit").value="1000";$("discover-query").value="";$("discover-category").value="";$("discover-list").replaceChildren();$("discover-pager").replaceChildren();
  discoveryReturn=null;resourceReturn=null;settingsReturn="main";resourceOwner="resources";onlineDiscoveryEpoch++;$("online-discovery-panel").replaceChildren();automationEpoch++;$("automation-panel").replaceChildren();resetManageBackup();libraryEpoch++;dashboardLibraryEpoch++;$("home-library-summary").replaceChildren();$("home-recent").replaceChildren();$("library-panel").replaceChildren();registryGeneration++;nextOffset=null;saving=false;registryRows=[];renderMirrors();clearEdit();
  $("registry-list").replaceChildren();$("registry-notice").textContent="";resourceView="menu";mirrorView="menu";resourceDetail=mirrorDetail=null;renderResource();renderMirrors();
  $("registry-more").hidden=true;$("register").disabled=false;
  for(const id of ["source","category","tags","notes"])$(id).value="";
  $("mode").value="star";
}
async function loadRegistry(append=false,refreshDashboard=true){
  const g=++registryGeneration, session=sessionEpoch, offset=append?nextOffset:0;
  if(offset===null)return;
  $("registry-more").hidden=true;
  $("registry-notice").textContent="读取登记记录…";
  try{
    const res=await apiFetch("/api/resources?offset="+offset,{headers:{},cache:"no-store"});
    const data=await res.json();if(g!==registryGeneration||session!==sessionEpoch||!authenticated)return;
    if(!res.ok)throw Error(res.status===503?"数据库尚未配置":"无法读取登记记录");
    if(!append)registryRows=[];registryRows.push(...data.resources);
    nextOffset=data.nextOffset;if(currentPage==="resources"&&resourceView==="all")renderResource();renderMirrors();
    $("registry-notice").textContent=registryRows.length?"":"尚未登记资源";if(refreshDashboard)renderDashboardLibrary();
  }catch(e){if(g===registryGeneration&&session===sessionEpoch)$("registry-notice").textContent=e.message;}
}
async function saveResource(){
  if(saving||!authenticated)return;
  const session=sessionEpoch;saving=true;$("register").disabled=true;
  try{
    const id=editingId;const data={status:$("resource-status").value,url:$("source").value,mode:$("mode").value,category:$("category").value.trim()||"other",tags:$("tags").value,notes:$("notes").value};
    const res=await apiFetch(id===null?"/api/resources":"/api/resources/"+id,{method:id===null?"POST":"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});
    if(session!==sessionEpoch||!authenticated)return;
    if(!res.ok)throw Error(res.status===409?"这个仓库已登记":res.status===503?"数据库尚未配置":res.status===400?"请检查仓库链接和字段长度":"保存失败");
    clearEdit();await loadRegistry();if(session===sessionEpoch&&authenticated&&resourceView==="form")returnResource();
    if(session===sessionEpoch)$("registry-notice").textContent="保存成功（未触发备份）";
  }catch(e){if(session===sessionEpoch)$("registry-notice").textContent=e.message;}
  finally{if(session===sessionEpoch){saving=false;$("register").disabled=false;}}
}
$("register").onclick=saveResource;$("registry-refresh").onclick=()=>resourceView==="library"?libraryRefresh?.():resourceView==="discovery"?onlineDiscoveryRefresh?.():resourceView==="automation"?automationRefresh?.():loadRegistry();$("registry-more").onclick=()=>loadRegistry(true);

async function exportRegistry(format){
  if(!authenticated)return;
  const session=sessionEpoch;
  try{
    const response=await apiFetch("/api/resources/export?format="+format,{headers:{},cache:"no-store"});
    if(!response.ok)throw Error("导出失败，请检查数据库及记录数量");
    const blob=await response.blob();if(session!==sessionEpoch||!authenticated)return;
    const url=URL.createObjectURL(blob), a=document.createElement("a");a.href=url;a.download="repovault."+format;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }catch(e){if(session===sessionEpoch)$("registry-notice").textContent=e.message;}
}
for(const format of ["json","csv","md"])$("export-"+format).onclick=()=>exportRegistry(format);
let jobsEpoch=0, jobBusy=false, mirrorJobs=[],archiveJobs=[],jobScroll=0;
const jobFeeds={mirror:"",archive:""},archiveChecks=new Map();
let resourceView="menu",mirrorView="menu",jobView="menu",jobStatus="all",resourceDetail=null,mirrorDetail=null,jobDetail=null,resourcePage=0,mirrorPage=0,jobPage=0;
let archiveEpoch=0,archiveBusy=false,wizardEpoch=0,wizardProject=null,wizardStep="projects",wizardPage=1,wizardRelease=0,wizardLabel="";
let wizardOrigin="versions",wizardProjectPage=1,wizardVersionPage=1;
const wizardPicked=new Map();
function resetJobs(){jobFeeds.mirror=jobFeeds.archive="";archiveChecks.clear();$("job-query").value="";$("job-feed").textContent="";wizardEpoch++;wizardPicked.clear();wizardProject=null;wizardStep="projects";$("archive-screen").replaceChildren();mirrorJobs=[];archiveJobs=[];jobView="menu";jobDetail=null;renderJobMenu();jobsEpoch++;archiveEpoch++;archiveBusy=false;$("archive-list").replaceChildren();$("archive-notice").textContent="";jobBusy=false;$("jobs-list").replaceChildren();$("jobs-notice").textContent="";}
async function jobRequest(path,body){
  const opts={headers:{},cache:"no-store"};
  if(body!==undefined){opts.method="POST";opts.headers["Content-Type"]="application/json";opts.body=JSON.stringify(body);}
  const res=await apiFetch(path,opts),data=await res.json();
  if(!res.ok)throw Error(data.error||"任务请求失败");
  return data;
}
// Read the two feeds independently. A mirror outage must not hide archive evidence.
function loadJobs(){return Promise.all([loadMirrorJobs(),loadArchives()]);}
function showFeed(){
 const name=jobView==="archive"?"archive":"mirror";
 $("job-feed").textContent=jobFeeds[name];
 $("job-feed").hidden=jobView==="archive-create"||!jobFeeds[name];
}
function renderFeed(kind){
 if(jobView!=="menu"&&jobView!=="archive-create"&&(jobView==="archive")!==(kind==="archive")){
  renderHomeActivity();renderTaskShortcuts();return;
 }
 renderJobMenu();
}
async function loadMirrorJobs(){
 const session=sessionEpoch,seq=++jobsEpoch;
 const current=()=>session===sessionEpoch&&seq===jobsEpoch&&authenticated;
 jobFeeds.mirror="正在读取镜像任务…";showFeed();
 try{
  const data=await jobRequest("/api/jobs");
  if(!current())return;
  if(!Array.isArray(data.jobs))throw Error("镜像任务列表格式异常");
  mirrorJobs=data.jobs;jobFeeds.mirror="";renderFeed("mirror");
 }catch(e){if(current()){jobFeeds.mirror="镜像任务未更新，请重新读取。"+e.message;showFeed();}}
}
function taskOutcome(j){
 if(j.state!=="completed")return ({dispatching:"提交中",submitted:"已受理，等待核对",unknown:"提交结果未知",rejected:"请求被拒绝"})[j.state]||"尚待核对";
 return ({success:"执行成功",failure:"执行失败",cancelled:"已取消",timed_out:"执行超时",skipped:"已跳过",neutral:"无明确结果",stale:"已过期",action_required:"需要人工处理",startup_failure:"启动失败",publish_unverified:"推送未核实"})[j.conclusion]||"结果未确认";
}
function jobIdentity(j,kind){
 const box=el("div",undefined,"job-identity");
 box.append(el("strong",j.source),el("p",kind+" · "+taskOutcome(j),"muted"),el("p","目标："+j.target,"muted"),el("p","请求编号："+j.id,"muted"));
 return box;
}
function taskEvidence(j,archive=false){
 const section=el("section",undefined,"task-evidence"),steps=el("div",undefined,"task-steps");section.append(el("h3","执行与核验"),el("p","以下仅反映已记录证据，不代表全部历史数据完整。","muted"));
 const step=(label,description,state)=>{const row=el("div",undefined,"task-step");row.append(el("span",state==="yes"?"✓":state==="no"?"!":"·","task-step-dot "+state),el("div"));row.lastChild.append(el("strong",label),el("p",description,"muted"));steps.append(row);};
 step("任务提交",j.run_id?"已关联 GitHub Actions":"尚未关联运行编号",j.run_id?"yes":"unknown");
 step("执行结果",taskOutcome(j),j.state==="completed"?(j.conclusion==="success"?"yes":"no"):"unknown");
 if(archive)step("归档清单",!j.publish?"仅验证下载，不发布清单":j.archive_url?"已记录清单链接，需进一步校验":"尚未确认清单",j.archive_url?"yes":"unknown");else step(j.publish?"正式推送":"克隆验证",j.conclusion==="success"&&j.state==="completed"?"任务记录报告成功，实际覆盖以核验为准":"尚未确认成功",j.conclusion==="success"&&j.state==="completed"?"yes":"unknown");
 step("独立恢复","此处没有独立恢复结果，不将任务成功视作恢复验收。","unknown");section.append(steps);return section;
}
function renderMirrorJob(j,card){
      card.append(jobIdentity(j,j.publish?"正式推送":"仅验证"),taskEvidence(j));
      if(!j.run_id){const a=el("a","查看 GitHub 工作流记录");a.href="https://github.com/OpenSource-Vault/vault-sync/actions/workflows/manual-mirror.yml";a.target="_blank";a.rel="noopener noreferrer";card.append(a);}if(j.run_id){const a=el("a","查看 GitHub Actions");a.href="https://github.com/OpenSource-Vault/vault-sync/actions/runs/"+j.run_id;a.target="_blank";a.rel="noopener noreferrer";card.append(a);}
      if(["submitted","unknown","dispatching"].includes(j.state)){const b=el("button","核对运行状态");b.onclick=()=>refreshMirror(j.id);card.append(b);}
      if(!j.publish&&j.state==="completed"&&j.conclusion==="success"){const targetVisibility=el("select");targetVisibility.setAttribute("aria-label","目标仓库可见性");for(const [v,n] of [["private","私有仓库（默认）"],["public","公开仓库"]]){const o=el("option",n);o.value=v;targetVisibility.append(o);}const prepare=el("button","检查 / 准备目标");prepare.onclick=()=>prepareMirrorTarget(j,targetVisibility.value);card.append(el("p","新建目标仓库可见性","muted"),targetVisibility,prepare);const b=el("button","正式推送");b.onclick=()=>submitMirror(j.resource_id,true,j.target);card.append(b);}
      if(j.publish&&j.state==="completed"&&j.conclusion==="success" ){const sync=el("button","立即同步代码");sync.onclick=()=>submitMirror(j.resource_id,true,j.target);card.append(sync);const recovery=el("a","独立恢复验证（GitHub Actions）");recovery.href="https://github.com/OpenSource-Vault/vault-sync/actions/workflows/recovery-check.yml";recovery.target="_blank";recovery.rel="noopener noreferrer";card.append(recovery);const a=el("button","备份 Release 附件");a.onclick=()=>openReleasePicker(j,card);card.append(a);const link=el("a","历史发行归档");link.href="https://github.com/OpenSource-Vault/"+j.target+"/releases";link.target="_blank";link.rel="noopener noreferrer";card.append(link);}
}
function checkArchive(id){
 // Manual and background reads for the same request share a single reconciliation.
 if(!archiveChecks.has(id)){
  const pending=jobRequest("/api/archives/"+id+"/refresh",{}).finally(()=>{
   if(archiveChecks.get(id)===pending)archiveChecks.delete(id);
  });
  archiveChecks.set(id,pending);
 }
 return archiveChecks.get(id);
}
async function loadArchives(){
 const session=sessionEpoch,seq=++archiveEpoch;
 const current=()=>session===sessionEpoch&&seq===archiveEpoch&&authenticated;
 jobFeeds.archive="正在读取归档记录…";showFeed();
 try{
  const data=await jobRequest("/api/archives");
  if(!current())return;
  if(!Array.isArray(data.jobs))throw Error("归档列表格式异常");
  archiveJobs=data.jobs;jobFeeds.archive="";renderFeed("archive");
  const pending=archiveJobs.find(j=>j.run_id&&["submitted","unknown","dispatching"].includes(j.state));
  if(pending&&!archiveBusy){
   try{
    const updated=await checkArchive(pending.id);
    if(!current())return;
    if(updated.id!==pending.id||updated.run_id!==pending.run_id)throw Error("运行编号不一致，请核对原请求");
    archiveJobs=archiveJobs.map(j=>j.id===updated.id?{...j,...updated}:j);renderFeed("archive");
   }catch(e){if(current()){jobFeeds.archive="自动核对未完成："+e.message;showFeed();}}
  }
 }catch(e){if(current()){jobFeeds.archive="归档记录未更新，请重新读取。"+e.message;showFeed();}}
}
function renderArchiveJob(j,card){
   card.append(jobIdentity(j,j.publish?"持久归档":"仅下载验证"),taskEvidence(j,true));
   const log=el("a","查看 GitHub Actions");log.href=j.run_id?"https://github.com/OpenSource-Vault/vault-sync/actions/runs/"+j.run_id:"https://github.com/OpenSource-Vault/vault-sync/actions/workflows/release-archive.yml";log.target="_blank";log.rel="noopener noreferrer";card.append(log);
   if(j.archive_url&&j.conclusion!=="success"){card.append(el("p","批次已保存索引；可继续选择范围。新批次会核验既有附件，相同内容尽量复用；无上游哈希时仍需下载验证。","muted"));const retry=el("button","继续备份（核验已有附件）");retry.onclick=()=>startArchive(j);card.append(retry);}
   if(j.archive_url){const a=el("a","打开归档清单（下载 manifest.json）");a.href=j.archive_url;a.target="_blank";a.rel="noopener noreferrer";card.append(a);}
   if(["submitted","unknown","dispatching"].includes(j.state)||(j.publish&&j.state==="completed"&&!j.archive_url)){const b=el("button","核对归档");b.onclick=()=>refreshRelease(j.id);card.append(b);}
   card.append(el("p",j.release_id?"发行 ID "+j.release_id+(j.asset_id?" · 附件 ID "+j.asset_id:" · 整个发行版"):"全部/选定发行版本批次（旧任务可能为全量模式）","muted"));
}
async function submitRelease(j,releaseId,assetId,label,batchIds=[]){
 if(!authenticated||archiveBusy)return;
 const session=sessionEpoch;
 if(!await askAction("备份发行附件","确认有权备份 "+label+"？"+(releaseId?"单次最多512 MiB。":"按版本独立处理，全部模式最多100版、选择模式最多20版、总尝试下载4 GiB；失败版本不会影响已完成版本；相同附件通过清单核验后复用。")+"消耗 Actions 额度。目标："+j.target)||session!==sessionEpoch||!authenticated||archiveBusy)return;
 const confirmation=j.target;
 wizardEpoch++;wizardPicked.clear();wizardProject=null;
 showPage("jobs");openJobs("archive");
 archiveBusy=true;
 try{const result=await jobRequest("/api/archives",{resourceId:j.resource_id,publish:true,confirm:confirmation,releaseId,assetId,batchIds});if(session!==sessionEpoch)return;openJobs("archive");await loadArchives();if(session===sessionEpoch)$("archive-notice").textContent=result.detail||"归档任务："+result.state+"；核对后才确认发布。";}
 catch(e){if(session===sessionEpoch)$("archive-notice").textContent=e.message;}
 finally{if(session===sessionEpoch)archiveBusy=false;}
}
async function refreshRelease(id){
 if(!authenticated||archiveBusy)return;
 const session=sessionEpoch;archiveBusy=true;
 $("archive-notice").textContent="正在核对归档…";
 try{await checkArchive(id);if(session===sessionEpoch){$("archive-notice").textContent="";await loadArchives();}}
 catch(e){if(session===sessionEpoch)$("archive-notice").textContent=e.message;}
 finally{if(session===sessionEpoch)archiveBusy=false;}
}
async function prepareMirrorTarget(job,visibility="private"){
  if(!authenticated||jobBusy)return;
  const session=sessionEpoch;jobBusy=true;
  try{
    const path="/api/targets/"+job.resource_id;
    let t=await jobRequest(path);if(session!==sessionEpoch||!authenticated)return;
    if(t.state==="not_configured"){ $("jobs-notice").textContent="自动建仓未配置管理令牌。可手动创建私有空仓库，描述："+t.description+"，关闭 Actions。";return; }
    if(t.state==="ready"){ $("jobs-notice").textContent="目标身份正确（"+(t.visibility==="public"?"公开":"私有")+"），Actions 已关闭；不会修改已有仓库可见性。";return; }
    if(t.state==="identity_conflict"){ $("jobs-notice").textContent="目标身份冲突，禁止修改或推送。";return; }
    if(!await askAction("准备镜像","确认有权备份，并创建"+(visibility==="public"?"公开":"私有")+"仓库且关闭 Actions？目标："+t.target+(visibility==="public"?"。代码、历史和发行附件将可公开访问，仅在具有再分发权限时继续。":""))||session!==sessionEpoch||!authenticated)return;
    const confirmName=t.target;
    t=await jobRequest(path,{confirm:confirmName,visibility:t.visibility||visibility,publicConsent:(t.visibility||visibility)==="public"});
    if(session===sessionEpoch)$("jobs-notice").textContent=t.state==="ready"?"目标准备完成，Actions 已关闭；仍须配置推送令牌。":"目标未就绪，请检查。";
  }catch(e){if(session===sessionEpoch)$("jobs-notice").textContent=e.message;}
  finally{if(session===sessionEpoch)jobBusy=false;}
}
async function submitMirror(id,publish,target){
  if(!authenticated||jobBusy)return;
  const session=sessionEpoch;let confirmation="";
  if(publish){if(!await askAction("正式推送","确认有权备份并推送至已核验目标："+target+"？不会强制覆盖或删除引用。")||session!==sessionEpoch||!authenticated||jobBusy)return;confirmation=target;}
  else if(!await askAction("验证镜像","启动一次 GitHub Actions 验证？可能消耗组织额度，不会推送代码。")||session!==sessionEpoch||!authenticated||jobBusy)return;
  jobBusy=true;
  try{const j=await jobRequest("/api/jobs",{resourceId:id,publish,confirm:confirmation});if(session!==sessionEpoch)return;showPage("jobs");openJobs(publish?"publish":"validate");await loadJobs();if(session===sessionEpoch)$("jobs-notice").textContent=j.detail||"任务状态："+j.state+"；请核对实际运行结果。";}
  catch(e){if(session===sessionEpoch)$("jobs-notice").textContent=e.message;}
  finally{if(session===sessionEpoch)jobBusy=false;}
}
async function refreshMirror(id){
  if(!authenticated||jobBusy)return;
  const session=sessionEpoch;jobBusy=true;
  $("jobs-notice").textContent="正在核对运行…";
  try{await jobRequest("/api/jobs/"+id+"/refresh",{});if(session===sessionEpoch){$("jobs-notice").textContent="";await loadMirrorJobs();}}
  catch(e){if(session===sessionEpoch)$("jobs-notice").textContent=e.message;}
  finally{if(session===sessionEpoch)jobBusy=false;}
}
$("jobs-refresh").onclick=()=>jobView==="archive"?loadArchives():jobView==="menu"?loadJobs():loadMirrorJobs();

const pages=["home","resources","manage","mirrors","jobs","settings"];
let currentPage="home",discoveryReturn=null,resourceReturn=null,settingsReturn="main",resourceOwner="resources";
function syncMainNav(){const page=currentPage==="resources"?resourceOwner:["mirrors","jobs"].includes(currentPage)?"manage":currentPage;for(const b of $("bottom-nav").querySelectorAll("button[data-page]")){if(b.dataset.page===page)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current");}}
function managedResource(view,setup){resourceOwner="manage";resourceView=view;showPage("resources",{skipLibrary:true});resourceFrom(view,()=>showPage("manage"),setup);}
function managedTaxonomy(kind){resourceOwner="manage";resourceView="library";showPage("resources",{skipLibrary:true});resourceReturn=()=>showPage("manage");openLibrary({taxonomy:kind});}
function returnResource(){if(resourceView==="inventory"&&inventoryOffset!==null){loadInventoryProjects(inventoryOffset);return;}if(resourceView==="automation"&&automationBack?.())return;if(resourceView==="discovery"&&discoveryReturn){const back=discoveryReturn;discoveryReturn=null;back();return;}if(resourceReturn){const back=resourceReturn;resourceReturn=null;back();return;}clearEdit();resourceOwner="resources";resourceView="menu";showPage("resources");}
function resourceFrom(view,back,setup){resourceReturn=back;openResource(view);if(setup)setup();}
function showPage(page,options={}){
 closeChoice();
  if(!pages.includes(page))return;
  if(globalSearchOpen)closeGlobalSearch(false);
  if(page!=="resources"){clearIndexPreview();if(currentPage==="resources"){libraryEpoch++;onlineDiscoveryEpoch++;automationEpoch++;libraryRefresh=null;onlineDiscoveryRefresh=null;automationRefresh=null;automationBack=null;for(const id of ["library-panel","online-discovery-panel","automation-panel"])$(id).replaceChildren();resourceView="menu";}}
  if(currentPage==="settings"&&page!=="settings"){$("revoke-key").value="";$("revoke-notice").textContent="";$("session-security").open=false;clearMaintenance();}
  if(currentPage==="manage"&&page!=="manage"){manageRuntimeEpoch++;}
  currentPage=page;
  for(const name of pages)$("page-"+name).hidden=name!==page;
  syncMainNav();
  document.querySelector(".intro").hidden=page!=="home";
  if(page==="resources"){if(!options.skipLibrary&&authenticated&&(resourceView==="menu"||resourceView==="library")){openLibrary();}else renderResource();}
  if(page==="manage"&&authenticated){renderManageBackup();if($("manage-runtime").open)loadManageRuntime();}
  if(page==="mirrors")renderMirrors();
  if(page==="jobs")renderJobMenu();
  if(page==="settings"&&authenticated)openSettings("main");
  syncChoices();window.scrollTo(0,0);
}
const resourceModes=[["star","星标收藏","star","链接与备注"],["fork","Fork","fork","派生项目登记"],["mirror","独立镜像","mirror","Git 历史与同步"],["snapshot","历史快照","archive","归档计划"]];
const modeLabel=v=>resourceModes.find(x=>x[0]===v)?.[1]||v;
function menuTile(label,icon,detail,action){const b=el("button");const mark=el("span",undefined,"menu-icon");mark.append(iconNode(icon));b.append(mark,el("strong",label),el("small",detail));b.onclick=action;return b;}
function paginate(rows,page,pager,setPage){
 const n=Math.max(1,Math.ceil(rows.length/12)),p=Math.min(page,n-1);pager.replaceChildren();
 if(n>1){const prev=el("button","上一页"),next=el("button","下一页");prev.disabled=p===0;next.disabled=p>=n-1;prev.onclick=()=>setPage(p-1);next.onclick=()=>setPage(p+1);pager.append(prev,el("span",(p+1)+" / "+n,"muted"),next);}
 return rows.slice(p*12,p*12+12);
}
function compactRow(title,subtitle,open){const card=el("button",undefined,"repo compact clickable-card"),main=el("span",undefined,"item-main");card.type="button";main.append(el("strong",title),el("span",subtitle,"muted row-subtitle"));card.append(main,iconNode("chevron"));card.onclick=open;return card;}
function resourceMatches(r,q){return [r.upstream_url,r.category,r.tags,r.notes,modeLabel(r.mode)].join(" ").toLowerCase().includes(q.toLowerCase());}
function openResource(view){clearIndexPreview();resourceView=view;resourceDetail=null;resourcePage=0;renderResource();syncChoices();window.scrollTo(0,0);}
function renderResource(){
 const menu=$("resource-menu"),body=$("resource-body"),list=$("registry-list");menu.hidden=resourceView!=="menu";body.hidden=resourceView==="menu";menu.replaceChildren();
 $("registry-refresh").hidden=!["all","library","discovery"].includes(resourceView);$("resource-back").hidden=resourceView==="library";$("resource-back").textContent=resourceDetail!==null?"‹ 返回资源列表":resourceView==="discovery"?"‹ 返回上一页":resourceReturn?"‹ 返回上一页":"‹ 返回资源库";
 $("resource-title").textContent=resourceView==="form"?(editingId?"编辑资源":"添加资源"):resourceView==="all"?"全部登记":resourceView==="library"?"资源库":resourceView==="bulk"?"批量添加":resourceView==="index"?"独立索引备份":resourceView==="index-history"?"历史快照与恢复":resourceView==="inventory"?"备份清单":resourceView==="sync-status"?"同步与更新提醒":resourceView==="export"?"导出资料":resourceView==="coverage"?"项目备份完整性":resourceView==="automation"?"自动化备份中心":resourceView==="discovery"?"项目发现":"资源库";
 if(resourceView!=="library"){$("library-panel").hidden=true;$("library-panel").replaceChildren();}
 $("online-discovery-panel").hidden=resourceView!=="discovery";
 if(resourceView!=="discovery"){$("online-discovery-panel").replaceChildren();onlineDiscoveryEpoch++;}
 $("automation-panel").hidden=resourceView!=="automation";
 if(resourceView!=="automation")$("automation-panel").replaceChildren();
 if(resourceView==="menu"){
  return;
 }
 $("library-panel").hidden=resourceView!=="library";
 $("resource-form").hidden=resourceView!=="form";
 $("resource-bulk").hidden=resourceView!=="bulk";$("index-panel").hidden=resourceView!=="index";$("index-history-panel").hidden=resourceView!=="index-history";$("inventory-panel").hidden=resourceView!=="inventory";$("sync-status-panel").hidden=resourceView!=="sync-status";$("coverage-panel").hidden=resourceView!=="coverage";
 $("resource-results").hidden=!["all","export"].includes(resourceView);
 $("resource-search").hidden=resourceView!=="all"||resourceDetail!==null;
 $("resource-exports").hidden=resourceView!=="export";
 $("registry-more").hidden=resourceView!=="all"||resourceDetail!==null||nextOffset===null;
 list.replaceChildren();$("resource-pager").replaceChildren();
 if(resourceView!=="all")return;
 const selected=registryRows.find(r=>r.id===resourceDetail);
 if(selected){const card=resourceCard(selected,false);list.append(card);return;}
 const rows=registryRows.filter(r=>resourceMatches(r,$("resource-search").value));
 for(const r of paginate(rows,resourcePage,$("resource-pager"),p=>{resourcePage=p;renderResource();}))list.append(compactRow(r.upstream_url.replace("https://github.com/",""),modeLabel(r.mode)+" · "+r.category+" · "+(r.status==="paused"?"已暂停":"已登记"),()=>{resourceDetail=r.id;renderResource();window.scrollTo(0,0);}));
 if(!rows.length)list.append(el("p","没有匹配的已加载资源","muted"));
}

let dashboardLibraryEpoch=0;
async function renderDashboardLibrary(){
 if(!authenticated)return;
 const seq=++dashboardLibraryEpoch,session=sessionEpoch,summary=$("home-library-summary"),recent=$("home-recent");
 const valid=()=>authenticated&&seq===dashboardLibraryEpoch&&session===sessionEpoch;
 try{
  const [data,rows]=await Promise.all([jobRequest("/api/library"),jobRequest("/api/library/search?sort=recent")]);if(!valid())return;
  const grid=el("div",undefined,"dashboard-metrics");
  for(const [title,value,ic] of [["已登记资源",data.total,"library"],["分类",data.categories.length,"folder"],["标签",data.tags.length,"tag"]]){
   const tile=el("div",undefined,"dashboard-metric");tile.append(iconNode(ic),el("strong",String(value)),el("span",title,"muted"));grid.append(tile);
  }
  summary.replaceChildren(grid,libraryBreakdown(data));
  const head=el("div",undefined,"section-head");head.append(el("h3","最近收藏"));recent.replaceChildren(head);
  for(const row of rows.resources.slice(0,3)){
   const item=compactRow(row.upstream_url.replace("https://github.com/",""),modeLabel(row.mode)+" · "+row.category,()=>{resourceOwner="home";resourceView="library";showPage("resources",{skipLibrary:true});openLibrary({detail:row,back:()=>showPage("home")});});
   item.prepend(iconNode(({star:"star",mirror:"mirror",fork:"fork"})[row.mode]||"bookmark"));recent.append(item);
  }
  if(!rows.resources.length)recent.append(el("p","还没有登记资源，可先添加或批量导入。","muted"));
 }catch(e){if(valid()){
  const retry=el("button","重新读取资源统计");retry.onclick=()=>{retry.disabled=true;renderDashboardLibrary();};
  summary.replaceChildren(el("p","资源统计暂不可用","muted"),retry);recent.replaceChildren(el("p","资源读取失败，请刷新重试。","muted"));
 }}
}

let libraryEpoch=0,libraryRefresh=null;
`;
