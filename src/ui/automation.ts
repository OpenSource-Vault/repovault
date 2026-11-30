export const AUTOMATION = `
var automationEpoch=0;
async function openAutomation(){
 openResource("automation");
 const root=$("automation-panel"),epoch=++automationEpoch,session=sessionEpoch;
 const active=()=>authenticated&&session===sessionEpoch&&epoch===automationEpoch&&currentPage==="resources"&&resourceView==="automation";
 root.replaceChildren();
 const notice=el("p","正在读取队列…","muted"),form=el("div",undefined,"panel library-controls"),list=el("div"),status=el("p","","muted");root.append(notice,form,status,list);
 const btn=(title,fn,cls="")=>{const b=el("button",title,cls);b.type="button";b.onclick=fn;return b;};
 const url=el("input");url.type="url";url.placeholder="https://github.com/OWNER/REPO";url.setAttribute("aria-label","原始 GitHub 仓库");
 const strategy=el("select");strategy.setAttribute("aria-label","备份策略");
 for(const [v,n] of [["code","仅代码镜像"],["latest","代码＋最新正式发行版"],["full","代码＋全部发行版（有限额）"],["once","一次性代码＋发行快照"]]){const o=el("option",n);o.value=v;strategy.append(o);}
 const retries=el("select");retries.setAttribute("aria-label","归档失败重试上限");
 for(let i=0;i<=2;i++){const o=el("option",String(i)+" 次");o.value=String(i);retries.append(o);}retries.value="2";
 let busy=false,running=false,selected="";
 const safe=async(fn)=>{if(busy||!active())return;busy=true;try{await fn();}catch(e){if(active())notice.textContent=e.message;}finally{busy=false;}};
 form.append(el("h3","新建首次备份"),el("p","现阶段从网页推进持久队列；关闭网页后已发出的 Actions 继续运行，但后续阶段需重新打开继续。尚无定时调度。仅发行版策略需现有镜像依赖，暂未开放。","muted"),el("label","仓库地址"),url,el("label","备份策略"),strategy,el("label","归档失败重试次数"),retries);
 async function render(){
  const data=await jobRequest("/api/automation");if(!active())return;
  notice.textContent=data.configured?"连接已配置（实际权限以执行核验为准）":"需要现有 Actions、镜像管理与只读令牌";
  status.textContent="滚动24小时自动提交 "+data.dispatches+"/"+data.limit+" · 定时调度关闭";
  list.replaceChildren(el("h3","持久任务队列"));
  for(const q of data.items){
   const card=el("article",undefined,"repo"),phase={validate:"克隆验证",target:"准备私有仓库",mirror:"正式镜像",catalog:"确认发行范围",archive:"发行归档",done:"本次流程结束"}[q.phase]||q.phase;
   const state={ready:"待推进",waiting:"等待核对",retry:"待续备",blocked:"需人工核对",completed:"本次流程完成",paused:"暂停"}[q.state]||q.state;
   card.append(el("strong",q.source),el("p",phase+" · "+state,"muted"),el("p",q.detail||"已登记，等待首次执行"),el("p","目标："+q.target,"muted"));
   if(q.job_id)card.append(el("p","工作流请求："+q.job_id,"muted"));
   if(q.lock_id)card.append(el("p","存在未结束的请求锁；超时后仅允许核对，不重复发送。","muted"));
   if(["ready","waiting","retry"].includes(q.state)&&!q.lock_id)card.append(btn("继续自动流程",()=>{selected=q.id;running=true;pump();},"primary"),btn("暂停",()=>safe(async()=>{running=false;await jobRequest("/api/automation",{action:"pause",id:q.id});await render();})));
   if(q.state==="paused")card.append(btn("恢复队列",()=>safe(async()=>{await jobRequest("/api/automation",{action:"resume",id:q.id});await render();})));
   if(q.state==="blocked"||q.lock_id)card.append(btn("仅核对未确认操作",()=>safe(async()=>{if(await askAction("核对任务","只核对原目标或工作流，不重复派发。")&&active()){await jobRequest("/api/automation",{action:"reconcile",id:q.id,confirm:q.target});await render();}})));
   list.append(card);
  }
  if(!data.items.length)list.append(el("p","尚无自动化任务。","muted"));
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
