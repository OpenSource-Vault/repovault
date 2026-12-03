export const AUTOMATION = `
var automationEpoch=0;
async function openAutomation(){
 openResource("automation");
 const root=$("automation-panel"),epoch=++automationEpoch,session=sessionEpoch;
 const active=()=>authenticated&&session===sessionEpoch&&epoch===automationEpoch&&currentPage==="resources"&&resourceView==="automation";
 root.replaceChildren();
 const notice=el("p","正在读取队列…","muted"),form=el("div",undefined,"panel library-controls"),list=el("div"),status=el("p","","muted");const batchForm=el("div",undefined,"panel library-controls");root.append(notice,batchForm,form,status,list);
 const btn=(title,fn,cls="")=>{const b=el("button",title,cls);b.type="button";b.onclick=fn;return b;};
 const url=el("input");url.type="url";url.placeholder="https://github.com/OWNER/REPO";url.setAttribute("aria-label","原始 GitHub 仓库");
 const strategy=el("select");strategy.setAttribute("aria-label","备份策略");
 for(const [v,n] of [["code","仅代码镜像"],["latest","代码＋最新正式发行版"],["full","代码＋全部发行版（有限额）"],["once","一次性代码＋发行快照"]]){const o=el("option",n);o.value=v;strategy.append(o);}
 const retries=el("select");retries.setAttribute("aria-label","归档失败重试上限");
 for(let i=0;i<=2;i++){const o=el("option",String(i)+" 次");o.value=String(i);retries.append(o);}retries.value="2";
 let busy=false,running=false,selected="";
 const safe=async(fn)=>{if(busy||!active())return;busy=true;try{await fn();}catch(e){if(active())notice.textContent=e.message;}finally{busy=false;}};
 form.append(el("h3","新建首次备份"),el("p","首次备份可由网页推进。开启后台调度需全局 Cron 及单项目授权；关闭网页后已提交的 Actions 不会取消。","muted"),el("label","仓库地址"),url,el("label","备份策略"),strategy,el("label","归档失败重试次数"),retries);

 const bulk=el("textarea");bulk.rows=6;bulk.placeholder="https://github.com/OWNER/REPO-A\\nhttps://github.com/OWNER/REPO-B";bulk.setAttribute("aria-label","批量仓库地址");
 const bulkStrategy=strategy.cloneNode(true);bulkStrategy.value="latest";bulkStrategy.setAttribute("aria-label","批量备份策略");
 const bulkRetry=retries.cloneNode(true);bulkRetry.value="2";bulkRetry.setAttribute("aria-label","批量归档重试次数");
 const bulkInterval=el("select");bulkInterval.setAttribute("aria-label","批量增量检查频率");
 for(const [v,n] of [[0,"仅首次备份"],[21600,"每6小时"],[43200,"每12小时"],[86400,"每天"],[604800,"每周"]]){const o=el("option",n);o.value=String(v);bulkInterval.append(o);}
 bulkStrategy.onchange=()=>{bulkInterval.disabled=bulkStrategy.value==="once";if(bulkInterval.disabled)bulkInterval.value="0";};
 const bgLabel=el("label"),bgConsent=el("input");bgConsent.type="checkbox";bgLabel.append(bgConsent,el("span","明确允许这些项目在后台串行执行"));
 const ixLabel=el("label"),bulkIndex=el("input");bulkIndex.type="checkbox";ixLabel.append(bulkIndex,el("span","成功后保存私有 Index 快照"));
 const preview=el("div"),bulkStatus=el("p","","muted");let approved=null;
 const invalidate=()=>{approved=null;preview.replaceChildren();bulkStatus.textContent="设置已变化，请重新预览。";};
 for(const control of [bulk,bulkStrategy,bulkRetry,bulkInterval,bgConsent,bulkIndex])control.addEventListener("input",invalidate);
 bulkStrategy.addEventListener("change",invalidate);
 function batchBody(){
  return {urls:bulk.value.split(/\\s+/).filter(Boolean),strategy:bulkStrategy.value,retryLimit:Number(bulkRetry.value),interval:Number(bulkInterval.value),background:bgConsent.checked,indexSync:bulkIndex.checked};
 }
 batchForm.append(el("h3","批量串行备份"),el("p","每行一个 GitHub 仓库根地址，最多20个；按确认顺序逐仓库完成。前一个项目等待、暂停或受阻时，后续不会抢跑。已收藏项目须先明确改为启用的镜像登记。","muted"),el("label","仓库地址列表"),bulk,el("label","统一备份策略"),bulkStrategy,el("label","归档失败重试次数"),bulkRetry,el("label","增量检查频率"),bulkInterval,bgLabel,ixLabel,btn("解析并预览批量备份",()=>safe(async()=>{
  approved=null;preview.replaceChildren();const body=batchBody();
  const p=await jobRequest("/api/automation",{...body,action:"batchPreview"});if(!active())return;
  if(JSON.stringify(body)!==JSON.stringify(batchBody())){invalidate();return;}
  approved={body,targets:p.items.map(i=>i.target)};
  const ordered=el("ol");for(const i of p.items){const line=el("li");line.append(el("strong",i.source),el("p","私有目标："+i.target,"muted"));ordered.append(line);}
  preview.append(el("h3","确认执行顺序 · "+p.items.length+" 项"),ordered,btn("确认批量入队",()=>safe(async()=>{
   const a=approved;if(!a||JSON.stringify(a.body)!==JSON.stringify(batchBody())){invalidate();return;}
   if(!await askAction("确认批量后台授权","将按预览顺序登记并执行 "+a.targets.length+" 项真实私有镜像备份。会消耗 Actions 额度；遇到未知或受阻结果将保留队首，等待核对。不强推、不删除历史。")||!active())return;
   if(approved!==a||JSON.stringify(a.body)!==JSON.stringify(batchBody())){invalidate();return;}
   const result=await jobRequest("/api/automation",{...a.body,action:"batchEnqueue",confirm:a.targets,accept:true});if(!active())return;
   approved=null;preview.replaceChildren();bulk.value="";bulkStatus.textContent="已登记 "+result.items.length+" 项；等待后台按序推进。";running=false;await render();
  }),"primary"));
  bulkStatus.textContent="预览不会创建仓库或触发 Actions。";
 }),"primary"),bulkStatus,preview);
 async function render(){
  const data=await jobRequest("/api/automation");if(!active())return;
  notice.textContent=data.configured?"连接已配置（实际权限以执行核验为准）":"需要现有 Actions、镜像管理与只读令牌";
  status.textContent="滚动24小时自动提交 "+data.dispatches+"/"+data.limit+" · 后台调度"+(data.scheduled?"已启用":"未启用");
  list.replaceChildren(el("h3","持久任务队列"),el("p","已授权项目按入队顺序推进；队首等待、暂停或受阻时不会启动后续项目。","muted"));
  const queueHead=data.items.find(q=>q.id===data.serialHead);
  const movable=data.items.filter(q=>!q.skipped&&q.phase==="validate"&&["ready","paused"].includes(q.state)&&!q.job_id&&!q.lock_id&&(data.policies||[]).some(p=>p.queue_id===q.id&&p.background));
  for(const b of data.batches||[]){const group=el("article",undefined,"repo");group.append(el("strong","批次 "+b.batch_id.slice(0,8)),el("p","完成 "+b.completed+" / "+b.total+" · 跳过 "+b.skipped+" · 未结束 "+(b.total-b.completed-b.skipped),"muted"));list.append(group);}
  for(const q of data.items){
   const card=el("article",undefined,"repo"),phase={validate:"克隆验证",target:"准备私有仓库",mirror:"正式镜像",catalog:"确认发行范围",archive:"发行归档",done:"本次流程结束"}[q.phase]||q.phase;
   const state=q.skipped?"已跳过":({ready:"待推进",waiting:"等待核对",retry:"待续备",blocked:"需人工核对",completed:"本次流程完成",paused:"暂停"}[q.state]||q.state);
   card.append(el("strong",q.source),el("p",queueHead?.id===q.id?"串行队首":queueHead&&q.state!=="completed"?"等待队首结束":"", "muted"),el("p",phase+" · "+state,"muted"),el("p",q.detail||"已登记，等待首次执行"),el("p","目标："+q.target,"muted"));
   if(q.batch_id)card.append(el("p","批次："+q.batch_id.slice(0,8),"muted"));
   if(q.skipped){
    card.append(btn("恢复已跳过任务",()=>safe(async()=>{if(!await askAction("恢复任务","当前串行队列结束后才可恢复；原失败仍需核对，不会盲目重发。")||!active())return;await jobRequest("/api/automation",{action:"restoreSkipped",id:q.id,confirm:q.target});await render();})));
    list.append(card);continue;
   }
   const pos=movable.findIndex(m=>m.id===q.id);
   for(const [neighbor,label] of [[movable[pos-1],"上移"],[movable[pos+1],"下移"]]){
    if(pos>=0&&neighbor)card.append(btn(label,()=>safe(async()=>{await jobRequest("/api/automation",{action:"reorder",id:q.id,otherId:neighbor.id,confirm:q.target});await render();})));
   }
   if(!q.lock_id&&(pos>=0||q.state==="blocked"))card.append(btn("安全跳过",()=>safe(async()=>{if(!await askAction("确认跳过","仅允许未开始或已确认结束且失败的任务。保留原任务和备份，不将其标记为成功。")||!active())return;await jobRequest("/api/automation",{action:"skip",id:q.id,confirm:q.target,accept:true});running=false;await render();})));
   if(q.job_id)card.append(el("p","工作流请求："+q.job_id,"muted"));
   if(q.lock_id)card.append(el("p","存在未结束的请求锁；超时后仅允许核对，不重复发送。","muted"));
   if(["ready","waiting","retry"].includes(q.state)&&!q.lock_id&&(!queueHead||queueHead.id===q.id))card.append(btn("继续自动流程",()=>{selected=q.id;running=true;pump();},"primary"),btn("暂停",()=>safe(async()=>{running=false;await jobRequest("/api/automation",{action:"pause",id:q.id});await render();})));
   if(q.next_at>Date.now()/1000)card.append(el("p","下次可检查："+new Date(q.next_at*1000).toLocaleString()+"（非保证提交时间）","muted"));
   if(q.state==="paused")card.append(btn("恢复队列",()=>safe(async()=>{await jobRequest("/api/automation",{action:"resume",id:q.id});await render();})));
   if(q.state==="blocked"||q.lock_id)card.append(btn("仅核对未确认操作",()=>safe(async()=>{if(await askAction("核对任务","只核对原目标或工作流，不重复派发。")&&active()){await jobRequest("/api/automation",{action:"reconcile",id:q.id,confirm:q.target});await render();}})));
   const policy=(data.policies||[]).find(p=>p.queue_id===q.id);
   const details=el("details"),summary=el("summary","自动化设置"),panel=el("div",undefined,"panel library-controls");
   const check=(label,checked)=>{const l=el("label"),v=el("input");v.type="checkbox";v.checked=checked;l.append(v,el("span",label));panel.append(l);return v;};
   const bg=check("允许后台推进",Boolean(policy?.background));
   const every=el("select");every.setAttribute("aria-label","增量检查频率");
   for(const [v,n] of [[0,"仅首次备份"],[21600,"每6小时"],[43200,"每12小时"],[86400,"每天"],[604800,"每周"]]){const o=el("option",n);o.value=String(v);every.append(o);}
   every.value=String(policy?.interval_sec||0);if(q.strategy==="once")every.disabled=true;
   panel.append(el("label","增量检查频率"),every);
   const priority=check("发行优先（首次镜像后仅自动备份发行更新）",Boolean(policy?.release_priority));priority.disabled=!["latest","full"].includes(q.strategy);
   const ix=check("成功后自动保存私有 Index 快照",Boolean(policy?.index_sync)),bark=check("Bark 通知（仅通用状态）",Boolean(policy?.bark));
   if(!data.indexConfigured)panel.append(el("p","Index 令牌尚未配置","muted"));
   if(!data.barkConfigured)panel.append(el("p","Bark Secret 尚未配置","muted"));
   if(policy?.check_note)panel.append(el("p",policy.check_note,"muted"));
   panel.append(btn("保存自动化设置",()=>safe(async()=>{
    if(!await askAction("确认自动化授权","按已选策略允许后台执行、周期检查和通知。全局调度关闭时不会后台推进。")||!active())return;
    await jobRequest("/api/automation",{action:"policy",id:q.id,confirm:q.target,background:bg.checked,interval:Number(every.value),indexSync:ix.checked,bark:bark.checked,releasePriority:priority.checked});await render();
   }),"primary"));
   details.append(summary,panel);card.append(details);
   list.append(card);
  }
  if(!data.items.length)list.append(el("p","尚无自动化任务。","muted"));
  list.append(el("h3","站内通知"),btn("推进已授权的通知与 Index 同步",()=>safe(async()=>{await jobRequest("/api/automation",{action:"processEvent"});await render();})));
  for(const e of data.events||[]){const c=el("article",undefined,"repo");c.append(el("strong",e.state==="batch_completed"?"批次全部完成":e.state==="batch_review"?"批次结束（含跳过）":e.state==="completed"?"备份流程结束":"任务需要核对"),el("p",e.detail),el("p","Index："+e.index_state+" · Bark："+e.bark_state,"muted"));if(!e.read_at)c.append(btn("标记已读",()=>safe(async()=>{await jobRequest("/api/automation",{action:"readEvent",eventId:e.id});await render();})));list.append(c);}
  if(!(data.events||[]).length)list.append(el("p","暂无通知","muted"));
 }
 let pumping=false;
 async function pump(){
  if(!active()||!running||pumping)return;
  pumping=true;
  try{const q=await jobRequest("/api/automation",{action:"tick",id:selected});if(!active())return;await render();if(!["ready","waiting","retry"].includes(q.state)||q.lock_id)running=false;}
  catch(e){running=false;if(active())notice.textContent=e.message;}
  finally{pumping=false;if(active()&&running)setTimeout(pump,15000);}
 }
 form.append(btn("预览并启动",()=>safe(async()=>{
  const body={url:url.value,strategy:strategy.value,retryLimit:Number(retries.value)};
  const p=await jobRequest("/api/automation",{...body,action:"preview"});if(!active())return;
  if(!await askAction("确认首次自动备份","将登记镜像项目 "+p.source+"，创建或复用私有目标 "+p.target+"，按所选策略执行真实 GitHub Actions（有配额消耗）。不强推、不删除旧备份。")||!active())return;
  const q=await jobRequest("/api/automation",{...body,action:"enqueue",confirm:p.target,accept:true});if(!active())return;
  selected=q.id;running=true;await render();pump();
 }),"primary"),btn("刷新队列",()=>safe(render)),btn("停止本页自动推进",()=>{running=false;notice.textContent="本页推进已停止；已提交的远端任务不取消。";}));
 await safe(render);
}
`;
