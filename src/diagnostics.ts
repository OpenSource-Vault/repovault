import { Database } from "./resources";
import { GitHubReadError, listOrganizationRepositories } from "./github";

type Check = { state: "missing" | "ok" | "failed"; code?: string; httpStatus?: number | null; count?: number };
interface Env { DB?: Database; GITHUB_READ_TOKEN?: string; GITHUB_ACTIONS_TOKEN?: string }
async function database(db?: Database): Promise<Check> {
  if (!db) return {state:"missing"};
  try {
    const result = await db.prepare("SELECT (SELECT COUNT(*) FROM resources) AS resources, (SELECT COUNT(*) FROM mirror_jobs) AS jobs").bind().all<{resources:number;jobs:number}>();
    if (!result.success || !Number.isSafeInteger(result.results[0]?.resources) || !Number.isSafeInteger(result.results[0]?.jobs)) return {state:"failed",code:"query_failed"};
    return {state:"ok"};
  } catch { return {state:"failed",code:"query_failed"}; }
}
async function github(token?: string): Promise<Check> {
  if (!token) return {state:"missing"};
  try {
    const repos = await listOrganizationRepositories(token);
    return {state:"ok",count:repos.length};
  } catch(e) {
    return e instanceof GitHubReadError ? {state:"failed",code:e.code,httpStatus:e.upstreamStatus} : {state:"failed",code:"request_failed"};
  }
}
async function actions(token?: string): Promise<Check> {
  if (!token) return {state:"missing"};
  token=token.trim();
  if (!/^[A-Za-z0-9_-]{20,1024}$/.test(token)) return {state:"failed",code:"invalid_token_format"};
  try {
    const res=await fetch("https://api.github.com/repos/OpenSource-Vault/vault-sync/actions/workflows/manual-mirror.yml",{
      headers:{Authorization:"Bearer "+token,Accept:"application/vnd.github+json","User-Agent":"RepoVault","X-GitHub-Api-Version":"2022-11-28"},
      redirect:"manual",signal:AbortSignal.timeout(15000)
    });
    if(!res.ok)return {state:"failed",code:"workflow_read_failed",httpStatus:res.status};
    const body=await res.json() as {id?:number;path?:string;state?:string};
    if(!Number.isSafeInteger(body.id)||body.path!==".github/workflows/manual-mirror.yml")return {state:"failed",code:"invalid_workflow"};
    if(body.state!=="active")return {state:"failed",code:"workflow_not_active"};
    return {state:"ok"};
  }catch{return {state:"failed",code:"request_failed"};}
}
export async function diagnose(env: Env) {
  const [db,read,workflow]=await Promise.all([database(env.DB),github(env.GITHUB_READ_TOKEN),actions(env.GITHUB_ACTIONS_TOKEN)]);
  return {database:db,githubRead:read,githubActions:workflow,checkedAt:new Date().toISOString()};
}
