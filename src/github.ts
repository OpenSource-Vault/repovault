export class GitHubReadError extends Error {
  constructor(public readonly code: string, public readonly upstreamStatus: number | null = null) { super(code); }
}
export interface GitHubRepository {
  id: number;
  full_name: string;
  private: boolean;
  fork: boolean;
  archived: boolean;
  description: string | null;
  language: string | null;
  topics: string[];
  pushed_at: string | null;
  stargazers_count: number;
  license: { spdx_id: string | null } | null;
}
async function githubGet(url: string, token: string): Promise<Response> {
  for (let i = 0; i < 4; i++) {
    let response: Response;
    try {
      response = await fetch(url, {
        headers: { Authorization: "Bearer " + token, Accept: "application/vnd.github+json", "User-Agent": "RepoVault", "X-GitHub-Api-Version": "2022-11-28" },
        redirect: "manual",
        signal: AbortSignal.timeout(15000)
      });
    } catch (e) {
      const name = e instanceof Error ? e.name : "";
      throw new GitHubReadError(name === "TimeoutError" || name === "AbortError" ? "request_timeout" : "request_failed");
    }
    if (![301,302,303,307,308].includes(response.status)) return response;
    const location = response.headers.get("location");
    let next: URL;
    try { if (!location) throw Error(); next = new URL(location, url); }
    catch { throw new GitHubReadError("redirect_rejected", response.status); }
    // Never forward credentials outside GitHub API or to an unrelated route.
    if (next.origin !== "https://api.github.com" || next.username || next.password ||
        !/^\/(?:orgs\/OpenSource-Vault|organizations\/362777153)\/repos$/i.test(next.pathname))
      throw new GitHubReadError("redirect_rejected", response.status);
    if (response.body) await response.body.cancel();
    url = next.href;
  }
  throw new GitHubReadError("redirect_limit");
}
export async function listOrganizationRepositories(token: string): Promise<GitHubRepository[]> {
  token = token.trim();
  if (!/^[A-Za-z0-9_-]{20,1024}$/.test(token)) throw new GitHubReadError("invalid_token_format");
  const result: GitHubRepository[] = [];
  for (let page = 1; page <= 20; page++) {
    const response = await githubGet("https://api.github.com/orgs/OpenSource-Vault/repos?type=all&per_page=100&page=" + page, token);
    if (!response.ok) {
      const status = response.status;
      const code = status === 401 ? "invalid_token" : status === 429 || (status === 403 && response.headers.get("x-ratelimit-remaining") === "0") ? "rate_limited" : status === 403 ? "permission_denied" : status === 404 ? "organization_unavailable" : "upstream_error";
      throw new GitHubReadError(code, status);
    }
    let batch: GitHubRepository[];
    try { batch = await response.json() as GitHubRepository[]; }
    catch { throw new GitHubReadError("invalid_json", response.status); }
    if (!Array.isArray(batch) || batch.length > 100 || batch.some(r => !r || typeof r.full_name !== "string" || !Number.isSafeInteger(r.id))) throw new GitHubReadError("invalid_response");
    result.push(...batch.filter(r => /^OpenSource-Vault\/[A-Za-z0-9_.-]+$/i.test(r.full_name)).map(r => ({
      id: r.id, full_name: r.full_name, private: r.private, fork: r.fork, archived: r.archived,
      description: r.description ?? null, language: r.language ?? null, topics: Array.isArray(r.topics) ? r.topics : [],
      pushed_at: r.pushed_at ?? null, stargazers_count: r.stargazers_count ?? 0, license: r.license ? { spdx_id: r.license.spdx_id } : null
    })));
    if (batch.length < 100) return result;
  }
  throw new GitHubReadError("pagination_limit");
}
