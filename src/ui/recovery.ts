import {RELEASE_VERSION} from "../version";
export const RECOVERY = `function restoredSummary(result){
 return "新增资源 "+result.inserted+" 条（暂停），跳过 "+result.skipped+" 条。新增配置 "+(result.preferencesInserted||0)+" 项，跳过 "+(result.preferencesSkipped||0)+" 项。"+(result.recheck?"恢复期间数据有变化，请重新预检。":"");
}
function restoreStep(index){
 for(const [i,li] of Array.from($("backup-steps").children).entries()){
  if(i===index)li.setAttribute("aria-current","step");else li.removeAttribute("aria-current");
  li.dataset.done=String(i<index);
 }
}
$("backup-download").prepend(iconNode("download"));
document.querySelector(".backup-import h3").prepend(sectionSymbol("refresh","blue"));
document.querySelector(".backup-export h3").prepend(sectionSymbol("archive","teal"));
function verifyPreview(p,sha){
 const digest=v=>typeof v==="string"&&/^[0-9a-f]{64}$/.test(v);
 if(!digest(sha)||p?.sha256!==sha||!digest(p.planSha256)||
    ![p.add,p.skip,p.preferencesAdd,p.preferencesSkip,p.resourceConflicts,p.preferenceConflicts].every(n=>Number.isSafeInteger(n)&&n>=0)||
    p.add+p.skip!==p.counts?.resources||p.preferencesAdd+p.preferencesSkip!==(p.counts?.library_preferences??0)||
    p.resourceConflicts>p.skip||p.preferenceConflicts>p.preferencesSkip||p.restoreStatus!=="paused"||p.history!=="reference_only")
  throw Error("预检范围或校验值不一致，请重新预检。");
}
function planBar(label,add,skip){
 const group=el("div",undefined,"plan-row"),head=el("div",undefined,"plan-head"),bar=el("div",undefined,"plan-bar");
 head.append(el("strong",label),el("span","共 "+(add+skip)+" 项","muted"));
 bar.setAttribute("aria-hidden","true");
 for(const [kind,n] of [["add",add],["skip",skip]])if(n){
  const part=el("span");part.dataset.kind=kind;part.style.flexGrow=String(n);bar.append(part);
 }
 const legend=el("div",undefined,"plan-key");
 legend.append(el("span","待恢复 "+add),el("span","保留现有 "+skip));
 group.append(head,bar,legend);return group;
}
function recoverySummary(p,version,sha){
 const panel=el("section",undefined,"panel recovery-summary"),grid=el("div",undefined,"recovery-metrics");
 panel.append(el("h3","快照核验通过"),el("p","业务快照 v"+version+" · "+taskTime(p.createdAt),"muted"));
 grid.append(planBar("资源",p.add,p.skip),planBar("资源库配置",p.preferencesAdd,p.preferencesSkip));
 panel.append(grid);
 if(p.resourceConflicts||p.preferenceConflicts){
  const change=el("aside",undefined,"restore-conflicts");
  change.append(el("strong","保留当前内容"),el("p","已有 "+(p.resourceConflicts||0)+" 条资源、"+(p.preferenceConflicts||0)+" 项配置与快照不同。恢复时会跳过这些差异。"));
  panel.append(change);
 }
 panel.append(el("h3","恢复范围"),el("p","历史镜像任务 "+(p.counts.mirror_jobs||0)+" · 发行归档任务 "+(p.counts.archive_jobs||0)+"，均仅供参考。","muted"),el("p","只补入缺失数据，新资源默认暂停；不会覆盖已有记录、执行远程任务或恢复源代码及附件。"));
 const details=el("details");details.append(el("summary","查看 SHA-256 与数据表"),el("pre",sha,"help-code"));for(const [k,n] of Object.entries(p.counts))details.append(el("p",k+" · "+n,"muted"));panel.append(details);return panel;
}
function indexHistoryActive(){return authenticated&&currentPage==="resources"&&resourceView==="index-history";}
$("index-history-refresh").onclick=()=>loadIndexHistory(1);
async function loadIndexHistory(page){
 if(!indexHistoryActive()||indexRestoreBusy)return;
 const seq=++indexHistoryEpoch,session=sessionEpoch;
 indexDetailData=null;indexHistoryRows=[];indexHistoryPage=page;
 const list=$("index-history-list"),pager=$("index-history-pager"),notice=$("index-history-notice");
 list.replaceChildren();pager.replaceChildren();notice.textContent="读取私有仓库提交历史…";
 try{
 const data=await jobRequest("/api/index-history?page="+page);
 if(seq!==indexHistoryEpoch||session!==sessionEpoch||!indexHistoryActive())return;
 indexHistoryRows=data.entries;
 notice.textContent=data.entries.length?"选择快照查看校验与恢复预检。":"本页暂无快照提交记录。";
 if(data.limitReached)notice.textContent+=" 已到历史读取上限，更多请在 GitHub 查看。";
 for(const row of data.entries){
 const state={added:"新增",modified:"修改",removed:"删除",renamed:"重命名",copied:"复制",changed:"变化",unchanged:"未变"}[row.change]||row.change;
 list.append(compactRow(row.digest.slice(0,16)+"…",row.committedAt.replace("T"," ").replace("Z"," UTC")+" · "+state,()=>loadIndexDetail(row)));
 }
 if(page>1){const b=el("button","上一页");b.onclick=()=>loadIndexHistory(page-1);pager.append(b);}
 if(data.nextPage!==null){const b=el("button","下一页");b.onclick=()=>loadIndexHistory(data.nextPage);pager.append(b);}
 }catch(e){if(seq===indexHistoryEpoch&&session===sessionEpoch)notice.textContent=e.message;}
}
async function loadIndexDetail(row){
 if(!indexHistoryActive()||indexRestoreBusy)return;
 const seq=++indexHistoryEpoch,session=sessionEpoch,list=$("index-history-list"),notice=$("index-history-notice");
 indexDetailData=null;list.replaceChildren();$("index-history-pager").replaceChildren();
 const back=el("button","‹ 返回历史列表");back.onclick=()=>loadIndexHistory(indexHistoryPage);list.append(back);
 const commit=el("a","查看历史提交");commit.href=row.url;commit.target="_blank";commit.rel="noopener noreferrer";list.append(commit);
 notice.textContent="核验当前远端快照…";
 try{
 const item=await jobRequest("/api/index-detail?digest="+row.digest);
 if(seq!==indexHistoryEpoch||session!==sessionEpoch||!indexHistoryActive())return;
 verifyPreview(item.preview,item.sha256);
 indexDetailData=item;
 list.append(recoverySummary(item.preview,item.backup.payload.schemaVersion,item.sha256));
 const download=el("button","下载此快照");download.onclick=()=>{
 if(!indexHistoryActive()||indexDetailData!==item)return;
 const url=URL.createObjectURL(new Blob([JSON.stringify(item.backup)],{type:"application/json"})),a=document.createElement("a");a.href=url;a.download="repovault-index-"+item.contentSha256+".json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
 };list.append(download);
 const diff=el("div"),compare=el("button","与当前资源库对比");
 const choice=el("div");for(const other of [...new Map(indexHistoryRows.filter(x=>x.digest!==row.digest&&x.change!=="removed").map(x=>[x.digest,x])).values()].slice(0,6)){
 const b=el("button","对比 "+other.digest.slice(0,12)+"…");b.onclick=()=>compareIndex(other.digest);choice.append(b);}
 async function compareIndex(other){
 if(!indexHistoryActive()||indexDetailData!==item)return;
 const marker=++indexConnectionEpoch;diff.replaceChildren(el("p","正在比较…","muted"));
 try{const d=await jobRequest("/api/index-compare?base="+row.digest+"&other="+other);
 if(seq!==indexHistoryEpoch||marker!==indexConnectionEpoch||session!==sessionEpoch||indexDetailData!==item)return;
 diff.replaceChildren(el("strong","资源变化（所选快照 → 对比目标）"),el("p","新增 "+d.counts.added+" · 缺失 "+d.counts.missing+" · 修改 "+d.counts.changed),el("p","资源库配置变化 "+(d.counts.preferencesChanged||0)));
 for(const url of d.added)diff.append(el("p","＋ "+url));
 for(const url of d.missing)diff.append(el("p","－ "+url));
 for(const x of d.changed)diff.append(el("p",x.url+" · "+x.fields.join(" / ")));
 for(const p of d.preferencesChanged||[])diff.append(el("p",p.key.join(" / ")+"："+(p.before??"无")+" → "+(p.after??"无")));
 if(d.truncated)diff.append(el("p","每类仅展示前50项，完整计数见上方。","muted"));
 }catch(e){if(seq===indexHistoryEpoch&&marker===indexConnectionEpoch&&session===sessionEpoch)diff.replaceChildren(el("p",e.message));}
 }
 compare.onclick=()=>compareIndex("current");list.append(compare,choice,diff);
 const restore=el("button","恢复缺失资源与配置","primary");restore.disabled=item.preview.add===0&&!(item.preview.preferencesAdd>0);
 restore.onclick=async()=>{
 if(indexRestoreBusy||!indexHistoryActive()||indexDetailData!==item)return;
 if(!await askAction("恢复缺失资源","仅补入缺失资源与配置，新资源全部暂停，不覆盖已有记录，不重放历史任务。确认恢复？")||seq!==indexHistoryEpoch||session!==sessionEpoch||indexRestoreBusy||indexDetailData!==item)return;
 indexRestoreBusy=true;restore.disabled=true;notice.textContent="重新校验并恢复…";
 try{const result=await jobRequest("/api/index-restore",{digest:row.digest,confirm:item.sha256,planSha256:item.preview.planSha256});
 if(seq!==indexHistoryEpoch||session!==sessionEpoch)return;
 indexDetailData=null;notice.textContent=restoredSummary(result);await loadRegistry();
 }catch(e){if(seq===indexHistoryEpoch&&session===sessionEpoch){notice.textContent=e.message+" 请重新打开快照核对范围。";list.querySelector(".recovery-summary")?.remove();}}
 finally{if(seq===indexHistoryEpoch&&session===sessionEpoch)indexRestoreBusy=false;}
 };list.append(el("p","历史任务仅供参考；恢复不覆盖原记录。","muted"),restore);
 notice.textContent="校验通过；此处不是实际镜像文件恢复。";
 }catch(e){if(seq===indexHistoryEpoch&&session===sessionEpoch)notice.textContent=e.message;}
}

$("index-connect").onclick=async()=>{
 if(!authenticated||currentPage!=="resources"||resourceView!=="index")return;
 const seq=++indexConnectionEpoch,session=sessionEpoch;$("index-connect").disabled=true;$("index-connection-status").textContent="核对仓库身份…";
 try{const result=await jobRequest("/api/index-connection");if(seq!==indexConnectionEpoch||session!==sessionEpoch)return;
 $("index-connection-status").textContent=result.state==="ready"?"私有仓库读取已核验（写入待验证）":result.state==="missing"?"需要配置 GITHUB_INDEX_TOKEN（仅 Index 仓库 Contents 读写）":result.note;
 }catch(e){if(seq===indexConnectionEpoch&&session===sessionEpoch)$("index-connection-status").textContent=e.message;}
 finally{if(seq===indexConnectionEpoch&&session===sessionEpoch)$("index-connect").disabled=false;}
};
$("index-sync").onclick=async()=>{
 if(!authenticated||currentPage!=="resources"||resourceView!=="index"||!indexData||indexBusy)return;
 const data=indexData,seq=indexEpoch,session=sessionEpoch;
 if(!await askAction("备份至 OpenSource Index","本次预览含私人备注及业务历史。确认写入固定私有仓库 OpenSource-Vault/opensource-index？已有内容不覆盖。")||seq!==indexEpoch||session!==sessionEpoch||indexBusy||!authenticated)return;
 indexBusy=true;$("index-sync").disabled=true;$("index-preview").disabled=true;$("index-sync-result").replaceChildren();$("index-notice").textContent="正在核验并保存远端快照…";
 try{const result=await jobRequest("/api/index-sync",{confirm:"OpenSource-Vault/opensource-index",createdAt:data.backup.payload.createdAt,sha256:data.backup.sha256,contentSha256:data.contentSha256});
 if(seq!==indexEpoch||session!==sessionEpoch)return;
 const box=$("index-sync-result"),link=el("a","查看 GitHub 快照");link.href=result.url;link.target="_blank";link.rel="noopener noreferrer";
 box.append(el("strong",result.state==="saved"?"已保存并回读验证":result.state==="unchanged"?"相同内容已存在，未重复提交":"远端已核对确认"),el("p","保存时间："+result.createdAt),el("p","文件校验值："+result.sha256,"muted"),link);
 if(result.commitSha){const a=el("a","查看本次提交");a.href="https://github.com/OpenSource-Vault/opensource-index/commit/"+result.commitSha;a.target="_blank";a.rel="noopener noreferrer";box.append(a);}
 $("index-notice").textContent="远端内容核验通过。";
 }catch(e){if(seq===indexEpoch&&session===sessionEpoch)$("index-notice").textContent=e.message;}
 finally{if(seq===indexEpoch&&session===sessionEpoch){indexBusy=false;$("index-sync").disabled=false;$("index-preview").disabled=false;}}
};
$("index-preview").onclick=async()=>{
 if(!authenticated||indexBusy||(currentPage!=="resources"||resourceView!=="index"))return;clearIndexPreview();
 const seq=indexEpoch,session=sessionEpoch;$("index-preview").disabled=true;$("index-notice").textContent="正在生成一致性快照…";
 try{
 const result=await jobRequest("/api/index-snapshot");
 if(seq!==indexEpoch||session!==sessionEpoch||!authenticated||(currentPage!=="resources"||resourceView!=="index"))return;
 indexData=result;
 const summary=$("index-summary");
 summary.append(el("strong","快照已生成（尚未上传）"),el("p","生成时间："+result.backup.payload.createdAt),el("p","业务记录："+result.totalRows+" 行 · "+(result.bytes/1024).toFixed(1)+" KiB"),el("p","资源："+result.counts.resources+" · 代码任务："+result.counts.mirror_jobs+" · 发行任务："+result.counts.archive_jobs),el("p","内容 SHA-256","muted"),el("pre",result.contentSha256,"help-code"),el("p","原始文件 SHA-256","muted"),el("pre",result.backup.sha256,"help-code"));
 $("index-download").disabled=false;$("index-sync").disabled=false;$("index-notice").textContent="可下载本次快照，或确认上传至私有仓库。预览有效期15分钟。";
 }catch(e){if(seq===indexEpoch&&session===sessionEpoch)$("index-notice").textContent=e.message;}
 finally{if(seq===indexEpoch&&session===sessionEpoch)$("index-preview").disabled=false;}
};
$("index-download").onclick=()=>{
 if(!authenticated||(currentPage!=="resources"||resourceView!=="index")||!indexData)return;
 const data=indexData,blob=new Blob([JSON.stringify(data.backup)],{type:"application/json"});
 const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="repovault-index-"+data.contentSha256+".json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
 $("index-notice").textContent="已发起下载；请在文件 App 确认保存。未上传 GitHub。";
};

$("backup-file").onchange=()=>{$("backup-filename").textContent=$("backup-file").files[0]?.name||"尚未选择文件";restoreStep($("backup-file").files.length?1:0);backupEpoch++;backupData=null;backupProof=null;$("backup-summary").replaceChildren();$("backup-restore").disabled=true;$("backup-notice").textContent="";};
$("backup-download").onclick=async()=>{
 if(!authenticated||backupBusy)return;const session=sessionEpoch;backupBusy=true;$("backup-download").disabled=true;
 try{const response=await apiFetch("/api/backup",{cache:"no-store"});
 if(!response.ok){const data=await response.json();throw Error(data.error||"备份失败");}
 const blob=await response.blob();if(session!==sessionEpoch||!authenticated)return;
 const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="repovault-backup-"+new Date().toISOString().slice(0,10)+".json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
 $("download-notice").textContent="已发起下载，请在文件 App 中确认保存。";}
 catch(e){if(session===sessionEpoch)$("download-notice").textContent=e.message;}
 finally{if(session===sessionEpoch){backupBusy=false;$("backup-download").disabled=false;}}
};
$("backup-preview").onclick=async()=>{
 if(!authenticated||backupBusy)return;
 const file=$("backup-file").files[0];if(!file||file.size>1048576){$("backup-notice").textContent="请选择不超过1 MiB的 JSON 备份";return;}
 const session=sessionEpoch,seq=++backupEpoch;backupBusy=true;backupData=null;backupProof=null;$("backup-preview").disabled=true;$("backup-restore").disabled=true;$("backup-summary").replaceChildren();$("backup-notice").textContent="正在预检…";
 try{
 const data=JSON.parse(await file.text());if(session!==sessionEpoch||seq!==backupEpoch)return;
 if(data?.payload?.format==="repovault-knowledge")throw Error("这是私人知识文件，请前往资源库的个人知识库导入。");
 const result=await jobRequest("/api/backup/preview",data);if(session!==sessionEpoch||seq!==backupEpoch)return;
 verifyPreview(result,data.sha256);
 backupData=data;backupProof=result;$("backup-summary").append(recoverySummary(result,data.payload.schemaVersion,result.sha256));
 $("backup-restore").disabled=result.add===0&&!(result.preferencesAdd>0);restoreStep($("backup-restore").disabled?1:2);
 $("backup-notice").textContent=$("backup-restore").disabled?"已核对，没有缺失的资源或配置。":"预检完成，请核对下方范围。";
 }catch(e){if(session===sessionEpoch&&seq===backupEpoch)$("backup-notice").textContent=e.message;}
 finally{if(session===sessionEpoch){backupBusy=false;$("backup-preview").disabled=false;}}
};
$("backup-restore").onclick=async()=>{
 if(!authenticated||backupBusy||!backupData||!backupProof)return;
 const session=sessionEpoch,seq=backupEpoch,data=backupData,proof=backupProof;
 if(!await askAction("恢复缺失资源","将补入 "+proof.add+" 条资源、"+proof.preferencesAdd+" 项配置。新资源全部暂停，保留现有记录，不重放历史任务。确认继续？")||session!==sessionEpoch||seq!==backupEpoch||!authenticated||backupBusy)return;
 backupBusy=true;$("backup-restore").disabled=true;$("backup-file").disabled=true;$("backup-notice").textContent="正在恢复，请等待结果…";
 try{const result=await jobRequest("/api/backup/restore",{backup:data,confirm:proof.sha256,planSha256:proof.planSha256});if(session!==sessionEpoch||seq!==backupEpoch)return;
 if(result.restoredStatus!=="paused"||result.history!=="reference_only"||
    ![result.inserted,result.skipped,result.preferencesInserted,result.preferencesSkipped].every(n=>Number.isSafeInteger(n)&&n>=0)||
    result.inserted>proof.add||result.preferencesInserted>proof.preferencesAdd||
    result.inserted+result.skipped!==proof.add+proof.skip||result.preferencesInserted+result.preferencesSkipped!==proof.preferencesAdd+proof.preferencesSkip)
  throw Error("未确认实际写入范围。");
 backupData=null;backupProof=null;$("backup-summary").replaceChildren();restoreStep(result.recheck?1:3);
 $("backup-notice").textContent=restoredSummary(result);await loadRegistry();}
 catch(e){if(session===sessionEpoch&&seq===backupEpoch){
  backupData=null;backupProof=null;$("backup-summary").replaceChildren();restoreStep(1);
  $("backup-notice").textContent=e.message+" 请重新预检后核对实际缺失范围。";
 }}
 finally{if(session===sessionEpoch){backupBusy=false;$("backup-file").disabled=false;}}
};
const auditNames={scheduler_catalog:"月度目录调度失败",scheduler_automation:"任务调度失败",scheduler_monitor:"监控调度失败",resource_register:"登记资源",resource_bulk:"批量登记",resources_change:"修改资源",resources_metadata:"读取项目资料",resources_operations:"GitHub 操作",targets_change:"准备目标",monitor_change:"监控配置",monitor_check:"上游检查",mirror_request:"镜像任务请求",archive_request:"附件归档请求",task_reconcile:"任务核对",backup_restore:"备份恢复"};
async function loadAudit(append){
 if(!authenticated)return;const session=sessionEpoch,seq=++auditEpoch,before=append?auditCursor:0;
 if(append&&!before)return;$("audit-more").hidden=true;
 try{const result=await jobRequest("/api/audit?before="+before);if(session!==sessionEpoch||seq!==auditEpoch)return;
 if(!append)$("audit-list").replaceChildren();
 for(const row of result.events){const item=el("article");item.append(el("strong",auditNames[row.kind]||row.kind),el("p",row.created_at+(row.resource_id?" · 资源 #"+row.resource_id:""),"muted"),el("p",row.detail,"muted"));$("audit-list").append(item);}
 auditCursor=result.next;$("audit-more").hidden=result.next===null;$("audit-notice").textContent=!append&&!result.events.length?"尚无新版本操作记录":"";
 }catch(e){if(session===sessionEpoch&&seq===auditEpoch)$("audit-notice").textContent=e.message;}
}
$("audit-refresh").onclick=()=>loadAudit(false);$("audit-more").onclick=()=>loadAudit(true);
let actionResolve=null;
function settleAction(accepted){const resolve=actionResolve;actionResolve=null;if($("action-dialog").open)$("action-dialog").close();if(resolve)resolve(accepted);}
function cancelAction(){settleAction(false);}
function askAction(title,message){
 if(actionResolve)return Promise.resolve(false);
 if(typeof $("action-dialog").showModal!=="function")return Promise.resolve(window.confirm(title+"： "+message));
 $("action-title").textContent=title;$("action-message").textContent=message;
 return new Promise(resolve=>{actionResolve=resolve;try{$("action-dialog").showModal();$("action-cancel").focus();}catch{settleAction(false);}});
}
$("action-cancel").onclick=cancelAction;$("action-ok").onclick=()=>settleAction(true);
$("action-dialog").addEventListener("cancel",e=>{e.preventDefault();cancelAction();});
$("action-dialog").addEventListener("close",()=>{if(actionResolve&&!$("action-dialog").open)settleAction(false);});
function applyAppearance(value){
 const mode=["light","dark","system"].includes(value)?value:"system";
 if(mode==="system")delete document.documentElement.dataset.theme;else document.documentElement.dataset.theme=mode;
 $("appearance").value=mode;
}
try{applyAppearance(localStorage.getItem("repovault.appearance")||"system");}catch{applyAppearance("system");}
$("appearance").onchange=()=>{const mode=$("appearance").value;applyAppearance(mode);try{localStorage.setItem("repovault.appearance",mode);}catch{}};

const palettes=[["mono","黑白","#242524"],["mint","淡青","#a2c9bb"],["blue","淡蓝","#adc9e4"],["pink","淡粉","#e2b8c5"],["lavender","淡紫","#c7bde3"],["sand","米杏","#d9c5a7"],["sage","雾绿","#b8c8a3"],["custom","自定义","#9ec9c0"]];
let paletteName="mono",customColor="#9ec9c0";
function validColor(v){return typeof v==="string"&&/^#[0-9a-f]{6}$/i.test(v);}
function applyPalette(name,color=customColor){
 if(validColor(color))customColor=color.toLowerCase();
 paletteName=palettes.some(p=>p[0]===name)?name:"mono";
 const seed=paletteName==="custom"?customColor:palettes.find(p=>p[0]===paletteName)[2];
 document.documentElement.dataset.palette=paletteName;
 document.documentElement.style.setProperty("--palette-seed",seed);
 $("custom-color").value=customColor;$("custom-hex").value=customColor;
 for(const b of $("palette-options").querySelectorAll("button"))b.setAttribute("aria-pressed",String(b.dataset.palette===paletteName));
}
function savePalette(name,color){
 applyPalette(name,color);
 try{localStorage.setItem("repovault.palette",JSON.stringify({name:paletteName,color:customColor}));}catch{}
}
for(const [id,name,color] of palettes){
 const b=el("button",undefined,"palette-option"),dot=el("span",undefined,"palette-swatch");
 dot.style.backgroundColor=color;b.type="button";b.dataset.palette=id;b.append(dot,el("span",name));
 b.onclick=()=>savePalette(id,customColor);$("palette-options").append(b);
}
try{const p=JSON.parse(localStorage.getItem("repovault.palette")||"{}");applyPalette(p.name,p.color);}catch{applyPalette("mono");}
$("custom-color").oninput=()=>{savePalette("custom",$("custom-color").value);$("palette-notice").textContent="已应用自定义颜色";};
$("custom-apply").onclick=()=>{const value=$("custom-hex").value.trim();if(!validColor(value)){$("palette-notice").textContent="请输入 #RRGGBB 格式，例如 #A2C9BB";return;}savePalette("custom",value);$("palette-notice").textContent="已应用自定义颜色";};
let activeChoice=null;
const choiceControls=[];
function syncChoices(){
 for(const [select,button,value] of choiceControls){
  value.textContent=select.selectedOptions[0]?.textContent||"请选择";button.disabled=select.disabled;
 }
}
function closeChoice(restoreFocus=false){
 const previous=activeChoice;activeChoice=null;
 const panel=$("choice-dialog");
 if(panel.open)panel.close();
 if(previous){previous.trigger.setAttribute("aria-expanded","false");if(restoreFocus&&previous.trigger.isConnected)previous.trigger.focus({preventScroll:true});}
 panel.removeAttribute("open");document.body.insertBefore(panel,$("action-dialog"));
}
function openChoice(select,trigger){
 if(select.disabled||$("action-dialog").open)return;
 if(activeChoice?.select===select){closeChoice(true);return;}
 closeChoice();
 activeChoice={select,trigger};trigger.setAttribute("aria-expanded","true");
 $("choice-title").textContent=select.getAttribute("aria-label")||select.labels?.[0]?.textContent||"选择";
 const box=$("choice-options");box.replaceChildren();
 for(const option of select.options){
  const b=el("button",undefined,"choice-option");b.type="button";b.disabled=option.disabled;
  b.append(el("span",option.textContent),el("span",option.selected?"✓":"", "choice-check"));b.setAttribute("aria-pressed",String(option.selected));
  b.onclick=()=>{if(activeChoice?.select!==select)return;select.value=option.value;closeChoice();syncChoices();select.dispatchEvent(new Event("input",{bubbles:true}));select.dispatchEvent(new Event("change",{bubbles:true}));trigger.focus({preventScroll:true});};box.append(b);
 }
 const panel=$("choice-dialog");trigger.insertAdjacentElement("afterend",panel);
 try{panel.show();}catch{panel.setAttribute("open","");}

}
function installChoices(){
 for(const select of document.querySelectorAll("select")){
  if(select.multiple)continue;
  const button=el("button",undefined,"choice-trigger"),value=el("span");
  button.type="button";button.setAttribute("aria-expanded","false");button.setAttribute("aria-controls","choice-dialog");button.setAttribute("aria-label",select.getAttribute("aria-label")||select.labels?.[0]?.textContent||"选择");
  button.append(value,iconNode("chevron"));button.onclick=()=>openChoice(select,button);
  select.insertAdjacentElement("afterend",button);select.hidden=true;
  choiceControls.push([select,button,value]);select.addEventListener("change",syncChoices);
  for(const label of select.labels||[])label.addEventListener("click",e=>{if(select.hidden){e.preventDefault();button.click();}});
 }
 syncChoices();
}
$("choice-cancel").onclick=()=>closeChoice(true);
document.addEventListener("pointerdown",e=>{if(activeChoice&&!activeChoice.trigger.contains(e.target)&&!$("choice-dialog").contains(e.target))closeChoice();},true);
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&activeChoice){e.preventDefault();closeChoice(true);}});
$("choice-dialog").addEventListener("cancel",e=>{e.preventDefault();closeChoice(true);});
for(const type of ["click","input","change"])document.addEventListener(type,()=>queueMicrotask(syncChoices),true);
installChoices();

$("settings-data-shortcut").onclick=()=>openSettings("backup");$("settings-audit-shortcut").onclick=()=>{openSettings("audit");loadAudit(false);};
$("home-discovery").onclick=()=>openOnlineDiscovery();
$("home-tasks").onclick=()=>{homeTasksExpanded=!homeTasksExpanded;renderHomeActivity();};
renderResource();renderMirrors();renderJobMenu();
let installEvent=null;
const standaloneQuery=window.matchMedia("(display-mode: standalone)");
function updateAppMode(){
 const standalone=standaloneQuery.matches||navigator.standalone===true;
 $("app-mode").textContent=standalone?"当前以独立 App 窗口运行":"当前以浏览器网页运行";
 $("app-install").hidden=standalone||!installEvent;
 document.documentElement.classList.toggle("app-standalone",standalone);
}
standaloneQuery.addEventListener?.("change",updateAppMode);
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();installEvent=e;updateAppMode();});
window.addEventListener("appinstalled",()=>{installEvent=null;updateAppMode();$("app-install-notice").textContent="浏览器已报告安装完成。";});
$("app-install").onclick=async()=>{
 const event=installEvent;if(!event)return;installEvent=null;updateAppMode();
 try{await event.prompt();const choice=await event.userChoice;$("app-install-notice").textContent=choice.outcome==="accepted"?"已接受安装请求":"已取消安装";}
 catch{$("app-install-notice").textContent="当前无法安装，可使用浏览器菜单。";}
};
$("app-version-check").onclick=async()=>{
 const session=sessionEpoch,button=$("app-version-check"),notice=$("app-version-result");button.disabled=true;notice.textContent="核对服务版本…";
 try{const response=await transport("/app-info"),data=await response.json();if(session!==sessionEpoch||!authenticated)return;
 if(!response.ok||data.service!=="repovault"||typeof data.version!=="string"||!Number.isInteger(data.apiRevision)||!Number.isInteger(data.minimumClientApiRevision))throw Error("版本响应无法验证");
 notice.textContent="服务器 "+data.version+" · API r"+data.apiRevision+(data.minimumClientApiRevision>1||data.apiRevision<1?" · 协议不兼容，请更新客户端":data.version==="${RELEASE_VERSION}"?" · 与当前网页一致":" · 版本不同，请保存工作后重新打开网页");
 }catch(e){if(session===sessionEpoch)notice.textContent=e.message;}finally{button.disabled=false;}
};
function keyboardState(){
 const viewport=window.visualViewport;
 const keyboard=Boolean(viewport&&viewport.scale===1&&window.innerHeight-viewport.height>150&&document.activeElement?.matches("input,textarea,[contenteditable=true]"));
 document.documentElement.classList.toggle("keyboard-open",keyboard);
}
window.visualViewport?.addEventListener("resize",keyboardState);
document.addEventListener("focusin",keyboardState);
document.addEventListener("focusout",()=>requestAnimationFrame(keyboardState));
window.addEventListener("resize",keyboardState);
$("connection-retry").onclick=()=>restoreLogin();
window.addEventListener("offline",()=>connectionStatus("offline"));
window.addEventListener("online",()=>{if(!authBusy)restoreLogin();});
window.addEventListener("pageshow",e=>{if(e.persisted)restoreLogin();});
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")restoreLogin();});
updateAppMode();restoreLogin();
if("serviceWorker" in navigator&&window.isSecureContext)navigator.serviceWorker.register("/sw.js").catch(()=>{$("app-install-notice").textContent="离线启动保护暂不可用；仍可在线访问。";});
`;
