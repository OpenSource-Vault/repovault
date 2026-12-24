export const DISCOVERY = `let onlineDiscoveryEpoch=0,onlineDiscoveryRefresh=null;
function openOnlineDiscovery(options={}){
 if(!authenticated)return;
 if(!options.refresh){const origin=currentPage;discoveryReturn=typeof options.back==="function"?options.back:()=>{if(origin==="resources"){resourceView="menu";showPage("resources");}else showPage(origin);};}
 resourceOwner="home";resourceView="discovery";showPage("resources");openResource("discovery");
 const root=$("online-discovery-panel"),epoch=++onlineDiscoveryEpoch,session=sessionEpoch;
 const active=()=>authenticated&&session===sessionEpoch&&epoch===onlineDiscoveryEpoch&&currentPage==="resources"&&resourceView==="discovery"&&root.isConnected;
 const form=el("form",undefined,"panel discovery-form"),filter=el("details"),fields=el("div",undefined,"discovery-fields"),status=el("p","从 GitHub 实时搜索公开项目，与本地资源库搜索独立。","muted"),results=el("div",undefined,"discovery-results"),pager=el("div",undefined,"pager"),actions=el("div",undefined,"panel discovery-actions");
 const shortcuts=el("section",undefined,"panel discovery-shortcuts"),basis=el("p","","muted");const main=el("div"),personal=el("div"),navigation=el("div",undefined,"discovery-navigation");personal.hidden=true;root.replaceChildren(navigation,main,personal);const insights=el("section",undefined,"panel discovery-insights"),stats=el("div");
 insights.hidden=true;insights.append(basis,stats);
 main.append(form,shortcuts,status,insights,results,pager,actions);filter.append(el("summary","高级筛选"),fields);
 const field=(label,key,type="text",placeholder="")=>{const wrap=el("label",label),i=el("input");i.type=type;i.name=key;i.placeholder=placeholder;wrap.append(i);fields.append(wrap);return i;};
 const keyword=el("input");keyword.type="search";keyword.name="q";keyword.placeholder="如 SwiftUI";keyword.setAttribute("aria-label","GitHub 项目关键词");keyword.maxLength=100;
 const language=field("语言","language","text","Swift / Python"),topic=field("主题","topic","text","ios"),owner=field("开发者 / 组织","owner"),stars=field("最低星标","stars","number"),since=field("最近推送日期（起）","since","date");
 stars.min="0";stars.max="99999999";
 const sort=el("select");sort.name="sort";sort.setAttribute("aria-label","在线搜索排序");for(const [v,t] of [["best","相关度"],["stars","星标最多"],["updated","最近更新"]]){const o=el("option",t);o.value=v;sort.append(o);}
 const submit=el("button","搜索 GitHub","primary");submit.type="submit";form.append(keyword,submit,filter,sort);
 let request=0,busy=false,last=null,current=[],selected=new Map(),scope="all";
 const button=(title,fn,cls="")=>{const b=el("button",title,cls);b.type="button";b.onclick=fn;return b;};
 let section="explore",recordHistory=false,personalBusy=false,searching=false,personalRead=0;
 status.setAttribute("role","status");
 onlineDiscoveryRefresh=()=>{if(!active()||busy||searching||personalBusy)return;if(section!=="explore")return renderPersonal();if(last)return run(last.page,last.params,scope);status.textContent="请输入关键词或选择探索主题。";};
 const tabButtons=[];
 const switchSection=kind=>{if(busy||personalBusy||searching)return;section=kind;main.hidden=kind!=="explore";personal.hidden=kind==="explore";for(const b of tabButtons)b.setAttribute("aria-pressed",String(b.dataset.section===kind));if(kind!=="explore")renderPersonal();};
 for(const [key,title] of [["explore","探索"],["follow","关注"],["records","记录"]]){const b=button(title,()=>switchSection(key));b.dataset.section=key;b.setAttribute("aria-pressed",String(key==="explore"));tabButtons.push(b);navigation.append(b);}
 async function personalMutation(body,refresh=true){if(personalBusy||!active())return;personalBusy=true;try{const r=await jobRequest("/api/discovery/personal",body);if(!active())return;if(refresh)await renderPersonal();else status.textContent="已保存个人发现记录";return r;}catch(e){if(active()){if(section==="explore")status.textContent=e.message;else personal.prepend(el("p",e.message,"muted"));}}finally{personalBusy=false;}}
 async function renderPersonal(){
  const view=section,seq=++personalRead;personal.replaceChildren(el("p","读取个人记录…","loading-state"));
  try{const d=await jobRequest("/api/discovery/personal");if(!active()||view!==section||seq!==personalRead)return;personal.replaceChildren();
   if(view==="follow"){
    const box=el("section",undefined,"panel discovery-form"),account=el("input");account.placeholder="GitHub 用户或组织名称";account.setAttribute("aria-label","关注对象");
    box.append(el("h3","我的关注"),account,button("添加关注",()=>personalMutation({action:"follow",owner:account.value}),"primary"),el("p","手动检查最近20个公开项目；首次建立基线，之后显示进入列表或推送时间变化。不会自动推送或备份。","muted"));personal.append(box);
    for(const r of d.items.filter(x=>x.kind==="follow")){
     const c=el("article",undefined,"panel discovery-personal-row"),v=r.value;c.append(el("strong",r.key),el("p",v.checkedAt?"最近检查："+new Date(v.checkedAt*1000).toLocaleString():"尚未建立基线","muted"));
     if(v.updates.length){c.append(el("p",v.updates.length+" 条待阅读变化"));for(const u of v.updates){const a=el("a",u.url.slice(19));a.href=u.url;a.target="_blank";a.rel="noopener noreferrer";const row=el("p");row.append(a,el("span"," · "+u.reason,"muted"));c.append(row);}c.append(button("标记已读",()=>personalMutation({action:"ack",owner:r.key})));}
     c.append(button("检查动态",()=>personalMutation({action:"check",owner:r.key}),"primary"),button("浏览公开项目",()=>{switchSection("explore");explore({owner:r.key,sort:"updated"});}),button("取消关注",()=>personalMutation({action:"remove",kind:"follow",key:r.key})));personal.append(c);
    }
    if(!d.items.some(x=>x.kind==="follow"))personal.append(el("p","还没有关注对象。","muted"));
   }else{
    const tools=el("div",undefined,"panel discovery-form discovery-record-settings"),record=el("input");record.type="checkbox";record.className="ui-switch";record.setAttribute("role","switch");record.setAttribute("aria-label","本次页面记录搜索历史");record.checked=recordHistory;record.onchange=()=>{recordHistory=record.checked;};const label=el("label",undefined,"ui-setting-row"),copy=el("span",undefined,"ui-setting-copy");copy.append(el("strong","本次页面记录搜索历史"),el("small","默认不记录；仅启用后保存成功搜索条件，不保存凭据。"));label.append(copy,record);tools.append(label,button("清除历史",async()=>{if(await askAction("清除搜索历史","仅删除历史记录，保留已收藏搜索及项目。")&&active())personalMutation({action:"clearHistory",confirm:true});}));personal.append(tools);
    for(const [kind,title] of [["saved","收藏的搜索"],["history","搜索历史"],["mark","项目阅读记录"]]){
     personal.append(el("h3",title,"settings-group-heading"));const group=el("div",undefined,"panel grouped-links");
     for(const r of d.items.filter(x=>x.kind===kind)){const line=el("div",undefined,"discovery-personal-row");if(kind==="mark"){const a=el("a",r.key.slice(19));a.href=r.key;a.target="_blank";a.rel="noopener noreferrer";line.append(a,el("p",r.value.state==="pending"?"待处理":"已浏览","muted"));}else line.append(el("strong",r.value.title),button("重新搜索",()=>{switchSection("explore");explore(Object.fromEntries(new URLSearchParams(r.key)));}));line.append(button("移除",()=>personalMutation({action:"remove",kind:r.kind,key:r.key})));group.append(line);}
     if(!group.children.length)group.append(el("p","暂无记录","muted"));personal.append(group);
    }
   }
  }catch(e){if(active()&&view===section&&seq===personalRead)personal.replaceChildren(el("p",e.message,"muted"),button("重试",renderPersonal));}
 }
 const tabs=el("div",undefined,"discovery-tabs"),topics=el("div",undefined,"discovery-tabs");const topicDetails=el("details");topicDetails.append(el("summary","按主题探索"),topics);shortcuts.append(tabs,topicDetails);
 function explore(p){if(busy||searching||!active())return;selected.clear();updateSelection();run(1,new URLSearchParams(p));}
 tabs.append(button("近期活跃热门",()=>explore({preset:"popular"})),button("90天新项目",()=>explore({preset:"emerging"})));
 for(const [v,label] of [["ios","iOS"],["android","Android"],["reading","阅读"],["ai","AI 工具"],["web","Web"],["tools","开发工具"],["network","网络"],["selfhost","自托管"]])topics.append(button(label,()=>explore({preset:"category",category:v})));
 const saveSearch=button("收藏当前搜索",()=>{if(last&&!busy&&!searching&&!saveSearch.hidden)personalMutation({action:"save",query:last.params.toString(),title:last.params.get("q")||basis.textContent},false);},"text-action");saveSearch.hidden=true;form.append(saveSearch);
 const selection=el("p","已选择 0 个项目","muted"),mode=el("select");mode.setAttribute("aria-label","登记方式");
 for(const [v,t] of [["star","仅收藏"],["fork","Fork 计划"],["mirror","镜像计划"],["snapshot","快照计划"]]){const o=el("option",t);o.value=v;mode.append(o);}
 const category=el("input");category.placeholder="分类（默认 other）";category.maxLength=60;category.setAttribute("aria-label","收藏分类");
 const save=button("预览并登记所选项目",async()=>{
  if(busy||searching||!selected.size||!active())return;
  busy=true;save.disabled=true;
  try{
   const payload={urls:[...selected.keys()],mode:mode.value,category:category.value.trim()||"other",limit:100};
   const p=await jobRequest("/api/resources/bulk",{...payload,preview:true});if(!active())return;
   if(!p.accepted)throw Error("登记预览未通过");
   if(!await askAction("确认登记项目","新增 "+p.add+" 个，重复 "+p.duplicates+" 个；保留已有分类和备注。仅本地登记，不执行 Star、Fork、镜像、归档或后台任务。")||!active())return;
   const r=await jobRequest("/api/resources/bulk",payload);if(!active())return;
   if(!r.accepted)throw Error("登记未通过");
   selected.clear();updateSelection();await run(last.page,last.params,scope);if(active())status.textContent="新增 "+r.inserted+" 个，跳过重复 "+r.duplicates+" 个。未触发远端操作。";
   renderDashboardLibrary();
  }catch(e){if(active())status.textContent=e.message;}finally{busy=false;if(active())updateSelection();}
 },"primary");
 const jump=button("",()=>{actions.scrollIntoView({block:"center"});save.focus({preventScroll:true});},"discovery-jump");
 insights.append(jump);
 const updateSelection=()=>{
  jump.hidden=!selected.size;jump.textContent="查看已选 "+selected.size+" 个项目 ↓";
  selection.textContent="已选择 "+selected.size+" 个项目（最多100个，可跨页）";save.disabled=busy||searching||!selected.size;actions.hidden=!selected.size;};
 actions.append(selection,mode,category,save,button("清空选择",()=>{if(busy)return;selected.clear();updateSelection();for(const c of results.querySelectorAll('input[type="checkbox"]'))c.checked=false;}));updateSelection();
 function render(data){
  current=data.items;results.replaceChildren();pager.replaceChildren();basis.textContent=data.basis||"普通搜索 · GitHub 返回的公开项目";
  status.textContent="GitHub 返回约 "+data.total+" 个结果 · 第 "+data.page+" 页 · 最多浏览前1000个"+(data.incomplete?" · 返回不完整，请调整条件":"");
  if(!current.length)results.append(el("p","没有可显示的公开项目。","empty-state"));
  for(const r of current){
   const card=el("article",undefined,"repo discovery-card"),top=el("label",undefined,"discovery-result-head"),check=el("input");check.type="checkbox";check.setAttribute("aria-label","选择 "+r.name);check.disabled=r.existing;check.checked=selected.has(r.url)&&!r.existing;if(r.existing)selected.delete(r.url);
   check.onchange=()=>{if(busy){check.checked=selected.has(r.url);return;}if(check.checked&&selected.size>=100){check.checked=false;status.textContent="最多选择100个项目";return;}if(check.checked)selected.set(r.url,r);else selected.delete(r.url);updateSelection();};
   const title=el("strong",r.name),link=el("a","GitHub 原仓库");link.href=r.url;link.target="_blank";link.rel="noopener noreferrer";card.dataset.kind=r.existing?"saved":"new";
   top.append(sectionSymbol(r.existing?"bookmark":"globe",r.existing?"blue":"teal"),title,check);
   const info=el("div",undefined,"discovery-info"),badge=el("span",r.existing?"已登记 · "+modeLabel(r.mode):"未登记");
   badge.dataset.tone=r.existing?"blue":"teal";
   info.append(badge,el("span",r.language||"语言未知"),el("span","★ "+r.stars.toLocaleString()));
   card.append(top,el("p",r.description||"原仓库未提供简介"),info);
   const detail=el("details");detail.append(el("summary","项目预览"),el("p","许可证："+(r.license||"未确认")+" · "+(r.fork?"Fork":"原始/独立项目")),el("p","创建时间："+(r.createdAt||"未知")),el("p","最近推送："+(r.pushedAt||"未知")),el("p","主题："+(r.topics.join(" · ")||"无公开主题")),link);detail.append(button("查找相似项目",()=>explore({preset:"similar",seed:r.url})),button("关注开发者",()=>personalMutation({action:"follow",owner:r.name.split("/")[0]},false)),button("标记待处理",()=>personalMutation({action:"mark",url:r.url,state:"pending"},false)),button("标记已浏览",()=>personalMutation({action:"mark",url:r.url,state:"read"},false)));card.append(detail);results.append(card);
  }
  if(current.length){
   const saved=current.filter(r=>r.existing).length;
   const counts=[["new","未登记",current.length-saved,"teal"],["saved","已登记",saved,"blue"]];
   if(!counts.some(([key,,n])=>key===scope&&n))scope="all";
   const applyScope=key=>{
    scope=key;
    for(const card of results.children)card.hidden=scope!=="all"&&scope!==card.dataset.kind;
   };
   stats.replaceChildren(pageBreakdown("本页项目分布",counts,applyScope,scope));applyScope(scope);
   insights.hidden=false;
  }
  if(data.page>1)pager.append(button("上一页",()=>turnPage(data.page-1)));
  if(data.nextPage)pager.append(button("下一页",()=>turnPage(data.nextPage)));
  updateSelection();
 }
 async function turnPage(page){
  if(searching||busy||!active())return;
  const seq=request+1;
  await run(page,last.params);
  if(!active()||section!=="explore"||seq!==request)return;
  status.tabIndex=-1;status.focus({preventScroll:true});status.scrollIntoView({block:"start"});
 }
 async function run(page,params,filterKey="all"){
  if(!active()||searching||busy&&page!==last?.page)return;
  const seq=++request;scope=filterKey;searching=true;insights.hidden=true;stats.replaceChildren();saveSearch.hidden=true;results.setAttribute("aria-busy","true");updateSelection();basis.textContent="";last={page,params:new URLSearchParams(params)};const q=new URLSearchParams(params);q.set("page",String(page));status.textContent="正在查询 GitHub…";results.replaceChildren();pager.replaceChildren();submit.disabled=true;
  try{const response=await apiFetch("/api/discovery?"+q.toString(),{cache:"no-store"}),data=await response.json();if(!response.ok)throw Error((data.error||"搜索失败")+(data.retryAt?" · 建议重试时间 "+new Date(data.retryAt*1000).toLocaleString():""));if(active()&&seq===request){render(data);saveSearch.hidden=false;if(recordHistory)await personalMutation({action:"history",query:last.params.toString(),title:last.params.get("q")||basis.textContent},false);}}catch(e){if(active()&&seq===request){status.textContent=e.message;results.replaceChildren(button("重试搜索",()=>run(page,params,scope)));}}finally{if(active()&&seq===request){submit.disabled=false;searching=false;results.setAttribute("aria-busy","false");updateSelection();}}
 }
 form.onsubmit=e=>{e.preventDefault();if(busy||searching)return;selected.clear();updateSelection();const p=new URLSearchParams();for(const i of [keyword,language,topic,owner,stars,since,sort])if(i.value.trim())p.set(i.name,i.value.trim());run(1,p);};
}
`;
