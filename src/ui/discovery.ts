export const DISCOVERY = `let onlineDiscoveryEpoch=0;
function openOnlineDiscovery(){
 if(!authenticated)return;
 showPage("resources");openResource("discovery");
 const root=$("online-discovery-panel"),epoch=++onlineDiscoveryEpoch,session=sessionEpoch;
 const active=()=>authenticated&&session===sessionEpoch&&epoch===onlineDiscoveryEpoch&&currentPage==="resources"&&resourceView==="discovery"&&root.isConnected;
 const form=el("form",undefined,"panel discovery-form"),filter=el("details"),fields=el("div",undefined,"discovery-fields"),status=el("p","从 GitHub 实时搜索公开项目，与本地资源库搜索独立。","muted"),results=el("div"),pager=el("div",undefined,"pager"),actions=el("div",undefined,"panel discovery-actions");
 const shortcuts=el("section",undefined,"panel discovery-shortcuts"),basis=el("p","","muted");root.replaceChildren(shortcuts,form,basis,status,results,pager,actions);filter.append(el("summary","高级筛选"),fields);
 const field=(label,key,type="text",placeholder="")=>{const wrap=el("label",label),i=el("input");i.type=type;i.name=key;i.placeholder=placeholder;wrap.append(i);fields.append(wrap);return i;};
 const keyword=el("input");keyword.type="search";keyword.name="q";keyword.placeholder="例如 EPUB reader、SwiftUI";keyword.setAttribute("aria-label","GitHub 项目关键词");keyword.maxLength=100;
 const language=field("语言","language","text","Swift / Python"),topic=field("主题","topic","text","ios"),owner=field("开发者 / 组织","owner"),stars=field("最低星标","stars","number"),since=field("最近推送日期（起）","since","date");
 stars.min="0";stars.max="99999999";
 const sort=el("select");sort.name="sort";sort.setAttribute("aria-label","在线搜索排序");for(const [v,t] of [["best","相关度"],["stars","星标最多"],["updated","最近更新"]]){const o=el("option",t);o.value=v;sort.append(o);}
 const submit=el("button","搜索 GitHub","primary");submit.type="submit";form.append(keyword,submit,filter,sort);
 let request=0,busy=false,last=null,current=[],selected=new Map();
 const button=(title,fn,cls="")=>{const b=el("button",title,cls);b.type="button";b.onclick=fn;return b;};
 const tabs=el("div",undefined,"discovery-tabs"),topics=el("div",undefined,"discovery-tabs");shortcuts.append(el("h3","探索公开项目"),el("p","按公开数据筛选，点击才查询，不在后台抓取。","muted"),tabs,topics);
 function explore(p){if(busy||!active())return;selected.clear();updateSelection();run(1,new URLSearchParams(p));}
 tabs.append(button("近期活跃热门",()=>explore({preset:"popular"})),button("90天新项目",()=>explore({preset:"emerging"})));
 for(const [v,label] of [["ios","iOS"],["android","Android"],["reading","阅读"],["ai","AI 工具"],["web","Web"],["tools","开发工具"],["network","网络"],["selfhost","自托管"]])topics.append(button(label,()=>explore({preset:"category",category:v})));
 const selection=el("p","已选择 0 个项目","muted"),mode=el("select");mode.setAttribute("aria-label","登记方式");
 for(const [v,t] of [["star","仅收藏"],["fork","Fork 计划"],["mirror","镜像计划"],["snapshot","快照计划"]]){const o=el("option",t);o.value=v;mode.append(o);}
 const category=el("input");category.placeholder="分类（默认 other）";category.maxLength=60;category.setAttribute("aria-label","收藏分类");
 const save=button("预览并登记所选项目",async()=>{
  if(busy||!selected.size||!active())return;
  busy=true;save.disabled=true;
  try{
   const payload={urls:[...selected.keys()],mode:mode.value,category:category.value.trim()||"other",limit:100};
   const p=await jobRequest("/api/resources/bulk",{...payload,preview:true});if(!active())return;
   if(!p.accepted)throw Error("登记预览未通过");
   if(!await askAction("确认登记项目","新增 "+p.add+" 个，重复 "+p.duplicates+" 个；保留已有分类和备注。仅本地登记，不执行 Star、Fork、镜像、归档或后台任务。")||!active())return;
   const r=await jobRequest("/api/resources/bulk",payload);if(!active())return;
   if(!r.accepted)throw Error("登记未通过");
   selected.clear();updateSelection();await run(last.page,last.params);if(active())status.textContent="新增 "+r.inserted+" 个，跳过重复 "+r.duplicates+" 个。未触发远端操作。";
   renderDashboardLibrary();
  }catch(e){if(active())status.textContent=e.message;}finally{busy=false;if(active())updateSelection();}
 },"primary");
 const updateSelection=()=>{selection.textContent="已选择 "+selected.size+" 个项目（最多100个，可跨页）";save.disabled=busy||!selected.size;};
 actions.append(selection,mode,category,save,button("清空选择",()=>{if(busy)return;selected.clear();updateSelection();for(const c of results.querySelectorAll('input[type="checkbox"]'))c.checked=false;}));updateSelection();
 function render(data){
  current=data.items;results.replaceChildren();pager.replaceChildren();basis.textContent=data.basis||"普通搜索 · GitHub 返回的公开项目";
  status.textContent="GitHub 返回约 "+data.total+" 个结果 · 第 "+data.page+" 页 · 最多浏览前1000个"+(data.incomplete?" · 返回不完整，请调整条件":"");
  if(!current.length)results.append(el("p","没有可显示的公开项目。","muted"));
  for(const r of current){
   const card=el("article",undefined,"repo discovery-card"),top=el("div",undefined,"discovery-result-head"),check=el("input");check.type="checkbox";check.setAttribute("aria-label","选择 "+r.name);check.disabled=r.existing;check.checked=selected.has(r.url)&&!r.existing;if(r.existing)selected.delete(r.url);
   check.onchange=()=>{if(busy){check.checked=selected.has(r.url);return;}if(check.checked&&selected.size>=100){check.checked=false;status.textContent="最多选择100个项目";return;}if(check.checked)selected.set(r.url,r);else selected.delete(r.url);updateSelection();};
   const title=el("strong",r.name),link=el("a","GitHub 原仓库");link.href=r.url;link.target="_blank";link.rel="noopener noreferrer";top.append(check,title);
   card.append(top,el("p",r.description||"原仓库未提供简介"),el("p",(r.language||"语言未知")+" · ★ "+r.stars.toLocaleString()+(r.existing?" · 已登记（"+modeLabel(r.mode)+"）":""),"muted"));
   const detail=el("details");detail.append(el("summary","项目预览"),el("p","许可证："+(r.license||"未确认")+" · "+(r.fork?"Fork":"原始/独立项目")),el("p","创建时间："+(r.createdAt||"未知")),el("p","最近推送："+(r.pushedAt||"未知")),el("p","主题："+(r.topics.join(" · ")||"无公开主题")),link);detail.append(button("查找相似项目",()=>explore({preset:"similar",seed:r.url})));card.append(detail);results.append(card);
  }
  if(data.page>1)pager.append(button("上一页",()=>run(data.page-1,last.params)));
  if(data.nextPage)pager.append(button("下一页",()=>run(data.nextPage,last.params)));
  updateSelection();
 }
 async function run(page,params){
  if(!active()||busy&&page!==last?.page)return;
  const seq=++request;basis.textContent="";last={page,params:new URLSearchParams(params)};const q=new URLSearchParams(params);q.set("page",String(page));status.textContent="正在查询 GitHub…";results.replaceChildren();pager.replaceChildren();submit.disabled=true;
  try{const response=await apiFetch("/api/discovery?"+q.toString(),{cache:"no-store"}),data=await response.json();if(!response.ok)throw Error((data.error||"搜索失败")+(data.retryAt?" · 建议重试时间 "+new Date(data.retryAt*1000).toLocaleString():""));if(active()&&seq===request)render(data);}catch(e){if(active()&&seq===request)status.textContent=e.message;}finally{if(active()&&seq===request)submit.disabled=false;}
 }
 form.onsubmit=e=>{e.preventDefault();if(busy)return;selected.clear();updateSelection();const p=new URLSearchParams();for(const i of [keyword,language,topic,owner,stars,since,sort])if(i.value.trim())p.set(i.name,i.value.trim());run(1,p);};
}
`;
