export const LIBRARY = `async function openLibrary(options={}){
 openResource("library");const root=$("library-panel"),seq=++libraryEpoch,session=sessionEpoch;
 root.replaceChildren(el("p","正在读取资源库…","loading-state"));
 const active=()=>authenticated&&session===sessionEpoch&&seq===libraryEpoch&&resourceView==="library"&&currentPage==="resources";
 libraryRefresh=()=>{};
 try{
  const data=await jobRequest("/api/library");if(!active())return;
  const browse=el("div",undefined,"library-browse"),sub=el("div",undefined,"library-subpage");sub.hidden=true;root.replaceChildren(browse,sub);
  const toolbar=el("div",undefined,"library-top"),catalog=el("div",undefined,"library-overview"),filters=el("div",undefined,"panel library-controls"),list=el("div",undefined,"library-list"),pager=el("div",undefined,"pager"),notice=el("p","","muted"),preview=el("div",undefined,"panel library-preview"),selection=new Set();preview.hidden=true;
  const input=(label,placeholder="")=>{const box=el("label",label),v=el("input");v.placeholder=placeholder;v.setAttribute("aria-label",label);box.append(v);return [box,v];};
  const select=(label,options)=>{const box=el("label",label),v=el("select");v.setAttribute("aria-label",label);for(const [value,title] of options){const o=el("option",title);o.value=value;v.append(o);}box.append(v);return [box,v];};
  const btn=(title,fn,cls="")=>{const b=el("button",title,cls);b.type="button";b.onclick=fn;return b;};
  const iconBtn=(title,ic,fn)=>{const b=btn("",fn,"icon-action");b.append(iconNode(ic));b.setAttribute("aria-label",title);b.title=title;return b;};
  const heading=(title,action)=>{const h=el("div",undefined,"section-head");h.append(el("h3",title));if(action)h.append(action);return h;};
  const fromHome=options.fromHome,moreTools=el("details",undefined,"app-disclosure drill-tools");
  moreTools.open=Boolean(options.toolsOpen||options.organize);
  if(Number.isFinite(fromHome))browse.append(btn("‹ 返回工作台",()=>{showPage("home");window.scrollTo(0,fromHome);},"back"));
  const taxonomy=options.taxonomy;let busy=false,request=0,offset=Number.isSafeInteger(options.offset)?Math.max(0,options.offset):0,multi=false,layout=window.matchMedia("(min-width: 760px)").matches?"grid":"list",subScroll=0;
  try{const v=localStorage.getItem("repovault-library-layout");if(["list","compact","grid"].includes(v))layout=v;}catch{}
  const subNotice=el("p","","muted");subNotice.setAttribute("role","status");notice.setAttribute("role","status");
  const feedback=message=>{notice.textContent=message;subNotice.textContent=message;};
  const run=async(fn)=>{if(busy||!active())return;busy=true;try{await fn();}catch(e){if(active())feedback(e.message);}finally{busy=false;}};
  const trail=[];
  const showSub=(title,...children)=>{if(!sub.hidden&&taxonomy)trail.push({nodes:[...sub.childNodes],scroll:window.scrollY});else subScroll=window.scrollY;preview.hidden=true;browse.hidden=true;sub.hidden=false;subNotice.textContent="";sub.replaceChildren(btn(taxonomy?(trail.length?"‹ 返回上一级":"‹ 返回管理"):options.back?"‹ 返回首页":"‹ 返回资源库",()=>closeSub(),"back"),el("h2",title,"sub-title"),subNotice,...children);window.scrollTo(0,0);};
  const closeSub=()=>{if(taxonomy){const p=trail.pop();if(p){sub.replaceChildren(...p.nodes);window.scrollTo(0,p.scroll);}else returnResource();return;}if(options.back){options.back();return;}sub.hidden=true;sub.replaceChildren();browse.hidden=false;preview.hidden=true;window.scrollTo(0,subScroll);};
  const savePref=(kind,name,value,remove=false)=>run(async()=>{
   if(!await askAction(remove?"移除样式":"保存设置","仅修改资源库设置，不执行远程任务。")||!active())return;
   await jobRequest("/api/library",{action:"preference",preference:{kind,name,value},remove,confirm:true});if(active())await openLibrary({taxonomy,fromHome,toolsOpen:moreTools.open,filters:Object.fromEntries(params()),offset,scroll:window.scrollY,organize:browseGroups.open,message:"设置已保存"});
  });
  const iconMap={"📁":"folder","📱":"phone","🛠️":"tools","💻":"monitor","🌐":"globe","🤖":"brain","📚":"book","🎮":"game","🔒":"lock","🎨":"palette","⚡":"bolt","🧩":"puzzle","🗂️":"library","⭐":"star","📦":"archive"};
  const colorNames={gray:"灰",teal:"青",blue:"蓝",purple:"紫",pink:"粉",amber:"橙",green:"绿"};
  const categoryName=x=>x.name;
  function editCategory(entry){
   const form=el("div",undefined,"panel library-controls"),[nameLabel,name]=input("分类名称","例如 开发 / iOS");name.value=entry?.name||"";name.readOnly=Boolean(entry);
   let value=entry?.icon||"📁";const grid=el("div",undefined,"icon-picker");
   for(const v of data.icons){const b=iconBtn("选择图标 "+v,iconMap[v]||"folder",()=>{value=v;for(const item of grid.children)item.setAttribute("aria-pressed",String(item===b));});b.setAttribute("aria-pressed",String(v===value));grid.append(b);}
   form.append(nameLabel,el("p","二级分类使用 父级 / 子级","muted"),el("strong","选择图标"),grid,btn("保存分类",()=>savePref("category",name.value,value),"primary"));
   if(entry)form.append(btn("重命名 / 合并分类",()=>moveOrMerge("category",entry)),btn("删除分类并迁移资源",()=>deleteTaxonomy("category",entry),"danger-action"),btn("移除图标配置（保留项目）",()=>savePref("category",entry.name,entry.icon,true)));
   showSub(entry?"编辑分类":"新建分类",form);
  }
  function editTag(entry){
   const form=el("div",undefined,"panel library-controls"),[nameLabel,name]=input("标签名称","例如 Swift");name.value=entry?.name||"";name.readOnly=Boolean(entry);
   let value=entry?.color||"gray";const grid=el("div",undefined,"color-picker");
   for(const v of data.colors){const b=btn("",()=>{value=v;for(const item of grid.children)item.setAttribute("aria-pressed",String(item===b));},"color-option lib-"+v);b.setAttribute("aria-label",colorNames[v]||v);b.setAttribute("aria-pressed",String(v===value));grid.append(b);}
   form.append(nameLabel,el("strong","标签颜色"),grid,btn("保存标签",()=>savePref("tag",name.value,value),"primary"));
   if(entry)form.append(btn("重命名 / 合并标签",()=>moveOrMerge("tag",entry)),btn("删除标签关联",()=>deleteTaxonomy("tag",entry),"danger-action"),btn("移除颜色配置（保留标签）",()=>savePref("tag",entry.name,entry.color,true)));
   showSub(entry?"编辑标签":"新建标签",form);
  }
  function moveOrMerge(kind,entry){
   const form=el("div",undefined,"panel library-controls"),[fromLabel,from]=input(kind==="tag"?"来源标签":"来源分类"),[toLabel,to]=input(kind==="tag"?"目标标签":"目标分类");
   from.value=entry?.name||"";form.append(fromLabel,toLabel,el("p",kind==="tag"?"按完整标签名匹配并保留其他标签；目标已有颜色时保留目标颜色。":"重命名包含下属分类，保留子级结构；目标已有图标时保留目标图标。","muted"),btn("预览变更",()=>plan({action:kind==="tag"?"renameTag":"renameCategory",from:from.value,to:to.value}),"primary"));
   showSub(kind==="tag"?"重命名 / 合并标签":"重命名 / 合并分类",form);
  }
  function deleteTaxonomy(kind,entry){
   const form=el("div",undefined,"panel library-controls");
   if(kind==="category"){
    const [targetLabel,target]=input("资源迁移到","例如 other");target.value="other";
    form.append(el("p","将此分类及其子分类中的资源全部迁移至目标分类，并移除原分类样式。不会删除任何项目或备份。","muted"),targetLabel,btn("预览删除与迁移",()=>plan({action:"deleteCategory",from:entry.name,to:target.value}),"primary"));
   }else form.append(el("p","仅移除所有项目中的这个标签及其颜色，不删除项目，也不影响其他标签。","muted"),btn("预览移除标签",()=>plan({action:"deleteTag",from:entry.name}),"primary"));
   showSub(kind==="category"?"删除分类":"删除标签",form);
  }
  function manage(kind){
   const section=el("div",undefined,"panel taxonomy-list"),items=kind==="category"?data.categories:data.tags;
   section.append(btn(kind==="category"?"＋ 新建分类":"＋ 新建标签",()=>kind==="category"?editCategory():editTag(),"primary"));
   for(const x of items){const row=el("div",undefined,"taxonomy-row"),name=el("div",undefined,"taxonomy-name");
    if(kind==="category")name.append(iconNode(iconMap[x.icon]||"folder"));else name.append(el("span","","color-dot lib-"+x.color));
    name.append(el("strong",x.name),el("small",x.count+" 个项目","muted"));
    row.append(name,btn("编辑",()=>kind==="category"?editCategory(x):editTag(x)),btn(kind==="category"?"改名":"合并",()=>moveOrMerge(kind,x)));section.append(row);
   }
   if(!items.length)section.append(el("p","暂无记录，点击新建开始整理。","muted"));
   showSub(kind==="category"?"管理分类":"管理标签",section);
  }
  const [qLabel,q]=input("搜索资源","项目、分类、标签、备注"),[cLabel,c]=select("分类",[["","全部分类"],...data.categories.map(x=>[x.name,x.name])]),[tLabel,t]=select("标签",[["","全部标签"],...data.tags.map(x=>[x.name,x.name])]),[mLabel,m]=select("保存方式",[["","全部"],...resourceModes.map(x=>[x[0],x[1]])]),[sLabel,st]=select("登记状态",[["","全部"],["registered","已登记"],["paused","已暂停"]]),[lLabel,lang]=input("语言","例如 Swift"),[pLabel,pin]=select("置顶",[["","全部"],["yes","仅置顶"],["no","未置顶"]]),[bLabel,bak]=select("历史正式镜像任务",[["","全部"],["yes","有成功记录"],["no","无成功记录"]]),[oLabel,sort]=select("排序",[["newest","最新登记"],["oldest","最早登记"],["name","名称"],["stars","GitHub Star"],["checked","资料最近核对"]]);
  for(const [key,v] of Object.entries({q,category:c,tag:t,mode:m,status:st,language:lang,pinned:pin,backup:bak,sort})){const saved=options.filters?.[key];if(typeof saved==="string")v.value=saved;}
  const params=()=>new URLSearchParams({q:q.value,category:c.value,tag:t.value,mode:m.value,status:st.value,language:lang.value,pinned:pin.value,backup:bak.value,sort:sort.value,offset:String(offset)});
  const filterState=el("div",undefined,"active-filters"),modeBar=el("div",undefined,"library-modebar"),selectionBar=el("div",undefined,"selection-bar"),status=el("span","已选择 0 个项目","muted");
  selectionBar.hidden=true;
  const updateSelection=()=>{status.textContent="已选择 "+selection.size+" 个项目";};
  const clearSelection=()=>{selection.clear();updateSelection();};
  const reset=()=>{for(const v of [q,c,t,m,st,lang,pin,bak])v.value="";sort.value="newest";load(true);};
  const updateFilters=()=>{
   filterState.replaceChildren();for(const [v,label] of [[q,"关键词"],[c,"分类"],[t,"标签"],[m,"方式"],[st,"状态"],[lang,"语言"],[pin,"置顶"],[bak,"镜像"]])if(v.value){const text=v.tagName==="SELECT"?v.options[v.selectedIndex]?.textContent:v.value;filterState.append(btn(label+"："+text+" ×",()=>{v.value="";load(true);},"library-chip"));}
   listHead.querySelector("h3").textContent=filterState.children.length?"筛选结果":"全部资源";
   if(filterState.children.length)filterState.append(btn("清除全部",reset,"text-action"));
   for(const b of modeBar.children)b.setAttribute("aria-pressed",String(b.dataset.mode==="pinned"?pin.value==="yes":pin.value!=="yes"&&m.value===b.dataset.mode));
  };
  const detailView=row=>{const back=()=>{resourceView="library";showPage("resources",{skipLibrary:true});openLibrary({fromHome,filters:Object.fromEntries(params()),offset,organize:browseGroups.open,detail:registryRows.find(r=>r.id===row.id)||row,back:options.back});};const card=resourceCard(row,false,back);card.append(btn("项目笔记与 AI 整理",()=>openKnowledge(row.upstream_url)));showSub("资源详情",card);};
  const summary=el("div",undefined,"library-summary");
  function renderSummary(s){
   summary.replaceChildren();
   if(!s||!s.total)return;
   const all=el("span",undefined,"library-total");all.append(el("strong",String(s.total)),el("span","项资源"));
   summary.append(all);
   for(const [field,value,title,ic,count] of [[st,"paused","暂停","clock",s.paused],[pin,"yes","置顶","pin",s.pinned]]){
    const active=field.value===value;
    const b=btn("",()=>{field.value=active?"":value;load(true);});
    b.append(iconNode(ic),el("span",title),el("strong",String(count)));
    b.setAttribute("aria-pressed",String(active));b.disabled=!active&&!count;summary.append(b);
   }
  }
  async function load(resetPage=false){
   if(resetPage){offset=0;clearSelection();preview.hidden=true;}
   updateFilters();const req=++request;summary.replaceChildren();list.replaceChildren();pager.replaceChildren();notice.textContent="正在读取…";list.setAttribute("aria-busy","true");list.className="library-list view-"+layout;
   try{const r=await jobRequest("/api/library/search?"+params().toString());if(!active()||req!==request)return;
    if(offset&&!r.resources.length){offset=0;return load();}
    renderSummary(r.summary);
    notice.textContent=r.resources.length?(r.summary?"第 "+(offset+1)+"–"+(offset+r.resources.length)+" 项":"本页 "+r.resources.length+" 条")+" · 置顶优先":"";
    for(const row of r.resources){
     const card=el("article",undefined,"repo library-row"+(multi?" selecting":"")),check=el("input");check.type="checkbox";check.hidden=!multi;check.checked=selection.has(row.id);check.setAttribute("aria-label","选择 "+row.upstream_url);
     check.onchange=()=>{if(check.checked&&selection.size>=100){check.checked=false;feedback("最多选择100个项目");return;}if(check.checked)selection.add(row.id);else selection.delete(row.id);updateSelection();preview.hidden=true;};
     const main=btn("",()=>multi?check.click():detailView(row),"library-item"),mark=el("span",undefined,"resource-mark"),body=el("span",undefined,"library-item-body"),title=el("strong",row.upstream_url.replace("https://github.com/","")),catInfo=data.categories.find(x=>x.name===row.category);
     mark.dataset.tone=({star:"amber",mirror:"teal",fork:"blue",snapshot:"indigo"})[row.mode]||"teal";
     mark.append(iconNode(iconMap[catInfo?.icon]||"folder"));if(row.pinned)main.setAttribute("aria-label",title.textContent+"，已置顶，"+row.category+"，"+modeLabel(row.mode)+(row.status==="paused"?"，已暂停":""));
     body.append(title,el("small",row.category+" · "+modeLabel(row.mode),"muted"));
     const meta=el("span",undefined,"library-meta");
     if(row.language)meta.append(el("span",row.language,"language-label"));
     if(Number.isSafeInteger(row.stars)&&row.stars>=0){
      const stars=el("span",row.stars.toLocaleString());stars.prepend(iconNode("star"));stars.setAttribute("aria-label","GitHub Star "+row.stars);meta.append(stars);
     }
     if(row.status==="paused")meta.append(el("small","已暂停","resource-paused"));
     if(meta.childElementCount)body.append(meta);
     if(row.backed_up)body.append(el("small","有历史镜像成功记录","muted"));
     const chips=el("span",undefined,"library-chips");for(const v of String(row.tags||"").split(",").map(x=>x.trim()).filter(Boolean)){const style=data.tags.find(x=>x.name===v)?.color||"gray";chips.append(el("span",v,"library-chip lib-"+style));}body.append(chips);
     main.append(mark,body);const action=iconBtn(row.pinned?"取消置顶":"置顶","pin",()=>savePref("pin",row.upstream_url,"1",Boolean(row.pinned)));action.hidden=multi;action.setAttribute("aria-pressed",String(Boolean(row.pinned)));
     card.append(check,main,action);list.append(card);
    }
    if(!r.resources.length){const empty=el("div",undefined,"empty-library");empty.append(iconNode("folder"),el("strong","没有匹配的资源"),btn("重置筛选",reset,"text-action"));list.append(empty);}
    const go=async page=>{
     offset=page;await load();
     if(!active()||request!==req+1)return;
     listHead.tabIndex=-1;listHead.focus({preventScroll:true});listHead.scrollIntoView({block:"start"});
    };
    if(offset>0)pager.append(btn("上一页",()=>go(Math.max(0,offset-12))));
    if(offset||r.nextOffset!==null)pager.append(el("span","第 "+(Math.floor(offset/12)+1)+" 页","muted"));
    if(r.nextOffset!==null)pager.append(btn("下一页",()=>go(r.nextOffset)));
   }catch(e){if(active()&&req===request){feedback(e.message);list.append(btn("重试",()=>load()));}}finally{if(active()&&req===request)list.setAttribute("aria-busy","false");}
  }
  const filterDetails=el("details",undefined,"library-filter");filterDetails.open=Boolean(options.filterOpen);filterDetails.append(el("summary","高级筛选与排序"),filters);filters.append(cLabel,tLabel,mLabel,sLabel,lLabel,pLabel,bLabel,oLabel,btn("应用筛选",()=>{filterDetails.open=false;load(true);},"primary"),btn("重置筛选",()=>{filterDetails.open=false;reset();}));
  const searchForm=el("form",undefined,"library-search");q.type="search";q.maxLength=150;q.enterKeyHint="search";q.autocapitalize="none";q.spellcheck=false;searchForm.append(q,iconBtn("搜索","search",()=>{q.blur();load(true);}),iconBtn("筛选","filter",()=>{q.blur();filterDetails.open=!filterDetails.open;}));searchForm.onsubmit=e=>{e.preventDefault();q.blur();load(true);};
  for(const [value,title] of [["","全部"],["star","收藏"],["fork","Fork"],["mirror","镜像"],["snapshot","快照"],["pinned","置顶"]]){const b=btn(title,()=>{m.value=value==="pinned"?"":value;pin.value=value==="pinned"?"yes":"";load(true);},"mode-chip");b.dataset.mode=value;modeBar.append(b);}
  const capture=()=>{const filters=Object.fromEntries(params()),scroll=window.scrollY,page=offset,organize=browseGroups.open;return ()=>{resourceOwner="resources";resourceView="library";openLibrary({fromHome,toolsOpen:moreTools.open,filters,offset:page,scroll,organize});};};
  const tools=el("div",undefined,"library-toolrow library-primary-tools");tools.append(btn("＋ 添加",()=>{clearEdit();resourceFrom("form",capture());},"primary"),btn("批量导入",()=>resourceFrom("bulk",capture())));
  function openCatalog(){
   const panel=el("div",undefined,"panel library-controls catalog-panel"),summary=el("p","","muted"),feedback=el("p","","muted"),results=el("div"),pages=el("div",undefined,"pager"),diff=el("details",undefined,"app-disclosure catalog-diff"),history=el("details",undefined,"app-disclosure"),historyList=el("div"),historyPager=el("div",undefined,"pager");
   feedback.setAttribute("role","status");
   const [categoryLabel,category]=select("索引分类",[["","全部分类"]]),[tagLabel,tag]=select("索引标签",[["","全部标签"]]);
   let snapshot=null,requestId=0,historyId=0,working=false,page=0;
   const valid=()=>active()&&!sub.hidden&&sub.contains(panel);
   const stateLabel={ "mirror-and-archive-recorded":"有镜像及归档记录","mirror-recorded":"有镜像记录","collected-only":"仅收藏","unverified":"待核验" };
   function external(title,href){
    if(!href)return null;
    try{const u=new URL(href);if(u.protocol!=="https:"||u.hostname!=="github.com"||u.username||u.password||u.port)return null;}catch{return null;}
    const a=el("a",title);a.href=href;a.target="_blank";a.rel="noopener noreferrer";return a;
   }
   function draw(reset=true){
    if(!valid()||!snapshot)return;
    if(reset)page=0;
    const rows=snapshot.rows.filter(r=>(!category.value||r.category===category.value)&&(!tag.value||r.tags.includes(tag.value)));
    results.replaceChildren(el("p","符合筛选 "+rows.length+" / "+snapshot.rows.length+" 项","muted"));
    for(const r of paginate(rows,page,pages,p=>{page=p;draw(false);})){
     const card=el("article",undefined,"repo");card.append(el("strong",r.name),el("p",r.category+" · "+(stateLabel[r.coverage]||"待核验")+(r.status==="paused"?" · 已暂停":""),"muted"),el("p",r.description));
     const chips=el("div",undefined,"library-chips");for(const t of r.tags)chips.append(el("span",t,"library-chip"));if(r.tags.length)card.append(chips);
     if(r.lastArchiveRecord)card.append(el("p","最近归档记录："+r.lastArchiveRecord,"muted"));
     const links=el("div",undefined,"library-chips");for(const [title,url] of [["原仓库",r.url],["私有镜像",r.mirror],[r.mirror?"镜像 Releases":"上游 Releases",r.releases],["最近归档",r.archive]]){const a=external(title,url);if(a)links.append(a);}
     card.append(links);results.append(card);
    }
    if(!rows.length)results.append(el("p","没有匹配项目","muted"));
   }
   const setOptions=(target,items,label)=>{const old=target.value;target.replaceChildren();for(const v of ["",...items]){const o=el("option",v||label);o.value=v;target.append(o);}if([...target.options].some(o=>o.value===old))target.value=old;};
   async function previewCatalog(){
    if(!valid()||working)return;const id=++requestId;working=true;refresh.disabled=true;apply.disabled=true;for(const b of exports)b.disabled=true;feedback.textContent="正在生成只读预览…";
    try{
     const data=await jobRequest("/api/catalog");if(!valid()||id!==requestId)return;
     snapshot=data;summary.textContent="已保存月份："+(data.previousMonth||"未知")+" · 当前 "+data.month+" · 月度更新"+(data.scheduled?"已配置":"关闭")+" · "+(data.changed?"有目录变更":"没有目录变更");
     setOptions(category,[...new Set(data.rows.map(r=>r.category))].sort(),"全部分类");setOptions(tag,[...new Set(data.rows.flatMap(r=>r.tags))].sort(),"全部标签");
     diff.replaceChildren(el("summary","变更预览 · 新增 "+data.diff.added+" 行 / 移除 "+data.diff.removed+" 行"),el("p","比较受保护的生成区域；每类最多展示30行，不含区域外人工内容。","muted"));
     for(const [label,lines] of [["新增",data.diff.addedLines],["移除",data.diff.removedLines]]){const group=el("div");group.append(el("strong",label));for(const line of lines)group.append(el("p",line,"muted"));if(!lines.length)group.append(el("p","无","muted"));diff.append(group);}
     draw();apply.disabled=!data.changed||!data.replaceable;for(const b of exports)b.disabled=false;feedback.textContent=data.replaceable?"预览完成，未写入 GitHub。":"远端月份较新，禁止覆盖。";
    }catch(e){if(valid()&&id===requestId){snapshot=null;results.replaceChildren();pages.replaceChildren();feedback.textContent=e.message;}}
    finally{if(valid()&&id===requestId){working=false;refresh.disabled=false;}}
   }
   async function exportSelection(format){
    if(!valid()||!snapshot||working)return;working=true;for(const b of exports)b.disabled=true;apply.disabled=true;refresh.disabled=true;
    try{const q=new URLSearchParams({format,category:category.value,tag:tag.value,confirm:snapshot.confirm});const out=await jobRequest("/api/catalog/export?"+q);if(!valid())return;
     const url=URL.createObjectURL(new Blob([out.body],{type:out.type})),a=el("a");a.href=url;a.download="repovault-catalog."+out.extension;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);feedback.textContent="已生成筛选后的目录文件；请妥善保存。";
    }catch(e){if(valid())feedback.textContent=e.message;}
    finally{if(valid()){working=false;refresh.disabled=false;for(const b of exports)b.disabled=false;apply.disabled=!snapshot?.changed||!snapshot?.replaceable;}}
   }
   async function publishCatalog(){
    if(!valid()||!snapshot?.changed||!snapshot.replaceable||working)return;
    const data=snapshot;working=true;
    try{if(!await askAction("确认更新项目目录","仅替换私有索引仓库 progress/README.md 的受保护生成区域，不修改人工说明、生产数据或备份任务。")||!valid()||snapshot!==data)return;
     apply.disabled=true;refresh.disabled=true;for(const b of exports)b.disabled=true;
     const out=await jobRequest("/api/catalog/refresh",{confirm:data.confirm});if(!valid())return;
     working=false;await previewCatalog();if(valid())feedback.textContent=out.state==="unchanged"?"目录无变更":"已更新并回读核验；可查看 Git 历史。";
    }catch(e){if(valid()){snapshot=null;feedback.textContent=e.message+"；请重新预览。";}}
    finally{if(valid()){working=false;refresh.disabled=false;apply.disabled=!snapshot?.changed||!snapshot?.replaceable;for(const b of exports)b.disabled=!snapshot;}}
   }
   async function loadHistory(n=1){
    const id=++historyId;historyList.replaceChildren(el("p","读取 Git 历史…","muted"));historyPager.replaceChildren();
    try{const data=await jobRequest("/api/catalog/history?page="+n);if(!valid()||id!==historyId)return;historyList.replaceChildren();for(const item of data.entries){const line=el("p");const a=external(item.sha.slice(0,12)+" · "+item.date,item.url);if(a)line.append(a);historyList.append(line);}if(!data.entries.length)historyList.append(el("p","本页无记录","muted"));if(n>1)historyPager.append(btn("上一页",()=>loadHistory(n-1)));if(data.nextPage)historyPager.append(btn("下一页",()=>loadHistory(data.nextPage)));}
    catch(e){if(valid()&&id===historyId)historyList.replaceChildren(el("p",e.message,"muted"),btn("重试历史",()=>loadHistory(n)));}
   }
   const refresh=btn("生成目录预览",previewCatalog,"primary"),apply=btn("确认刷新 GitHub 目录",publishCatalog),exports=["md","json","csv"].map(v=>btn("导出 "+v.toUpperCase(),()=>exportSelection(v)));
   apply.disabled=true;for(const b of exports)b.disabled=true;
   category.onchange=()=>draw();tag.onchange=()=>draw();
   const link=external("打开 GitHub 分类目录 ›","https://github.com/OpenSource-Vault/opensource-index/blob/main/progress/README.md");
   history.append(el("summary","目录更新历史"),btn("读取历史",()=>loadHistory()),historyList,historyPager);
   panel.append(el("p","按用途整理项目、镜像和发行记录。成功任务不代表完整覆盖；导出不含私人备注字段。","muted"),link,summary,refresh,feedback,diff,apply,categoryLabel,tagLabel,el("div",undefined,"library-toolrow"),results,pages,history);
   panel.querySelector(".library-toolrow").append(...exports);
   showSub("项目分类与镜像索引",panel);previewCatalog();
  }
  tools.append(btn("项目索引",openCatalog,"catalog-entry"),btn("个人知识库",()=>openKnowledge(),"catalog-entry"));
  for(const [i,b] of Array.from(tools.children).entries())if(i)b.prepend(iconNode(["","download","library","book"][i]));
  function openKnowledge(resource=""){const panel=knowledgePanel(resource,()=>active()&&!sub.hidden&&sub.contains(panel));showSub("个人知识库",panel);panel.start();}
  toolbar.append(searchForm,tools,modeBar,filterDetails,filterState);
  const catGrid=el("div",undefined,"category-grid"),tagGrid=el("div",undefined,"library-chips");
  const roots=new Map(rootCategories(data.categories).map(x=>[x.name,x.count]));
  const categories=data.categories.map(x=>({...x,count:roots.get(x.name)??x.count})).sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name));
  for(const x of categories.slice(0,4)){const b=btn("",()=>{c.value=x.name;load(true);},"category-tile");b.append(iconNode(iconMap[x.icon]||"folder"),el("strong",categoryName(x)),el("small",x.count+" 个项目","muted"));if(x.name.includes(" / "))b.title=x.name;catGrid.append(b);}
  if(!categories.length)catGrid.append(el("span","暂无分类，可在管理中创建","muted"));
  for(const x of [...data.tags].sort((a,b)=>b.count-a.count).slice(0,8))tagGrid.append(btn(x.name,()=>{t.value=x.name;load(true);},"library-chip lib-"+x.color));
  if(!data.tags.length)tagGrid.append(el("span","暂无标签","muted"));
  const browseGroups=el("details",undefined,"library-organize app-disclosure"),groupBody=el("div",undefined,"library-organize-body");browseGroups.open=Boolean(options.organize);groupBody.append(heading("我的分类"),catGrid,heading("常用标签"),tagGrid);browseGroups.append(el("summary","分类与标签"),groupBody);catalog.append(browseGroups);
  const listActions=el("div",undefined,"list-actions"),toggle=btn("选择",()=>{multi=!multi;toggle.textContent=multi?"取消选择":"选择";selectionBar.hidden=!multi;clearSelection();load();},"text-action"),view=iconBtn("切换列表显示","grid",()=>{layout=layout==="list"?"compact":layout==="compact"?"grid":"list";try{localStorage.setItem("repovault-library-layout",layout);}catch{}load();});
  listActions.append(toggle,view);const listHead=heading("全部资源",listActions);
  const [destLabel,dest]=input("移动到分类（留空保留）","父级 / 子级"),[opLabel,op]=select("标签操作",[["keep","保留"],["add","添加"],["remove","移除"],["replace","替换（空值清除）"]]),[tagsLabel,tagValues]=input("标签（逗号分隔）");
  async function plan(body){
   await run(async()=>{const p=await jobRequest("/api/library",{...body,preview:true});if(!active())return;
    const box=el("div",undefined,"panel library-preview");box.append(el("h3","变更预览 · "+p.count+" 个资源字段记录"),el("p","配置变更："+(p.preferenceCount||0)+" 项","muted"));
    for(const item of p.items)box.append(el("p",item.url.replace("https://github.com/","")+"：分类 "+item.oldCategory+" → "+item.category+"；标签 "+(item.oldTags||"无")+" → "+(item.tags||"无")));
    for(const pref of p.preferences||[])box.append(el("p",pref.operation+" · "+pref.name+" · "+({category:"分类样式",tag:"标签样式",pin:"置顶状态"}[pref.kind]||pref.kind),"muted"));
    if(p.truncated)box.append(el("p","每类最多显示30项；确认将处理全部预览数量。","muted"));
    const apply=btn("确认应用全部变更",()=>run(async()=>{if(!await askAction("确认批量修改","资源字段 "+p.count+" 项，配置 "+(p.preferenceCount||0)+" 项。不删除项目、不触发远程任务。")||!active())return;const result=await jobRequest("/api/library",{...body,confirm:p.sha});if(active())await openLibrary({taxonomy,filters:Object.fromEntries(params()),message:"已修改 "+result.changed+" 项资源字段、"+(result.preferencesChanged||0)+" 项配置"});}),"primary");apply.disabled=!p.count&&!p.preferenceCount;box.append(apply);
    showSub("确认变更",box);
   });
  }
  function batchEdit(){if(!selection.size){feedback("请先选择资源");return;}const form=el("div",undefined,"panel library-controls");form.append(el("p","已选 "+selection.size+" 项，最多100项。","muted"),destLabel,opLabel,tagsLabel,btn("预览批量修改",()=>plan({action:"edit",ids:[...selection],...(dest.value.trim()?{category:dest.value.trim()}:{}),tagOp:op.value,tags:tagValues.value}),"primary"));showSub("批量编辑",form);}
  function selectedAction(){
   if(!selection.size){feedback("请先选择资源");return;}
   const ids=[...selection];
   const form=el("div",undefined,"panel library-controls");
   form.append(el("p","已选择 "+ids.length+" 个项目","muted"),btn("全部置顶",()=>plan({action:"batchPin",ids,pinned:true})),btn("全部取消置顶",()=>plan({action:"batchPin",ids,pinned:false})),el("h3","导出选中资源"));
   for(const format of ["json","csv","md"])form.append(btn("导出 "+format.toUpperCase(),()=>run(async()=>{
    const out=await jobRequest("/api/library",{action:"exportSelected",ids,format});if(!active())return;
    const blob=new Blob([out.body],{type:out.type}),url=URL.createObjectURL(blob),a=el("a");a.href=url;a.download="repovault-selection."+out.extension;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);feedback("已生成选中资源导出文件");
   })));
   showSub("批量操作",form);
  }
  selectionBar.append(status,btn("批量编辑",batchEdit,"primary"),btn("更多操作",selectedAction),btn("清除",()=>{clearSelection();load();}));
  if(Number.isFinite(fromHome)){
   moreTools.append(el("summary","资源工具与分类"),tools,modeBar,catalog);
   browse.append(toolbar,moreTools);
  }else browse.append(toolbar,catalog);
  browse.append(listHead,summary,selectionBar,notice,preview,list,pager);
  libraryRefresh=()=>{if(!active()||busy)return;if(taxonomy&&!trail.length)return openLibrary({taxonomy});if(!sub.hidden){feedback("请先返回上一级，再刷新，避免丢失尚未保存的内容。");return;}if(multi)return load(false);return openLibrary({fromHome,toolsOpen:moreTools.open,filters:Object.fromEntries(params()),offset,scroll:window.scrollY,organize:browseGroups.open,filterOpen:filterDetails.open});};
  if(taxonomy){manage(taxonomy);$("resource-title").textContent="资源工具";const refresh=btn("刷新",()=>openLibrary({taxonomy}));refresh.dataset.taxonomyRefresh="1";refresh.hidden=true;root.append(refresh);if(options.message)feedback(options.message);return;}await load(false);if(active()&&Number.isFinite(options.scroll))window.scrollTo(0,options.scroll);if(active()&&options.message)feedback(options.message);if(active()&&options.detail)detailView(options.detail);
 }catch(e){if(active()){libraryRefresh=()=>active()&&openLibrary(options);const b=el("button","重试");b.onclick=()=>openLibrary(options);root.replaceChildren(el("p",e.message),b);}}
}

`;
