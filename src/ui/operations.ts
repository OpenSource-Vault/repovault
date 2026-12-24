export const OPERATIONS = `function resourceCard(r,mirror,back){
 const card=el("article",undefined,"repo detail-card resource-profile"),link=el("a","打开 GitHub 原始仓库 ›"),hero=el("div",undefined,"detail-hero"),body=el("div");
 const mode={star:["bookmark","teal"],mirror:["mirror","blue"],fork:["fork","indigo"],snapshot:["archive","amber"]}[r.mode]||["folder","teal"];
 const mark=sectionSymbol(...mode);
 body.append(el("h2",r.upstream_url.replace("https://github.com/","")),el("p",modeLabel(r.mode)+" · "+(r.status==="paused"?"已暂停":"已登记"),"muted"));
 hero.append(mark,body);card.append(hero);
 link.href=r.upstream_url;link.target="_blank";link.rel="noopener noreferrer";
 const info=el("section",undefined,"detail-group"),classification=el("div",undefined,"detail-group-row"),notes=el("div",undefined,"detail-group-row"),tags=el("div",undefined,"detail-tags");
 classification.append(el("h3","分类与标签"),el("p",r.category||"未分类"));
 for(const tag of String(r.tags||"").split(",").map(s=>s.trim()).filter(Boolean))tags.append(el("span",tag,"tag"));
 if(!tags.children.length)tags.append(el("span","无标签","muted"));
 classification.append(tags);notes.append(el("h3","个人备注"),el("p",r.notes||"无备注","detail-note"));info.append(classification,notes);card.append(link,info);
 const detailBack=()=>{if(back){back();return;}if(mirror){showPage("mirrors");return;}resourceOwner="resources";resourceView="menu";showPage("resources");};
 const openContext=(view,setup)=>{if(mirror)resourceOwner="manage";resourceView=view;showPage("resources",{skipLibrary:true});resourceFrom(view,detailBack,setup);};
 const edit=el("button","编辑资料 / 暂停管理","profile-edit");edit.onclick=()=>openContext("form",()=>editResource(r));card.append(edit);
 const metadataGroup=el("section",undefined,"detail-group project-metadata-group"),metadataHead=el("div",undefined,"detail-group-row"),metadata=el("div",undefined,"detail-metadata-body");
 metadataHead.append(el("h3","项目资料"),metadata);metadata.append(el("p","从公开 GitHub 读取","muted"));
 const read=el("button","获取 / 更新项目资料"),readRow=el("div",undefined,"detail-group-row detail-group-action");read.onclick=()=>readMetadata(r,metadata);readRow.append(read);metadataGroup.append(metadataHead,readRow);card.append(metadataGroup);
 if(r.checked_at)showMetadata(r,metadata);else loadCachedMetadata(r,metadata);
 const identity=el("section",undefined,"panel profile-identity"),inspectKind=el("button","识别仓库类型");identity.append(el("h3","仓库类型与公开范围"),el("p","按默认分支文件树和发行信息核对，不根据名称猜测。","muted"),inspectKind);card.append(identity);
 const evidence=el("div",undefined,"profile-evidence");
 evidence.setAttribute("role","status");identity.insertBefore(evidence,inspectKind);
 inspectKind.onclick=async()=>{
  if(!authenticated||inspectKind.disabled)return;
  const session=sessionEpoch;inspectKind.disabled=true;
  evidence.replaceChildren(el("p","正在核对默认分支与公开发行信息…","muted"));
  try{
   const d=await jobRequest("/api/resources/"+r.id+"/identity");
   if(session!==sessionEpoch||!identity.isConnected||!authenticated)return;
   if(d.source!==(r.upstream_url.replace("https://github.com/",""))||!Number.isSafeInteger(d.fileCount)||d.fileCount<0||
      !Number.isSafeInteger(d.sourceFiles)||d.sourceFiles<0||d.sourceFiles>d.fileCount)throw Error("项目身份或文件统计变化，请重新核对。");
   const title=({release_only:"软件发行仓库",source_visible:"可见源码 / 工程文件",documentation:"文档资料仓库",unknown:"待核实"})[d.kind]||"待核实";
   evidence.replaceChildren(el("h3",title),el("p",d.reason,"muted"));
   if(d.fileCount>0){
    const chart=el("div",undefined,"profile-chart"),legend=el("div",undefined,"profile-legend");
    const total=el("strong",d.fileCount.toLocaleString()+" 个文件");
    chart.setAttribute("aria-hidden","true");
    for(const [label,n,tone] of [["源码或工程文件",d.sourceFiles,"teal"],["其他文件",d.fileCount-d.sourceFiles,"blue"]]){
     const part=el("span"),key=el("span",label+" "+n.toLocaleString());
     part.dataset.tone=key.dataset.tone=tone;part.style.flexGrow=String(n);if(n)chart.append(part);legend.append(key);
    }
    evidence.append(total,chart,legend);
   }
   if(d.sha)evidence.append(el("p",d.branch+" · "+d.sha.slice(0,12),"muted"));
   if(d.latest)evidence.append(el("p","最近发行 "+d.latest.tag+(d.latest.prerelease?"（预发布）":"")+" · "+d.latest.assets+" 个附件"));
   if(d.kind==="release_only")evidence.append(el("p","镜像不会恢复未公开的开发源码，发行附件覆盖率需单独核验。","muted"));
  }catch(e){if(session===sessionEpoch&&identity.isConnected)evidence.replaceChildren(el("p",e.message,"muted"));}
  finally{inspectKind.disabled=false;}
 };
 if(r.status==="registered"&&["star","fork"].includes(r.mode)){const box=el("div",undefined,"archive-picker");const action=el("button",r.mode==="star"?"同步个人 GitHub 星标":"创建公开 Fork"),check=el("button","核对 GitHub 状态");action.onclick=()=>runResourceOperation(r,box,true);check.onclick=()=>runResourceOperation(r,box,false);card.append(action,check,box);loadResourceOperation(r,box);}
 if(r.mode==="mirror"&&r.status==="registered"){
  card.append(el("h3","独立备份"));const mon=el("div",undefined,"muted"),inspect=el("button","监控 / 同步"),check=el("button","检查更新"),verify=el("button","验证镜像");
  inspect.onclick=()=>showMonitor(r,mon);check.onclick=()=>runMonitor(r,mon,true);verify.onclick=()=>submitMirror(r.id,false);card.append(mon,inspect,check,verify);
  const last=mirrorJobs.find(j=>j.resource_id===r.id&&j.publish&&j.conclusion==="success");
  if(last){const backup=el("button","备份发行附件");backup.onclick=()=>openReleasePicker(last,card);const dest=el("a","打开独立镜像");dest.href="https://github.com/OpenSource-Vault/"+last.target;dest.target="_blank";dest.rel="noopener noreferrer";const inventory=el("button","查看已归档文件与原始版本"),coverage=el("button","检查代码与发行备份覆盖");inventory.onclick=()=>openContext("inventory",()=>loadInventory(last,1,0));coverage.onclick=()=>openContext("coverage",()=>scanCoverage(last,0));card.append(backup,dest,inventory,coverage);}
 }else if(r.mode!=="mirror"){card.append(el("p","登记本身不触发 GitHub 操作；历史快照仍需通过镜像及归档任务完成。","muted"));}
 return card;
}
let managementBusy=false,discoverEpoch=0,globalSearchOpen=false,searchDetailBack=null,searchOrigin=null,searchScroll=0;
function showMetadata(m,box){
 const facts=el("div",undefined,"profile-facts");
 for(const [ic,label] of [["bookmark",Number.isSafeInteger(m.stars)?"★ "+m.stars.toLocaleString():"星标未知"],["tools",m.language||"未知语言"],["book",m.license||"许可证未识别"]]){
  const badge=el("span",label);if(ic!=="bookmark")badge.prepend(iconNode(ic));facts.append(badge);
 }
 box.replaceChildren(facts,el("p",m.description||"暂无公开描述"),el("p",m.topics||"无公开主题","muted"));
 if(m.suggested_category)box.append(el("p","建议分类："+m.suggested_category+"（不会覆盖原分类）","muted"));
 if(m.checked_at)box.append(el("small","资料更新于 "+String(m.checked_at).slice(0,10),"muted"));
}
async function loadCachedMetadata(r,box){
 const session=sessionEpoch;
 try{
  const data=await jobRequest("/api/resources/"+r.id+"/metadata");
  if(box.dataset.requested||session!==sessionEpoch||!box.isConnected||!authenticated)return;
  if(data.metadata)showMetadata(data.metadata,box);else await readMetadata(r,box);
 }catch(e){if(!box.dataset.requested&&session===sessionEpoch&&box.isConnected)box.textContent=e.message;}
}
async function readMetadata(r,box){
 if(!authenticated||managementBusy)return;
 const session=sessionEpoch;managementBusy=true;box.dataset.requested="1";box.textContent="正在读取…";
 try{const m=await jobRequest("/api/resources/"+r.id+"/metadata",{});if(session===sessionEpoch&&box.isConnected)showMetadata(m,box);}
 catch(e){if(session===sessionEpoch&&box.isConnected)box.textContent=e.message;}
 finally{if(session===sessionEpoch)managementBusy=false;}
}
function showOperation(box,m){
 box.replaceChildren(el("p",m.detail||"尚未执行","muted"));
 if(typeof m.target==="string"&&m.target.startsWith("https://github.com/")){const a=el("a","打开 GitHub 目标");a.href=m.target;a.target="_blank";a.rel="noopener noreferrer";box.append(a);}
}
async function loadResourceOperation(r,box){
 const session=sessionEpoch;
 try{const data=await jobRequest("/api/resources/"+r.id+"/operations");if(session!==sessionEpoch||!box.isConnected)return;const m=data.operations.find(x=>x.kind===r.mode);if(m)showOperation(box,m);}
 catch(e){if(session===sessionEpoch&&box.isConnected)box.textContent=e.message;}
}
async function runResourceOperation(r,box,execute){
 if(!authenticated||managementBusy)return;
 const source=r.upstream_url.replace("https://github.com/","");
 const session=sessionEpoch;
 if(execute&&(!await askAction(r.mode==="fork"?"创建公开 Fork":"同步 GitHub 星标",r.mode==="fork"?"确认创建公开 Fork？任何人可能看见它，且它不等同于独立私有备份。仅在有权复制时继续。":"确认将此项目添加到你个人 GitHub 的 Star？")||session!==sessionEpoch||!authenticated||managementBusy))return;
 managementBusy=true;box.textContent="正在处理…";
 try{const m=await jobRequest("/api/resources/"+r.id+"/operations",{kind:r.mode,action:execute?"execute":"check",confirm:source});if(session===sessionEpoch&&box.isConnected)showOperation(box,m);}
 catch(e){if(session===sessionEpoch&&box.isConnected)box.textContent=e.message;}
 finally{if(session===sessionEpoch)managementBusy=false;}
}
let bulkProof=null,bulkSeq=0,bulkPage=0;
const aiImportPrompt="请逐一核实我提供的 GitHub 仓库链接，按真实项目用途整理分类和标签。\\n\\n输出格式：\\nhttps://github.com/OWNER/REPO;分类=分类名称;标签=标签1|标签2;方式=star;备注=简短用途\\n\\n要求：\\n\\n* 所有结果放在同一个纯文本代码块中。\\n* 每个仓库独占一行，必须保留真实换行符。\\n* 使用英文半角分号、等号和竖线。\\n* 方式可选 star、fork、mirror、snapshot，默认 star。\\n* 自动将 GitHub 链接规范化为仓库根地址。\\n* 排除非 GitHub 仓库链接。\\n* 重复仓库自动合并。\\n* 不得编造资料，不确定时分类使用 other，并注明待核实。\\n* 字段值不得包含分号或换行。\\n* 代码块之外不要输出任何内容。";
function clearBulkPreview(){bulkProof=null;bulkSeq++;bulkPage=0;$("bulk-result").textContent="";$("bulk-preview-list").replaceChildren();$("bulk-pager").replaceChildren();$("bulk-save").disabled=true;$("bulk-preview").disabled=false;}
for(const id of ["bulk-urls","bulk-mode","bulk-category","bulk-limit"])$(id).addEventListener("input",clearBulkPreview);
$("bulk-copy").onclick=async()=>{try{await navigator.clipboard.writeText(aiImportPrompt);$("bulk-result").textContent="已复制 AI 提示词";}catch{$("bulk-result").textContent=aiImportPrompt;}};
function renderBulkPreview(result){
 const list=$("bulk-preview-list");list.replaceChildren();
 for(const item of paginate(result.items,bulkPage,$("bulk-pager"),p=>{bulkPage=p;renderBulkPreview(result);})){
  const row=el("article",undefined,"repo");row.append(el("strong",item.url.replace("https://github.com/","")),el("p",item.category+" · "+modeLabel(item.mode)+(item.existing?" · 已存在，跳过":""),"muted"),el("p",item.tags||"无标签","muted"));if(item.notes)row.append(el("p",item.notes));list.append(row);
 }
}
$("bulk-preview").onclick=async()=>{
 if(!authenticated||managementBusy)return;clearBulkPreview();
 const text=$("bulk-urls").value,limit=Number($("bulk-limit").value),session=sessionEpoch,seq=bulkSeq;
 if(!Number.isInteger(limit)||limit<1||limit>1000){$("bulk-result").textContent="N 必须为1至1000";return;}
 const body={text,limit,mode:$("bulk-mode").value,category:$("bulk-category").value.trim()||"other"};
 managementBusy=true;$("bulk-preview").disabled=true;
 try{const result=await jobRequest("/api/resources/bulk",{...body,preview:true});if(session!==sessionEpoch||seq!==bulkSeq)return;
 const warningRows=result.warnings||[],notices=warningRows.slice(0,20).map(x=>"第"+x.index+"行："+x.message).join(String.fromCharCode(10))+(warningRows.length>20?String.fromCharCode(10)+"另有 "+(warningRows.length-20)+" 项提示，请检查原文。":"");
 if(!result.accepted){$("bulk-result").textContent=result.invalid.slice(0,20).map(x=>"第"+x.index+"行："+x.error).join(String.fromCharCode(10))+(result.invalid.length>20?"；另有错误":"")+(notices?String.fromCharCode(10)+notices:"");return;}
 bulkProof={body,result};$("bulk-result").textContent="已识别 "+result.items.length+" 个项目 · 新增 "+result.add+" · 重复 "+result.duplicates+(notices?String.fromCharCode(10)+notices:"");renderBulkPreview(result);$("bulk-save").disabled=result.add===0;
 }catch(e){if(session===sessionEpoch&&seq===bulkSeq)$("bulk-result").textContent=e.message;}
 finally{if(session===sessionEpoch){managementBusy=false;$("bulk-preview").disabled=false;}}
};
$("bulk-save").onclick=async()=>{
 if(!authenticated||managementBusy||!bulkProof)return;
 const session=sessionEpoch,proof=bulkProof,seq=bulkSeq;
 if(!await askAction("确认批量导入","预计新增 "+proof.result.add+" 条，保留已有记录，仅本地登记，不自动触发远程操作。")||session!==sessionEpoch||seq!==bulkSeq||managementBusy||!authenticated)return;
 managementBusy=true;$("bulk-save").disabled=true;
 try{const result=await jobRequest("/api/resources/bulk",proof.body);if(session!==sessionEpoch||seq!==bulkSeq)return;
 if(!result.accepted)throw Error("导入未通过校验");
 $("bulk-urls").value="";clearBulkPreview();await loadRegistry();if(session===sessionEpoch)$("bulk-result").textContent="新增 "+result.inserted+" 条 · 重复 "+result.duplicates+" 条。";
 }catch(e){if(session===sessionEpoch&&seq===bulkSeq){$("bulk-result").textContent=e.message;$("bulk-save").disabled=false;}}
 finally{if(session===sessionEpoch)managementBusy=false;}
};
function openGlobalSearch(){
 if(!authenticated||globalSearchOpen)return;
 closeChoice();
 globalSearchOpen=true;searchOrigin=document.activeElement;searchScroll=window.scrollY;searchDetailBack=null;
 $("global-search-page").hidden=false;document.body.classList.add("search-open");$("bottom-nav").inert=true;
 for(const p of pages)$("page-"+p).inert=true;
 document.querySelector("header").inert=true;
 $("search-title").textContent="全库搜索";$("discover-form").hidden=false;
 $("discover-query").value="";$("discover-mode").value="";$("discover-category").value="";$("discover-sort").value="";$("discover-filters").open=false;
 $("discover-list").replaceChildren();$("discover-pager").replaceChildren();$("discover-status").textContent="搜索全部已登记资源与私人笔记，而不只是当前加载的列表。";
 $("global-search-page").scrollTop=0;syncChoices();
}
function closeGlobalSearch(restoreFocus=true){
 closeChoice();
 if(!globalSearchOpen)return;
 globalSearchOpen=false;discoverEpoch++;searchDetailBack=null;
 $("global-search-page").hidden=true;document.body.classList.remove("search-open");$("bottom-nav").inert=false;
 for(const p of pages)$("page-"+p).inert=false;
 document.querySelector("header").inert=false;
 $("discover-list").replaceChildren();$("discover-pager").replaceChildren();$("discover-status").textContent="";
 $("discover-query").value="";$("discover-category").value="";$("discover-mode").value="";$("discover-sort").value="";
 if(restoreFocus){window.scrollTo(0,searchScroll);if(searchOrigin&&searchOrigin.isConnected)searchOrigin.focus({preventScroll:true});}
 searchOrigin=null;
}
function searchBack(){
 if(searchDetailBack){const back=searchDetailBack;searchDetailBack=null;$("search-title").textContent="全库搜索";$("discover-form").hidden=false;back();return;}
 closeGlobalSearch();
}
async function discover(offset=0,filters){
 if(!authenticated||!globalSearchOpen)return;
 const session=sessionEpoch,seq=++discoverEpoch;
 const params=new URLSearchParams(filters||{q:$("discover-query").value,mode:$("discover-mode").value,category:$("discover-category").value.trim(),sort:$("discover-sort").value});
 params.set("offset",String(offset));const list=$("discover-list"),pager=$("discover-pager");
 searchDetailBack=null;$("search-title").textContent="全库搜索";$("discover-form").hidden=false;
 $("discover-status").textContent="正在搜索…";list.replaceChildren();pager.replaceChildren();
 try{
  const result=await jobRequest("/api/resources/search?"+params.toString());
  if(session!==sessionEpoch||seq!==discoverEpoch||!globalSearchOpen)return;
  $("discover-status").textContent=result.resources.length?"本页 "+result.resources.length+" 条结果":"没有匹配资源";
  for(const r of result.resources)list.append(compactRow(r.upstream_url.replace("https://github.com/",""),modeLabel(r.mode)+" · "+r.category+(r.checked_at?" · ★ "+r.stars:""),()=>{
   searchDetailBack=()=>discover(offset,params);$("search-title").textContent="资源详情";$("discover-form").hidden=true;$("discover-status").textContent="";
   list.replaceChildren(resourceCard(r,false));pager.replaceChildren();$("global-search-page").scrollTop=0;
  }));
  if(offset===0&&params.get("q")?.trim()&&!params.get("mode")&&!params.get("category")){
   const matches=el("section",undefined,"panel");matches.append(el("h3","知识库匹配"));list.append(matches);
   try{
    const data=await jobRequest("/api/knowledge?"+new URLSearchParams({q:params.get("q")}));
    if(session!==sessionEpoch||seq!==discoverEpoch||!globalSearchOpen||!matches.isConnected)return;
    for(const note of data.items)matches.append(compactRow(note.title,"私人笔记 · v"+note.revision,()=>{
     searchDetailBack=()=>discover(offset,params);$("search-title").textContent="知识库笔记";$("discover-form").hidden=true;$("discover-status").textContent="";
     const panel=knowledgePanel(note.resource_url||"",()=>globalSearchOpen&&panel.isConnected&&session===sessionEpoch);list.replaceChildren(panel);pager.replaceChildren();panel.startNote(note.id);
    }));
    if(!data.items.length)matches.append(el("p","没有匹配笔记","muted"));
    if(data.nextOffset!==null)matches.append(el("p","仅显示首20条笔记；完整结果可在知识库中筛选。","muted"));
   }catch(e){if(matches.isConnected&&session===sessionEpoch&&seq===discoverEpoch)matches.append(el("p","知识库暂不可用："+e.message,"muted"));}
  }
  if(offset>0){const b=el("button","上一页");b.onclick=()=>discover(Math.max(0,offset-12),params);pager.append(b);}
  if(result.nextOffset!==null){const b=el("button","下一页");b.onclick=()=>discover(result.nextOffset,params);pager.append(b);}
  $("global-search-page").scrollTop=0;
 }catch(e){if(session===sessionEpoch&&seq===discoverEpoch&&globalSearchOpen)$("discover-status").textContent=e.message;}
}

$("search-close").onclick=()=>closeGlobalSearch();
$("search-back").onclick=searchBack;
$("discover-form").onsubmit=e=>{e.preventDefault();document.activeElement?.blur();discover();};
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&globalSearchOpen&&!$("action-dialog").open&&!$("choice-dialog").open){e.preventDefault();searchBack();}});
function openMirror(view){mirrorView=view;mirrorDetail=null;mirrorPage=0;renderMirrors();window.scrollTo(0,0);}
function renderMirrors(){
 const saved=$("manage-saved");saved.replaceChildren();for(const [value,label,icon,desc] of resourceModes)saved.append(menuTile(label,icon,desc+" · "+registryRows.filter(r=>r.mode===value).length+" 条已加载",()=>{openMirror(value);showPage("mirrors");}));
 $("manage-saved-back").hidden=mirrorView!=="menu";
 const menu=$("mirror-menu"),body=$("mirror-body"),list=$("mirrors-list");menu.hidden=mirrorView!=="menu";body.hidden=mirrorView==="menu";menu.replaceChildren();
 $("mirror-back").textContent=mirrorDetail!==null?"‹ 返回项目列表":"‹ 返回管理";
 $("mirror-title").textContent=mirrorView==="menu"?"保存与镜像":modeLabel(mirrorView);
 if(mirrorView==="menu"){for(const [value,label,icon,desc] of resourceModes)menu.append(menuTile(label,icon,desc+" · "+registryRows.filter(r=>r.mode===value).length+" 条已加载",()=>openMirror(value)));return;}
 list.replaceChildren();$("mirror-pager").replaceChildren();
 $("mirror-search").hidden=mirrorDetail!==null;
 $("mirrors-more").hidden=mirrorDetail!==null||nextOffset===null;
 const selected=registryRows.find(r=>r.id===mirrorDetail&&r.mode===mirrorView);
 if(selected){list.append(resourceCard(selected,true));return;}
 const rows=registryRows.filter(r=>r.mode===mirrorView&&resourceMatches(r,$("mirror-search").value));
 for(const r of paginate(rows,mirrorPage,$("mirror-pager"),p=>{mirrorPage=p;renderMirrors();}))list.append(compactRow(r.upstream_url.replace("https://github.com/",""),r.category+" · "+(r.status==="paused"?"已暂停":"已登记"),()=>{mirrorDetail=r.id;renderMirrors();window.scrollTo(0,0);}));
 if(!rows.length)list.append(el("p","该分类暂无已加载记录","muted"));
}
const taskKinds=[["validate","克隆验证","check"],["publish","代码备份 / 同步","mirror"],["archive","发行归档历史","archive"]];
function needsManifest(j){return j.publish&&j.state==="completed"&&j.conclusion==="success"&&("archive_url" in j||j.kind==="archive")&&!j.archive_url;}
function statusLabel(j){const state=taskState(j);return el("span",needsManifest(j)?"清单待核对":j.conclusion==="publish_unverified"?"推送未核实":state==="success"?"执行成功":state==="active"?"待核对":state==="partial"?"未全部成功 · 索引已保存":"执行失败","state-label "+state);}
function renderHomeActivity(){
 const box=$("home-activity");box.replaceChildren();
 const rows=[...mirrorJobs.map(j=>({...j,kind:j.publish?"publish":"validate"})),...archiveJobs.map(j=>({...j,kind:"archive"}))].sort((a,b)=>String(b.updated_at||b.created_at||"").localeCompare(String(a.updated_at||a.created_at||""))).slice(0,3);
 const toggle=$("home-tasks");toggle.hidden=rows.length<2;toggle.textContent=homeTasksExpanded?"收起":"查看全部";toggle.setAttribute("aria-expanded",String(homeTasksExpanded));
 if(!rows.length){box.append(el("p","暂无已读取的近期任务","muted"));return;}
 for(const j of rows.slice(0,homeTasksExpanded?3:1)){const item=compactRow(j.source,taskKinds.find(x=>x[0]===j.kind)?.[1]||"任务",()=>{showPage("jobs");openJobs(j.kind);jobDetail=j.id;renderJobMenu();window.scrollTo(0,0);});item.prepend(iconNode(j.kind==="archive"?"archive":"fork"));item.querySelector(".item-main").append(statusLabel(j));box.append(item);}
}
function taskState(j){if(needsManifest(j))return "active";if(["dispatching","submitted","unknown"].includes(j.state))return "active";if(j.state==="completed"&&j.conclusion==="success")return "success";if(j.state==="completed"&&j.archive_url)return "partial";return "failed";}
function taskRows(type){return type==="archive"?archiveJobs:mirrorJobs.filter(j=>type==="publish"?j.publish:!j.publish);}
function renderTaskShortcuts(){
 const tasks=$("manage-tasks");tasks.replaceChildren();for(const [kind,label,icon] of taskKinds){const rows=taskRows(kind);tasks.append(menuTile(label,icon,rows.length+" 条近期 · "+rows.filter(j=>taskState(j)==="active").length+" 待核对",()=>{openJobs(kind);showPage("jobs");loadJobs();}));}
}
function taskTime(value){
 const raw=String(value||"");
 if(!raw)return "";
 const d=new Date(raw.includes("T")?raw:raw.replace(" ","T")+"Z");
 return Number.isNaN(d.valueOf())?raw:d.toLocaleString("zh-CN",{year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hour12:false});
}
function taskHint(j){
 if(needsManifest(j))return "运行已结束，请核对清单和读取权限。";
 if(j.state==="rejected")return "请求被拒绝，请检查权限、额度和参数。";
 if(!j.run_id&&taskState(j)==="active")return "未关联运行，请按原请求编号核对，勿重复提交。";
 if(taskState(j)==="active")return "已关联运行，可核对最新结果。";
 if(j.conclusion==="publish_unverified")return "推送步骤未核实，请查看运行记录。";
 if(j.conclusion==="cancelled")return "运行已取消，请先核对已有产物。";
 if(j.conclusion==="timed_out")return "运行超时，请核对日志和已保存内容。";
 if(taskState(j)==="partial")return "请检查已保存的索引和缺失附件。";
 if(taskState(j)==="failed")return "请查看运行日志，核对失败步骤。";
 return j.archive_url?"已记录清单，请另行核验恢复范围。":"执行已结束，独立恢复需另行验证。";
}
function taskDistribution(rows){
 const tabs=$("job-tabs"),bar=el("div",undefined,"task-band");
 tabs.replaceChildren();bar.setAttribute("aria-hidden","true");
 const counts={all:rows.length,active:0,success:0,partial:0,failed:0};
 for(const j of rows)counts[taskState(j)]++;
 for(const [key,title] of [["all","全部"],["active","待核对"],["success","执行成功"],["partial","部分完成"],["failed","失败"]]){
  const button=el("button");button.dataset.state=key;
  button.append(el("strong",String(counts[key])),el("span",title));
  button.setAttribute("aria-pressed",String(jobStatus===key));
  button.onclick=()=>{
   jobStatus=key;jobPage=0;renderJobMenu();
   tabs.querySelector("[aria-pressed=true]")?.focus({preventScroll:true});
  };
  tabs.append(button);
  if(key!=="all"&&counts[key]){
   const seg=el("span");seg.dataset.state=key;seg.style.flexGrow=String(counts[key]);bar.append(seg);
  }
 }
 if(rows.length)tabs.append(bar);
}
$("job-query").before(iconNode("search"));
$("job-query").oninput=()=>{jobPage=0;renderJobMenu();};
function openJobs(view){
 $("job-query").value="";jobScroll=0;
 $("jobs-notice").textContent=$("archive-notice").textContent="";
 jobView=view;jobDetail=null;jobPage=0;jobStatus="all";renderJobMenu();window.scrollTo(0,0);}
function renderJobMenu(){
 const navigate=managedResource;
 $("manage-primary").replaceChildren(menuTile("发行归档","archive","Release 与附件",()=>startArchive()),menuTile("监控与同步","clock","手动检查更新",()=>navigate("sync-status",()=>loadSyncStatus(0))));
 $("manage-tools").replaceChildren(menuTile("历史快照与恢复","clock","核验并恢复缺失数据",()=>navigate("index-history",()=>loadIndexHistory(1))),menuTile("备份清单","list","核对已保存数据",()=>navigate("inventory",()=>loadInventoryProjects(0))),menuTile("项目备份完整性","check","扫描已知覆盖范围",()=>navigate("coverage",()=>loadCoverageProjects(0))));
 $("manage-resource-tools").replaceChildren(menuTile("分类管理","folder","名称、图标、迁移",()=>managedTaxonomy("category")),menuTile("标签管理","tag","颜色、重命名、合并",()=>managedTaxonomy("tag")),menuTile("导出资料","download","JSON / CSV / Markdown",()=>navigate("export")),menuTile("独立索引备份","library","OpenSource Index 业务快照",()=>navigate("index")));
 renderTaskShortcuts();showFeed();
 $("manage-tasks-back").hidden=jobView!=="menu";
 $("jobs-refresh").hidden=jobView==="archive-create";
 renderHomeActivity();
 const menu=$("job-menu"),body=$("job-body"),list=$("jobs-list"),archive=$("archive-list");menu.hidden=jobView!=="menu";body.hidden=jobView==="menu";menu.replaceChildren();
 $("job-back").textContent=jobDetail!==null?"‹ 返回任务列表":"‹ 返回管理";
 $("job-title").textContent=jobView==="menu"?"任务中心":jobView==="archive-create"?"发行文件备份":taskKinds.find(x=>x[0]===jobView)?.[1]||"任务中心";
 if(jobView==="menu"){menu.append(menuTile("发行文件备份","archive","全部 / 最新 / 指定版本",()=>startArchive()));for(const [kind,label,icon] of taskKinds){const rows=taskRows(kind);menu.append(menuTile(label,icon,rows.length+" 条近期 · "+rows.filter(j=>taskState(j)==="active").length+" 待核对",()=>openJobs(kind)));}return;}
 $("archive-wizard").hidden=jobView!=="archive-create";$("job-overview").hidden=true;
 if(jobView==="archive-create"){$("archive-body").hidden=true;list.hidden=true;$("jobs-notice").hidden=true;$("job-tabs").hidden=true;$("job-pager").replaceChildren();$("job-back").textContent="‹ 返回上一级";return;}
 $("archive-body").hidden=jobView!=="archive";list.hidden=jobView==="archive";$("jobs-notice").hidden=jobView==="archive";list.replaceChildren();archive.replaceChildren();$("job-pager").replaceChildren();
 const target=jobView==="archive"?archive:list,rows=taskRows(jobView),selected=rows.find(j=>j.id===jobDetail);
 if(selected){
  const card=el("article",undefined,"repo detail-card job-detail");
  const lead=el("div",undefined,"task-lead");
  lead.append(statusLabel(selected),el("p",taskHint(selected)));
  if(selected.run_id)lead.append(el("small","Actions #"+selected.run_id,"muted"));
  card.append(lead);
  if(jobView==="archive")renderArchiveJob(selected,card);else renderMirrorJob(selected,card);
  target.append(card);return;
 }
 if(jobDetail!==null){
  jobDetail=null;jobScroll=0;$("job-back").textContent="‹ 返回管理";
  $(jobView==="archive"?"archive-notice":"jobs-notice").textContent="该记录已不在近期列表，请到 Actions 核对原请求。";
 }
 $("job-overview").hidden=false;$("job-tabs").hidden=false;
 const term=$("job-query").value.trim().toLowerCase();
 const matches=rows.filter(j=>!term||[j.source,j.target,j.id,j.run_id].some(v=>String(v??"").toLowerCase().includes(term)));
 taskDistribution(matches);
 const filtered=matches.filter(j=>jobStatus==="all"||taskState(j)===jobStatus);
 jobPage=Math.min(jobPage,Math.max(0,Math.ceil(filtered.length/12)-1));
 if(filtered.length){
  const caption=el("p","近期记录 · "+filtered.length+" 条"+(term?"匹配":"")+" · 最多读取最近 100 条","task-caption muted");
  target.append(caption);
 }
 for(const j of paginate(filtered,jobPage,$("job-pager"),p=>{
  jobPage=p;renderJobMenu();
  const first=target.querySelector("button");first?.focus({preventScroll:true});first?.scrollIntoView({block:"start"});
 })){
  const state=taskState(j),time=taskTime(j.updated_at||j.created_at);
  const item=compactRow(j.source,[j.run_id?"#"+j.run_id:"未关联运行",time].filter(Boolean).join(" · "),()=>{
   jobScroll=window.scrollY;jobDetail=j.id;renderJobMenu();window.scrollTo(0,0);
   $("job-back").focus({preventScroll:true});
  });
  item.classList.add("task-row");item.dataset.state=state;item.dataset.request=j.id;
  item.prepend(sectionSymbol(({active:"clock",success:"check",partial:"archive",failed:"list"})[state],({active:"amber",success:"teal",partial:"indigo",failed:"red"})[state]));
  const body=item.querySelector(".item-main");
  body.append(statusLabel(j));if(state!=="success")body.append(el("span",taskHint(j),"task-advice"));
  target.append(item);
 }
 if(!filtered.length){
  const reset=el("button","清除筛选","text-action");
  reset.onclick=()=>{$("job-query").value="";jobStatus="all";jobPage=0;renderJobMenu();};
  const empty=el("div",undefined,"empty-library");
  empty.append(iconNode("clock"),el("strong",term||jobStatus!=="all"?"没有匹配的近期任务":"暂无近期任务"));
  if(term||jobStatus!=="all")empty.append(reset);
  if(rows.length||!jobFeeds[jobView==="archive"?"archive":"mirror"])target.append(empty);
 }
}
$("resource-back").onclick=()=>{if(resourceDetail!==null){resourceDetail=null;renderResource();}else returnResource();};
$("mirror-back").onclick=()=>{if(mirrorDetail!==null){mirrorDetail=null;renderMirrors();}else showPage("manage");};
$("job-back").onclick=()=>{if(jobView==="archive-create"){wizardBack();return;}if(jobDetail!==null){
 const previous=jobDetail;jobDetail=null;renderJobMenu();window.scrollTo(0,jobScroll);
 Array.from($("job-body").querySelectorAll(".task-row")).find(b=>b.dataset.request===previous)?.focus({preventScroll:true});
 }else showPage("manage");};
$("resource-search").oninput=()=>{resourcePage=0;renderResource();};
$("mirror-search").oninput=()=>{mirrorPage=0;renderMirrors();};
function startArchive(j=null){
 wizardPicked.clear();wizardOrigin="versions";wizardProjectPage=wizardVersionPage=1;
 wizardProject=j;wizardStep=j?"scope":"projects";wizardPage=1;wizardRelease=0;wizardLabel="";
 showPage("jobs");openJobs("archive-create");renderArchiveWizard();
}
function openReleasePicker(j){startArchive(j);}
function wizardBack(){
 if(wizardStep==="assets"){wizardStep=wizardOrigin;wizardRelease=0;wizardPage=wizardOrigin==="versions"?wizardVersionPage:1;}
 else if(wizardStep==="versions"||wizardStep==="latest"||wizardStep==="all"){wizardPicked.clear();wizardStep="scope";wizardPage=1;}

 else if(wizardStep==="scope"){wizardPicked.clear();wizardStep="projects";wizardProject=null;wizardPage=wizardProjectPage;}
 else{wizardEpoch++;showPage("manage");return;}renderArchiveWizard();
}
function wizardTile(box,label,icon,desc,fn){box.append(menuTile(label,icon,desc,fn));}
function wizardNav(box,next,fn){
 const nav=el("div",undefined,"pager");
 if(wizardPage>1){const b=el("button","上一页");b.onclick=()=>{wizardPage--;fn();};nav.append(b);}
 if(next){const b=el("button","下一页");b.onclick=()=>{wizardPage++;fn();};nav.append(b);}box.append(nav);
}
function showWizardAssets(item){
 wizardOrigin=wizardStep;wizardVersionPage=wizardPage;
 wizardRelease=item.id;wizardLabel=item.tag;wizardStep="assets";wizardPage=1;
 renderArchiveWizard();
}
function archiveFiles(box,data,j){
 const limit=536870912,items=data.assets,oversized=items.filter(a=>a.size>limit).length;
 const summary=el("section",undefined,"panel file-summary"),title=el("div",undefined,"inventory-head");
 const text=el("div");text.append(el("strong",wizardLabel),el("small","第 "+wizardPage+" 页 · "+items.length+" 份附件 · "+displaySize(items.reduce((n,a)=>n+a.size,0))));
 title.append(sectionSymbol("download","indigo"),text);summary.append(title);
 const list=el("div",undefined,"file-list");
 if(items.length){
  const distribution=pageBreakdown("本页附件大小",[["fits","限额内",items.length-oversized,"teal"],["large","超限",oversized,"amber"]],key=>{
   for(const row of list.children)row.hidden=key!=="all"&&row.dataset.kind!==key;
  });
  summary.append(distribution);
 }
 summary.append(el("p","进度条表示单个文件占 512 MiB 上限的比例。","muted"));
 if(oversized)summary.append(el("p","本页有 "+oversized+" 份超限。整版备份可能仅部分完成，超限文件需要另行处理。","inventory-reason"));
 const all=el("button",items.length||data.next||wizardPage!==1?"备份此版本全部附件":"备份版本元数据","primary");
 all.onclick=()=>submitRelease(j,0,0,wizardLabel+"（整版，包含未显示的附件）",[wizardRelease]);
 summary.append(all);box.append(summary,list);
 for(const item of items){
  const large=item.size>limit,kind=large?"large":"fits",row=el("article",undefined,"repo file-record");
  row.dataset.kind=kind;row.dataset.tone=large?"amber":"teal";
  const name=el("strong",item.name),meter=el("div",undefined,"file-meter"),fill=el("span");
  meter.setAttribute("aria-hidden","true");fill.style.width=Math.min(100,100*item.size/limit)+"%";meter.append(fill);
  const amount=el("div",undefined,"file-amount"),ratio=100*item.size/limit;
  const share=large?"超过上限":ratio>0&&ratio<1?"不足 1%":Math.floor(ratio)+"%";
  amount.append(el("strong",displaySize(item.size)),el("span",share));
  const b=el("button",large?"超限":"备份");
  b.disabled=large;b.setAttribute("aria-label",(large?"超限 ":"备份 ")+item.name);
  b.onclick=()=>submitRelease(j,wizardRelease,item.id,wizardLabel+" / "+item.name);
  const detail=el("details");detail.append(el("summary","附件 #"+item.id+" · "+(item.digest?"上游 SHA-256":"未提供摘要")));
  detail.append(el("p",item.size.toLocaleString()+" B","muted"));
  if(item.digest)detail.append(el("pre",item.digest,"help-code"));
  else detail.append(el("p","上游未提供摘要，需在备份后核对实际归档。","muted"));
  row.append(name,b,amount,meter,detail);list.append(row);
 }
 if(!items.length)list.append(el("p","本页没有附件，可保存版本元数据。","empty-state"));
}
function archiveVersions(box,data,j){
 const panel=el("section",undefined,"panel version-selection"),rows=el("div",undefined,"version-list"),notice=el("p","","muted");
 notice.setAttribute("role","status");
 const selected=el("button","备份所选版本（0）","primary"),clear=el("button","清空所选"),summary=el("div",undefined,"version-picked");
 const checks=[];
 const update=()=>{
  selected.textContent="备份所选版本（"+wizardPicked.size+"）";selected.disabled=clear.disabled=!wizardPicked.size;
  summary.replaceChildren();
  for(const [id,tag] of wizardPicked){
   const remove=el("button",tag+" ×");remove.setAttribute("aria-label","移除 "+tag);
   remove.onclick=()=>{wizardPicked.delete(id);notice.textContent="";update();};summary.append(remove);
  }
  for(const [id,check] of checks)check.checked=wizardPicked.has(id);
 };
 selected.onclick=()=>submitRelease(j,0,0,"所选 "+wizardPicked.size+" 个发行版 · "+[...wizardPicked.values()].join("、"),[...wizardPicked.keys()]);
 clear.onclick=()=>{wizardPicked.clear();notice.textContent="";update();};
 const head=el("div",undefined,"version-header");head.append(el("strong","第 "+wizardPage+" 页 · "+data.releases.length+" 个版本"),clear);
 panel.append(head,summary,selected,el("p","可跨页选取 20 版 · 每次下载预算 4 GiB","muted"),notice);
 if(data.releases.length){
  const more=el("details");more.append(el("summary","按页或全部备份"));
  const batch=el("button","备份本页 "+data.releases.length+" 个版本");
  batch.onclick=()=>submitRelease(j,0,0,"本页全部发行版",data.releases.map(x=>x.id));more.append(batch);
  if(wizardPage===1){const all=el("button","逐版本备份全部发行版");all.onclick=()=>submitRelease(j,0,0,"全部发行版");more.append(all);}
  more.append(el("p","全部模式最多 100 版，不受勾选影响。","muted"));panel.append(more);
 }
 box.append(panel,rows);
 for(const item of data.releases){
  const row=el("div",undefined,"release-select-row"),check=el("input"),touch=el("label");
  check.type="checkbox";check.setAttribute("aria-label","选择 "+item.tag);checks.push([item.id,check]);
  if(wizardPicked.has(item.id)&&wizardPicked.get(item.id)!==item.tag){wizardPicked.delete(item.id);notice.textContent="版本标签已变化，请重新选择。";}
  check.onchange=()=>{
   notice.textContent="";
   if(check.checked&&wizardPicked.size>=20){notice.textContent="已选 20 版，请移除部分版本后再选。";check.checked=false;notice.scrollIntoView({block:"center"});clear.focus({preventScroll:true});return;}
   if(check.checked)wizardPicked.set(item.id,item.tag);else wizardPicked.delete(item.id);
   update();
  };
  touch.append(check);
  const open=compactRow(item.tag,[item.name||"发行版",item.published].filter(Boolean).join(" · "),()=>showWizardAssets(item));
  row.append(touch,open);rows.append(row);
 }
 update();
 if(!data.releases.length)rows.append(el("p","本页没有公开发行版本","empty-state"));
}
async function renderArchiveWizard(){
 const session=sessionEpoch,seq=++wizardEpoch,screen=$("archive-screen"),step=$("archive-step");
 const valid=()=>session===sessionEpoch&&seq===wizardEpoch&&authenticated&&currentPage==="jobs"&&jobView==="archive-create";
 screen.replaceChildren();window.scrollTo(0,0);
 const stage=wizardStep==="projects"?0:wizardStep==="scope"?1:wizardStep==="assets"?3:2;
 step.replaceChildren();step.setAttribute("aria-label","归档步骤");
 for(const [n,name] of ["项目","范围","版本","附件"].entries()){
  const label=el("span",name);if(n===stage)label.setAttribute("aria-current","step");
  if(n<stage)label.className="visited";step.append(label);
 }
 $("job-back").textContent="‹ 返回"+({projects:"管理",scope:"项目列表",versions:"备份范围",all:"备份范围",latest:"备份范围",assets:wizardOrigin==="latest"?"最新正式版":"版本列表"}[wizardStep]);
 if(wizardProject){
  const hero=el("article",undefined,"archive-project inventory-head"),body=el("div");
  body.append(el("strong",wizardProject.source),el("small","独立镜像 · 已有成功代码备份"));
  hero.append(sectionSymbol("mirror","teal"),body);screen.append(hero);
 }
 if(wizardStep==="all"){
  const card=el("article",undefined,"repo detail-card");card.append(el("strong","逐版本保存全部公开发行版"),el("p","每个版本独立归档；新批次核验已有清单，复用相同 SHA-256 附件。超过512 MiB的版本按附件拆分。"),el("p","单次最多100版、4 GiB尝试下载、60分钟。超过限制需按页继续；单个超过512 MiB的附件仍需另行处理。","muted"));const b=el("button","开始全部版本备份","primary");b.onclick=()=>submitRelease(wizardProject,0,0,"全部公开发行版");card.append(b);const select=el("button","改为分组选取版本");select.onclick=()=>{wizardStep="versions";wizardPage=1;renderArchiveWizard();};card.append(select);screen.append(card);return;
 }
 if(wizardStep==="scope"){
  const menu=el("div",undefined,"section-menu");screen.append(menu);
  wizardTile(menu,"全部发行版","archive","逐版本备份全部 · 最多100个版本",()=>{wizardStep="all";renderArchiveWizard();});
  wizardTile(menu,"仅最新正式版","clock","GitHub 标记的最新正式发行版",()=>{wizardStep="latest";renderArchiveWizard();});
  wizardTile(menu,"指定版本 / 附件","list","浏览版本与文件大小",()=>{wizardStep="versions";wizardPage=1;renderArchiveWizard();});
  wizardTile(menu,"项目备份完整性","archive","扫描当前发行与已备份附件",()=>{const j=wizardProject;showPage("resources");openResource("coverage");scanCoverage(j,0);});
  return;
 }
 const box=el("div");screen.append(box);box.append(el("p","正在读取…","muted"));
 try{
  if(wizardStep==="projects"){
   const data=await jobRequest("/api/archive-projects?offset="+((wizardPage-1)*12));if(!valid())return;box.replaceChildren();
   for(const j of data.projects)box.append(compactRow(j.source,"已备份代码 · 选择发行文件",()=>{wizardProjectPage=wizardPage;wizardProject=j;wizardStep="scope";wizardPage=1;renderArchiveWizard();}));
   if(!data.projects.length)box.append(el("p","没有已成功备份的镜像项目","muted"));wizardNav(box,data.nextOffset!==null,renderArchiveWizard);return;
  }
  const j=wizardProject;
  if(wizardStep==="latest"){
   const data=await jobRequest("/api/archive-catalog/"+j.resource_id+"?latest=1");if(!valid())return;box.replaceChildren();
   if(data.source!==j.source)throw Error("项目来源已变化，请重新选择项目。");
   const v=data.latest,card=el("article",undefined,"repo detail-card");card.append(el("strong",v.tag),el("p",v.name||"最新正式版"),el("p",v.published||"","muted"));
   const b=el("button","备份最新版本（超限按附件拆分）","primary");b.onclick=()=>submitRelease(j,0,0,"最新正式版 "+v.tag,[v.id]);card.append(b);const detail=el("button","查看附件");detail.onclick=()=>showWizardAssets(v);card.append(detail);box.append(card);return;
  }
  const data=await jobRequest("/api/archive-catalog/"+j.resource_id+"?release="+(wizardStep==="assets"?wizardRelease:0)+"&page="+wizardPage);if(!valid())return;box.replaceChildren();
  if(data.source!==j.source||(wizardStep==="assets"&&data.release!==wizardRelease))
   throw Error("项目或发行版本已变化，请返回重新核对。");
  if(wizardStep==="assets")archiveFiles(box,data,j);else archiveVersions(box,data,j);
  wizardNav(box,data.next,renderArchiveWizard);
 }catch(e){if(valid()){
  const retry=el("button","重新读取");retry.onclick=()=>renderArchiveWizard();
  box.replaceChildren(el("p",e.message,"inventory-reason"),retry);
 }}
}
async function runMonitor(r,box,check){
  const session=sessionEpoch;try{
    box.textContent="正在查询…";
    const m=await jobRequest("/api/monitor/"+r.id+(check?"/check":""),check?{}:undefined);
    if(session!==sessionEpoch||!authenticated||!box.isConnected)return;
    displayMonitor(box,m);
  }catch(e){if(session===sessionEpoch&&box.isConnected)box.textContent=e.message;}
}
function displayMonitor(box,m){
  const states={unchecked:"未检查",checking:"检查中",current:"引用已覆盖",changes:"发现差异",busy:"已有任务",blocked:"需要人工处理",submitted:"已尝试提交",check_failed:"检查失败"};
  const modes={off:"关闭",check:"自动检查",sync:"自动同步"};
  box.replaceChildren(el("p","监控："+modes[m.mode]+" · "+(states[m.state]||m.state),"muted"),el("p",m.detail||"尚无检查结果","muted"));
  box.append(el("p",m.backedUp?"曾成功备份 · 是否最新请检查更新":"最近正式备份尚未确认成功","muted"));
  if(!m.schedulerAvailable)box.append(el("p","自动调度未启用 · 可手动检查和同步","muted"));
  if(m.checked_at)box.append(el("p","最近检查："+new Date(m.checked_at*1000).toLocaleString(),"muted"));
}
async function showMonitor(r,box){
  if(!authenticated||jobBusy)return;
  const session=sessionEpoch;jobBusy=true;
  try{
    const url="/api/monitor/"+r.id,m=await jobRequest(url);
    if(session!==sessionEpoch||!box.isConnected)return;
    displayMonitor(box,m);
    if(m.backedUp){const sync=el("button","立即同步");sync.onclick=()=>submitMirror(r.id,true,m.target);box.append(sync);}
    for(const [mode,label] of (m.schedulerAvailable?[["off","关闭监控"],["check","仅自动检查"],["sync","自动同步"]]:[["off","关闭监控"]])){
      const b=el("button",label);
      b.onclick=async()=>{
        if(!authenticated||jobBusy)return;
        let confirmation="";
        if(mode==="sync"){if(!await askAction("启用自动同步","自动同步可能消耗 Actions 额度；不会强制覆盖或删除。目标："+m.target)||session!==sessionEpoch||!authenticated||jobBusy)return;confirmation=m.target;}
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
    const res=await apiFetch("/api/diagnostics",{headers:{},cache:"no-store"});
    const data=await res.json();if(session!==sessionEpoch||seq!==configurationSequence||!authenticated)return;
    if(!res.ok)throw Error("无法执行连接检测");
    $("configuration").replaceChildren();
    const messages={query_failed:"数据库查询失败",invalid_token_format:"令牌格式异常",invalid_token:"令牌无效或过期",permission_denied:"权限不足",rate_limited:"请求受限",organization_unavailable:"组织不可访问",request_failed:"请求失败",request_timeout:"请求超时",redirect_rejected:"跳转安全校验失败",workflow_read_failed:"无法读取工作流",workflow_not_active:"工作流未启用",invalid_workflow:"工作流响应异常"};
    for(const [name,value,success] of [["D1 数据库",data.database,"查询正常（未验证写入）"],["GitHub 读取令牌",data.githubRead,"读取正常 · "+data.githubRead.count+" 个仓库"],["Actions 任务令牌",data.githubActions,"工作流读取正常（未验证触发权限）"]]){
      const detail=value.state==="ok"?success:value.state==="missing"?"未配置":"检测失败 · "+(messages[value.code]||value.code||"未知原因")+(Number.isInteger(value.httpStatus)?" (HTTP "+value.httpStatus+")":"");
      $("configuration").append(el("p",name+"："+detail));
    }
    $("configuration").append(el("p","最近检查："+new Date(data.checkedAt).toLocaleString(),"muted"));
  }catch(e){if(session===sessionEpoch&&seq===configurationSequence&&authenticated)$("configuration").textContent=e.message;}
  finally{if(seq===configurationSequence)$("config-refresh").disabled=false;}
}
for(const b of $("bottom-nav").querySelectorAll("button[data-page]"))b.onclick=()=>{const p=b.dataset.page;discoveryReturn=null;resourceReturn=null;resourceOwner="resources";if(p==="resources"){clearEdit();resourceView="menu";}showPage(p);};

$("manage-saved-back").onclick=$("manage-tasks-back").onclick=()=>showPage("manage");
$("mirrors-refresh").onclick=()=>loadRegistry();
$("mirrors-more").onclick=()=>loadRegistry(true);
$("config-refresh").onclick=loadConfiguration;
let backupData=null,backupProof=null,backupEpoch=0,backupBusy=false,auditCursor=0,auditEpoch=0;
let settingsView="main",helpGroup=null,helpQuestion=null,helpEpoch=0,indexEpoch=0,indexData=null,indexBusy=false,indexConnectionEpoch=0,indexHistoryEpoch=0,indexHistoryPage=1,indexHistoryRows=[],indexDetailData=null,indexRestoreBusy=false;
let maintenanceSeq=0,maintenanceData=null;
function clearMaintenance(){
 maintenanceSeq++;maintenanceData=null;
 $("maintenance-result").replaceChildren();$("maintenance-download").disabled=true;
 $("maintenance-status").disabled=false;$("maintenance-recovery").disabled=false;
}
async function runMaintenance(scope){
 if(!authenticated||currentPage!=="settings"||settingsView!=="account")return;
 clearMaintenance();
 const seq=maintenanceSeq,session=sessionEpoch;
 const valid=()=>seq===maintenanceSeq&&session===sessionEpoch&&authenticated&&currentPage==="settings"&&settingsView==="account";
 $("maintenance-status").disabled=true;$("maintenance-recovery").disabled=true;
 $("maintenance-result").textContent="正在执行只读检查…";
 try{
  const r=await apiFetch("/api/maintenance?scope="+scope,{cache:"no-store"}),data=await r.json();
  if(!valid())return;
  if(!r.ok||data.report?.format!=="repovault-maintenance-report"||data.report.scope!==scope||!data.report.checks||!(/^[a-f0-9]{64}$/).test(data.sha256))throw Error("未取得有效检查报告");
  const labels={tasks:"任务与额度",connections:"管理端 / 执行端连接",index:"索引档案",business:"业务快照预检",knowledge:"知识历史预检",remote:"当前远端快照",independent:"独立恢复与真实验收"};
  const states={ok:"本次检查通过",attention:"需要核对",unknown:"未确认",not_configured:"未配置"};
  const names={used:"24小时已用",active:"活动",paused:"暂停",blocked:"阻塞",archiveActive:"归档待确认",mirrorActive:"镜像待确认",failedArchives:"历史归档失败",recordedArchives:"成功归档记录",automaticLimit:"自动提交上限",automaticRemaining:"剩余",rows:"业务行数",bytes:"字节",missingResources:"缺失资源",missingPreferences:"缺失配置",revisions:"知识历史行",existingNotes:"已有笔记",missingNotes:"缺失笔记"};
  const box=$("maintenance-result");box.replaceChildren(el("p","完成时间："+new Date(data.report.finishedAt).toLocaleString(),"muted"));
  for(const [key,x] of Object.entries(data.report.checks)){
   box.append(el("h3",(labels[key]||"检查")+" · "+(states[x.state]||"未确认")),el("p",x.detail));
   if(x.counts)box.append(el("p",Object.entries(x.counts).map(([k,v])=>(names[k]||k)+" "+v).join(" · "),"muted"));
  }
  const config=data.report.configuration;box.append(el("p","配置开关（非实际运行证明）：自动化 "+(config.automation?"开启":"关闭")+" · 监控 "+(config.monitor?"开启":"关闭")+" · 月度目录 "+(config.monthlyCatalog?"开启":"关闭")+" · AI "+(config.ai?"已配置":"未配置"),"muted"));
  for(const boundary of data.report.boundaries)box.append(el("p",boundary,"muted"));
  maintenanceData=data;$("maintenance-download").disabled=false;
 }catch{if(valid())$("maintenance-result").textContent="检查未完成。请手动重试，不会自动重复请求。";}
 finally{if(seq===maintenanceSeq){$("maintenance-status").disabled=false;$("maintenance-recovery").disabled=false;}}
}
$("maintenance-status").onclick=()=>runMaintenance("status");
$("maintenance-recovery").onclick=()=>runMaintenance("recovery");
$("maintenance-download").onclick=()=>{
 if(!authenticated||currentPage!=="settings"||settingsView!=="account"||!maintenanceData)return;
 const url=URL.createObjectURL(new Blob([JSON.stringify(maintenanceData,null,2)],{type:"application/json"})),a=document.createElement("a");
 a.href=url;a.download="repovault-maintenance-"+maintenanceData.report.scope+".json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
};
function openSettings(view){
 $("revoke-key").value="";$("revoke-notice").textContent="";$("session-security").open=false;
 clearMaintenance();
 closeChoice();
 settingsReturn="main";settingsView=view;helpEpoch++;clearIndexPreview();
 $("settings-main").hidden=view!=="main";$("settings-detail").hidden=view==="main";
 $("backup-panel").hidden=view!=="backup";$("audit-panel").hidden=view!=="audit";$("help-panel").hidden=view!=="help";$("account-panel").hidden=view!=="account";$("appearance-panel").hidden=view!=="appearance";$("related-panel").hidden=view!=="related";$("settings-back").textContent="‹ 返回设置";window.scrollTo(0,0);
}
function resetBackup(){
 clearMaintenance();
 clearIndexPreview();
 helpEpoch++;helpGroup=null;helpQuestion=null;$("help-search").value="";$("help-content").replaceChildren();$("help-notice").textContent="";
 restoreStep(0);$("download-notice").textContent="";backupEpoch++;auditEpoch++;backupBusy=false;backupData=null;backupProof=null;auditCursor=0;
 $("backup-file").disabled=false;$("backup-file").value="";$("backup-filename").textContent="尚未选择文件";$("backup-summary").replaceChildren();$("backup-notice").textContent="";
 $("backup-restore").disabled=true;$("backup-preview").disabled=false;$("backup-download").disabled=false;
 $("audit-list").replaceChildren();$("audit-notice").textContent="";$("audit-more").hidden=true;
}
$("settings-back").onclick=()=>{if(settingsView==="help"){helpBack();return;}openSettings("main");};
$("account-open").onclick=()=>{openSettings("account");loadConfiguration();};
$("appearance-open").onclick=()=>openSettings("appearance");
$("related-open").onclick=()=>openSettings("related");
const helpGroups=[{"id":"start","title":"快速入门","icon":"home","items":[["workflow","正确使用 RepoVault 的完整流程",["第1步｜登录：通过入口身份验证和独立访问密钥，选择登录期限。","第2步｜收集：资源库 → 添加或批量导入；先选择用途，再设置分类、标签和备注。","第3步｜核对：批量解析预览检查数量、重复与警告，再确认登记；只想收藏可到此结束。","第4步｜保存代码：重要项目选 mirror，管理 → 独立镜像 → 验证 → 准备私有目标 → 正式推送 → 核对。","第5步｜保存附件：管理 → 发行文件备份 → 选范围 → 确认 → 核对归档清单和 SHA-256；未完成则续备。","第6步｜独立验证：从成功代码任务打开恢复验证，抽样恢复附件，项目备份完整性扫描仅在已知范围内判断。","第7步｜保存业务资料：管理 → 资源工具 → 独立索引备份 → 预览 → 下载或确认同步；定期导出 JSON/Markdown。","第8步｜日常维护：全库搜索、更新项目资料、手动检查上游和最新发行版，保留旧备份；后台调度需逐项目授权和周期设置。"],"add"],["what","RepoVault 能帮我做什么？",["定位｜RepoVault 是私有 GitHub 资源管理与独立备份工作台，适合长期收藏工具、源码和发行文件。","登记｜分类、标签、备注及保存方式是业务资料，登记不会自动复制远程数据。","备份｜需要保存代码或发行附件时，必须实际执行镜像或归档，并核对任务及恢复结果。"]],["first","第一次登录后，从哪里开始？",["登录｜完成 Cloudflare Access 验证（如要求），输入独立访问密钥并选择有效期。","登记｜资源库 → 添加；有多个链接时选批量添加。输入仓库链接，设置分类、标签、备注。","选择｜只想收藏选 star；需要开发选 fork；需要独立保存代码选 mirror。","验收｜需要备份时再进入管理完成验证、准备私有目标、正式推送及核对；最后可同步 Index 业务档案。"],"add"],["home","首页能查看哪些信息？",["概览｜首页展示组织仓库、近期任务和快捷入口，不代表全部本地收藏数量。","操作｜点击添加资源登记项目；资源库搜索框可搜索全部已登记资源。","任务｜默认显示最近一条，查看全部展开最近三条；历史成功不代表当前上游同步。"],"home"],["nav","首页、资源库、管理、设置各自负责什么？",["首页｜组织概览、添加资源、最近任务。","资源库｜单个或批量登记、全部记录、分类浏览；导出与独立索引在管理。","管理｜自动备份、归档、监控，以及按保存方式、任务记录、核验与恢复、资源工具四组。","设置｜账户与安全、外观、帮助与常见问题、相关仓库。"]]]},{"id":"resources","title":"资源库与 AI 导入","icon":"library","items":[["single","怎样登记、修改或暂停一个项目？",["路径｜资源库 → 添加资源。填写 GitHub 仓库根地址并选择保存方式。","资料｜展开更多选项，填写分类、标签、备注；保存后进入全部登记查看。","维护｜打开项目详情可编辑或暂停。暂停不会删除记录和备份，也不等于取消正在运行的远程任务。"],"add"],["bulk","怎样一次导入多个项目并保留各自分类？",["准备｜资源库 → 批量导入；粘贴普通仓库链接或 AI 整理的多行文本，代码围栏也可以保留。","解析｜选择 N（1–1000）及默认方式、分类，点击解析并预览。每条显式字段优先于默认值。","核对｜检查识别数量、跳过说明、重复项目、分类标签及备注；冲突或错误按原始行修正后重试。","确认｜确认批量登记，仅保存本地记录，不触发远程操作。规范化数据最多512 KiB，超限分批。"],"bulk","format"],["syntax","哪些批量导入格式可以直接粘贴？",["标准｜每个仓库一行，链接后用英文分号分隔字段，等号连接字段和值，标签之间用竖线。","兼容｜可识别代码围栏、常见列表前缀、全角分隔符、GitHub 子页面及部分同行结构化记录；明确的非 GitHub 链接会跳过并提示。","字段｜分类、标签、方式、备注可选；缺失字段使用默认值。方式限 star、fork、mirror、snapshot。","边界｜分类最多60字符，标签总长300字符，备注2000字符；字段值不得包含分号或换行。无法可靠识别的内容需要修正。"],"bulk","format"],["ai","如何用 ChatGPT 整理链接，再导入 RepoVault？",["复制｜点击下方按钮复制完整提示词，发给 ChatGPT 或其他 AI，再附上仓库链接。","整理｜让 AI 核实真实用途、规范化地址、合并重复，输出一个纯文本代码块。","导入｜复制整个代码块或其中内容 → 资源库 → 批量导入 → 解析并预览。","检查｜AI 可能弄错项目用途或链接，解析通过只代表格式可用，不等于项目已核实或备份成功。"],"bulk","prompt"],["duplicates","重复链接、格式错误和跳过提示如何处理？",["已有记录｜按规范化仓库根地址去重，不覆盖以前的分类、标签、备注或保存方式。","同批记录｜完全相同的记录自动合并；分类、方式等冲突仍需人工确认，防止静默丢失资料。","失败处理｜非 GitHub 链接及可识别说明文字跳过并提示；不明确的格式错误会阻止整批写入，按原始行号修正后预览。"],"bulk"],["search","怎样快速找到已收藏的项目？",["路径｜进入资源库搜索框，输入链接、分类、标签、备注或缓存项目资料。","筛选｜选择保存方式或分类，按登记时间或 Star 排序。","更新｜打开详情编辑字段或更新项目资料；系统分类建议不会自动覆盖你的分类。"],"search"],["export","怎样把资源库导出到 Obsidian 或表格？",["路径｜管理 → 资源工具 → 导出资料 → JSON、CSV 或 Markdown。","用途｜Markdown 可放入 Obsidian，CSV 适合表格，JSON 适合程序处理。","范围｜最多1000条登记索引，不含源码和附件；完整业务备份使用设置中的数据备份与恢复。"],"export"],["index-guide","如何使用独立索引备份与完整性检查？",["同步｜管理 → 资源工具 → 独立索引备份 → 检查连接 → 生成预览 → 确认备份至 GitHub；回读核验同内容不重复创建。","历史｜历史快照与恢复 → 查看、核验、下载、比较；只补缺失资源，新增暂停。","证据｜镜像与发行备份清单按页检查实际目标和附件，可确认保存至 Index；不保存附件实体。","完整性｜项目备份完整性 → 逐页扫描 → 选择最多20个待处理版本续备；未知不等于缺失。"],"index"],["library-guide","怎样使用智能资源管理？",["入口｜资源库（直接浏览）；读取整个资源库并按页浏览，不限于已加载的首页记录。","分类｜输入父级或父级 / 子级，选择图标并确认保存；已有分类不被自动改名。点击分类浏览项目，父级筛选包含子级。","标签｜输入标签名称、选择颜色；点击标签筛选精确匹配。移除配置只删除样式，不删除项目字段。","置顶｜项目卡片点击置顶或取消；置顶优先排序，可按置顶状态筛选。"],"library"],["library-batch","如何批量编辑和合并标签？",["选择｜点击“选择”进入多选，勾选项目（跨页最多100个）；更换筛选会清空选择。","编辑｜点击“批量编辑”，选择移动分类、添加/移除/替换标签；先预览变更，再明确确认。","合并｜填写完整来源和目标标签名，预览全部匹配记录；重命名分类保留子级结构，删除分类须迁移全部关联资源。","保护｜原始值变化会要求重新预览；保留备注、保存方式和状态，不触发备份。"],"library"],["library-backup","如何保存和恢复分类图标、标签颜色与置顶？",["快照｜有资源库配置时业务备份采用 v2，旧 v1 九表快照仍可核验。","恢复｜预览显示缺失资源及配置，确认只补入缺失项；已存在配置不覆盖，新增资源暂停。","边界｜恢复不重放历史任务、不恢复令牌；若两步恢复中断，可安全重试。"],"index"]]},{"id":"save","title":"收藏、Fork 与独立镜像","icon":"bookmark","items":[["modes","四种保存方式怎么选？",["star｜仅收藏链接、分类和备注；可另行同步个人 GitHub Star。","fork｜适合二次开发，保留上游关系，可能公开可见；不等于独立私有备份。","mirror｜独立私有 Git 仓库，实际推送且核验后才能确认代码已保存。","snapshot｜历史归档计划；还需实际执行镜像与发行归档，登记本身不保存文件。"],"saved"],["star","本地收藏和 GitHub Star 有什么区别？",["本地收藏｜添加时选择 star，无需额外个人令牌。","远程 Star｜管理 → 按保存方式管理 → 星标收藏 → 项目详情 → 同步个人 GitHub 星标，需要 GITHUB_STAR_TOKEN 的 Starring 读写权限。","检查｜未配置时继续使用本地收藏；两种状态不同，不能混淆。"],"saved"],["fork","怎样创建真正的 GitHub Fork？",["准备｜按 fork 登记，管理 → 按保存方式管理 → Fork → 项目详情。","确认｜选择创建公开 Fork，先阅读公开可见风险；需要组织管理令牌具备相应 Administration 写、Contents 读权限。","核验｜创建是异步的，检查 GitHub 实际结果及目标 Actions 是否关闭；该功能尚未完整真实验收。"],"saved"],["mirror","怎样从零完成一次独立代码镜像？",["登记｜资源库 → 添加资源 → 独立镜像。","验证｜管理 → 独立镜像 → 项目详情 → 验证镜像；完成克隆验证后进入成功任务。","准备｜检查或准备私有目标，核对源、目标身份与 Actions 禁用状态。","推送｜明确确认正式推送，再核对运行状态和私有仓库分支、标签、代码。克隆成功不等于正式备份，禁止强推覆盖历史。"],"saved"],["update","上游有新提交，怎样安全同步？",["检查｜管理 → 独立镜像 → 项目详情 → 检查更新；也可打开监控 / 同步。","执行｜已有成功代码备份后选立即同步，或在代码备份 / 同步成功任务详情执行。","核对｜看实际推送步骤及目标引用；若发生历史改写、标签变化或冲突，保留旧备份并排查，不强推。"],"saved"],["offline","原项目消失后，如何从私有镜像恢复？",["前提｜只有实际保存并可读取的私有镜像数据才能脱离上游恢复。","操作｜成功代码备份任务 → 独立恢复验证工作流，填入源和目标，重新克隆、离线再克隆及核验对象。","证据｜guoapp 真实代码恢复已通过；仍不能保证其他项目、尚未同步提交、LFS 实体或未归档附件可恢复。"],"tasks"]]},{"id":"release","title":"发行文件与历史归档","icon":"archive","items":[["release-start","如何保存 IPA、APK、ZIP 等 Release 附件？",["前提｜先完成代码独立镜像，并确认有权备份发行文件。","路径｜管理 → 任务中心 → 发行文件备份 → 选项目和范围 → 确认。也可从成功代码任务进入。","验收｜打开发行归档历史核对发布清单和附件，软件只保存和校验，不执行附件。"],"release"],["release-scope","如何选择全部、最新或指定发行附件？",["全部｜按版本独立归档，每次最多100版。","最新正式版｜使用 GitHub latest，不含预发行。","指定｜选单个附件、一个版本或本页最多20个版本。","限制｜每任务尝试下载4 GiB、60分钟；每快照与单文件最多512 MiB，较大版本按附件拆分。"],"release"],["release-fail","发行归档失败、限流或超限时怎么办？",["定位｜发行归档历史 → 任务详情 → GitHub Actions，查看失败步骤。","处理｜限流、预算或时间不足时选择更少版本或单附件继续；超过512 MiB的单文件暂不直接支持。","保护｜已发布的成功快照保留；批次和单附件统一核验复用，草稿或未校验副本不算成功。"],"history"],["release-result","怎样核对并下载已归档附件？",["路径｜管理 → 发行归档历史 → 对应任务 → 核对归档。","查看｜下载 manifest.json，核对各版本、附件、原始文件名、大小、SHA-256 和实际链接。","恢复｜从独立私有镜像 Releases 下载文件并比对哈希；批次索引存在不代表全部附件完整。真实单附件恢复已抽样通过。"],"history"],["lfs","Git 镜像是否包含 Git LFS 大文件？",["原理｜普通 Git 镜像保存 LFS 指针，不保证实际大文件对象。","能力｜Vault Sync 支持已下载 LFS 对象的本地清点、校验、归档和恢复。","限制｜远端 LFS 下载、上传尚未启用；代码推送成功不能视作 LFS 已完整保存。"]],["release-kind","为什么镜像只有 README 和截图，没有 App 源码？",["识别｜项目详情 → 识别仓库类型。完整默认分支树与发行附件共同判断，结果不自动改变分类或策略。","解释｜发行仓库可能只公开文档、截图和安装包；镜像不能恢复未公开源码。引用匹配也不证明开源许可证或全历史可恢复。","检查｜项目详情 → 检查代码与发行备份覆盖，分别核对分支、标签、版本和附件。"]],["release-names","如何下载原始 IPA、APK、ZIP 文件名和发行说明？",["入口｜项目详情 → 查看已归档文件与原始版本；展开原始发行说明及附件。","命名｜新归档优先保留安全原名；旧 .bin 不改名、不重传，界面显示原始名、实际存储名与真实下载地址。下载旧文件后可按原名重命名。","限制｜不安全或冲突名称回退 ID；旧清单缺说明时明确未知。摘要核验不等于实际字节恢复。"]],["release-priority","怎样只自动备份发行更新，不反复镜像代码？",["前提｜首次完成私有目标和正式 Git 镜像。自动化备份中选择最新或全部发行版策略。","设置｜项目自动化设置 → 发行优先 → 保存并确认；需要后台授权及非零检查周期才持续运行。","保护｜代码引用变化仍记录，发行变化或确认缺失才排队。既有项目默认关闭，不自动转换。"]],["release-quota","自动备份额度已满或队列暂停怎么办？",["额度｜自动提交上限为滚动24小时10次，不是每天零点重置；该限制与 GitHub 实际额度不同。","处理｜待续备任务按既有调度检查；手动暂停的项目不会自动恢复。额度释放后可明确恢复队列，未知任务先核对。","保护｜不为绕过额度重复派发或创建新仓库；历史归档和可核验副本保留。"]]]},{"id":"tasks","title":"任务与故障排查","icon":"clock","items":[["task-state","如何理解任务状态和实际成功？",["待核对｜提交中、已受理或未知状态都不是完成；打开详情核对。","成功｜代码任务须确认实际正式推送；发行任务须核对实际发布和清单。","失败｜查看 Actions 日志，区分部分完成和失败；未知结果先核对，避免重复提交。"],"tasks"],["actions","提交任务后为什么还要核对运行结果？",["原因｜网站提交任务，GitHub Actions 异步执行，页面受理不是执行完成。","操作｜在详情打开工作流链接查看步骤，结束后点击核对。","异常｜若已有任务 ID 但找不到运行，先检查权限、额度和运行器状态，不反复提交。"],"tasks"],["cron","为什么开启后台推进后仍未自动更新？",["现状｜全局 Cron 每5分钟检查一次；需逐项目授权与非零周期才定期检查。","检查｜队首暂停、未知结果、滚动额度上限或权限问题会阻止后续任务。","原则｜不擅自增加额度、付费服务或定时器。"],"saved"],["diag","连接失败、401、403 或 404 怎么排查？",["路径｜设置 → 账户与安全 → 服务连接诊断 → 检查连接。","判断｜401 常见为授权错误；403 可能权限或限流；404 可能不存在或无权访问。","边界｜读取成功不证明写权限或任务触发成功；不要公开令牌和访问密钥。"]]]},{"id":"security","title":"登录、外观与数据安全","icon":"settings","items":[["login","为什么网站有两层登录验证？",["第一层｜Cloudflare Access（如启用）保护网站入口。","第二层｜RepoVault 独立访问密钥保护管理 API，两层会话分别过期。","设置｜登录时可选本次会话、1天、7天、30天或自定义1–90天；清除 Cookie 或任一层到期可能需重登。"]],["duration","怎样更改登录期限并安全退出？",["路径｜设置 → 账户与安全 → 登录与安全；退出并重新设置期限。","安全｜退出撤销当前 RepoVault 会话，修改服务端访问密钥使旧会话失效。","建议｜共享设备选本次浏览器会话（服务端最长12小时）。"]],["theme","如何调整主题并安装到 iPhone 主屏幕？",["配色｜设置 → 外观，跟随系统、浅色或深色；另选预设低饱和主题或自定义 HEX。","安装｜iPhone Safari 分享 → 添加到主屏幕；图标未更新时可重新添加。","隐私｜外观仅保存在当前设备；主屏幕应用与 Safari 登录状态可能独立，不离线缓存私人资源和密钥。"]],["backup","怎样保存资源库自身的业务数据？",["本地｜设置 → 数据备份与恢复 → 下载完整业务 JSON；最多2000行、1 MiB，超限不截断。","独立索引｜管理 → 资源工具 → 独立索引备份 → 生成预览 → 核对摘要 → 下载或在已有专用令牌下确认上传。","区别｜业务档案含分类、标签、备注、任务记录等，不含 Token、会话、Git 对象或实际附件；请妥善保存。"],"backup"],["restore","如何安全恢复业务资料而不覆盖现有记录？",["路径｜设置 → 数据备份与恢复 → 选择 JSON → 校验并预览。","确认｜只恢复缺失资源；已有记录不覆盖，新项目默认暂停；历史任务不会重放。","校验｜SHA-256 检测意外变化，不等于加密或数字签名；可通过 Index 历史快照比较并恢复缺失记录。"],"backup"],["audit","在哪里查看操作日志，它能证明什么？",["路径｜设置 → 操作日志。","用途｜查看登记、修改、任务提交及核对等管理动作，辅助追踪故障。","边界｜尽力记录、不保存请求正文和密钥；不是不可篡改审计，也不证明远程执行成功。"],"audit"]]},{"id":"about","title":"关于与项目说明","icon":"grid","items":[["repos","三个关联仓库各自承担什么职责？",["RepoVault｜网站、API、D1 和用户管理界面。","Vault Sync｜独立 Git 镜像、发行归档、校验与恢复执行器。","OpenSource Index｜独立私有业务快照、历史对比、非覆盖恢复和核验证据。","入口｜设置 → 相关；三者职责不同，Index 不是第二个实时数据库。"]],["status","当前哪些能力已验收，哪些仍有限制？",["已验收｜v1.0.0 已正式发布；guoapp 真实 Git 增量、独立代码恢复、单附件恢复抽样和 Index 隔离恢复通过。","未完成｜历史附件续备、手机端完整验收、生产证据保存仍需确认；不能把抽样当成全部完整。","限制｜后台需逐项目授权、远端 LFS 未启用、远程 Star/Fork 需授权。详见 README 和正式验收报告。"]]]}];
const helpFormat="https://github.com/OWNER/REPO;分类=分类名称;标签=标签1|标签2;方式=star;备注=项目用途";
const helpExample="https://github.com/ollama/ollama;分类=人工智能;标签=LLM|本地AI;方式=star;备注=本地模型运行工具"+String.fromCharCode(10)+"https://github.com/vinzent03/obsidian-git;分类=笔记管理;标签=Obsidian|Git;方式=star;备注=笔记版本管理";
function findHelp(query){
 const terms=query.trim().toLowerCase().split(" ").filter(Boolean);
 return helpGroups.flatMap(g=>g.items.map(item=>({group:g,item}))).filter(({group,item})=>terms.every(t=>[group.title,item[1],...item[2],item[4]==="prompt"?aiImportPrompt:"",item[4]==="format"?helpFormat:""].join(" ").toLowerCase().includes(t)));
}
function openHelp(group=null,question=null){
 showPage("settings");openSettings("help");helpGroup=group;helpQuestion=question;
 $("help-search").value="";renderHelp();window.scrollTo(0,0);
}
function helpBack(){
 helpEpoch++;
 if(helpQuestion){helpQuestion=null;renderHelp();}
 else if(helpGroup||$("help-search").value){helpGroup=null;$("help-search").value="";renderHelp();}
 else openSettings("main");
 window.scrollTo(0,0);
}
function helpRow(title,desc,action){
 const row=el("button",undefined,"help-row"),body=el("span");
 body.append(el("strong",title));if(desc)body.append(el("small",desc,"muted"));
 row.append(body,iconNode("chevron"));row.onclick=action;return row;
}
function helpGo(target){
 if(target==="home"){showPage("home");return;}
 if(target==="search"){resourceOwner="resources";resourceView="menu";showPage("resources");return;}
 if(target==="export"){managedResource("export");return;}if(["add","bulk"].includes(target)){resourceOwner="resources";resourceView=target==="add"?"form":"bulk";if(target==="add")clearEdit();showPage("resources");resourceFrom(resourceView,()=>{resourceView="menu";showPage("resources");});return;}
 if(target==="saved"){showPage("manage");return;}
 if(target==="release"){startArchive();return;}
 if(target==="tasks"){showPage("manage");return;}if(target==="history"){openJobs("archive");showPage("jobs");loadJobs();return;}
 if(target==="library"){resourceOwner="resources";resourceView="menu";showPage("resources");return;}
 if(target==="index"){managedResource("index");return;}
 if(target==="backup"||target==="audit"){openSettings(target);if(target==="audit")loadAudit(false);}
}
function helpCopy(box,label,value){
 const pre=el("pre",value,"help-code"),b=el("button",label),notice=$("help-notice");
 b.onclick=async()=>{const seq=helpEpoch;try{await navigator.clipboard.writeText(value);if(seq===helpEpoch)notice.textContent="已复制";}catch{if(seq===helpEpoch)notice.textContent="无法自动复制，请长按上方文本手动复制。";}};
 box.append(pre,b);
}
function renderHelp(){
 helpEpoch++;const root=$("help-content"),search=$("help-search"),q=search.value.trim();
 root.replaceChildren();$("help-notice").textContent="";$("help-search-box").hidden=Boolean(helpQuestion);
 const group=helpGroups.find(g=>g.id===helpGroup);
 $("settings-back").textContent=helpQuestion?"‹ 返回问题列表":group||q?"‹ 返回帮助中心":"‹ 返回设置";
 const item=group?.items.find(i=>i[0]===helpQuestion);
 if(item){
  $("help-title").textContent=item[1];$("help-subtitle").textContent="帮助与常见问题 / "+group.title;
  const article=el("article",undefined,"panel help-answer");article.append(el("h3","解答"));
  const steps=el("div",undefined,"help-steps");
  for(const p of item[2]){const card=el("div",undefined,"help-step"),i=p.indexOf("｜");if(i>0){card.append(el("strong",p.slice(0,i)),el("p",p.slice(i+1)));}else card.append(el("p",p));steps.append(card);}article.append(steps);
  if(item[4]==="format"){article.append(el("h3","标准格式"));helpCopy(article,"复制标准格式",helpFormat);article.append(el("h3","示例"));helpCopy(article,"复制示例",helpExample);}
  if(item[4]==="prompt"){article.append(el("h3","可直接交给 AI 的提示词"));helpCopy(article,"复制 AI 提示词",aiImportPrompt);}
  if(item[3]){const b=el("button","前往对应功能 ›","primary");b.onclick=()=>helpGo(item[3]);article.append(b);}
  root.append(article);
  const related=el("div",undefined,"panel help-list");related.append(el("h3","相关问题"));
  for(const next of group.items.filter(x=>x[0]!==item[0]))related.append(helpRow(next[1],"",()=>{helpQuestion=next[0];renderHelp();window.scrollTo(0,0);}));
  root.append(related);return;
 }
 $("help-title").textContent=q?"搜索结果":group?group.title:"帮助与常见问题";
 $("help-subtitle").textContent=q?"在全部使用指南中搜索":group?"选择问题查看详细解答":"使用指南、常见问题与故障排查";
 if(q||group){
  const matches=q?findHelp(q):group.items.map(item=>({group,item}));
  const list=el("div",undefined,"panel help-list");list.append(el("p",matches.length+" 个问题","muted"));
  for(const row of matches)list.append(helpRow(row.item[1],q?row.group.title:"",()=>{helpGroup=row.group.id;helpQuestion=row.item[0];renderHelp();window.scrollTo(0,0);}));
  if(!matches.length)list.append(el("p","未找到相关问题，请换个关键词。","muted"));root.append(list);return;
 }
 const featured=el("div",undefined,"panel help-list");featured.append(el("h3","从这里开始"),el("p","先阅读完整使用流程，再按需要查看具体操作。","muted"));
 for(const [g,id] of [["start","workflow"],["start","first"],["resources","ai"],["resources","syntax"],["save","mirror"],["release","release-start"]]){
  const section=helpGroups.find(x=>x.id===g),entry=section.items.find(x=>x[0]===id);featured.append(helpRow(entry[1],"",()=>{helpGroup=g;helpQuestion=id;renderHelp();window.scrollTo(0,0);}));
 }
 root.append(featured);
 const menu=el("div",undefined,"section-menu");for(const g of helpGroups)menu.append(menuTile(g.title,g.icon,g.items.length+" 个问题",()=>{helpGroup=g.id;renderHelp();window.scrollTo(0,0);}));root.append(menu);
}
$("help-open").onclick=()=>openHelp();
$("bulk-help").onclick=()=>openHelp("resources","syntax");
$("help-search").oninput=()=>{helpGroup=null;helpQuestion=null;renderHelp();};

let inventoryEpoch=0,inventoryBusy=false,inventoryOffset=null;
let syncStatusEpoch=0,syncStatusBusy=false;
let coverageEpoch=0;
function clearIndexPreview(){
 coverageEpoch++;$("coverage-list").replaceChildren();$("coverage-pager").replaceChildren();$("coverage-notice").textContent="";
 syncStatusEpoch++;syncStatusBusy=false;$("sync-status-summary").replaceChildren();$("release-watch-list").replaceChildren();$("release-watch-pager").replaceChildren();$("sync-status-notice").textContent="";$("sync-status-check").disabled=false;
 inventoryEpoch++;inventoryBusy=false;inventoryOffset=null;$("inventory-list").replaceChildren();$("inventory-pager").replaceChildren();$("inventory-notice").textContent="";
 indexEpoch++;indexConnectionEpoch++;indexHistoryEpoch++;indexHistoryRows=[];indexDetailData=null;indexRestoreBusy=false;$("index-history-list").replaceChildren();$("index-history-pager").replaceChildren();$("index-history-notice").textContent="";indexData=null;indexBusy=false;$("index-connect").disabled=false;$("index-connection-status").textContent="尚未检查专用令牌";$("index-sync-result").replaceChildren();$("index-sync").disabled=true;$("index-summary").replaceChildren();$("index-notice").textContent="";$("index-preview").disabled=false;$("index-download").disabled=true;
}





function summarizeCoverage(releases,records,complete){
 const index=new Map(),objects=new Map(),content=new Map();
 for(const r of records){
  if(r.state!=="metadata_verified"||r.kind!=="snapshot")continue;
  for(const a of r.assets){
   const key=a.release_id+":"+a.asset_id;
   if(!index.has(key))index.set(key,[]);
   index.get(key).push(a);
   const object=a.archive_release_id+":"+a.archive_asset_id;
   if(!objects.has(object))objects.set(object,a.size);const digest=a.sha256+":"+a.size;if(!content.has(digest))content.set(digest,a.size);
  }
 }
 const counts={verified:0,unmatched:0,unknown:0,total:0,bytes:0,verifiedBytes:0,remoteBytes:[...objects.values()].reduce((a,b)=>a+b,0),remoteCopies:objects.size,distinctBytes:[...content.values()].reduce((a,b)=>a+b,0),distinctContent:content.size,complete:0,partial:0,unconfirmed:0,noAssets:0};
 const versions=releases.map(r=>{
  const assets=r.assets.map(a=>{
   const matches=index.get(r.id+":"+a.id)||[];
   const validDigest=typeof a.digest==="string"&&/^[a-f0-9]{64}$/.test(a.digest);
   const match=validDigest&&matches.find(m=>m.sha256===a.digest&&m.size===a.size);
   const state=match?"verified":!complete||!validDigest?"unknown":"unmatched";
   counts[state]++;counts.total++;counts.bytes+=a.size;if(match)counts.verifiedBytes+=a.size;
   return {...a,state,evidence:match||null};
  });
  const verified=assets.filter(a=>a.state==="verified").length;
  const state=!r.assetsComplete?"unconfirmed":!assets.length?"noAssets":verified===assets.length?"complete":verified?"partial":"unconfirmed";
  counts[state]++;
  return {...r,assets,state,verified};
 });
 return {counts,versions,complete};
}
function coverageBar(parts){
 const bar=el("div",undefined,"coverage-bar");
 bar.setAttribute("aria-hidden","true");
 for(const [i,count] of parts.entries())if(count>0){
  const part=el("span");part.dataset.part=String(i);part.style.flexGrow=String(count);bar.append(part);
 }
 return bar;
}
function coveragePanel(title,icon){
 const panel=el("section",undefined,"panel coverage-panel"),heading=el("h3",title);
 heading.prepend(iconNode(icon));panel.append(heading);return panel;
}
function coverageBudget(box,o){
 const header=el("div",undefined,"budget-head");
 header.append(sectionSymbol("clock","teal"),el("div"));
 header.lastChild.append(el("h3","运行额度与容量"),el("strong","自动提交 "+o.used+" / "+o.automaticLimit+" · 剩余 "+o.automaticRemaining));
 const meter=el("div",undefined,"budget-meter");
 meter.setAttribute("aria-hidden","true");
 for(let i=0;i<o.automaticLimit;i++){
  const slot=el("span");slot.dataset.used=String(i<o.used);meter.append(slot);
 }
 const stats=el("div",undefined,"budget-stats");
 for(const [title,count] of [["活动",o.active],["暂停",o.paused],["阻塞",o.blocked],["清单待核对",o.manifestPending]]){
  const item=el("div");item.append(el("strong",String(count??"—")),el("small",title));stats.append(item);
 }
 const limits=el("details",undefined,"app-disclosure");
 limits.append(el("summary","续备和恢复限制"),el("p","续备预检每批至多 "+o.limits.selectedVersions+" 版、"+o.limits.selectedAssets+" 个附件、4 GiB。单文件或单次恢复上限 512 MiB。","muted"));
 box.classList.add("budget-card");
 box.replaceChildren(header,meter,stats,el("p","归档待确认 "+o.archiveActive+" · 镜像待确认 "+o.mirrorActive+" · 历史归档失败 "+o.failedArchives),el("p",o.note,"muted"),limits);
}
function coverageActive(){return authenticated&&currentPage==="resources"&&resourceView==="coverage";}
async function loadCoverageProjects(offset){
 if(!coverageActive())return;
 const seq=++coverageEpoch,session=sessionEpoch,valid=()=>seq===coverageEpoch&&session===sessionEpoch&&coverageActive(),list=$("coverage-list"),pager=$("coverage-pager"),notice=$("coverage-notice");
 list.replaceChildren();pager.replaceChildren();notice.textContent="读取已备份项目…";
 try{const d=await jobRequest("/api/inventory-projects?offset="+offset);if(!valid())return;
 const budget=el("section",undefined,"panel");budget.append(el("h3","运行额度与容量"),el("p","正在读取本地任务额度…","muted"));list.append(budget);
 for(const j of d.projects){
   const project=compactRow(j.source,"检查 Git 引用、发行附件及恢复记录",()=>scanCoverage(j,offset));
   project.prepend(sectionSymbol("mirror","blue"));list.append(project);
  }
 jobRequest("/api/backup-overview").then(o=>{if(!valid()||!budget.isConnected)return;coverageBudget(budget,o);}).catch(e=>{if(valid()&&budget.isConnected)budget.replaceChildren(el("h3","额度读取失败"),el("p",e.message,"muted"));});
 notice.textContent=d.projects.length?"选择项目开始只读扫描":"暂无已确认的代码备份项目";
 if(offset){const b=el("button","上一页");b.onclick=()=>loadCoverageProjects(Math.max(0,offset-12));pager.append(b);}
 if(d.nextOffset!==null){const b=el("button","下一页");b.onclick=()=>loadCoverageProjects(d.nextOffset);pager.append(b);}
 }catch(e){if(valid())notice.textContent=e.message;}
}
async function scanCoverage(j,offset){
 if(!coverageActive())return;
 const seq=++coverageEpoch,session=sessionEpoch,valid=()=>seq===coverageEpoch&&session===sessionEpoch&&coverageActive(),list=$("coverage-list"),pager=$("coverage-pager"),notice=$("coverage-notice");
 list.replaceChildren();pager.replaceChildren();list.append(el("h3",j.source));
 const back=el("button","‹ 返回项目 / 停止扫描");back.onclick=()=>loadCoverageProjects(offset);list.append(back);
 const records=[],versions=[],seenRemote=new Set(),seenRelease=new Set(),issues=[];
 let remoteComplete=true,upstreamComplete=true,remotePage=1,upstreamPage=1,assetCount=0,repositoryId=null,code=null,refsProof=null;
 const note=s=>{if(issues.length<12)issues.push(s);};
 try{
 while(remotePage&&remotePage<=20){
  notice.textContent="核验私有归档 · 第 "+remotePage+" 页";
  const d=await jobRequest("/api/inventory?id="+j.resource_id+"&page="+remotePage);if(!valid())return;
  if(d.body.source!==j.source||d.body.target!==j.target||(repositoryId!==null&&repositoryId!==d.body.repositoryId))throw Error("镜像身份变化");
  repositoryId=d.body.repositoryId;code=d.body.code;
  for(const row of d.body.records){
   if(seenRemote.has(row.id)){remoteComplete=false;note("远端分页期间记录变化");continue;}
   seenRemote.add(row.id);records.push(row);
   if(row.state==="unknown"){remoteComplete=false;note("存在待核验归档");}
  }
  remotePage=d.body.nextPage;if(d.body.limitReached)remoteComplete=false;
 }
 if(remotePage){remoteComplete=false;note("私有归档达到100条 Release 上限");}
 }catch(e){remoteComplete=false;note("私有归档："+e.message);}
 if(!valid())return;
 try{
 while(upstreamPage&&upstreamPage<=5){
  notice.textContent="读取公开发行版 · 第 "+upstreamPage+" 页";
  const d=await jobRequest("/api/archive-catalog/"+j.resource_id+"?page="+upstreamPage);if(!valid())return;
  if(d.source!==j.source)throw Error("上游身份变化");
  for(const v of d.releases){
   if(seenRelease.has(v.id)){upstreamComplete=false;note("上游分页期间记录变化");continue;}
   seenRelease.add(v.id);
   const row={...v,assets:[],assetsComplete:true};versions.push(row);
   let page=1;const seen=new Set();
   try{while(page&&page<=5&&assetCount<500){
    notice.textContent="读取 "+v.tag+" 附件 · 已扫描 "+assetCount+" 个";
    const a=await jobRequest("/api/archive-catalog/"+j.resource_id+"?release="+v.id+"&page="+page);if(!valid())return;
    if(a.source!==j.source||a.release!==v.id)throw Error("发行身份变化");
    for(const file of a.assets){
     if(seen.has(file.id)||assetCount>=500){row.assetsComplete=false;upstreamComplete=false;continue;}
     seen.add(file.id);row.assets.push(file);assetCount++;
    }
    page=a.next;
   }
   if(page){row.assetsComplete=false;upstreamComplete=false;note("附件分页或500文件预算达到上限");}
   }catch(e){row.assetsComplete=false;upstreamComplete=false;note(v.tag+"："+e.message);}
   if(assetCount>=500){upstreamComplete=false;break;}
  }
  upstreamPage=d.next;if(assetCount>=500)break;
 }
 if(upstreamPage){upstreamComplete=false;note("上游发行版扫描达到100版或附件预算");}
 }catch(e){upstreamComplete=false;note("上游发行："+e.message);}
 if(!valid())return;
 try{notice.textContent="核对上游及镜像的分支与标签…";const r=await jobRequest("/api/reference-coverage?id="+j.resource_id);if(!valid())return;if(r.source!==j.source||r.target!==j.target||(repositoryId!==null&&r.repositoryId!==repositoryId))throw Error("镜像身份变化");refsProof=r;}catch(e){note("Git 引用："+e.message);}
 if(!valid())return;
 const d=summarizeCoverage(versions,records,remoteComplete&&upstreamComplete),c=d.counts;
 const comparisons=el("div",undefined,"coverage-comparison"),git=coveragePanel("Git 引用覆盖","fork");
 if(refsProof?.state==="matched"||refsProof?.state==="different"){
  for(const [label,g] of [["分支",refsProof.branches],["标签",refsProof.tags]]){
   git.append(el("strong",g.total?label+" "+g.matched+" / "+g.total+" 匹配":"上游无"+label));
   if(g.total)git.append(coverageBar([g.matched,g.missing,g.changed]));
   git.append(el("p","缺失 "+g.missing+" · 不同 "+g.changed+" · 仅镜像保留 "+g.preserved,"muted"));
  }
  git.append(el("p","仅比对引用。镜像保留的历史引用和归档标签单独计数，Git 对象需独立恢复验证。","muted"));
 }else git.append(el("strong","Git 引用待核验"),el("p","暂时无法比对分支与标签，请核对读取权限后重新扫描。","muted"));
 const files=coveragePanel("发行版本与附件覆盖","archive");
 files.append(el("strong","附件 "+c.verified+" / "+c.total+" 已核验"+(d.complete&&c.total?" · "+Math.floor(c.verified/c.total*100)+"%":"")));
 if(c.total)files.append(coverageBar([c.verified,c.unmatched,c.unknown]));
 files.append(el("p","未找到匹配 "+c.unmatched+" · 待核验 "+c.unknown),
  el("p",d.complete?"已遍历可见发行与归档，按摘要与大小匹配。逐字节恢复需另行验证。":"扫描不完整，未匹配附件按待核验处理。","muted"));
 const stats=el("div",undefined,"release-stats");
 for(const [title,n] of [["完整",c.complete],["部分",c.partial],["待核验",c.unconfirmed],["无附件",c.noAssets]]){
  const item=el("div");item.append(el("strong",String(n)),el("small",title));stats.append(item);
 }
 files.append(el("h4","发行版"),stats);
 comparisons.append(git,files);list.append(comparisons);
 const capacity=el("details",undefined,"app-disclosure");
 capacity.append(el("summary","容量与去重统计"),
  el("p","当前附件容量 "+(c.bytes/1048576).toFixed(2)+" MiB · 已匹配 "+(c.verifiedBytes/1048576).toFixed(2)+" MiB"),
  el("p","已扫描镜像附件副本 "+c.remoteCopies+" · "+(c.remoteBytes/1048576).toFixed(2)+" MiB（含不同归档的重复内容）","muted"),el("p","按 SHA-256 与大小去重 "+c.distinctContent+" 项 · "+(c.distinctBytes/1048576).toFixed(2)+" MiB，实际计费容量请查看账户。","muted"));
 const recover=el("button","独立恢复验证 ›","open-recovery"),proof=el("div");
 recover.setAttribute("aria-expanded","false");
 recover.onclick=()=>{
  if(!valid())return;
  if(proof.firstChild){proof.replaceChildren();recover.setAttribute("aria-expanded","false");return;}
  renderRecoveryLinks(j,proof,valid);recover.setAttribute("aria-expanded","true");
  proof.scrollIntoView({block:"start"});
 };
 list.append(capacity,recover,proof);
 if(c.unknown)list.append(el("p","待核验可能源于扫描未完成或缺少上游摘要。请核对权限与扫描范围，暂勿判定附件缺失。","muted"));
 if(c.unmatched)list.append(el("p","所查归档中未匹配相同摘要与大小。可勾选对应版本预检续备，确认后才会提交。","muted"));
 if(code)list.append(el("p",code.state==="default_ref_verified"?"默认分支 "+code.defaultBranch+" · "+code.sha.slice(0,12):"默认分支待核验","muted"));
 for(const issue of issues)list.append(el("p",issue,"muted"));
 const selected=new Set(),retry=el("button","预检续备范围（0）","primary"),planBox=el("section",undefined,"panel");planBox.hidden=true;retry.disabled=true;
 let planning=false,planSeq=0;
 retry.onclick=async()=>{
  if(!valid()||!selected.size||planning||archiveBusy)return;const ids=[...selected].sort((a,b)=>a-b),seq=++planSeq;planning=true;retry.disabled=true;planBox.hidden=false;planBox.replaceChildren(el("p","正在重新读取所选发行与附件范围…","muted"));
  try{
   const p=await jobRequest("/api/recovery-plan",{resourceId:j.resource_id,ids});if(!valid()||seq!==planSeq)return;
   const s=p.stats;planBox.replaceChildren(el("h3","续备范围预检"),el("p",s.versions+" 版 · "+s.assets+" 个附件 · "+(s.bytes/1048576).toFixed(2)+" MiB"),el("p","上游无 SHA-256："+s.unknownDigest+"；这是复用前容量估算，不是收费金额。", "muted"));
   for(const v of p.versions)planBox.append(el("p",v.tag+" · "+v.assets.length+" 个附件","muted"));
   for(const a of s.oversized)planBox.append(el("p","超过512 MiB："+a.name,"muted"));
   if(!s.withinBudget){planBox.append(el("p","超过本次预检限制；请缩小选择，禁止提交。"));return;}
   const submit=el("button","确认提交此批续备","primary");submit.onclick=async()=>{
    if(!valid()||seq!==planSeq||archiveBusy||planning)return;
    if(!await askAction("确认续备","确认有权备份选定发行版本？目标："+p.target+"；可能消耗 Actions 额度。服务端将再次核对范围，变更时拒绝提交。")||!valid()||seq!==planSeq||archiveBusy||planning)return;
    archiveBusy=true;submit.disabled=true;try{const result=await jobRequest("/api/recovery-submit",{resourceId:j.resource_id,ids,confirm:p.confirm});if(!valid())return;showPage("jobs");openJobs("archive");await loadArchives();if(session===sessionEpoch)$("archive-notice").textContent="续备任务："+result.state+"；请核对实际执行结果。";}catch(e){if(valid()){planBox.append(el("p",e.message,"muted"));notice.textContent="提交结果需核对；不会自动重试。";}}finally{if(session===sessionEpoch)archiveBusy=false;}
   };planBox.append(submit);
  }catch(e){if(valid()&&seq===planSeq)planBox.replaceChildren(el("p",e.message,"muted"));}finally{planning=false;if(valid())retry.disabled=!selected.size;}
 };list.append(retry,planBox);
 const pending=d.versions.filter(v=>v.assets.some(a=>a.state==="unmatched")&&v.assetsComplete);
 const auto=el("button","选择前8个明确未匹配版本");auto.disabled=!pending.length;
 const filters=el("div",undefined,"version-filters"),matches=el("p","","muted"),cards=[];
 filters.setAttribute("role","group");filters.setAttribute("aria-label","按附件状态筛选发行版");
 matches.setAttribute("role","status");
 function filterVersions(key){
  for(const b of filters.children)b.setAttribute("aria-pressed",String(b.dataset.filter===key));
  let shown=0;
  for(const [v,node] of cards){
   node.hidden=key!=="all"&&!(key==="unknown"&&!v.assetsComplete)&&!v.assets.some(a=>a.state===key);
   if(!node.hidden)shown++;
  }
  matches.textContent=shown?"显示 "+shown+" / "+cards.length+" 个发行版，筛选不改变续备选择。":"当前筛选下没有发行版。";
 }
 for(const [key,label] of [["all","全部版本"],["unmatched","未匹配"],["unknown","待核验"]]){
  const b=el("button",label);b.type="button";b.dataset.filter=key;b.onclick=()=>filterVersions(key);filters.append(b);
 }
 if(d.versions.length)list.append(filters,matches);
 const inputs=new Map();
 function update(){planSeq++;planBox.hidden=true;planBox.replaceChildren();retry.disabled=!selected.size||planning;retry.textContent="预检续备范围（"+selected.size+"）";}
 auto.onclick=()=>{selected.clear();for(const v of pending.slice(0,8))selected.add(v.id);for(const [id,input] of inputs)input.checked=selected.has(id);update();};list.append(auto,el("p","无摘要、分页不全的版本仅显示待核验，不自动勾选；可用原发行附件入口单独处理。","muted"));
 for(const v of d.versions){
 const card=el("article",undefined,"repo release-coverage"),details=el("details");
 cards.push([v,card]);
 details.append(el("summary",v.tag+" · "+v.verified+"/"+v.assets.length+" 已核验"+(v.assetsComplete?"":" · 未扫描完整")));
 for(const a of v.assets){
 const line=el("div",undefined,"detail-card");
 line.append(el("p",a.name+" · "+(a.size/1048576).toFixed(2)+" MiB"),el("p",a.state==="verified"?"SHA-256 已匹配":a.state==="unmatched"?"未找到当前摘要的匹配副本":"待核验（无上游哈希或扫描不完整）","muted"));
 if(a.evidence){const link=el("a","查看归档");link.href=a.evidence.url;link.target="_blank";link.rel="noopener noreferrer";line.append(link);}
 details.append(line);
 }
 if(!v.assets.length)details.append(el("p","无可见附件；不代表发行元数据已经归档。","muted"));
 card.append(details);
 if(v.assetsComplete&&v.assets.some(a=>a.state==="unmatched")){const label=el("label"),check=el("input");check.type="checkbox";check.setAttribute("aria-label","续备 "+v.tag);inputs.set(v.id,check);
 check.onchange=()=>{if(check.checked&&selected.size>=8){check.checked=false;notice.textContent="续备预检每批最多8个版本";return;}if(check.checked)selected.add(v.id);else selected.delete(v.id);update();};
 label.append(check,el("span"," 选择此版本续备"));card.append(label);}
 list.append(card);
 }
 filterVersions("all");
 notice.textContent="扫描结束。覆盖率仅依据当前上游摘要与已核验远端清单。";
}
function renderRecoveryLinks(j,list,valid){
 const card=el("article",undefined,"repo detail-card recovery-proof");
 const title=el("h3","独立恢复验收");title.prepend(iconNode("check"));
 card.append(title,el("p","手动运行只读取镜像，无需访问上游。运行 GitHub Actions 可能消耗额度。"),el("pre",["source: "+j.source,"target: "+j.target].join(String.fromCharCode(10)),"help-code"));
 const actions=el("div",undefined,"recovery-links");
 for(const [name,path,icon] of [["Git 代码独立恢复","recovery-check.yml","fork"],["发行附件实际下载与恢复","release-recovery.yml","download"]]){
  const a=el("a",name);a.href="https://github.com/OpenSource-Vault/vault-sync/actions/workflows/"+path;a.target="_blank";a.rel="noopener noreferrer";a.prepend(iconNode(icon));actions.append(a);
 }
 card.append(actions,el("p","发行恢复需选择含附件的归档标签。批次索引不含附件。","muted"));
 const type=el("select"),tag=el("input"),run=el("input"),result=el("div",undefined,"proof-result");
 result.setAttribute("role","status");
 for(const [v,t] of [["git","Git 对象恢复"],["release","发行附件恢复"]]){const o=el("option",t);o.value=v;type.append(o);}
 type.setAttribute("aria-label","恢复类型");tag.placeholder="repovault-archive-…-r…";tag.setAttribute("aria-label","实际归档 tag");tag.hidden=true;
 run.inputMode="numeric";run.placeholder="GitHub Actions 运行编号";run.setAttribute("aria-label","恢复运行编号");
 for(const input of [tag,run]){input.autocomplete="off";input.autocapitalize="none";input.spellcheck=false;}
 const verify=el("button","核对历史恢复运行","primary");
 let seq=0;
 function invalidate(){
  seq++;tag.hidden=type.value!=="release";verify.disabled=false;
  result.replaceChildren();delete result.dataset.state;
 }
 type.onchange=tag.oninput=run.oninput=invalidate;
 verify.onclick=async()=>{
  if(verify.disabled||!valid())return;
  const kind=type.value,rid=run.value.trim(),t=kind==="release"?tag.value.trim():"",request=++seq;
  const current=()=>request===seq&&valid()&&card.isConnected;
  if(!/^[1-9][0-9]*$/.test(rid)||!Number.isSafeInteger(Number(rid))||(kind==="release"&&!t)){
   result.replaceChildren(el("p","请填写有效的运行编号和对应恢复范围。"));return;
  }
  verify.disabled=true;result.dataset.state="checking";result.replaceChildren(el("p","正在核对指定运行与成功步骤…"));
  try{
   const data=await jobRequest("/api/recovery-evidence?"+new URLSearchParams({id:String(j.resource_id),kind,run:rid,tag:t}));
   if(!current())return;
   const passed=data.state==="workflow_passed";
   if(data.runId!==Number(rid)||data.kind!==kind||data.tag!==t||(passed&&(data.source!==j.source||data.target!==j.target)))throw Error("恢复范围已变化，请重新核对。");
   result.dataset.state=passed?"passed":"review";
   const heading=el("strong",passed?"指定历史恢复工作流已通过":"恢复尚未通过");heading.prepend(iconNode(passed?"check":"clock"));
   result.replaceChildren(heading,el("p",(kind==="git"?"Git 对象":"发行附件 · "+t)+" · #"+rid+(passed?" · 第 "+data.attempt+" 次":"")),
    el("p",data.note||data.status+" / "+(data.conclusion||"待确认"),"muted"));
   if(passed){
    const a=el("a","查看运行记录");a.href=data.url;a.target="_blank";a.rel="noopener noreferrer";
    result.append(el("p",data.checkedAt+" · "+data.sha.slice(0,12),"muted"),a);
   }
  }catch(e){if(current()){result.dataset.state="review";result.replaceChildren(el("p",e.message));}}
  finally{if(current())verify.disabled=false;}
 };
 card.append(el("h3","历史恢复证据"),el("p","仅核对已有运行，不启动任务。缺少项目范围标识的旧运行需手工查阅日志。","muted"),type,tag,run,verify,result);list.append(card);
}

function syncStatusActive(){return authenticated&&currentPage==="resources"&&resourceView==="sync-status";}
$("sync-status-preview").onclick=()=>{managedResource("index");$("index-preview").click();};
function showSyncStatus(s){
 const states={unchecked:"尚未检查",checking:"检查中或待核对",current:"当前内容已备份",changed:"当前内容需要备份",saved:"已保存",unchanged:"相同内容已存在",reconciled:"远端已核对",unknown:"待核验"};
 const box=$("sync-status-summary");
 box.replaceChildren(el("strong",states[s.state]||"待核验"),el("p",s.detail||"请先检查当前数据","muted"),el("p","最近尝试："+(s.checked_at?new Date(s.checked_at*1000).toLocaleString():"无")),el("p","最近确认："+(s.verified_at?new Date(s.verified_at*1000).toLocaleString():"无")));
 if(s.verified_digest)box.append(el("p","已核验内容摘要 "+s.verified_digest.slice(0,16)+"…","muted"));
}
async function loadSyncStatus(offset){
 if(!syncStatusActive()||syncStatusBusy)return;
 const seq=++syncStatusEpoch,session=sessionEpoch,valid=()=>seq===syncStatusEpoch&&session===sessionEpoch&&syncStatusActive(),notice=$("sync-status-notice"),list=$("release-watch-list"),pager=$("release-watch-pager");
 list.replaceChildren();pager.replaceChildren();notice.textContent="读取同步记录…";
 try{
 const state=await jobRequest("/api/sync-status");if(!valid())return;showSyncStatus(state);
 const data=await jobRequest("/api/release-watch?offset="+offset);if(!valid())return;
 notice.textContent=data.projects.length?"选择项目检查最新正式发行版":"暂无已成功备份的镜像项目";
 for(const j of data.projects){
 const card=el("article",undefined,"repo"),w=j.watch;
 const labels={baseline:"首次基准",unchanged:"无待确认变化",changed:"最新正式版已变化",unknown:"待核验",checking:"检查中"};
 card.append(el("strong",j.source),el("p",labels[w?.state]||"未检查","muted"));
 if(w){card.append(el("p","基准："+(w.baseline_tag||"未知")+" · 最近观察："+(w.latest_tag||"未知")),el("p",w.detail||"","muted"));if(w.checked_at)card.append(el("p",new Date(w.checked_at*1000).toLocaleString(),"muted"));}
 async function action(path,body){
 if(!valid()||syncStatusBusy)return;
 syncStatusBusy=true;notice.textContent="正在处理…";
 try{await jobRequest(path,body);if(!valid())return;syncStatusBusy=false;await loadSyncStatus(offset);}
 catch(e){if(valid())notice.textContent=e.message;}
 finally{if(valid())syncStatusBusy=false;}
 }
 const check=el("button","检查最新正式版");check.onclick=()=>action("/api/release-check?id="+j.resource_id,{});card.append(check);
 if(w?.state==="changed"){const ack=el("button","确认已读提醒");ack.onclick=()=>action("/api/release-ack?id="+j.resource_id,{revision:w.revision,latestId:w.latest_id});card.append(ack);}
 list.append(card);
 }
 if(offset){const b=el("button","上一页");b.onclick=()=>loadSyncStatus(Math.max(0,offset-12));pager.append(b);}
 if(data.nextOffset!==null){const b=el("button","下一页");b.onclick=()=>loadSyncStatus(data.nextOffset);pager.append(b);}
 }catch(e){if(valid())notice.textContent=e.message;}
}
$("sync-status-check").onclick=async()=>{
 if(!syncStatusActive()||syncStatusBusy)return;
 const seq=syncStatusEpoch,session=sessionEpoch,valid=()=>seq===syncStatusEpoch&&session===sessionEpoch&&syncStatusActive();
 syncStatusBusy=true;$("sync-status-check").disabled=true;
 try{const s=await jobRequest("/api/sync-check",{});if(valid())showSyncStatus(s);}
 catch(e){if(valid())$("sync-status-notice").textContent=e.message;}
 finally{if(valid()){syncStatusBusy=false;$("sync-status-check").disabled=false;}}
};

function inventoryActive(){return authenticated&&currentPage==="resources"&&resourceView==="inventory";}
async function loadInventoryProjects(offset){
 if(!inventoryActive()||inventoryBusy)return;
 const seq=++inventoryEpoch,session=sessionEpoch,list=$("inventory-list"),pager=$("inventory-pager"),notice=$("inventory-notice");
 inventoryOffset=null;$("resource-back").textContent="‹ 返回管理";
 list.replaceChildren();pager.replaceChildren();notice.textContent="读取已备份项目…";window.scrollTo(0,0);
 try{const d=await jobRequest("/api/inventory-projects?offset="+offset);
 if(seq!==inventoryEpoch||session!==sessionEpoch||!inventoryActive())return;
 notice.textContent=d.projects.length?"选择需要核验的项目":"暂无已成功推送的镜像项目";
 for(const j of d.projects){
  const project=compactRow(j.source,"查看默认分支、归档与附件",()=>loadInventory(j,1,offset));
  project.prepend(sectionSymbol("mirror","teal"));list.append(project);
 }
 if(offset){const b=el("button","上一页");b.onclick=()=>loadInventoryProjects(Math.max(0,offset-12));pager.append(b);}
 if(d.nextOffset!==null){const b=el("button","下一页");b.onclick=()=>loadInventoryProjects(d.nextOffset);pager.append(b);}
 }catch(e){if(seq===inventoryEpoch&&session===sessionEpoch)notice.textContent=e.message;}
}
function inventorySummary(data,select){
 const {body,counts}=data,verified=body.code.state==="default_ref_verified";
 const section=el("section",undefined,"panel inventory-summary"),head=el("div",undefined,"inventory-head");
 const title=el("div");title.append(el("h3",body.source),el("p",body.target,"muted"));
 head.append(sectionSymbol("archive","teal"),title);
 const code=el("div",undefined,"inventory-ref");
 code.append(iconNode(verified?"check":"clock"),el("span",verified?"已核对默认分支 "+body.code.defaultBranch:"默认分支待核验"));
 if(verified)code.append(el("code",body.code.sha.slice(0,12)));
 const snapshots=body.records.filter(r=>r.kind==="snapshot"&&r.state==="metadata_verified").length;
 const overview=pageBreakdown("本页归档状态",[
  ["snapshot","快照",snapshots,"teal"],["batch_index","批次索引",counts.verified-snapshots,"blue"],
  ["review","待复核",counts.drafts+counts.unknown,"amber"]
 ],select);
 const total=el("div",undefined,"inventory-total");
 total.append(el("strong",displaySize(counts.bytes)),el("span","本页 "+counts.assets+" 份附件副本 · 含重复内容","muted"));
 section.append(head,code,overview,total);
 return section;
}
function inventoryKind(row){return row.state==="metadata_verified"?row.kind:"review";}
function inventoryCard(row,display){
 const kind=inventoryKind(row),snapshot=kind==="snapshot",batch=kind==="batch_index",draft=row.state==="draft";
 const card=el("article",undefined,"repo inventory-record"),header=el("div",undefined,"inventory-head"),text=el("div");
 card.dataset.kind=kind;
 const title=batch?"发行归档批次":draft?"草稿":snapshot&&row.releases.length===1?row.releases[0].tag:snapshot?"发行快照":"待核验归档";
 header.append(sectionSymbol(snapshot?"archive":batch?"list":"clock",snapshot?"teal":batch?"blue":"amber"),text);
 const summary=snapshot?"已核对摘要 · "+row.assets.length+" 份 · "+displaySize(row.assets.reduce((n,a)=>n+a.size,0)):batch?"已核对索引 · "+row.releases.length+" 个版本":"等待复核";
 text.append(el("strong",title),el("small",summary));
 card.append(header,el("code",row.tag,"inventory-tag"));
 if(!snapshot&&!batch){card.append(el("p",draft?"草稿尚未发布，暂不能确认保存。":row.reason||"清单未通过核验，请重试。","inventory-reason"));return card;}
 if(batch)card.append(el("p","批次索引不包含附件，请查看对应快照。","muted"));
 if(row.releases.length>1||batch)card.append(el("p",row.releases.map(x=>x.tag).join(" · "),"muted"));
 for(const r of display?.releases||[]){const detail=el("details");detail.append(el("summary",r.tag+" · 发行说明"),el("p",r.title||"未记录原始标题"),el("p",r.publishedAt||"未记录发布时间","muted"));const notes=el("p",r.notes===null?"此清单未保存原始发行说明":r.notes||"原始说明为空");notes.style.whiteSpace="pre-wrap";detail.append(notes);if(r.notesTruncated)detail.append(el("p","仅展示前4000字符，完整内容以原始清单为准","muted"));card.append(detail);}
 if(display?.truncated)card.append(el("p","本页最多展示20条发行说明","muted"));
 for(const a of row.assets){
  const details=el("details"),name=el("summary",a.name+" · "+displaySize(a.size));
  details.append(name,el("p",a.release_tag+" · 附件 #"+a.asset_id),el("pre",a.sha256,"help-code"));
  const link=el("a","打开归档");link.href=a.url;link.target="_blank";link.rel="noopener noreferrer";details.append(link);
  const file=display?.assets?.find(v=>v.releaseId===a.release_id&&v.assetId===a.asset_id);
  if(file){
   details.append(el("p","实际保存名："+file.storedName,"muted"));
   const download=el("a","下载已核验附件");download.href=file.url;download.target="_blank";download.rel="noopener noreferrer";details.append(download);
   if(file.storedName!==a.name)details.append(el("p","历史归档保留原存储名，下载后可按上方原始文件名重命名。","muted"));
  }
  card.append(details);
 }
 return card;
}
async function loadInventory(j,page,offset,repositoryId=null){
 if(!inventoryActive()||inventoryBusy)return;
 const seq=++inventoryEpoch,session=sessionEpoch,list=$("inventory-list"),pager=$("inventory-pager"),notice=$("inventory-notice"),valid=()=>seq===inventoryEpoch&&session===sessionEpoch&&inventoryActive();
 list.replaceChildren();pager.replaceChildren();notice.textContent="正在读取并核验远端清单…";
 inventoryOffset=offset;
 const back=$("resource-back");back.textContent="‹ 返回项目列表";window.scrollTo(0,0);
 try{const d=await jobRequest("/api/inventory?id="+j.resource_id+"&page="+page+"&presentation=1");if(!valid())return;
 if(d.body.source!==j.source||d.body.target!==j.target||d.body.page!==page||
    !Number.isSafeInteger(d.body.repositoryId)||d.body.repositoryId<1||(repositoryId!==null&&d.body.repositoryId!==repositoryId))
  throw Error("项目或镜像身份已变化，请返回项目重新核对。");
 const records=el("div",undefined,"inventory-records"),report=el("p",undefined,"inventory-report muted");
 report.setAttribute("role","status");
 const search=el("input");search.type="search";search.autocapitalize="none";search.spellcheck=false;
 search.placeholder="搜索本页版本、文件名或归档标签";search.setAttribute("aria-label",search.placeholder);
 let kind="all";
 const entries=d.body.records.map(row=>{
  const display=d.display?.[String(row.id)],card=inventoryCard(row,display);
  const words=[row.tag,...row.releases.map(r=>r.tag),...row.assets.map(a=>a.name),...(display?.assets||[]).map(a=>a.storedName)];
  records.append(card);return {card,words:words.join(" ").toLowerCase()};
 });
 function filter(){
  const query=search.value.trim().toLowerCase();let visible=0;
  for(const {card,words} of entries){
   card.hidden=!(kind==="all"||kind===card.dataset.kind)||!words.includes(query);
   if(!card.hidden)visible++;
  }
  report.textContent=visible?"第 "+page+" 页 · 显示 "+visible+" / "+entries.length+" 条":"本页没有匹配记录，请调整筛选。";
 }
 search.oninput=filter;
 list.append(inventorySummary(d,key=>{kind=key;filter();}));
 if(entries.length){list.append(search,report,records);filter();}
 if(d.body.limitReached)list.append(el("p","已达到核验页数上限，剩余归档未读取。","muted"));
 if(!d.body.records.length)list.append(el("p","本页暂无符合归档命名的发行记录；不代表未备份。","muted"));
 const save=el("button","保存本页核验证据至 Index","primary"),receipt=el("p",undefined,"inventory-receipt");
 receipt.setAttribute("role","status");
 save.disabled=!d.counts.verified&&d.body.code.state!=="default_ref_verified";
 save.onclick=async()=>{if(!valid()||inventoryBusy)return;
 if(!await askAction("保存核验证据","保存本页全部核验记录到私有 OpenSource Index，包含被筛选隐藏的行。仅保存清单，不上传附件。确认？")||!valid()||inventoryBusy)return;
 inventoryBusy=true;save.disabled=true;receipt.textContent="正在核对并保存整页清单…";
 try{const result=await jobRequest("/api/inventory-save",{confirm:"OpenSource-Vault/opensource-index",resourceId:j.resource_id,page,contentSha256:d.contentSha256});if(!valid())return;if(!["unchanged","reconciled","saved"].includes(result.state))throw Error("保存结果尚未确认，请核对 Index。");receipt.textContent=result.state==="unchanged"?"相同清单已存在":"清单已保存并回读核验";const a=el("a","查看 Index 清单");a.href=result.url;a.target="_blank";a.rel="noopener noreferrer";receipt.append(a);}
 catch(e){if(valid())receipt.textContent=e.message;}finally{if(valid()){inventoryBusy=false;save.disabled=false;}}};
 list.append(save,receipt);
 if(page>1){const b=el("button","上一页");b.onclick=()=>loadInventory(j,page-1,offset,d.body.repositoryId);pager.append(b);}
 if(d.body.nextPage){const b=el("button","下一页");b.onclick=()=>loadInventory(j,d.body.nextPage,offset,d.body.repositoryId);pager.append(b);}
 notice.textContent="仅核对清单和摘要，尚未下载附件验证恢复。";
 if(repositoryId!==null)back.focus({preventScroll:true});
 }catch(e){if(valid())notice.textContent=e.message;}
}

`;
