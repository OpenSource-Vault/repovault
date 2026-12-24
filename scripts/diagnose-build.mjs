// Local, opt-in read of one Workers Builds log. Do not print credentials,
// upstream text, command arguments, URLs, or opaque pagination cursors.
import {pathToFileURL} from "node:url";
const account = "3513e6198b9b6ee0cd6f6c6400f4c93e";
class DiagnosticError extends Error {}
const hints = [
  ["dependency-install", /npm (?:err!|error)|failed to install dependencies|unsupported engine/i],
  ["worker-build", /error TS\d{4}|build failed with|[1-9]\d* tests? failed|✖ fail [1-9]/i],
  ["authorization", /authentication error|permission denied|not authorized|insufficient permissions|code: 10000\b/i],
  ["quota", /quota exceeded|rate limit exceeded|exceeded.*build minutes/i],
  ["preview-settings", /preview.*(?:disabled|not enabled|not configured|not supported)/i],
  ["bindings", /(?:binding|D1 database).*(?:missing|not found|does not exist|invalid)/i],
  ["upload", /failed to (?:upload|deploy)|error occurred while executing deploy command/i],
];

export async function diagnose(id,token,request=fetch) {
  if(!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id))throw new DiagnosticError("请指定一个构建 UUID");
  if(!token)throw new DiagnosticError("未配置本地 Cloudflare API 访问，无法读取构建日志");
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
    console.log(await diagnose(process.argv[2],process.env.CLOUDFLARE_API_TOKEN));
    console.log("以上仅为日志线索，须核对控制台失败步骤。");
  }catch(error){
    console.error(error instanceof DiagnosticError?error.message:"读取日志失败，请在控制台核对");
    process.exitCode=1;
  }
}
