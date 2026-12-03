import {Database,InputError} from "./resources";
import {diagnose} from "./diagnostics";
import {indexConnection,checkIndexContent} from "./index-sync";
import {backupOverview} from "./advanced-backup";
import {indexSnapshot,verifyIndexBackup,previewRestore,checksum} from "./backup";
import {knowledgeExport,knowledgeAction} from "./knowledge";
import {RELEASE_VERSION} from "./version";

type Env={DB?:Database;GITHUB_READ_TOKEN?:string;GITHUB_ACTIONS_TOKEN?:string;GITHUB_INDEX_TOKEN?:string;AUTOMATION_SCHEDULER_ENABLED?:string;MONITOR_SCHEDULER_ENABLED?:string;MONTHLY_CATALOG_ENABLED?:string;AI_ASSIST_ENABLED?:string;AI?:unknown};
type Check={state:"ok"|"attention"|"unknown"|"not_configured";detail:string;counts?:Record<string,number>};
const check=(state:Check["state"],detail:string,counts?:Record<string,number>):Check=>({state,detail,...(counts?{counts}:{})});
const counts=(raw:Record<string,unknown>,keys:string[])=>{
 const result:Record<string,number>={};
 for(const k of keys){const n=raw[k];if(typeof n!=="number"||!Number.isSafeInteger(n)||n<0)throw Error("Invalid aggregate");result[k]=n;}
 return result;
};
async function safe(fn:()=>Promise<Check>):Promise<Check>{
 try{return await fn();}catch(e){return check("unknown",e instanceof InputError?"超过现有校验范围或数据不符合合同；需人工检查":"读取或校验失败，不能确认");}
}
export async function maintenanceReport(env:Env,scope:"status"|"recovery"){
 const start=new Date().toISOString();
 const checks:Record<string,Check>={};
 if(scope==="status"){
  const results=await Promise.all([
   safe(async()=>{if(!env.DB)return check("not_configured","D1 未绑定");const data=await backupOverview(env.DB);return check(data.blocked||data.archiveActive||data.mirrorActive?"attention":"ok","当前本地记录，待确认任务不等于失败；不代表账单或远端状态",counts(data,["used","active","paused","blocked","archiveActive","mirrorActive","failedArchives","recordedArchives","automaticLimit","automaticRemaining"]));}),
   safe(async()=>{const x=await diagnose(env);const states=[x.database.state,x.githubRead.state,x.githubActions.state];return check(states.includes("failed")?"unknown":states.includes("missing")?"not_configured":"ok","D1 / GitHub 组织 / Vault Sync 工作流读取： "+states.join(" / ")+"；不证明触发或写入权限");}),
   safe(async()=>{const x=await indexConnection(env);return check(x.state==="ready"?"ok":x.state==="missing"?"not_configured":"unknown","OpenSource Index 私有身份及 README 读取；不证明写权限");})
  ]);
  [checks.tasks,checks.connections,checks.index]=results;
 }else{
  if(!env.DB){checks.business=checks.knowledge=check("not_configured","D1 未绑定");checks.remote=check("unknown","无业务快照可对照");}
  else {
   const db=env.DB;
   checks.business=await safe(async()=>{
    const x=await indexSnapshot(db),verified=await verifyIndexBackup(x.backup),p=await previewRestore(db,x.backup);
    if(verified.contentSha256!==x.contentSha256||p.sha256!==x.backup.sha256)throw Error("Digest mismatch");
    return check(p.add===0&&p.preferencesAdd===0?"ok":"attention","内存生成、SHA-256/结构校验及缺失项预览；并发变化可导致差异；未写入或完成独立恢复",{rows:x.totalRows,bytes:x.bytes,missingResources:p.add,missingPreferences:p.preferencesAdd});
   });
   checks.knowledge=await safe(async()=>{
    const x=await knowledgeExport(db,new URLSearchParams("format=json"));
    const bundle=JSON.parse(x.body);
    if(bundle.sha256!==await checksum(bundle.payload))throw Error("Digest mismatch");
    const p=await knowledgeAction(db,{action:"importPreview",bundle});
    if(!("add" in p)||!("skip" in p)||!("revisions" in p)||typeof p.add!=="number"||typeof p.skip!=="number"||typeof p.revisions!=="number")throw Error("Invalid preview");
    return check(p.add===0?"ok":"attention","独立知识历史 JSON 校验及导入预览；没有导入或持久化文件",{revisions:bundle.payload.rows.length,existingNotes:p.skip,missingNotes:p.add,bytes:new TextEncoder().encode(x.body).length});
   });
   checks.remote=await safe(async()=>{
    if(!env.GITHUB_INDEX_TOKEN)return check("not_configured","Index 专用读取令牌未配置");
    const x=await checkIndexContent(env);
    return check(x.state==="current"?"ok":"attention",x.state==="current"?"已读取且校验当前业务指纹对应的远端快照":"未找到当前业务指纹快照；历史快照可能仍存在；未上传");
   });
  }
  checks.independent=check("unknown","真实 Git 对象、发行附件逐字节恢复、D1 全量恢复、物理设备及首次月度更新需单独验收");
 }
 const report={format:"repovault-maintenance-report",schemaVersion:1,scope,version:RELEASE_VERSION,startedAt:start,finishedAt:new Date().toISOString(),checks,
 configuration:{automation:env.AUTOMATION_SCHEDULER_ENABLED==="true",monitor:env.MONITOR_SCHEDULER_ENABLED==="true",monthlyCatalog:env.MONTHLY_CATALOG_ENABLED==="true",ai:env.AI_ASSIST_ENABLED==="true"&&Boolean(env.AI)},
 boundaries:["只读检查，不发起备份、写入、恢复或配置变更","业务快照不是 D1 全库备份；队列、授权、会话、私人知识、实际 Git 与附件不由此恢复","各项检查时间不同，不是原子快照；状态只代表本次检查","报告仅含状态及聚合数量，不含业务内容、密钥、仓库明细；仍属私有报告"]};
 return {report,sha256:await checksum(report)};
}
