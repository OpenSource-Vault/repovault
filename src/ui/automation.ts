export const AUTOMATION = `
var automationEpoch=0,automationBack=null,automationRefresh=null,manageRuntimeEpoch=0;
const backupDestinations=[["single","单项备份","plus","手动启动一个仓库"],["batch","批量备份","archive","多个仓库依次备份"],["control","任务控制","clock","暂停、恢复与核对"],["notifications","站内通知","list","查看执行结果"]];
function queueAdvice(data){
 const lock=data.lockOwner||data.items.find(q=>q.lock_id);
 const head=data.head||data.items.find(q=>q.id===data.serialHead);
 if(lock)return lock.source+" · 执行锁占用中，"+(Date.now()/1000-lock.locked_at>=600?"请展开任务核对过期锁。":"满 10 分钟仍未释放时可人工核对。");
 if(!head)return "";
 const prefix="队首 "+head.source+" · ";
 if(head.state==="paused")return prefix+"已暂停。恢复后才能推进后续任务。";
 if(head.state==="blocked")return prefix+(head.detail||"原操作待核对")+"。可核对或移出队列，移出不会取消远端工作。";
 if(head.next_at>Date.now()/1000)return prefix+(head.detail||"等待下一次检查")+" · "+new Date(head.next_at*1000).toLocaleString()+" 后可检查。";
 if(!data.configured)return prefix+"请先核对现有令牌配置。";
 if(!data.scheduled)return prefix+"后台调度已关闭，请手动继续。";
 if(!data.policies?.some(p=>p.queue_id===head.id&&p.background)&&data.items.some(q=>q.id===head.id))return prefix+"未授权后台推进，请手动继续核对。";
 return prefix+(head.job_id?"等待核对原请求，不会重复提交。":"等待下一轮调度。");
}
function queueQuota(data){
 const box=el("div",undefined,"quota-visual"),ring=el("div",undefined,"quota-dial"),copy=el("div");
 const total=data.limit,used=data.dispatches;
 if(!Number.isSafeInteger(total)||total<=0||!Number.isSafeInteger(used)||used<0)return el("span","提交额度待核对");
 const left=Math.max(0,total-used);
 const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
 svg.setAttribute("viewBox","0 0 80 80");svg.setAttribute("aria-hidden","true");
 for(const value of [total,left]){
  const arc=document.createElementNS(svg.namespaceURI,"circle");
  for(const [key,v] of Object.entries({cx:40,cy:40,r:34,fill:"none","stroke-width":7,pathLength:total,"stroke-dasharray":value+" "+total,transform:"rotate(-90 40 40)"}))arc.setAttribute(key,v);
  svg.append(arc);
 }
 box.dataset.low=String(left<=1);
 ring.append(svg,el("strong",String(left)),el("small","剩余"));
 const badges=el("div",undefined,"queue-badges");
 const badge=(text,icon)=>{const b=el("span",text);b.prepend(iconNode(icon));badges.append(b);};
 badge(data.scheduled?"后台调度已启用":"后台调度未启用","clock");
 if(!left)badge("额度已用尽","lock");
 copy.append(el("strong","自动提交 "+used+" / "+total),el("small","滚动 24 小时 · 本地额度","muted"),badges);
 box.append(ring,copy);return box;
}
function resetManageBackup(){manageRuntimeEpoch++;$("manage-runtime").open=false;$("manage-backup").open=false;$("manage-runtime-status").textContent="展开后读取运行状态";$("manage-runtime-notice").textContent="";$("manage-runtime-refresh").disabled=false;$("manage-backup-menu").replaceChildren();}
function renderManageBackup(){
 const menu=$("manage-backup-menu");menu.replaceChildren();
 for(const [key,title,icon,desc] of backupDestinations)menu.append(menuTile(title,icon,desc,()=>managedResource("automation",()=>openAutomation(key))));
}
async function loadManageRuntime(){
 if(!authenticated||currentPage!=="manage"||!$("manage-runtime").open)return;
 const seq=++manageRuntimeEpoch,session=sessionEpoch,refresh=$("manage-runtime-refresh"),status=$("manage-runtime-status"),notice=$("manage-runtime-notice");
 const active=()=>authenticated&&currentPage==="manage"&&session===sessionEpoch&&seq===manageRuntimeEpoch;
 refresh.disabled=true;status.textContent="正在读取备份状态…";notice.textContent="";
 try{const data=await jobRequest("/api/automation");if(!active())return;
  const pending=data.items.filter(q=>!q.skipped&&q.state!=="completed"),attention=pending.filter(q=>q.state==="paused"||q.state==="blocked"||q.lock_id);
  status.textContent="滚动24小时自动提交 "+data.dispatches+"/"+data.limit+" · 后台调度"+(data.scheduled?"已启用":"未启用");
  notice.textContent=(data.configured?"已配置连接，执行时核验权限":"需要现有 Actions、镜像管理与只读令牌")+" · "+(data.counts?.pending??pending.length)+" 待处理 · "+(data.counts?.attention??attention.length)+" 需留意 "+queueAdvice(data);
 }catch(e){if(active())status.textContent=e.message;}finally{if(active())refresh.disabled=false;}
}
$("manage-runtime").addEventListener("toggle",()=>{if($("manage-runtime").open)loadManageRuntime();else{manageRuntimeEpoch++;$("manage-runtime-refresh").disabled=false;}});
$("manage-runtime-refresh").onclick=loadManageRuntime;
async function openAutomation(initial="control"){
 openResource("automation");
 const root=$("automation-panel"),epoch=++automationEpoch,session=sessionEpoch;
 const active=()=>authenticated&&session===sessionEpoch&&epoch===automationEpoch&&currentPage==="resources"&&resourceView==="automation";
 root.replaceChildren();
 const notice=el("p","正在读取备份状态…","muted"),form=el("div",undefined,"panel library-controls backup-form"),control=el("div"),list=el("div"),status=el("div",undefined,"quota-status"),notifications=el("div"),batchForm=el("div",undefined,"panel library-controls backup-form");
 const state=el("section",undefined,"panel backup-overview"),stateHead=el("div",undefined,"automation-overview-head"),refresh=el("button","刷新状态");refresh.type="button";refresh.onclick=()=>automationRefresh?.();refresh.prepend(iconNode("refresh"));stateHead.append(el("h3","运行状态"),refresh);state.append(stateHead,status,notice);notice.setAttribute("role","status");root.append(state,form,batchForm,control,notifications);
 let searchTerm="";
 const searchForm=el("form",undefined,"queue-search"),searchBox=el("input"),submitSearch=el("button","查找"),clearSearch=el("button","清除");
 searchForm.setAttribute("role","search");searchForm.setAttribute("aria-label","查找队列任务");
 searchBox.type="search";searchBox.placeholder="仓库名、目标或请求编号";searchBox.maxLength=160;
 searchBox.setAttribute("aria-label","搜索任务");searchBox.autocomplete="off";searchBox.autocapitalize="none";searchBox.spellcheck=false;searchBox.enterKeyHint="search";
 submitSearch.type="submit";clearSearch.type="button";clearSearch.hidden=true;
 searchBox.oninput=()=>{clearSearch.hidden=!searchBox.value&&!searchTerm;};
 searchForm.onsubmit=e=>{e.preventDefault();searchBox.blur();safe(()=>render(0,filter,searchBox.value.trim(),true));};
 clearSearch.onclick=()=>safe(()=>render(0,filter,"",true));
 searchForm.append(searchBox,submitSearch,clearSearch);
 let offset=0,filter="all",openedTasks=new Set(),historyExpanded=false,batchExpanded=false;
 const draftPolicies=new Map(),expandedSettings=new Set(),openRequests=new Set();
 control.append(searchForm,list);
 const views={single:form,batch:batchForm,control,notifications};
 function displayView(next){if(!active())return;const view=Object.hasOwn(views,next)?next:"control";for(const [key,node] of Object.entries(views))node.hidden=key!==view;$("resource-title").textContent=backupDestinations.find(x=>x[0]===view)[1];$("resource-back").textContent="‹ 返回管理";window.scrollTo(0,0);}
 automationBack=()=>false;
 automationRefresh=()=>active()?safe(render):undefined;
 const btn=(title,fn,cls="")=>{const b=el("button",title,cls);b.type="button";b.onclick=fn;return b;};
 // Keep a native checkbox for form semantics, keyboard navigation and explicit consent.
 const optionRow=(title,description,checked=false,kind="switch")=>{
  const label=el("label",undefined,"automation-option-row"),copy=el("span",undefined,"automation-option-copy"),control=el("input");
  control.type="checkbox";control.className=kind==="checkbox"?"automation-check":"automation-switch";control.checked=checked;control.setAttribute("aria-label",title);
  if(kind==="switch")control.setAttribute("role","switch");
  copy.append(el("span",title,"automation-option-title"));if(description)copy.append(el("small",description,"automation-option-description"));label.append(copy,control);return [label,control];
 };
 const selectRow=(title,control)=>{const label=el("label",undefined,"automation-select-row");label.append(el("span",title,"automation-option-title"),control);return label;};
 const url=el("input");url.type="url";url.placeholder="https://github.com/OWNER/REPO";url.setAttribute("aria-label","原始 GitHub 仓库");
 const strategy=el("select");strategy.setAttribute("aria-label","备份策略");
 for(const [v,n] of [["code","仅代码镜像"],["latest","代码＋最新正式发行版"],["full","代码＋全部发行版（有限额）"],["once","一次性代码＋发行快照"]]){const o=el("option",n);o.value=v;strategy.append(o);}
 const visibility=el("select");visibility.setAttribute("aria-label","目标仓库可见性");
 for(const [v,n] of [["private","私有仓库（默认）"],["public","公开仓库"]]){const o=el("option",n);o.value=v;visibility.append(o);}
 const visibilityWarning="公开仓库的代码、历史和发行附件可被任何人查看、下载；仅在具有公开再分发权限时选择。不会自动修改已有仓库的可见性。";
 const retries=el("select");retries.setAttribute("aria-label","归档失败重试上限");
 for(let i=0;i<=2;i++){const o=el("option",String(i)+" 次");o.value=String(i);retries.append(o);}retries.value="2";
 let busy=false,running=false,selected="",readSeq=0;
 const safe=async(fn)=>{if(busy||!active())return;busy=true;try{await fn();}catch(e){if(active())notice.textContent=e.message;}finally{busy=false;}};
 const singleExtra=el("details",undefined,"form-disclosure"),singleSummary=el("summary","高级选项"),singleFields=el("div",undefined,"automation-settings-group");
 singleFields.append(selectRow("归档失败重试次数",retries));singleExtra.append(singleSummary,singleFields);
 form.append(el("h3","新建首次备份"),el("p","输入一个仓库，确认后启动；离开页面不会取消已提交的远端任务。","muted"),el("label","仓库地址"),url,el("label","备份策略"),strategy,el("label","目标仓库可见性"),visibility,el("p",visibilityWarning,"muted"),singleExtra);
 displayView(initial);

 const bulk=el("textarea");bulk.rows=6;bulk.placeholder="https://github.com/OWNER/REPO-A\\nhttps://github.com/OWNER/REPO-B";bulk.setAttribute("aria-label","批量仓库地址");
 const bulkStrategy=strategy.cloneNode(true);bulkStrategy.value="latest";bulkStrategy.setAttribute("aria-label","批量备份策略");
 const bulkVisibility=visibility.cloneNode(true);bulkVisibility.setAttribute("aria-label","批量目标仓库可见性");
 const bulkRetry=retries.cloneNode(true);bulkRetry.value="2";bulkRetry.setAttribute("aria-label","批量归档重试次数");
 const bulkInterval=el("select");bulkInterval.setAttribute("aria-label","批量增量检查频率");
 for(const [v,n] of [[0,"仅首次备份"],[21600,"每6小时"],[43200,"每12小时"],[86400,"每天"],[604800,"每周"]]){const o=el("option",n);o.value=String(v);bulkInterval.append(o);}
 bulkStrategy.onchange=()=>{bulkInterval.disabled=bulkStrategy.value==="once";if(bulkInterval.disabled)bulkInterval.value="0";};
 const [bgLabel,bgConsent]=optionRow("明确允许这些项目在后台串行执行","确认后按顺序执行备份",false,"checkbox");
 bgLabel.classList.add("automation-consent");
 const [ixLabel,bulkIndex]=optionRow("成功后保存私有 Index 快照","备份结束后更新私有索引");
 const preview=el("div"),bulkStatus=el("p","","muted");let approved=null;
 const invalidate=()=>{approved=null;preview.replaceChildren();bulkStatus.textContent="设置已变化，请重新预览。";};
 for(const control of [bulk,bulkStrategy,bulkVisibility,bulkRetry,bulkInterval,bgConsent,bulkIndex])control.addEventListener("input",invalidate);
 bulkStrategy.addEventListener("change",invalidate);
 function batchBody(){
  return {urls:bulk.value.split(/\\s+/).filter(Boolean),strategy:bulkStrategy.value,visibility:bulkVisibility.value,retryLimit:Number(bulkRetry.value),interval:Number(bulkInterval.value),background:bgConsent.checked,indexSync:bulkIndex.checked};
 }
 const batchExtra=el("details",undefined,"form-disclosure"),batchFields=el("div",undefined,"automation-settings-group");batchFields.append(selectRow("归档失败重试次数",bulkRetry),selectRow("增量检查频率",bulkInterval),ixLabel);batchExtra.append(el("summary","高级选项"),batchFields);
 batchForm.append(el("h3","批量串行备份"),el("p","每行一个 GitHub 仓库根地址，最多20个；按确认顺序逐仓库完成。前一个项目等待、暂停或受阻时，后续不会抢跑。已收藏项目须先明确改为启用的镜像登记。","muted"),el("label","仓库地址列表"),bulk,el("label","统一备份策略"),bulkStrategy,el("label","目标仓库可见性（整批）"),bulkVisibility,el("p",visibilityWarning,"muted"),bgLabel,batchExtra,btn("解析并预览批量备份",()=>safe(async()=>{
  approved=null;preview.replaceChildren();const body=batchBody();
  const p=await jobRequest("/api/automation",{...body,action:"batchPreview"});if(!active())return;
  if(JSON.stringify(body)!==JSON.stringify(batchBody())){invalidate();return;}
  approved={body,targets:p.items.map(i=>i.target)};
  const ordered=el("ol");for(const i of p.items){const line=el("li");line.append(el("strong",i.source),el("p",(i.visibility==="public"?"公开目标：":"私有目标：")+i.target,"muted"));ordered.append(line);}
  preview.append(el("h3","确认执行顺序 · "+p.items.length+" 项"),ordered,btn("确认批量入队",()=>safe(async()=>{
   const a=approved;if(!a||JSON.stringify(a.body)!==JSON.stringify(batchBody())){invalidate();return;}
   if(!await askAction("确认批量后台授权","将按预览顺序登记并执行 "+a.targets.length+" 项真实"+(a.body.visibility==="public"?"公开":"私有")+"镜像备份。会消耗 Actions 额度；遇到未知或受阻结果将保留队首，等待核对。不强推、不删除历史。"+(a.body.visibility==="public"?visibilityWarning:""))||!active())return;
   if(approved!==a||JSON.stringify(a.body)!==JSON.stringify(batchBody())){invalidate();return;}
   const result=await jobRequest("/api/automation",{...a.body,action:"batchEnqueue",confirm:a.targets,accept:true,publicConsent:a.body.visibility==="public"});if(!active())return;
   approved=null;preview.replaceChildren();bulk.value="";bulkStatus.textContent="已登记 "+result.items.length+" 项；等待后台按序推进。";running=false;await render();displayView("control");notice.textContent="已登记 "+result.items.length+" 项，等待按授权推进。";
  }),"primary"));
  bulkStatus.textContent="预览不会创建仓库或触发 Actions。";
 }),"primary"),bulkStatus,preview);
 function requestHistory(q){
  const details=el("details",undefined,"request-history"),summary=el("summary","请求记录");
  const body=el("div"),notice=el("p","","muted"),more=btn("查看更早记录",()=>load(next));
  const kinds={validate:"克隆验证",mirror:"正式镜像",archive:"发行归档"};
  const states={unknown:"结果未确认，请核对原请求",rejected:"派发被拒绝",linked:"已关联运行，等待结果",pending:"已提交，等待关联",failed:"运行未通过","manifest-pending":"运行成功，清单待确认","run-success":"运行成功"};
  let next=null,loading=false,loaded=false;
  notice.setAttribute("role","status");more.hidden=true;
  details.append(summary,el("p","仅展示本地记录，展开不会触发远端操作。","muted"),body,notice,more);
  async function load(before){
   if(loading||!active())return;
   loading=true;more.disabled=true;notice.textContent="正在读取请求记录…";
   try{
    const query=new URLSearchParams({history:q.id});if(before)query.set("before",String(before));
    const result=await jobRequest("/api/automation?"+query);
    if(!active()||!details.isConnected)return;
    for(const item of result.items){
     const entry=el("article",undefined,"attempt"),title=el("div",undefined,"attempt-title");
     entry.dataset.evidence=item.status==="run-success"?"confirmed":item.status==="linked"||item.status==="pending"?"active":"review";
     title.append(el("strong",kinds[item.kind]||"未关联请求"),el("span",item.runId?"运行 #"+item.runId:"未关联运行","muted"));
     const copy=btn("复制编号",async()=>{
      try{await navigator.clipboard.writeText(item.requestId);notice.textContent="已复制请求编号";}
      catch{notice.textContent="请长按编号手动复制。";}
     });
     copy.setAttribute("aria-label","复制编号 "+item.requestId);
     const line=el("div",undefined,"attempt-id");line.append(el("code",item.requestId),copy);
     entry.append(title,el("p",states[item.status]||states.unknown,"attempt-state"),el("small",new Date(item.createdAt*1000).toLocaleString(),"muted"),line);
     body.append(entry);
    }
    loaded=true;next=result.nextBefore;more.hidden=!next;more.textContent="查看更早记录";
    notice.textContent=body.childElementCount?"":"暂无自动提交记录。";
   }catch(error){
    if(active()&&details.isConnected){notice.textContent=error.message;more.textContent="重试读取";more.hidden=false;}
   }finally{loading=false;more.disabled=false;}
  }
  details.ontoggle=()=>{
   if(!details.isConnected)return;
   if(details.open){openRequests.add(q.id);if(!loaded)load(null);}
   else openRequests.delete(q.id);
  };
  details.open=openRequests.has(q.id)&&openedTasks.has(q.id);
  return details;
 }
 async function render(page=offset,scope=filter,term=searchTerm,submitted=false){
  const seq=++readSeq;
  refresh.disabled=true;
  let data;
  const query=new URLSearchParams();
  if(term)query.set("q",term);
  if(page)query.set("offset",String(page));
  if(scope!=="all")query.set("filter",scope);
  try{data=await jobRequest("/api/automation"+(query.size?"?"+query:""));}
  finally{if(active()&&seq===readSeq)refresh.disabled=false;}
  if(!active()||seq!==readSeq)return;
  if(page&&!data.items.length)return render(0,scope,term,submitted);
  offset=page;filter=scope;
  if(submitted||searchTerm!==term)searchBox.value=term;
  searchTerm=term;clearSearch.hidden=!searchTerm&&!searchBox.value;
  notice.textContent=data.configured?"已配置连接，执行时核验权限":"需要现有 Actions、镜像管理与只读令牌";
  status.replaceChildren(queueQuota(data));
  stop.hidden=!running;
  const pending=data.items.filter(q=>!q.skipped&&q.state!=="completed"),attention=pending.filter(q=>q.state==="paused"||q.state==="blocked"||q.lock_id);
  const count=data.counts?.attention??attention.length;
  if(count)notice.textContent+=" · "+count+" 项需留意";
  list.replaceChildren();
  const filters=el("div",undefined,"queue-filters");
  filters.setAttribute("role","group");filters.setAttribute("aria-label","筛选任务");
  for(const [key,title,n] of [["all","全部",data.counts?.total??data.items.length],["pending","待处理",data.counts?.pending??pending.length],["attention","需留意",count]]){
   const button=btn(title+" "+n,()=>safe(async()=>{
    await render(0,key);
    if(active())list.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
   }));
   button.setAttribute("aria-pressed",String(key===filter));
   filters.append(button);
  }
  list.append(filters);
  if(searchTerm){
   const summary=el("p",data.items.length?"“"+searchTerm+"” · 本页 "+data.items.length+" 项，筛选数为全队列统计":"没有匹配“"+searchTerm+"”的任务，请更换关键词或筛选条件。","queue-results muted");
   summary.setAttribute("role","status");list.append(summary);
  }
  const advice=queueAdvice(data);
  if(advice){
   const note=el("div",undefined,"queue-advice");
   const held=data.lockOwner||data.head||data.items.find(q=>q.id===data.serialHead);
   const blocked=held?.state==="blocked"||held?.state==="paused"||data.lockOwner;
   note.dataset.review=String(Boolean(blocked));
   note.append(iconNode(blocked?"lock":"clock"),el("p",advice));
   const target=data.lockOwner?.id||data.serialHead;
   if(target&&!data.items.some(q=>q.id===target))note.append(btn("返回队列首屏",()=>safe(()=>render(0,"all",""))));
   list.append(note);
  }
  const history=el("details",undefined,"app-disclosure"),historyBody=el("div");history.append(el("summary","已完成与跳过 · "+data.items.filter(q=>!q.lock_id&&(q.skipped||q.state==="completed")).length),historyBody);history.open=historyExpanded;history.ontoggle=()=>{if(history.isConnected&&!searchTerm)historyExpanded=history.open;};
  const batchHistory=el("details",undefined,"app-disclosure");batchHistory.append(el("summary","批次摘要 · "+(data.batches||[]).length));batchHistory.open=batchExpanded;batchHistory.ontoggle=()=>{if(batchHistory.isConnected)batchExpanded=batchHistory.open;};
  const queueHead=data.head||data.items.find(q=>q.id===data.serialHead);
  const movable=searchTerm||filter==="attention"?[]:data.items.filter(q=>!q.skipped&&q.phase==="validate"&&["ready","paused"].includes(q.state)&&!q.job_id&&!q.lock_id&&(data.policies||[]).some(p=>p.queue_id===q.id&&p.background));
  for(const b of data.batches||[]){
   const group=el("article",undefined,"repo batch-summary"),bar=el("div",undefined,"batch-bar");
   const open=b.total-b.completed-b.skipped;
   bar.setAttribute("aria-hidden","true");
   for(const [state,n] of [["done",b.completed],["skip",b.skipped],["open",open]]){
    if(n<=0)continue;
    const slice=el("span");slice.dataset.batch=state;slice.style.flexGrow=String(n);bar.append(slice);
   }
   group.append(el("strong","批次 "+b.batch_id.slice(0,8)),bar,el("p","完成 "+b.completed+" / "+b.total+" · 跳过 "+b.skipped+" · 未结束 "+open,"muted"));
   batchHistory.append(group);
  }
  if((data.batches||[]).length)list.append(batchHistory);
  for(const q of data.items){
   const card=el("div",undefined,"task-detail"),phase={validate:"克隆验证",target:"准备目标仓库",mirror:"正式镜像",catalog:"确认发行范围",archive:"发行归档",done:"本次流程结束"}[q.phase]||q.phase;
   const state=q.lock_id?(Date.now()/1000-q.locked_at>=600?"执行锁待核对":"正在处理"):q.skipped?"已跳过":({ready:"待推进",waiting:"等待核对",retry:"待续备",blocked:"需人工核对",completed:"本次流程完成",paused:"暂停"}[q.state]||q.state);
   const wrapper=el("details",undefined,"app-disclosure task-disclosure"),head=el("summary"),label=el("span",undefined,"task-summary");
   const mark=el("span",undefined,"task-icon"),tone=q.lock_id?"busy":q.skipped?"muted":q.state==="completed"?"finished":q.state==="blocked"||q.state==="paused"?"review":"busy";
   mark.append(iconNode(q.skipped?"list":tone==="finished"?"check":q.phase==="archive"?"archive":"fork"));
   wrapper.dataset.tone=tone;
   const meta=el("small",undefined,"task-meta");
   meta.append(el("span",(queueHead?.id===q.id?"队首 · ":"")+phase),el("span",state,"task-state"));
   label.append(el("strong",q.source),meta);head.append(mark,label);wrapper.append(head,card);wrapper.open=openedTasks.has(q.id);wrapper.ontoggle=()=>{if(!wrapper.isConnected)return;if(wrapper.open)openedTasks.add(q.id);else openedTasks.delete(q.id);};const parent=!q.lock_id&&(q.skipped||q.state==="completed")?historyBody:list;
   if(queueHead&&queueHead.id!==q.id&&!q.skipped&&q.state!=="completed")card.append(el("p","等待队首结束","muted"));
   card.append(el("p",q.detail||"已登记，等待首次执行"),el("p","目标："+q.target+" · "+(q.target_visibility==="public"?"公开仓库":"私有仓库"),"muted"));
   if(q.phase==="archive"&&q.release_id)card.append(el("p","已固定发行版 ID "+q.release_id,"muted"));
   if(q.batch_id)card.append(el("p","批次："+q.batch_id.slice(0,8),"muted"));
   if(q.job_id)card.append(el("p","工作流请求："+q.job_id,"muted"));
   card.append(requestHistory(q));
   const remove=btn("删除任务",()=>safe(async()=>{if(!await askAction("删除任务","仅从任务列表移除并停止后续自动推进；仓库、发行归档和请求记录保留。已提交的远端工作流不会被取消，未确认的同一仓库请求仍需核对。")||!active())return;await jobRequest("/api/automation",{action:"delete",id:q.id,expected:q.controlVersion,confirm:q.target,accept:true});if(selected===q.id)running=false;await render();}));remove.classList.add("queue-remove");
   if(q.skipped){
    card.append(btn("恢复已跳过任务",()=>safe(async()=>{if(!await askAction("恢复任务","当前串行队列结束后才可恢复；原失败仍需核对，不会盲目重发。")||!active())return;await jobRequest("/api/automation",{action:"restoreSkipped",id:q.id,expected:q.controlVersion,confirm:q.target});await render();})));
    if(!q.lock_id)card.append(remove);
    parent.append(wrapper);continue;
   }
   const pos=movable.findIndex(m=>m.id===q.id);
   for(const [neighbor,label] of [[movable[pos-1],"上移"],[movable[pos+1],"下移"]]){
    if(pos>=0&&neighbor)card.append(btn(label,()=>safe(async()=>{await jobRequest("/api/automation",{action:"reorder",id:q.id,otherId:neighbor.id,confirm:q.target});await render();})));
   }
   if(q.can_skip===1)card.append(btn("安全跳过",()=>safe(async()=>{if(!await askAction("确认跳过","仅允许未开始或已确认结束且失败的任务。保留原任务和备份，不将其标记为成功。")||!active())return;await jobRequest("/api/automation",{action:"skip",id:q.id,expected:q.controlVersion,confirm:q.target,accept:true});running=false;await render();})));
   if(q.state==="blocked"&&!q.lock_id)card.append(btn("移出队列（不等待核对）",()=>safe(async()=>{if(!await askAction("移出受阻任务","保留原请求及备份，不标为成功，不取消可能已提交的工作流；允许后续其他仓库继续执行。")||!active())return;await jobRequest("/api/automation",{action:"detach",id:q.id,expected:q.controlVersion,confirm:q.target,accept:true});if(selected===q.id)running=false;await render();})));
   if(q.lock_id)card.append(el("p","存在未结束的请求锁；超时后仅允许核对，不重复发送。","muted"));
   if(["ready","waiting","retry"].includes(q.state)&&!q.lock_id){
    if((!queueHead||queueHead.id===q.id)&&!data.lockOwner&&!data.items.some(item=>item.lock_id))card.append(btn("继续自动流程",()=>{selected=q.id;running=true;pump();},"primary"));
    card.append(btn("暂停",()=>safe(async()=>{if(selected===q.id)running=false;await jobRequest("/api/automation",{action:"pause",id:q.id,expected:q.controlVersion});await render();})));
   }
   if(q.next_at>Date.now()/1000)card.append(el("p","下次可检查："+new Date(q.next_at*1000).toLocaleString()+"（非保证提交时间）","muted"));
   if(q.state==="paused")card.append(btn("恢复队列",()=>safe(async()=>{await jobRequest("/api/automation",{action:"resume",id:q.id,expected:q.controlVersion});await render();})));
   if(q.lock_id?Date.now()/1000-q.locked_at>=600:q.state==="blocked")card.append(btn("仅核对未确认操作",()=>safe(async()=>{if(await askAction("核对任务","核对原目标或工作流状态。若已授权后台推进，下一轮会继续检查。不会重发未确认请求。")&&active()){await jobRequest("/api/automation",{action:"reconcile",id:q.id,expected:q.controlVersion,confirm:q.target});await render();}})));
   const policy=(data.policies||[]).find(p=>p.queue_id===q.id);
   const details=el("details",undefined,"form-disclosure"),summary=el("summary","自动化设置"),panel=el("div",undefined,"automation-settings-panel"),group=el("div",undefined,"automation-settings-group");
   panel.append(group);
   const check=(label,checked,description)=>{const [l,v]=optionRow(label,description,checked);group.append(l);return v;};
   const bg=check("允许后台推进",Boolean(policy?.background),"无需保持页面打开");
   const every=el("select");every.setAttribute("aria-label","增量检查频率");
   for(const [v,n] of [[0,"仅首次备份"],[21600,"每6小时"],[43200,"每12小时"],[86400,"每天"],[604800,"每周"]]){const o=el("option",n);o.value=String(v);every.append(o);}
   every.value=String(policy?.interval_sec||0);if(q.strategy==="once")every.disabled=true;
   group.append(selectRow("增量检查频率",every));
   const priority=check("发行优先",Boolean(policy?.release_priority),"首次镜像后仅自动备份发行更新");priority.disabled=!["latest","full"].includes(q.strategy);
   const ix=check("自动保存 Index 快照",Boolean(policy?.index_sync),"成功后更新私有索引"),bark=check("Bark 通知",Boolean(policy?.bark),"仅发送通用状态");
   if(!data.indexConfigured)panel.append(el("p","Index 令牌尚未配置","muted"));
   if(!data.barkConfigured)panel.append(el("p","Bark Secret 尚未配置","muted"));
   if(policy?.check_note)panel.append(el("p",policy.check_note,"muted"));
   // Keep unsaved choices in this authenticated view only. A changed server
   // policy invalidates the draft instead of silently restoring stale consent.
   const saved=JSON.stringify(policy?[policy.background,policy.interval_sec,policy.release_priority,policy.index_sync,policy.bark]:null),draft=draftPolicies.get(q.id);
   if(draft?.saved===saved){
    bg.checked=draft.bg;every.value=draft.every;priority.checked=draft.priority;ix.checked=draft.ix;bark.checked=draft.bark;
   }else if(draft){
    draftPolicies.delete(q.id);
    panel.append(el("p","后台设置已变化，请重新核对。","muted"));
   }
   const dirty=el("p","有未保存的设置，仅在当前任务页保留。","muted");
   dirty.hidden=!draftPolicies.has(q.id);panel.append(dirty);
   group.onchange=()=>{
    dirty.hidden=false;
    draftPolicies.set(q.id,{saved,bg:bg.checked,every:every.value,priority:priority.checked,ix:ix.checked,bark:bark.checked});
   };
   details.open=expandedSettings.has(q.id);
   details.ontoggle=()=>{if(!details.isConnected)return;if(details.open)expandedSettings.add(q.id);else expandedSettings.delete(q.id);};
   panel.append(btn("保存自动化设置",()=>safe(async()=>{
    if(!await askAction("确认自动化授权","按已选策略允许后台执行、周期检查和通知。全局调度关闭时不会后台推进。")||!active())return;
    await jobRequest("/api/automation",{action:"policy",id:q.id,confirm:q.target,background:bg.checked,interval:Number(every.value),indexSync:ix.checked,bark:bark.checked,releasePriority:priority.checked});draftPolicies.delete(q.id);await render();
   }),"primary"));
   details.append(summary,panel);card.append(details);
   if(!q.lock_id)card.append(remove);
   parent.append(wrapper);
  }
  if(!searchTerm&&!pending.length&&!data.items.some(q=>q.lock_id))list.append(el("p",filter==="attention"?"没有需要留意的任务。":offset?"本页没有待处理任务。":"没有待处理的自动化任务。","empty-state"));
  if(historyBody.children.length){if(searchTerm)history.open=true;list.append(history);}
  if(offset||data.nextOffset){
   const pager=el("div",undefined,"pager");
   const go=page=>safe(async()=>{await render(page);if(active())window.scrollTo(0,0);});
   if(offset)pager.append(btn("上一页",()=>go(offset-100)));
   pager.append(el("span","第 "+(offset/100+1)+" 页"));
   if(data.nextOffset)pager.append(btn("下一页",()=>go(data.nextOffset)));
   list.append(pager);
  }
  notifications.replaceChildren(btn("推进已授权的通知与 Index 同步",()=>safe(async()=>{await jobRequest("/api/automation",{action:"processEvent"});await render();})));
  for(const e of data.events||[]){const c=el("article",undefined,"repo");c.append(el("strong",e.state==="batch_completed"?"批次全部完成":e.state==="batch_review"?"批次结束（含跳过）":e.state==="completed"?"备份流程结束":"任务需要核对"),el("p",e.detail),el("p","Index："+e.index_state+" · Bark："+e.bark_state,"muted"));if(!e.read_at)c.append(btn("标记已读",()=>safe(async()=>{await jobRequest("/api/automation",{action:"readEvent",eventId:e.id});await render();})));notifications.append(c);}
  if(!(data.events||[]).length)notifications.append(el("p","暂无通知","empty-state"));
 }
 let pumping=false,pumpTimer;
 async function pump(){
  if(!active()||!running||pumping)return;
  clearTimeout(pumpTimer);pumping=true;
  try{const q=await jobRequest("/api/automation",{action:"tick",id:selected});if(!active())return;await render();if(!["ready","waiting","retry"].includes(q.state)||q.lock_id)running=false;}
  catch(e){running=false;if(active())notice.textContent=e.message;}
  finally{pumping=false;if(active()){stop.hidden=!running;if(running)pumpTimer=setTimeout(pump,15000);}}
 }
 form.append(btn("预览并启动",()=>safe(async()=>{
  const body={url:url.value,strategy:strategy.value,visibility:visibility.value,retryLimit:Number(retries.value)};
  const p=await jobRequest("/api/automation",{...body,action:"preview"});if(!active())return;
  if(!await askAction("确认首次自动备份","将登记镜像项目 "+p.source+"，创建或复用"+(p.visibility==="public"?"公开":"私有")+"目标 "+p.target+"，按所选策略执行真实 GitHub Actions（有配额消耗）。不强推、不删除旧备份。"+(p.visibility==="public"?visibilityWarning:""))||!active())return;
  const q=await jobRequest("/api/automation",{...body,action:"enqueue",confirm:p.target,accept:true,publicConsent:body.visibility==="public"});if(!active())return;
  selected=q.id;running=true;openedTasks.add(q.id);await render();displayView("control");pump();
 }),"primary"));
 const stop=btn("停止本页自动推进",()=>{running=false;stop.hidden=true;notice.textContent="本页推进已停止；已提交的远端任务不取消。";});state.append(stop);stop.hidden=true;

 await safe(render);
}
`;
