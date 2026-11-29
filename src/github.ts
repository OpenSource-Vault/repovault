export interface GitHubRepository {
  id: number;
  full_name: string;
  private: boolean;
  fork: boolean;
  archived: boolean;
}
export async function listOrganizationRepositories(token: string): Promise<GitHubRepository[]> {
  if (!token) throw new Error("Missing GitHub credential");
  const result: GitHubRepository[] = [];
  for (let page = 1; page <= 100; page++) {
    const response = await fetch("https://api.github.com/orgs/OpenSource-Vault/repos?type=all&per_page=100&page=" + page, {
      headers: { Authorization: "Bearer " + token, Accept: "application/vnd.github+json", "User-Agent": "RepoVault", "X-GitHub-Api-Version": "2022-11-28" },
      redirect: "error"
    });
    if (!response.ok) throw new Error("GitHub API status " + response.status);
    const batch = await response.json() as GitHubRepository[];
    result.push(...batch);
    if (batch.length < 100) return result;
  }
  throw new Error("Pagination safety limit reached");
}
