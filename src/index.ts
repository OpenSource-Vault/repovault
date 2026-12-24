import {maintenanceReport} from "./maintenance";
import {backupOverview,recoveryPlan,recoverySubmit,recoveryEvidence} from "./advanced-backup";
import {knowledgeList,knowledgeDetail,knowledgeAction,knowledgeExport} from "./knowledge";
import {aiAction,aiCapabilities,applySuggestions} from "./ai-assist";
import { RELEASE_VERSION } from "./version";
import {personalList,personalAction} from "./discovery-personal";
import {discoverPublic,DiscoveryError} from "./discovery";
import {inspectRepository} from "./repository-kind";
import {automationHistory,automationList,automationAction,scheduledAutomation} from "./automation";
import {libraryState,libraryMutation,searchLibrary} from "./library";
import { syncStatus, checkSync, trackedSync, releaseWatchProjects, checkRelease, acknowledgeRelease } from "./sync-status";
import { inventoryPage, inventoryProjects, referenceCoverage } from "./inventory";
import { indexConnection, indexHistory, indexDetail, indexCompare, indexRestore, saveInventory, monthlyCatalog, catalogPreview, catalogDownload, catalogHistory, catalogApply } from "./index-sync";
import { exportBackup, indexSnapshot, previewRestore, restoreBackup, auditEvent, auditRoute, listAudit } from "./backup";
import { listOrganizationRepositories, GitHubReadError } from "./github";
import { bulkRegister, cachedMetadata, fetchMetadata, searchResources, operationStatus, operate } from "./management";
import { authorized, configuredKey, createSession, readSession, revokeSession, revokeAllSessions, clearCookie, sameOrigin } from "./auth";
import { HTML, CSS, JS } from "./ui";
import { MANIFEST, ICON, ICON_PNG, SW } from "./pwa";
import { Database, InputError, listResources, register, readInput, updateResource, exportResources } from "./resources";

import { listJobs, submitJob, refreshJob, JobLookupError } from "./jobs";
import { diagnose } from "./diagnostics";
import { inspectTarget, prepareTarget, TargetError } from "./targets";
import { monitorStatus, configureMonitor, checkNow, scheduledMonitor } from "./monitor";
import { listArchives, submitArchive, refreshArchive, releaseCatalog, archiveProjects } from "./archives";

// Preview builds stay closed even if the dashboard supplies additional bindings.
declare const REPOVAULT_PREVIEW_BUILD: boolean;
const previewBuild=typeof REPOVAULT_PREVIEW_BUILD!=="undefined"&&REPOVAULT_PREVIEW_BUILD;
interface Env { REPOVAULT_PREVIEW?:string; AI_ASSIST_ENABLED?:string; AI?:{run(model:string,input:unknown):Promise<unknown>}; REPOVAULT_ACCESS_KEY?: string; GITHUB_READ_TOKEN?: string; DB?: Database; GITHUB_ACTIONS_TOKEN?: string; GITHUB_MIRROR_ADMIN_TOKEN?: string; MONITOR_SCHEDULER_ENABLED?: string; GITHUB_STAR_TOKEN?: string; GITHUB_INDEX_TOKEN?: string; AUTOMATION_SCHEDULER_ENABLED?: string; BARK_DEVICE_KEY?: string; MONTHLY_CATALOG_ENABLED?: string }

const headers = {
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "X-Frame-Options": "DENY",
  "Content-Security-Policy": "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; manifest-src 'self'; img-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
};
function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers });
}

// Keep at most one sanitized failure per scheduler per UTC day. A logging
// failure must never suppress another authorized scheduler or a failed run.
async function schedulerFailure(env:Env,kind:"catalog"|"automation"|"monitor"){
  const detail={catalog:"月度目录更新未确认，请核对 Index 历史与人工说明",automation:"自动化调度中断，请查看任务控制和请求锁",monitor:"监控调度中断，请核对监控配置"}[kind];
  console.warn(detail);
  if(!env.DB)return;
  try{
    const event="scheduler_"+kind;
    await env.DB.prepare("INSERT INTO audit_events(kind,detail) SELECT ?,? WHERE NOT EXISTS(SELECT 1 FROM audit_events WHERE kind=? AND created_at>=date('now'))").bind(event,detail,event).run();
  }catch{console.warn("Scheduler audit unavailable");}
}

const worker = {
  async scheduled(_event:unknown,env:Env):Promise<void>{
    try{const result=await monthlyCatalog(env);if(result.state!=="disabled-or-not-due"&&result.state!=="current")console.log("Monthly catalog",result.state);}
    catch{await schedulerFailure(env,"catalog");}
    const automation=env.AUTOMATION_SCHEDULER_ENABLED==="true";
    try{
      if(automation)await scheduledAutomation(env);
      else if(env.MONITOR_SCHEDULER_ENABLED==="true")await scheduledMonitor(env);
    }catch{
      await schedulerFailure(env,automation?"automation":"monitor");
      throw Error("Scheduled operation needs review");
    }
  },
  async fetch(request: Request, env: Env): Promise<Response> {
    const path = new URL(request.url).pathname;
    if(path.startsWith("/api/")&&request.method!=="GET"){
      const origin=request.headers.get("Origin");
      if((origin!==null&&!sameOrigin(request))||(!request.headers.has("Authorization")&&!sameOrigin(request)))return json({error:"Forbidden origin"},403);
    }
    if(["/api/backup-overview","/api/recovery-plan","/api/recovery-submit","/api/recovery-evidence"].includes(path)){
      const write=path==="/api/recovery-submit"||path==="/api/recovery-plan";
      if(request.method!==(write?"POST":"GET"))return json({error:"Method not allowed"},405);
      if(!(await authorized(request,env.REPOVAULT_ACCESS_KEY,env.DB)))return json({error:"Unauthorized"},401);
      if(!env.DB)return json({error:"Database not configured"},503);
      const q=new URL(request.url).searchParams;
      try{
        if(path==="/api/backup-overview")return json(await backupOverview(env.DB));
        if(path==="/api/recovery-evidence")return json(await recoveryEvidence(env,Number(q.get("id")),q.get("kind")||"",Number(q.get("run")),q.get("tag")||""));
        const input=await readInput(request,4096);
        return path==="/api/recovery-plan"?json(await recoveryPlan(env,input)):json(await recoverySubmit(env,input),202);
      }catch(e){return e instanceof InputError?json({error:e.message},400):json({error:"恢复请求未确认，请核对实际记录，不要重复提交"},502);}
    }
    if(["/api/knowledge","/api/knowledge/detail","/api/knowledge/export","/api/ai-assist","/api/ai-assist/apply"].includes(path)){
      const methods=path==="/api/knowledge"||path==="/api/ai-assist"?["GET","POST"]:path==="/api/ai-assist/apply"?["POST"]:["GET"];
      if(!methods.includes(request.method))return json({error:"Method not allowed"},405);
      if(!(await authorized(request,env.REPOVAULT_ACCESS_KEY,env.DB)))return json({error:"Unauthorized"},401);
      if(!env.DB)return json({error:"Database not configured"},503);
      const q=new URL(request.url).searchParams;
      try{
        if(path==="/api/knowledge")return json(request.method==="GET"?await knowledgeList(env.DB,q):await knowledgeAction(env.DB,await readInput(request,1200000)));
        if(path==="/api/knowledge/detail")return json(await knowledgeDetail(env.DB,q.get("id")));
        if(path==="/api/knowledge/export")return json(await knowledgeExport(env.DB,q));
        if(path==="/api/ai-assist/apply")return json(await applySuggestions(env.DB,await readInput(request,4096)));
        return json(request.method==="GET"?aiCapabilities(env):await aiAction(env,await readInput(request,64000)));
      }catch(e){return e instanceof InputError?json({error:e.message},400):json({error:"知识库或 AI 请求未确认，请重新核对，不要重复提交"},502);}
    }
    if(path==="/api/discovery/personal"){
      if(!["GET","POST"].includes(request.method))return json({error:"Method not allowed"},405);
      if(!(await authorized(request,env.REPOVAULT_ACCESS_KEY,env.DB)))return json({error:"Unauthorized"},401);
      if(!env.DB)return json({error:"Database not configured"},503);
      try{return json(request.method==="GET"?await personalList(env.DB):await personalAction(env.DB,await readInput(request,4096),env.GITHUB_READ_TOKEN));}
      catch(e){return e instanceof InputError?json({error:e.message},400):e instanceof DiscoveryError?json({error:e.message,retryAt:e.retryAt},e.status):json({error:"个人发现记录未确认，请刷新"},502);}
    }
    if(path==="/api/discovery"){
      if(request.method!=="GET")return json({error:"Method not allowed"},405);
      if(!(await authorized(request,env.REPOVAULT_ACCESS_KEY,env.DB)))return json({error:"Unauthorized"},401);
      if(!env.DB)return json({error:"Database not configured"},503);
      try{return json(await discoverPublic(env.DB,new URL(request.url).searchParams,env.GITHUB_READ_TOKEN));}
      catch(e){return e instanceof InputError?json({error:e.message},400):e instanceof DiscoveryError?json({error:e.message,retryAt:e.retryAt},e.status):json({error:"在线搜索未确认，请稍后重试"},502);}
    }
    if(path==="/api/automation"){
      if(!["GET","POST"].includes(request.method))return json({error:"Method not allowed"},405);
      if(!(await authorized(request,env.REPOVAULT_ACCESS_KEY,env.DB)))return json({error:"Unauthorized"},401);
      if(!env.DB)return json({error:"Database not configured"},503);
      const query=new URL(request.url).searchParams;
      try{
        if(request.method==="GET"&&query.has("history"))return json(await automationHistory(env,query.get("history")!,Number(query.get("before"))));
        return json(request.method==="GET"?await automationList(env,Number(query.get("offset")),query.get("filter")??"all",query.get("q")??""):await automationAction(env,await readInput(request,16384)));}
      catch(e){return e instanceof InputError?json({error:e.message},400):json({error:"自动化请求未确认，请检查队列与实际任务，不要重复提交"},502);}
    }
    if(["/api/sync-status","/api/sync-check","/api/release-watch","/api/release-check","/api/release-ack"].includes(path)){
      const read=path==="/api/sync-status"||path==="/api/release-watch";
      if(request.method!==(read?"GET":"POST"))return json({error:"Method not allowed"},405);
      if(!(await authorized(request,env.REPOVAULT_ACCESS_KEY,env.DB)))return json({error:"Unauthorized"},401);
      if(!env.DB)return json({error:"Database not configured"},503);
      const q=new URL(request.url).searchParams;
      try{
        if(path==="/api/sync-status")return json(await syncStatus(env.DB));
        if(path==="/api/sync-check")return json(await checkSync(env));
        if(path==="/api/release-watch")return json(await releaseWatchProjects(env.DB,Number(q.get("offset")||0)));
        if(path==="/api/release-check")return json(await checkRelease(env,Number(q.get("id"))));
        return json(await acknowledgeRelease(env.DB,Number(q.get("id")),await readInput(request,4096)));
      }catch(e){return e instanceof InputError?json({error:e.message},400):json({error:"同步状态读取或检查异常，请稍后核对"},502);}
    }
    if(["/api/inventory-projects","/api/inventory","/api/inventory-save","/api/reference-coverage"].includes(path)){
      const write=path==="/api/inventory-save";
      if(request.method!==(write?"POST":"GET"))return json({error:"Method not allowed"},405);
      if(!(await authorized(request,env.REPOVAULT_ACCESS_KEY,env.DB)))return json({error:"Unauthorized"},401);
      if(!env.DB)return json({error:"Database not configured"},503);
      const q=new URL(request.url).searchParams;
      try{
        if(path==="/api/reference-coverage")return json(await referenceCoverage(env,Number(q.get("id"))));
        if(path==="/api/inventory-projects")return json(await inventoryProjects(env.DB,Number(q.get("offset")||0)));
        if(path==="/api/inventory")return json(await inventoryPage(env,Number(q.get("id")),Number(q.get("page")||1),q.get("presentation")==="1"));
        return json(await saveInventory(env,await readInput(request,4096)));
      }catch(e){return e instanceof InputError?json({error:e.message},400):json({error:"备份清单核验失败，不能认定文件缺失"},502);}
    }
    if(["/api/catalog","/api/catalog/export","/api/catalog/history","/api/catalog/refresh"].includes(path)){
      const write=path==="/api/catalog/refresh";
      if(request.method!==(write?"POST":"GET"))return json({error:"Method not allowed"},405);
      if(!(await authorized(request,env.REPOVAULT_ACCESS_KEY,env.DB)))return json({error:"Unauthorized"},401);
      if(!env.DB)return json({error:"Database not configured"},503);
      const q=new URL(request.url).searchParams;
      try{
        if(path==="/api/catalog")return json(await catalogPreview(env));
        if(path==="/api/catalog/export")return json(await catalogDownload(env,q));
        if(path==="/api/catalog/history")return json(await catalogHistory(env,Number(q.get("page")||1)));
        return json(await catalogApply(env,await readInput(request,4096)));
      }catch(e){return e instanceof InputError?json({error:e.message},400):json({error:"目录请求未确认，请核对连接和历史后重试"},502);}
    }
    if(["/api/index-history","/api/index-detail","/api/index-compare","/api/index-restore"].includes(path)){
      const write=path==="/api/index-restore";
      if(request.method!==(write?"POST":"GET"))return json({error:"Method not allowed"},405);
      if(!(await authorized(request,env.REPOVAULT_ACCESS_KEY,env.DB)))return json({error:"Unauthorized"},401);
      if(!env.DB)return json({error:"Database not configured"},503);
      const q=new URL(request.url).searchParams;
      try{
        if(path==="/api/index-history")return json(await indexHistory(env,Number(q.get("page")||1)));
        if(path==="/api/index-detail")return json(await indexDetail(env,q.get("digest")));
        if(path==="/api/index-compare")return json(await indexCompare(env,q.get("base"),q.get("other")));
        const result=await indexRestore(env,await readInput(request,4096));
        if(result.inserted>0)try{await auditEvent(env.DB,"backup_restore",0,"独立索引恢复缺失资源");}catch{}
        return json(result);
      }catch(e){return e instanceof InputError?json({error:e.message},400):json({error:"独立快照历史请求异常，请检查连接"},502);}
    }
    if(path==="/api/index-sync"||path==="/api/index-connection"){
      const read=path==="/api/index-connection";
      if(request.method!==(read?"GET":"POST"))return json({error:"Method not allowed"},405);
      if(!(await authorized(request,env.REPOVAULT_ACCESS_KEY,env.DB)))return json({error:"Unauthorized"},401);
      if(!env.DB)return json({error:"Database not configured"},503);
      try{return json(read?await indexConnection(env):await trackedSync(env,await readInput(request,4096)));}
      catch(e){return e instanceof InputError?json({error:e.message},400):json({error:"独立索引请求异常，未确认远端结果，请重新核对"},502);}
    }
    if(path==="/api/index-snapshot"||path==="/api/backup"||path==="/api/backup/preview"||path==="/api/backup/restore"||path==="/api/audit"){
      const read=path==="/api/index-snapshot"||path==="/api/backup"||path==="/api/audit";
      if(request.method!==(read?"GET":"POST"))return json({error:"Method not allowed"},405);
      if(!(await authorized(request,env.REPOVAULT_ACCESS_KEY,env.DB)))return json({error:"Unauthorized"},401);
      if(!env.DB)return json({error:"Database not configured"},503);
      try{
        if(path==="/api/audit")return json(await listAudit(env.DB,Number(new URL(request.url).searchParams.get("before")||0)));
        if(path==="/api/index-snapshot")return json(await indexSnapshot(env.DB));
        if(path==="/api/backup"){
          const backup=await exportBackup(env.DB);
          return new Response(JSON.stringify(backup),{headers:{...headers,"Content-Type":"application/json; charset=utf-8","Content-Disposition":'attachment; filename="repovault-backup-'+backup.payload.createdAt.slice(0,10)+'.json"'}});
        }
        const input=await readInput(request,1048576+4096);
        return json(path.endsWith("/preview")?await previewRestore(env.DB,input):await restoreBackup(env.DB,input));
      }catch(e){return e instanceof InputError?json({error:e.message},400):json({error:"备份或恢复请求异常，请检查文件与数据库"},502);}
    }
    if(path==="/api/session/revoke-all"){
      if(request.method!=="POST")return json({error:"Method not allowed"},405);
      if(!env.DB||!configuredKey(env.REPOVAULT_ACCESS_KEY))return json({error:"Service not configured"},503);
      if(!sameOrigin(request))return json({error:"Forbidden origin"},403);
      try{
        if(!await revokeAllSessions(request,env.DB,env.REPOVAULT_ACCESS_KEY,await readInput(request,8192)))return json({error:"会话或访问密钥无效"},401);
        return Response.json({authenticated:false,revoked:true},{headers:{...headers,"Set-Cookie":clearCookie()}});
      }catch(e){return e instanceof InputError?json({error:e.message},400):json({error:"会话撤销未确认，请重新检查登录状态"},503);}
    }
    if(path==="/api/session"){
      if(!["GET","POST","DELETE"].includes(request.method))return json({error:"Method not allowed"},405);
      if(!env.DB||!configuredKey(env.REPOVAULT_ACCESS_KEY))return json({error:"Service not configured"},503);
      try{
        if(request.method==="GET"){
          const session=await readSession(request,env.DB,env.REPOVAULT_ACCESS_KEY);
          return session?json({authenticated:true,...session}):json({authenticated:false},401);
        }
        if(!sameOrigin(request))return json({error:"Forbidden origin"},403);
        if(request.method==="DELETE"){
          await revokeSession(request,env.DB,env.REPOVAULT_ACCESS_KEY);
          return Response.json({authenticated:false},{headers:{...headers,"Set-Cookie":clearCookie()}});
        }
        const result=await createSession(request,env.DB,env.REPOVAULT_ACCESS_KEY,await readInput(request));
        if(!result)return json({error:"访问密钥错误"},401);
        return Response.json({authenticated:true,...result.session},{headers:{...headers,"Set-Cookie":result.cookie}});
      }catch(e){return e instanceof InputError?json({error:e.message},400):json({error:"会话服务异常，请重试"},503);}
    }
    if (path === "/api/maintenance") {
      if(request.method!=="GET")return json({error:"Method not allowed"},405);
      if(!(await authorized(request,env.REPOVAULT_ACCESS_KEY,env.DB)))return json({error:"Unauthorized"},401);
      const q=new URL(request.url).searchParams,scope=q.get("scope");
      let extra=false;q.forEach((_value,key)=>{if(key!=="scope")extra=true;});
      if((scope!=="status"&&scope!=="recovery")||q.getAll("scope").length!==1||extra)return json({error:"请选择有效的只读检查范围"},400);
      try{return json(await maintenanceReport(env,scope));}
      catch{return json({error:"维护报告未生成，请手动重试"},503);}
    }
    if (path === "/api/diagnostics") {
      if (request.method !== "GET") return json({error:"Method not allowed"},405);
      if (!configuredKey(env.REPOVAULT_ACCESS_KEY)) return json({error:"Service not configured"},503);
      if (!(await authorized(request,env.REPOVAULT_ACCESS_KEY,env.DB))) return json({error:"Unauthorized"},401);
      return json(await diagnose(env));
    }
    if (path === "/api/configuration") {
      if (request.method !== "GET") return json({error:"Method not allowed"},405);
      if (!configuredKey(env.REPOVAULT_ACCESS_KEY)) return json({error:"Service not configured"},503);
      if (!(await authorized(request,env.REPOVAULT_ACCESS_KEY,env.DB))) return json({error:"Unauthorized"},401);
      return json({database:Boolean(env.DB),githubRead:Boolean(env.GITHUB_READ_TOKEN),githubActions:Boolean(env.GITHUB_ACTIONS_TOKEN)});
    }
    if(path==="/api/archive-projects"){
      if(request.method!=="GET")return json({error:"Method not allowed"},405);
      if(!(await authorized(request,env.REPOVAULT_ACCESS_KEY,env.DB)))return json({error:"Unauthorized"},401);
      if(!env.DB)return json({error:"Database not configured"},503);
      try{return json(await archiveProjects(env.DB,Number(new URL(request.url).searchParams.get("offset")||0)));}
      catch(e){return e instanceof InputError?json({error:e.message},400):json({error:"项目列表读取失败"},502);}
    }
    const catalogId=/^\/api\/archive-catalog\/([1-9][0-9]*)$/.exec(path);
    if(catalogId){
      if(request.method!=="GET")return json({error:"Method not allowed"},405);
      if(!(await authorized(request,env.REPOVAULT_ACCESS_KEY,env.DB)))return json({error:"Unauthorized"},401);
      if(!env.DB)return json({error:"Database not configured"},503);
      const q=new URL(request.url).searchParams;
      try{return json(await releaseCatalog(env,Number(catalogId[1]),Number(q.get("release")||0),Number(q.get("page")||1),q.get("latest")==="1"));}
      catch(e){return e instanceof InputError?json({error:e.message},400):json({error:"上游发行列表查询失败"},502);}
    }
    const archiveId=/^\/api\/archives\/([0-9a-f-]{36})\/refresh$/.exec(path);
    if(path==="/api/archives"||archiveId){
      if(archiveId?request.method!=="POST":!["GET","POST"].includes(request.method))return json({error:"Method not allowed"},405);
      if(!(await authorized(request,env.REPOVAULT_ACCESS_KEY,env.DB)))return json({error:"Unauthorized"},401);
      if(!env.DB)return json({error:"Database not configured"},503);
      try{
        if(request.method==="GET")return json({jobs:await listArchives(env.DB)});
        if(request.headers.get("Origin")&&request.headers.get("Origin")!==new URL(request.url).origin)return json({error:"Forbidden origin"},403);
        if(archiveId)return json(await refreshArchive(env,archiveId[1]));
        return json(await submitArchive(env,await readInput(request)),202);
      }catch(e){return e instanceof InputError?json({error:e.message},400):e instanceof JobLookupError?json({error:e.message},502):json({error:"归档请求异常，核对实际工作流记录后再操作"},502);}
    }
    const monitorId=/^\/api\/monitor\/([1-9][0-9]*)(\/check)?$/.exec(path);
    if(monitorId){
      if(monitorId[2]?request.method!=="POST":!["GET","POST"].includes(request.method))return json({error:"Method not allowed"},405);
      if(!(await authorized(request,env.REPOVAULT_ACCESS_KEY,env.DB)))return json({error:"Unauthorized"},401);
      if(!env.DB)return json({error:"Database not configured"},503);
      try{
        const id=Number(monitorId[1]);
        const schedulerAvailable=env.MONITOR_SCHEDULER_ENABLED==="true";
        if(request.method==="GET")return json({...await monitorStatus(env.DB,id),schedulerAvailable});
        if(request.headers.get("Origin")&&request.headers.get("Origin")!==new URL(request.url).origin)return json({error:"Forbidden origin"},403);
        const input=await readInput(request);
        if(!monitorId[2]&&!schedulerAvailable&&(input as {mode?:unknown}|null)?.mode!=="off")throw new InputError("账户 Cron Trigger 额度已满，定时器未启用；请使用手动检查和同步");
        return json({...await (monitorId[2]?checkNow(env,id):configureMonitor(env.DB,id,input)),schedulerAvailable});
      }catch(e){return e instanceof InputError?json({error:e.message},400):json({error:"监控请求异常，请检查配置"},502);}
    }
    const targetId = /^\/api\/targets\/([1-9][0-9]*)$/.exec(path);
    if (targetId) {
      if (!["GET","POST"].includes(request.method)) return json({error:"Method not allowed"},405);
      if (!configuredKey(env.REPOVAULT_ACCESS_KEY)) return json({error:"Service not configured"},503);
      if (!(await authorized(request,env.REPOVAULT_ACCESS_KEY,env.DB))) return json({error:"Unauthorized"},401);
      if (!env.DB) return json({error:"Database not configured"},503);
      try {
        const id=Number(targetId[1]);
        if (request.method==="GET") return json(await inspectTarget(env.DB,env.GITHUB_MIRROR_ADMIN_TOKEN,id));
        if (request.headers.get("Origin") && request.headers.get("Origin")!==new URL(request.url).origin) return json({error:"Forbidden origin"},403);
        if (!env.GITHUB_MIRROR_ADMIN_TOKEN) return json({error:"镜像管理令牌尚未配置，请使用手动建仓方案"},503);
        return json(await prepareTarget(env.DB,env.GITHUB_MIRROR_ADMIN_TOKEN,id,await readInput(request)));
      } catch(e){return e instanceof InputError?json({error:e.message},400):e instanceof TargetError?json({error:e.message},502):json({error:"目标检查异常，请勿重复创建"},502);}
    }
    const jobId = /^\/api\/jobs\/([0-9a-f-]{36})\/refresh$/.exec(path);
    if (path === "/api/jobs" || jobId) {
      if (request.method !== "POST" && (jobId || request.method !== "GET")) return json({error:"Method not allowed"},405);
      if (!configuredKey(env.REPOVAULT_ACCESS_KEY)) return json({error:"Service not configured"},503);
      if (!(await authorized(request,env.REPOVAULT_ACCESS_KEY,env.DB))) return json({error:"Unauthorized"},401);
      if (!env.DB) return json({error:"Database not configured"},503);
      try {
        if (request.method === "GET") return json({jobs:await listJobs(env.DB)});
        if (request.headers.get("Origin") && request.headers.get("Origin") !== new URL(request.url).origin) return json({error:"Forbidden origin"},403);
        if (!env.GITHUB_ACTIONS_TOKEN) return json({error:"Actions token not configured"},503);
        if (jobId) return json(await refreshJob(env.DB,env.GITHUB_ACTIONS_TOKEN,jobId[1]));
        const input=await readInput(request);
        if (env.GITHUB_MIRROR_ADMIN_TOKEN && input && typeof input==="object" && (input as {publish?:unknown}).publish===true) {
          const target=await inspectTarget(env.DB,env.GITHUB_MIRROR_ADMIN_TOKEN,Number((input as {resourceId?:unknown}).resourceId));
          if(target.state!=="ready")throw new InputError("目标尚未就绪，请先检查 / 准备目标");
        }
        return json(await submitJob(env.DB,env.GITHUB_ACTIONS_TOKEN,input),202);
      } catch(e) { return e instanceof InputError ? json({error:e.message},400) : e instanceof JobLookupError ? json({error:e.message},502) : json({error:"任务请求异常，请先核对 GitHub 运行记录，不要重复提交"},502); }
    }
    if(path==="/api/library"||path==="/api/library/search"){
      if(!(await authorized(request,env.REPOVAULT_ACCESS_KEY,env.DB)))return json({error:"Unauthorized"},401);
      if(!env.DB)return json({error:"Database not configured"},503);
      try{
        if(path==="/api/library/search"&&request.method==="GET")return json(await searchLibrary(env.DB,new URL(request.url).searchParams));
        if(path==="/api/library"&&request.method==="GET")return json(await libraryState(env.DB));
        if(path==="/api/library"&&request.method==="POST")return json(await libraryMutation(env.DB,await readInput(request,65536)));
        return json({error:"Method not allowed"},405);
      }catch(e){return e instanceof InputError?json({error:e.message},400):json({error:"资源库操作失败，请核对配置与实际状态"},502);}
    }
    const managementId=/^\/api\/resources\/([1-9][0-9]*)\/(metadata|operations|identity)$/.exec(path);
    if(path==="/api/resources/bulk"||path==="/api/resources/search"||managementId){
      if(!(await authorized(request,env.REPOVAULT_ACCESS_KEY,env.DB)))return json({error:"Unauthorized"},401);
      if(!env.DB)return json({error:"Database not configured"},503);
      try{
        if(path==="/api/resources/search"&&request.method==="GET")return json(await searchResources(env.DB,new URL(request.url).searchParams));
        if(path==="/api/resources/bulk"&&request.method==="POST")return json(await bulkRegister(env.DB,await readInput(request,1048576)));
        if(managementId){const id=Number(managementId[1]);
          if(managementId[2]==="identity"&&request.method==="GET")return json(await inspectRepository(env.DB,id,env.GITHUB_READ_TOKEN));
          if(managementId[2]==="metadata"&&request.method==="GET")return json({metadata:await cachedMetadata(env.DB,id)});
          if(managementId[2]==="metadata"&&request.method==="POST")return json(await fetchMetadata(env.DB,id));
          if(managementId[2]==="operations"&&request.method==="GET")return json({operations:await operationStatus(env.DB,id)});
          if(managementId[2]==="operations"&&request.method==="POST")return json(await operate(env,id,await readInput(request)));
        }
        return json({error:"Method not allowed"},405);
      }catch(e){return e instanceof InputError?json({error:e.message},400):json({error:"资源操作异常，请核对实际状态"},502);}
    }
    const resourceId = /^\/api\/resources\/([1-9][0-9]*)$/.exec(path);
    if (path === "/api/resources/export" || resourceId) {
      if (request.method !== (resourceId ? "PATCH" : "GET")) return json({error:"Method not allowed"},405);
      if (!configuredKey(env.REPOVAULT_ACCESS_KEY)) return json({error:"Service not configured"},503);
      if (!(await authorized(request,env.REPOVAULT_ACCESS_KEY,env.DB))) return json({error:"Unauthorized"},401);
      if (!env.DB) return json({error:"Database not configured"},503);
      try {
        if (resourceId) {
          if (request.headers.get("Origin") && request.headers.get("Origin") !== new URL(request.url).origin) return json({error:"Forbidden origin"},403);
          return await updateResource(env.DB, Number(resourceId[1]), await readInput(request)) ? json({status:"updated"}) : json({error:"Not found"},404);
        }
        const out = await exportResources(env.DB, new URL(request.url).searchParams.get("format") ?? "json");
        return new Response(out.body,{headers:{...headers,"Content-Type":out.type+"; charset=utf-8","Content-Disposition":'attachment; filename="repovault.'+out.extension+'"'}});
      } catch(e) {
        return e instanceof InputError ? json({error:e.message},400) : json({error:"Database request failed"},502);
      }
    }
    if (path === "/api/resources") {
      if (!["GET", "POST"].includes(request.method)) return json({ error: "Method not allowed" }, 405);
      if (!configuredKey(env.REPOVAULT_ACCESS_KEY)) return json({ error: "Service not configured" }, 503);
      if (!(await authorized(request,env.REPOVAULT_ACCESS_KEY,env.DB))) return json({ error: "Unauthorized" }, 401);
      if (!env.DB) return json({ error: "Database not configured" }, 503);
      try {
        if (request.method === "POST") {
          if (request.headers.get("Origin") && request.headers.get("Origin") !== new URL(request.url).origin) return json({ error: "Forbidden origin" }, 403);
          return await register(env.DB, await readInput(request)) ? json({ status: "registered" }, 201) : json({ error: "Already registered" }, 409);
        }
        const offset = Number(new URL(request.url).searchParams.get("offset") ?? "0");
        if (!Number.isSafeInteger(offset) || offset < 0 || offset > 100000) return json({ error: "Invalid offset" }, 400);
        return json(await listResources(env.DB, offset));
      } catch (e) {
        return e instanceof InputError ? json({ error: e.message }, 400) : json({ error: "Database request failed" }, 502);
      }
    }
    if (request.method !== "GET") return json({ error: "Method not allowed" }, 405);
    if (path === "/health") return json({ service: "repovault", version: RELEASE_VERSION });
    if (path === "/app-info") return json({service:"repovault",version:RELEASE_VERSION,apiRevision:1,minimumClientApiRevision:1,authentication:"same-origin-session",privateOfflineCache:false});
    if (path === "/icon-192.png") return new Response(Uint8Array.from(atob(ICON_PNG), c=>c.charCodeAt(0)), {headers:{...headers,"Content-Type":"image/png"}});
    const assets: Record<string, [string, string]> = { "/": [HTML, "text/html"], "/style.css": [CSS, "text/css"], "/app.js": [JS, "text/javascript"], "/manifest.webmanifest": [MANIFEST, "application/manifest+json"], "/icon.svg": [ICON, "image/svg+xml"], "/sw.js": [SW, "text/javascript"] };
    if (Object.hasOwn(assets, path)) {
      const [body, type] = assets[path];
      return new Response(body, { headers: { ...headers, "Content-Type": type + "; charset=utf-8" } });
    }
    if (path !== "/api/repositories") return json({ error: "Not found" }, 404);
    if (!configuredKey(env.REPOVAULT_ACCESS_KEY) || !env.GITHUB_READ_TOKEN)
      return json({ error: "Service not configured" }, 503);
    if (!(await authorized(request,env.REPOVAULT_ACCESS_KEY,env.DB))) return json({ error: "Unauthorized" }, 401);
    try {
      return json({ repositories: await listOrganizationRepositories(env.GITHUB_READ_TOKEN) });
    } catch (e) {
      return json({ error: "GitHub request failed", code: e instanceof GitHubReadError ? e.code : "network_or_response_error", upstreamStatus: e instanceof GitHubReadError ? e.upstreamStatus : null }, 502);
    }
  }
};

export default {
 async scheduled(event:unknown,env:Env){
  if(previewBuild||env.REPOVAULT_PREVIEW==="true")return;
  return worker.scheduled(event,env);
 },
 async fetch(request:Request,env:Env){
  if(previewBuild||env.REPOVAULT_PREVIEW==="true")return new Response(null,{status:403,headers});
  const response=await worker.fetch(request,env);
  const route=auditRoute(new URL(request.url).pathname,request.method);
  // Best effort request audit; never misreport a successful remote operation if logging fails.
  if(route&&response.ok&&env.DB){
   try{await auditEvent(env.DB,route.kind,route.id,"HTTP "+response.status+" / 已处理请求（非远程结果证明）");}catch{ /* Keep business response unchanged. */ }
  }
  return response;
 }
};
