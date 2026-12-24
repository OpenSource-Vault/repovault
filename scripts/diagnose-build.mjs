// Local, opt-in read of one Workers Builds log. Do not print credentials,
// upstream text, command arguments, URLs, or opaque pagination cursors.
import {readFileSync} from "node:fs";
import {checkTarget} from "./check-routing.mjs";
import {pathToFileURL} from "node:url";
const account = "3513e6198b9b6ee0cd6f6c6400f4c93e";
class DiagnosticError extends Error {}
const hints = [
  ["dependency-install", /npm (?:err!|error)|failed to install dependencies|unsupported engine/i],
  ["worker-build", /error TS\d{4}|build failed with|[1-9]\d* tests? failed|✖ fail [1-9]/i],
  ["authorization", /authentication error|permission denied|not authorized|insufficient permissions|code: 10000\b/i],
  ["quota", /quota exceeded|rate limit exceeded|exceeded.*build minutes/i],
  ["preview-config-missing", /(?:missing|needs) (?:a )?.?previews.? block/i],
  ["preview-config-placeholder", /preview configuration still contains <REPLACE_ME>/i],
  ["preview-settings", /preview.*(?:disabled|not enabled|not configured|not supported)/i],
  ["bindings", /(?:binding|D1 database).*(?:missing|not found|does not exist|invalid)/i],
  ["upload", /failed to (?:upload|deploy)|error occurred while executing deploy command/i],
];

function validateRequest(id,token) {
  if(!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id))throw new DiagnosticError("请指定一个构建 UUID");
  if(!token)throw new DiagnosticError("未配置本地 Cloudflare API 访问，无法读取构建日志");
}

function commandKind(value){
 if(typeof value!=="string"||!value.trim())return "unspecified";
 const match=/^(?:npx\s+)?wrangler\s+(preview|versions\s+upload|deploy)(?:\s|$)/.exec(value.trim());
 if(!match)return "custom";
 return match[1].startsWith("versions")?"versions upload":match[1];
}

// Only report fixed labels and equality checks. Trigger metadata can include
// environment variables, token names, user details and shell command arguments.
export async function describeBuild(id,token,sha,request=fetch){
 validateRequest(id,token);
 if(!/^[a-f0-9]{40}$/i.test(sha))throw new DiagnosticError("请指定完整提交 SHA");
 const url=new URL("https://api.cloudflare.com/client/v4/accounts/"+account+"/builds/builds/"+id);
 const response=await request(url,{method:"GET",redirect:"error",headers:{Authorization:"Bearer "+token},signal:AbortSignal.timeout(15000)});
 if(!response.ok)throw new DiagnosticError("构建信息访问失败 HTTP "+response.status);
 const {success,result}=await response.json(),m=result?.build_trigger_metadata;
 if(!success||result?.build_uuid!==id||!m||m.commit_hash!==sha||m.repo_name?.toLowerCase()!=="repovault"||m.provider_account_name?.toLowerCase()!=="opensource-vault")
  throw new DiagnosticError("无法确认仓库、构建编号和提交一致，请在控制台核对");
 return {sourceVerified:true,branch:m.branch==="main"?"main":m.branch?"other":"unknown",
  buildCommand:commandKind(m.build_command),deployCommand:commandKind(m.deploy_command)};
}

export async function localPreviewStatus(){
 const {default:wrangler}=await import("wrangler");
 const config=wrangler.unstable_readConfig({config:"wrangler.toml"});
 let reviewed=false;
 try{checkTarget(readFileSync("wrangler.toml","utf8"));reviewed=true;}catch{/* fixed status only */}
 return {previewsBlock:config.previews!==undefined,previewUrls:config.preview_urls??"default",
   hasD1:Boolean(config.d1_databases?.length),cronCount:config.triggers?.crons?.length??0,
   previewHasD1:Boolean(config.previews?.d1_databases?.length),closedPreviewConfig:reviewed};
}

export async function diagnose(id,token,request=fetch) {
  validateRequest(id,token);
  const signals=new Set(),commands=new Set(),seen=new Set();
  let cursor="",lines=0;
  for(let page=1;page<=20;page++){
    const url=new URL("https://api.cloudflare.com/client/v4/accounts/"+account+"/builds/builds/"+id+"/logs");
    if(cursor)url.searchParams.set("cursor",cursor);
    const response=await request(url,{method:"GET",redirect:"error",headers:{Authorization:"Bearer "+token},signal:AbortSignal.timeout(15000)});
    if(!response.ok)throw new DiagnosticError("Cloudflare 日志访问失败 HTTP "+response.status);
    const {success,result}=await response.json();
    if(!success||!Array.isArray(result?.lines))throw new DiagnosticError("构建日志格式异常");
    for(const entry of result.lines){
      if(!Array.isArray(entry))throw new DiagnosticError("构建日志条目异常");
      const message=entry.filter(x=>typeof x==="string").join(" ");
      for(const [name,pattern] of hints)if(pattern.test(message))signals.add(name);
      for(const name of ["versions upload","preview","deploy"])if(message.includes("wrangler "+name))commands.add(name);
      lines++;
    }
    if(result.truncated===false || (result.truncated===undefined && !result.cursor))
      return {pages:page,lines,wranglerMentions:[...commands],possibleCauses:[...signals]};
    cursor=result.cursor;
    if(typeof cursor!=="string"||!cursor||seen.has(cursor))throw new DiagnosticError("日志分页未确认");
    seen.add(cursor);
  }
  throw new DiagnosticError("日志超过 20 页，需在控制台核对");
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  try{
    const [id,sha]=process.argv.slice(2),token=process.env.CLOUDFLARE_API_TOKEN;
    if(id==="--local"){
      const state=await localPreviewStatus();
      console.log(state);
      if(!state.closedPreviewConfig)throw new DiagnosticError("本地配置偏离已核对的生产与预览隔离设置。");
      console.log("本地预览配置仅用于封闭构建。控制台基础绑定及远端命令需要单独核实。");
    }else{
      if(sha)console.log(await describeBuild(id,token,sha));
      console.log(await diagnose(id,token));
      console.log("以上仅为日志线索，须核对控制台失败步骤。");
    }
  }catch(error){
    console.error(error instanceof DiagnosticError?error.message:"读取日志失败，请在控制台核对");
    process.exitCode=1;
  }
}
