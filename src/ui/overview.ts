export const OVERVIEW = `
// The API counts direct category assignments. A category filter also includes
// its children, so aggregate once at the root before drawing or drilling down.
function rootCategories(categories){
 const totals=new Map();
 for(const entry of categories){
  const root=entry.name.split(" / ")[0];
  if(entry.count)totals.set(root,(totals.get(root)||0)+entry.count);
 }
 return [...totals].map(([name,count])=>({name,count})).sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name));
}
function libraryBreakdown(data){
 const panel=el("section",undefined,"library-breakdown"),header=el("div",undefined,"breakdown-head");
 const keys=el("div",undefined,"breakdown-switch"),body=el("div",undefined,"breakdown-body");
 panel.setAttribute("aria-label","资源分布");keys.setAttribute("role","group");keys.setAttribute("aria-label","切换统计维度");
 header.append(el("h3","资源分布"),keys);panel.append(header,body);
 const categories=rootCategories(data.categories);
 const modes=resourceModes.map(([key,name])=>({key,name,count:data.modes?.[key]}));
 const hasModes=modes.every(x=>Number.isSafeInteger(x.count)&&x.count>=0)&&modes.reduce((sum,x)=>sum+x.count,0)===data.total;
 function browse(filters){
  if(!authenticated||currentPage!=="home"||!panel.isConnected)return;
  const fromHome=window.scrollY;
  resourceOwner="resources";resourceView="library";showPage("resources",{skipLibrary:true});
  openLibrary({filters,fromHome});
 }
 function draw(dimension,offset=0){
  for(const b of keys.children)b.setAttribute("aria-pressed",String(b.dataset.dimension===dimension));
  body.replaceChildren();body.dataset.dimension=dimension;
  if(!data.total){body.append(el("p","登记资源后，这里会显示保存方式和分类分布。","muted"));return;}
  const byMode=dimension==="mode",rows=byMode?modes:categories;
  const entries=el("div",undefined,"breakdown-rows");
  if(byMode){
   const chart=el("div",undefined,"breakdown-ring"),ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg");
   svg.setAttribute("viewBox","0 0 120 120");svg.setAttribute("aria-hidden","true");
   let start=0;
   for(const [index,item] of rows.entries()){
    if(!item.count)continue;
    const arc=document.createElementNS(ns,"circle"),portion=item.count/data.total*100;
    const gap=portion===100?0:Math.min(.8,portion/6);
    for(const [k,v] of Object.entries({cx:60,cy:60,r:51,pathLength:100,fill:"none",stroke:"currentColor","stroke-width":13,"stroke-dasharray":(portion-gap)+" 100","stroke-dashoffset":-start,transform:"rotate(-90 60 60)"}))arc.setAttribute(k,v);
    arc.dataset.segment=index;svg.append(arc);start+=portion;
   }
   chart.append(svg,el("strong",String(data.total)),el("small","个资源"));body.append(chart);
  }
  for(const [i,item] of rows.slice(offset,offset+4).entries()){
   const entry=el("button",undefined,"breakdown-row"),key=byMode?item.key:item.name;
   entry.type="button";entry.disabled=!item.count;
   entry.setAttribute("aria-label",item.name+"，"+item.count+" 个资源");
   entry.onclick=()=>browse({[dimension]:key});
   const color=el("span",undefined,byMode?"segment-dot":"segment-track");
   if(!byMode){
    const fill=el("span");fill.style.width=100*item.count/data.total+"%";color.append(fill);
   }
   color.dataset.segment=i%4;color.setAttribute("aria-hidden","true");
   const label=el("span",item.name,"segment-name");label.title=item.name;
   entry.append(label,color,el("strong",String(item.count)),iconNode("chevron"));
   entries.append(entry);
  }
  if(rows.length>4){
   const pager=el("div",undefined,"breakdown-pager");
   for(const [title,next] of [["上一组",offset-4],["下一组",offset+4]]){
    const b=el("button",title);b.type="button";b.disabled=next<0||next>=rows.length;
    b.onclick=()=>{draw(dimension,next);body.querySelector("button")?.focus({preventScroll:true});};
    pager.append(b);
   }
   pager.insertBefore(el("small",(offset/4+1)+" / "+Math.ceil(rows.length/4)),pager.lastChild);
   entries.append(pager);
  }
  body.append(entries);
 }
 for(const [key,label] of [["mode","保存方式"],["category","一级分类"]]){
  const b=el("button",label);b.dataset.dimension=key;b.type="button";
  b.disabled=key==="mode"&&!hasModes;b.onclick=()=>draw(key);keys.append(b);
 }
 draw(hasModes?"mode":"category");return panel;
}
function sectionSymbol(name,tone){
 const mark=el("span",undefined,"section-symbol");mark.setAttribute("aria-hidden","true");
 mark.dataset.tone=tone;mark.append(iconNode(name));return mark;
}
for(const [id,name,tone,subtitle] of [
 ["manage-runtime","monitor","blue","调度、额度与队首状态"],
 ["manage-backup-menu","archive","teal","单项、批量与任务控制"],
 ["manage-primary","refresh","indigo","发行附件与镜像同步"],
 ["manage-saved","folder","amber","收藏、派生、镜像和快照"],
 ["manage-tasks","clock","blue","查看工作流和执行结果"],
 ["manage-tools","check","teal","快照、附件与完整性检查"],
 ["manage-resource-tools","tools","indigo","分类、标签、导出与索引"]
]){
 const summary=$(id).closest("details").querySelector("summary");
 const title=el("span",undefined,"section-copy");
 title.append(el("strong",summary.textContent),el("small",subtitle));
 summary.replaceChildren(sectionSymbol(name,tone),title);
}
for(const [id,name,tone] of [
 ["account-open","lock","blue"],["appearance-open","palette","indigo"],["settings-data-shortcut","archive","teal"],
 ["settings-audit-shortcut","list","amber"],["help-open","book","indigo"],["related-open","fork","blue"]
])$(id).prepend(sectionSymbol(name,tone));
`;
