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
export async function listOrganizationRepositories(token: string): Promise<GitHubRepository[]> {
  if (!token) throw new Error("Missing GitHub credential");
  const result: GitHubRepository[] = [];
  for (let page = 1; page <= 20; page++) {
    const response = await fetch("https://api.github.com/orgs/OpenSource-Vault/repos?type=all&per_page=100&page=" + page, {
      headers: { Authorization: "Bearer " + token, Accept: "application/vnd.github+json", "User-Agent": "RepoVault", "X-GitHub-Api-Version": "2022-11-28" },
      redirect: "error"
    });
    if (!response.ok) throw new Error("GitHub API status " + response.status);
    const batch = await response.json() as GitHubRepository[];
    if (!Array.isArray(batch) || batch.length > 100) throw new Error("Invalid GitHub response");
    result.push(...batch.filter(r => /^OpenSource-Vault\/[A-Za-z0-9_.-]+$/i.test(r.full_name)).map(r => ({
      id: r.id, full_name: r.full_name, private: r.private, fork: r.fork, archived: r.archived,
      description: r.description ?? null, language: r.language ?? null, topics: Array.isArray(r.topics) ? r.topics : [],
      pushed_at: r.pushed_at ?? null, stargazers_count: r.stargazers_count ?? 0, license: r.license ? { spdx_id: r.license.spdx_id } : null
    })));
    if (batch.length < 100) return result;
  }
  throw new Error("Pagination safety limit reached");
}
