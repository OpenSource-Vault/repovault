export const KNOWLEDGE = `
function knowledgePanel(resource,active){
 const root=el("div",undefined,"panel library-controls knowledge-panel"),session=sessionEpoch;
 let seq=0,busy=false,offset=0,view="list",current=null;
 const valid=()=>authenticated&&session===sessionEpoch&&active();
 const notice=el("p","","muted");notice.setAttribute("role","status");
 const btn=(title,fn,cls="")=>{const x=el("button",title,cls);x.type="button";x.onclick=fn;return x;};
 const input=(label,value="",area=false)=>{const l=el("label",label),x=el(area?"textarea":"input");x.value=value;x.setAttribute("aria-label",label);l.append(x);return [l,x];};
 const select=(label,options,value="")=>{const l=el("label",label),x=el("select");x.setAttribute("aria-label",label);for(const [v,t] of options){const o=el("option",t);o.value=v;x.append(o);}x.value=value;l.append(x);return [l,x];};
 const kinds=[["note","项目笔记"],["guide","安装指南"],["usage","使用记录"],["release","版本记录"],["ai","AI 整理"]];
 const states=[["unread","未阅读"],["reading","阅读中"],["done","已阅读"],["archived","归档"]];
 const download=out=>{const u=URL.createObjectURL(new Blob([out.body],{type:out.type})),a=el("a");a.href=u;a.download=out.filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000);};
 const run=async fn=>{
  if(!valid()||busy)return;
  const page=seq;busy=true;notice.textContent="正在处理…";
  try{await fn();}
  catch(e){if(valid()&&page===seq)notice.textContent=e.message;}
  finally{busy=false;if(valid()&&page===seq&&notice.textContent==="正在处理…")notice.textContent="";}
 };
 const [qLabel,q]=input("搜索笔记"),[kindLabel,kind]=select("笔记类型",[["","全部类型"],...kinds]),[stateLabel,state]=select("阅读状态",[["","全部状态"],...states]),[favLabel,fav]=select("收藏夹",[["","全部"],["1","仅收藏"]]);
 q.type="search";q.maxLength=120;q.placeholder="标题、正文或项目";
 const listBox=el("div",undefined,"note-results"),pager=el("div",undefined,"pager");
 let reading="all",filtersOpen=false;
 const applied=()=>JSON.stringify([q.value,kind.value,state.value,fav.value]);
 let criteria=applied();
 function search(){offset=0;reading="all";criteria=applied();load();}
 q.onkeydown=e=>{if(e.key==="Enter"&&!e.isComposing){e.preventDefault();search();}};
 for(const field of [kind,state,fav])field.onchange=search;
 function showList(){
  view="list";seq++;current=null;
  const tools=el("div",undefined,"note-tools"),filters=el("details",undefined,"note-filters"),fields=el("div",undefined,"note-fields");
  const find=el("div",undefined,"note-find"),transfer=el("div",undefined,"note-tools");
  tools.append(btn("新建笔记",()=>edit(null),"primary"),btn("AI 资料整理",aiPage));
  find.append(qLabel,btn("搜索知识库",search));
  fields.append(kindLabel,stateLabel,favLabel,btn("重置筛选",()=>{q.value=kind.value=state.value=fav.value="";search();}));
  filters.append(el("summary","类型、阅读状态与收藏"),fields);
  filters.open=filtersOpen||!!(kind.value||state.value||fav.value);
  filters.ontoggle=()=>{if(filters.isConnected)filtersOpen=filters.open;};
  transfer.append(btn("导出全部笔记 JSON",()=>run(async()=>{
   const page=seq,out=await jobRequest("/api/knowledge/export?format=json");
   if(valid()&&page===seq){download(out);notice.textContent="已生成私有备份文件，请妥善保存";}
  })),btn("导入知识库备份",importPage));
  root.replaceChildren(el("p",resource?"关联项目："+resource:"私人笔记 · 与项目目录分开备份","muted"),tools,find,filters,notice,listBox,pager,transfer);
  load();
 }
 const tones={unread:"amber",reading:"blue",done:"teal",archived:"indigo"};
 function noteCard(note){
  const row=el("article",undefined,"note-card"),meta=el("div",undefined,"note-meta");
  row.dataset.tone=tones[note.state];
  const status=states.find(x=>x[0]===note.state)?.[1]||note.state;
  meta.append(el("span",status),el("small",(note.favorite?"★ 收藏 · ":"")+(kinds.find(x=>x[0]===note.kind)?.[1]||note.kind)+" · v"+note.revision));
  row.append(meta,el("strong",note.title),el("p",note.body||"暂无正文","knowledge-excerpt"),btn("打开笔记",()=>detail(note.id)));
  return row;
 }
 async function load(){
  if(criteria!==applied()){offset=0;reading="all";criteria=applied();}
  const n=++seq;notice.textContent="正在读取知识库…";listBox.replaceChildren();pager.replaceChildren();
  try{
   const query=new URLSearchParams({q:q.value,kind:kind.value,state:state.value,favorite:fav.value,resource,offset:String(offset)}),data=await jobRequest("/api/knowledge?"+query);
   if(!valid()||view!=="list"||n!==seq)return;
   const rows=data.items,grid=el("div",undefined,"note-grid");
   const buckets=states.map(([key,name])=>[key,name,rows.filter(x=>x.state===key).length,tones[key]]);
   if(!buckets.some(([key,,count])=>key===reading&&count))reading="all";
   const draw=key=>{
    reading=key;
    const shown=rows.filter(x=>key==="all"||x.state===key);
    notice.textContent="第 "+(offset/20+1)+" 页 · 显示 "+shown.length+" / "+rows.length+" 条";
    grid.replaceChildren(...shown.map(noteCard));
   };
   if(rows.length){listBox.append(pageBreakdown("本页阅读状态",buckets,draw,reading),grid);draw(reading);}
   else{notice.textContent="暂无匹配笔记";listBox.append(el("p",offset?"请返回上一页。":"可调整筛选、新建笔记或导入知识库备份。","muted"));}
   if(offset>0)pager.append(btn("上一页",()=>{offset=Math.max(0,offset-20);reading="all";load();}));
   if(data.nextOffset!==null)pager.append(btn("下一页",()=>{offset=data.nextOffset;reading="all";load();}));
  }catch(e){if(valid()&&n===seq){notice.textContent=e.message;listBox.append(btn("重试加载",load));}}
 }
 function edit(note,prefill={}){
  view="edit";const page=++seq,base=note||{id:crypto.randomUUID(),revision:0,resource_url:resource,kind:"note",state:"unread",favorite:0,related:[],title:"",body:"",...prefill};
  const [tl,t]=input("笔记标题",base.title),[bl,body]=input("Markdown 内容",base.body,true),[rl,repo]=input("关联主项目（可空）",base.resource_url),[ll,related]=input("关联项目（每行一个 GitHub 地址）",base.related.join("\\n"),true),[kl,k]=select("类型",kinds,base.kind),[sl,st]=select("状态",states,base.state),[fl,f]=select("收藏状态",[["0","普通"],["1","收藏"]],String(base.favorite));
  t.maxLength=120;body.maxLength=8000;body.rows=10;related.rows=3;
  const save=btn("保存新版本",()=>run(async()=>{
   const data={action:"save",id:base.id,expected:base.revision,title:t.value,body:body.value,resource_url:repo.value.trim().toLowerCase(),related:related.value.split("\\n").map(v=>v.trim().toLowerCase()).filter(Boolean),kind:k.value,state:st.value,favorite:Number(f.value)};
   if(!await askAction("保存笔记","仅写入私人知识库，旧版本保留，不执行备份任务。")||!valid()||page!==seq)return;
   const fields=[t,body,repo,related,k,st,f,save,back];
   for(const field of fields)field.disabled=true;
   try{
    const result=await jobRequest("/api/knowledge",data);
    if(!valid()||page!==seq)return;
    if(result?.note?.id!==data.id||result.note.revision!==data.expected+1)throw Error("保存结果未确认，请先核对版本历史。");
    busy=false;await detail(result.note.id);
   }finally{for(const field of fields)field.disabled=false;}
  }),"primary");
  const back=btn("‹ 返回知识库",async()=>{if(await askAction("放弃修改","返回将放弃尚未保存的修改。")&&valid()&&page===seq)showList();},"back");
  root.replaceChildren(back,el("h3",note?"编辑笔记 · 新建版本":"新建笔记"),notice,tl,kl,sl,fl,rl,ll,bl,save);
  notice.textContent="";
 }
 async function detail(id){
  const n=++seq;view="detail";root.replaceChildren(btn("‹ 返回知识库",showList,"back"),notice);notice.textContent="读取笔记…";
  try{const data=await jobRequest("/api/knowledge/detail?id="+encodeURIComponent(id));if(!valid()||n!==seq)return;current=data.note;const note=current;notice.textContent="";
   const body=el("pre",note.body,"knowledge-body"),history=el("details",undefined,"app-disclosure");history.append(el("summary","版本历史 · "+data.history.length+" 个版本"));
   for(const rev of data.history){const item=el("details");item.append(el("summary","v"+rev.revision+" · "+rev.updated_at),el("p",rev.title),el("pre",rev.body,"knowledge-body"));if(rev.revision!==note.revision)item.append(btn("以此历史版本新建编辑稿",()=>edit({...rev,id:note.id,revision:note.revision})));history.append(item);}
   root.append(el("h3",note.title),el("p","v"+note.revision+" · "+note.updated_at,"muted"),el("p",note.resource_url||"未关联项目","muted"),body,btn("编辑笔记",()=>edit(note),"primary"),btn("导出 Markdown（Obsidian）",()=>run(async()=>{const out=await jobRequest("/api/knowledge/export?format=md&id="+id);if(valid()&&seq===n){download(out);notice.textContent="Markdown 已生成";}})),btn("导出全部历史 JSON",()=>run(async()=>{const out=await jobRequest("/api/knowledge/export?format=json&id="+id);if(valid()&&seq===n){download(out);notice.textContent="历史备份已生成";}})),history);
   for(const url of note.related){const a=el("a",url);a.href=url;a.target="_blank";a.rel="noopener noreferrer";root.append(a);}
  }catch(e){if(valid()&&seq===n)notice.textContent=e.message;}
 }
 function importPage(){
  view="import";
  const page=++seq,live=()=>valid()&&view==="import"&&page===seq;
  let generation=0,plan=null;
  const [label,raw]=input("粘贴知识库 JSON 备份","",true),file=el("input");
  const picker=el("label",undefined,"note-picker"),fileName=el("span","未选择文件","muted");
  picker.append(file,el("strong","选择 JSON 备份"),fileName);
  file.type="file";file.accept=".json,application/json";file.setAttribute("aria-label","选择 JSON 备份");raw.rows=4;
  const summary=el("div",undefined,"note-plan"),back=btn("‹ 返回知识库",showList,"back");
  const preview=btn("预览导入",inspect),apply=btn("确认导入缺失笔记",restore,"primary");
  function reset(message=""){
   generation++;plan=null;summary.replaceChildren();apply.disabled=true;preview.disabled=!raw.value.trim();notice.textContent=message;
  }
  raw.oninput=()=>{file.value="";fileName.textContent="未选择文件";reset();};
  file.onchange=async()=>{
   raw.value="";reset();
   const f=file.files?.[0],token=generation;
   fileName.textContent=f?.name||"未选择文件";
   if(!f)return;
   if(f.size>1048576){notice.textContent="文件超过 1 MiB，请按单笔记分批导入。";return;}
   notice.textContent="正在读取文件…";
   try{
    const value=new TextDecoder("utf-8",{fatal:true}).decode(await f.arrayBuffer());
    if(!live()||token!==generation)return;
    raw.value=value;reset(value.trim()?"已读取文件，请先预览。":"文件为空，请重新选择。");
   }catch{if(live()&&token===generation)reset("文件读取失败，请选择 UTF-8 JSON。");}
  };
  async function inspect(){
   if(!live()||preview.disabled)return;
   reset("正在核对备份和现有笔记…");preview.disabled=true;
   const token=generation,text=raw.value,stillCurrent=()=>live()&&token===generation&&text===raw.value;
   try{
    const enc=new TextEncoder();
    if(enc.encode(text).length>1048576)throw Error("内容超过 1 MiB，请按单笔记分批导入。");
    let bundle;try{bundle=JSON.parse(text);}catch{throw Error("请输入有效 JSON");}
    const payload=bundle?.payload,rows=payload?.rows;
    if(payload?.format!=="repovault-knowledge"||payload.schemaVersion!==1||!Array.isArray(rows)||rows.length>3000||!/^[a-f0-9]{64}$/.test(bundle.sha256))throw Error("请选择知识库 JSON 备份，业务快照请到设置中恢复。");
    const hash=await crypto.subtle.digest("SHA-256",enc.encode(JSON.stringify(payload)));
    const sha=Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,"0")).join("");
    if(sha!==bundle.sha256)throw Error("文件 SHA-256 不匹配，请核对备份。");
    if(!stillCurrent())return;
    const p=await jobRequest("/api/knowledge",{action:"importPreview",bundle});
    if(!stillCurrent())return;
    const count=new Set(rows.map(r=>r.id)).size;
    if(p?.sha256!==sha||typeof p.confirm!=="string"||!/^[a-f0-9]{64}$/.test(p.confirm)||
      ![p.add,p.skip,p.revisions].every(n=>Number.isSafeInteger(n)&&n>=0)||p.add+p.skip!==count||count>100||
      p.revisions<p.add||p.revisions>30*p.add||rows.length-p.revisions<p.skip||rows.length-p.revisions>30*p.skip)
     throw Error("预览范围与备份不符，请重新预览。");
    plan={bundle,p,text};apply.disabled=!p.add;
    const digest=el("details");digest.append(el("summary","查看 SHA-256"),el("pre",sha,"help-code"));
    summary.append(planBar("私人笔记",p.add,p.skip),el("p","待写入 "+p.revisions+" 个版本 · 已有笔记保留全部现有版本","muted"),digest);
    notice.textContent=p.add?"核验通过 · 请确认导入范围":"没有缺失笔记，无需导入。";
   }catch(e){if(stillCurrent())reset(e.message);}
   finally{if(stillCurrent())preview.disabled=false;}
  }
  async function restore(){
   const selected=plan;
   if(!live()||!selected||apply.disabled)return;
   const {p,bundle,text}=selected;
   if(!await askAction("确认导入","新增 "+p.add+" 条笔记、"+p.revisions+" 个版本，跳过 "+p.skip+" 条已有笔记。不会执行备份任务。"))return;
   if(!live()||selected!==plan||text!==raw.value)return;
   reset("正在导入，请等待结果…");back.disabled=file.disabled=raw.disabled=preview.disabled=true;
   try{
    const out=await jobRequest("/api/knowledge",{action:"importConfirm",bundle,confirm:p.confirm});
    if(!live())return;
    if(out?.sha256!==bundle.sha256||out.inserted!==p.add||out.skipped!==p.skip||out.revisions!==p.revisions)throw Error("导入回执与预览不符。");
    raw.value=file.value="";fileName.textContent="未选择文件";notice.textContent="已导入 "+out.inserted+" 条笔记、"+out.revisions+" 个版本，跳过 "+out.skipped+" 条。";
   }catch(e){if(live())notice.textContent=e.message+" 请重新预览，核对实际缺失范围。";}
   finally{if(live()){back.disabled=file.disabled=raw.disabled=false;preview.disabled=!raw.value.trim();}}
  }
  root.replaceChildren(back,el("h3","导入私人知识库"),el("p","选择文件或粘贴 JSON，最多 1 MiB。只补入缺失笔记，不触发镜像或归档任务。","muted"),picker,label,preview,notice,summary,apply);
  reset();
 }
 function aiPage(){
  view="ai";seq++;let evidence=null,draft=null;const [uLabel,u]=input("公开 GitHub 仓库",resource),[vLabel,v]=input("对比仓库（可选）"),[rawLabel,raw]=input("粘贴 AI 返回的 JSON","",true);raw.rows=7;raw.maxLength=16000;
  const sourceBox=el("div"),draftBox=el("div"),prompt=el("textarea");prompt.readOnly=true;prompt.rows=8;prompt.setAttribute("aria-label","公开资料 AI 提示词");prompt.hidden=true;
  const urls=()=>[u.value.trim().toLowerCase(),v.value.trim().toLowerCase()].filter(Boolean);
  const generate=btn("在线 AI 生成（需已启用）",()=>run(async()=>{if(!evidence||!evidence.enabled)return;if(!await askAction("确认在线 AI","仅发送所选公开仓库资料，消耗一次当日额度；不发送私人笔记或密钥。")||!valid()||view!=="ai")return;const captured=JSON.stringify(urls());const out=await jobRequest("/api/ai-assist",{action:"generate",urls:urls(),confirm:evidence.confirm});if(valid()&&view==="ai"&&evidence&&captured===JSON.stringify(urls())){evidence.sources=out.sources;renderEvidence();raw.value=JSON.stringify(out.draft,null,2);renderDraft(out.draft);notice.textContent=out.notice;}}));generate.disabled=true;
  function invalidate(){evidence=null;draft=null;sourceBox.replaceChildren();draftBox.replaceChildren();prompt.hidden=true;prompt.value="";generate.disabled=true;}
  u.oninput=invalidate;v.oninput=invalidate;raw.oninput=()=>{draft=null;draftBox.replaceChildren();};
  function renderEvidence(){sourceBox.replaceChildren();for(const s of evidence.sources){const card=el("article",undefined,"repo");card.append(el("strong",s.url),...s.warnings.map(w=>el("p",w,"muted")));for(const x of s.items){const d=el("details");d.append(el("summary",x.type),el("pre",x.text,"knowledge-body"));const link=el("a","公开来源");link.href=x.source;link.target="_blank";link.rel="noopener noreferrer";d.append(link);card.append(d);}sourceBox.append(card);}}
  function renderDraft(d){
   draft=d;draftBox.replaceChildren(el("h3","待核对 AI 草稿"),el("p","格式通过不代表内容真实。未自动写入项目。","muted"));
   for(const [label,value] of [["摘要",d.summary],["分类",d.category],["标签",d.tags.join(" / ")],["版本变化",d.changes],["项目对比",d.comparison],["待核实",d.uncertainties]])draftBox.append(el("strong",label),el("p",value,"knowledge-body"));
   draftBox.append(btn("作为新笔记编辑",()=>{if(!draft||!evidence)return;const sources=evidence.sources.flatMap(x=>x.items.map(y=>y.source));edit(null,{title:"AI 整理 · "+urls()[0].split("/").pop(),resource_url:urls()[0],related:urls().slice(1),kind:"ai",body:["## 摘要",d.summary,"## 版本变化",d.changes,"## 对比",d.comparison,"## 待核实",d.uncertainties,"## 来源（人工核对）",...sources.map(v=>"- "+v)].join("\\n\\n")});},"primary"));
   draftBox.append(btn("预览分类与标签建议",()=>run(async()=>{if(!draft||!evidence)return;const args={url:urls()[0],category:d.category,tags:d.tags},p=await jobRequest("/api/ai-assist/apply",{...args,action:"preview"});if(!valid()||view!=="ai")return;if(!await askAction("确认修改分类与标签","当前："+p.previous.category+" / "+p.previous.tags+"\\n建议："+p.next.category+" / "+p.next.tags+"\\n只修改登记分类标签，不改备注、模式、状态或备份权限。")||!valid()||view!=="ai")return;await jobRequest("/api/ai-assist/apply",{...args,action:"apply",confirm:p.confirm});if(valid())notice.textContent="分类与标签已确认更新";})));
  }
  root.replaceChildren(btn("‹ 返回知识库",showList,"back"),el("p","仅公开 GitHub 资料；在线 AI 默认关闭。可复制提示词到自己选用的 AI，再粘贴 JSON 草稿。","muted"),notice,uLabel,vLabel,btn("读取公开资料",()=>run(async()=>{invalidate();const captured=JSON.stringify(urls());const data=await jobRequest("/api/ai-assist",{action:"evidence",urls:urls()});if(valid()&&view==="ai"&&captured===JSON.stringify(urls())){evidence=data;renderEvidence();prompt.hidden=false;prompt.value=data.system+"\\n\\n"+data.prompt;generate.disabled=!data.enabled;notice.textContent=data.enabled?"已读取公开资料":"公开资料已读取；在线 AI 未启用";}}),"primary"),sourceBox,prompt,btn("复制提示词",()=>run(async()=>{if(!evidence)throw Error("先读取公开资料");await navigator.clipboard.writeText(prompt.value);if(valid())notice.textContent="已复制公开资料提示词";})),generate,rawLabel,btn("验证 JSON 草稿",()=>run(async()=>{if(!evidence)throw Error("请先读取并核对公开资料");const captured=raw.value;const out=await jobRequest("/api/ai-assist",{action:"validate",raw:captured});if(valid()&&view==="ai"&&evidence&&captured===raw.value){renderDraft(out.draft);notice.textContent=out.notice;}})),draftBox);notice.textContent="";
 }
 root.start=showList;root.startNote=detail;return root;
}
`;
