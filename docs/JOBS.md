# 镜像任务中心 · 0.4.0-dev

## 工作流程

1. 登记资源，模式选择 mirror，状态保持 registered。
2. 点击“验证镜像”。Worker 将任务写入 D1，再向 vault-sync 的 manual-mirror.yml 提交 publish=false。该任务会克隆公开上游并校验，不保存永久镜像。
3. 在任务中心点击“核对运行状态”，查看 GitHub Actions 实际结论。仅成功的验证允许正式推送。
4. 按任务显示的完整目标名，在 OpenSource-Vault 中创建独立空私有仓库（不是 Fork），将 Description 精确设为 RepoVault source: owner/repo（小写上游），关闭该目标仓库 Actions。
5. 确认拥有复制权限，配置目标凭据，再点击“正式推送”，输入完整目标名称。工作流核验目标身份、描述、私有状态、禁用 Actions 状态，再执行非强制原子推送。
6. 核对运行结果和实际目标引用。工作流 success 不是独立恢复验收。

## 权限与配置

- RepoVault Worker Secrets：GITHUB_ACTIONS_TOKEN，仅授权 vault-sync 的 Actions write；保留独立的只读组织令牌和管理访问密钥。
- vault-sync 仓库 Actions Secret：VAULT_MIRROR_TOKEN，仅授权明确的目标镜像仓库，参考 vault-sync/docs/MANUAL-MIRROR.md。
- D1 应用迁移 0003_mirror_jobs.sql。专用 D1 已创建并应用前三个迁移，Wrangler 已配置 DB；Worker 部署、运行时绑定及边界限流仍待完成。
- 运行 Actions 可能使用私有仓库额度，检查额度后手动发起。没有 cron 或自动重试。

## 状态与防重

dispatching = 本地已登记、提交中；submitted = 已识别远端运行；unknown = 接收不明确；rejected = GitHub 明确拒绝；completed = GitHub 运行结束，另看 conclusion。每个资源只允许一个活动任务。网络异常不自动重发；unknown 无匹配时保持锁定并人工核查（尚无强制解除入口）。最近 100 条记录和最近 100 次运行用于查询，旧任务需到 GitHub 核对。暂停登记仅阻止新任务，不取消已提交运行。

## API

GET /api/jobs；POST /api/jobs（resourceId、publish、正式推送时 confirm）；POST /api/jobs/:id/refresh。均需要管理员访问密钥；写入检查 Origin。GitHub REST 2026-03-10 dispatch 返回 run ID；不明确响应通过 request_id 对应运行名称核查。

## 验收范围

本地 SQLite 已验证迁移与四项活动任务约束，未运行真实 GitHub dispatch、完整 TypeScript 工程或浏览器，未配置凭据，也未创建实际第三方镜像。目标名称使用来源摘要避免常见名称碰撞，不使用旧的无摘要命名自动映射。旧手动工作流仍可使用原目标规则。

## 首次真实验证（建议）

从手机打开 RepoVault，在资源库登记 https://github.com/github/gitignore（公开 CC0 项目），管理模式选独立镜像。保存后在镜像页面点验证镜像；确认只克隆不推送，并在任务中心核对状态。首次验证可能消耗 Actions 免费额度，运行前检查额度。无需先创建镜像仓库或配置 VAULT_MIRROR_TOKEN。验证成功仍不表示永久备份完成。正式推送前按上面的目标与权限要求配置。

任务请求现统一去除 Actions Token 首尾空白并校验格式，提交和查询设 15 秒请求超时；超时不自动重试，以免重复执行。新增六项 SQLite 与模拟 GitHub API 回归测试。未实际触发远程任务。
