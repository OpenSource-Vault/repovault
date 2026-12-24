# RepoVault 2.0 · 最终封存、运行与恢复开发指南

## 2026-12-24 · 正式冻结交接

项目所有者已冻结 RepoVault 开发。代码固定在 [`46ebbe2653ef0d63bb1ff664127faf7e52c2caad`](https://github.com/OpenSource-Vault/repovault/commit/46ebbe2653ef0d63bb1ff664127faf7e52c2caad)。保留 `codex/repovault-resume` 与[草稿 PR #42](https://github.com/OpenSource-Vault/repovault/pull/42)。本次仅补充文档。完整提交、校验值、验证证据和待验收事项见[当前冻结记录](FREEZE-STATUS.md)。

- **运行期间**　保持现有服务、数据、Access 与账户保护、原有授权和调度。既有任务按原配置继续。未向 main 合并，未发布或归档。冻结代码不代表生产正在运行该版本。
- **交接材料**　离线包包含 245 个提交、13 个历史标签、188 个源码文件、界面截图和未签名 IPA。核对包摘要和内部清单后，可在独立目录克隆 Git bundle，使用 `git fsck --full --strict` 和 `git rev-parse HEAD` 验证副本。生产 D1、私人知识、镜像、附件实体和凭据均不随源码包交付。
- **重新接手**　仅在项目所有者明确要求恢复开发后，先核对远端默认分支、当前开发分支、未合并 PR 和工作区，保留未提交工作。以冻结提交作差异比较，保留后续文档与已有成果。依赖按锁文件使用 `npm ci`。生产变更、正式发行及真实恢复另行决定，参阅[上线与回滚](DEPLOYMENT.md)。

---

## 2026-12-03 · 历史交接原文

以下说明记录当时的版本、运行状态与恢复方案。当前开发状态以本页上方的正式冻结交接为准。

> **开发冻结 · 2026-12-03**：v2.0.0-rc.1 已发行并部署，iOS RC3 已发行。当前暂停新增功能，保留原有站点、数据、授权与任务。下次从 [冻结状态、完成度与恢复开发路线](FREEZE-STATUS.md) 开始；历史计划不是当前进度。正式稳定版仍待真实验收。


## 交付范围
本文件优先于旧开发计划中的历史状态。最终源码候选 v2.0.0-rc.1，原生客户端单独发行。暂停开发不是关闭网站或停止现有授权任务；不启用额外服务，不撤销或扩充现有授权，不擅自轮换密码。旧稳定标签及历史 RC 保留。未经真实证据核验不得把候选称为完整稳定版。

| 仓库 | 责任 | 入口 |
|---|---|---|
| RepoVault | 网页/API/D1/原生容器，资源与自动化管理 | https://github.com/OpenSource-Vault/repovault |
| OpenSource Index | 私有快照、分类索引、离线工具 | https://github.com/OpenSource-Vault/opensource-index |
| Vault Sync | 授权 Git 镜像、附件、独立恢复 | https://github.com/OpenSource-Vault/vault-sync |

生产站点 https://repovault.abyssinian-pulsar.workers.dev/ 。使用 Cloudflare Access 和独立管理密钥，不通过公开入口绕过认证。具体用户数据不写入 README。

## 访问密钥与最小权限

| 配置名称 | 用途及边界 |
|---|---|
| REPOVAULT_ACCESS_KEY | 管理端第二层认证；32–1017 字符（代码按 JS 字符串长度），建议随机 32 字节以上，使用密码管理器；不保存明文于仓库 |
| GITHUB_READ_TOKEN | 组织仓库读取 |
| GITHUB_ACTIONS_TOKEN | 固定 Vault Sync 工作流读取及已授权执行 |
| GITHUB_MIRROR_ADMIN_TOKEN | 私有镜像身份与已授权管理 |
| GITHUB_INDEX_TOKEN | 固定私有 Index 读写 |
| GITHUB_STAR_TOKEN | 按需用户授权的 Star |
| VAULT_MIRROR_TOKEN | Vault Sync 已授权远程镜像执行器 Secret |
| BARK_DEVICE_KEY | 可选通知，未配置不强制 |
| AI / AI_ASSIST_ENABLED | 可选在线 AI；绑定及开启需用户确认 |

实际权限与到期日以账号控制台为准；只读检查不证明写权限。绝不复制真实密钥、会话或签名证书到 README、日志、诊断或聊天。访问密钥轮换由用户在 Worker Secret 处完成，旧会话 HMAC 立即不再有效；新密钥先保存到自己的密码管理器，部署后验证登录。不要改动其他 Token。若密钥泄露，轮换相关凭据并检查审计及远端任务；单纯退出会话不撤销泄露的密钥或 Cloudflare Access。

设置 → 账户与安全 → 撤销全部应用登录会话：当前有效 Cookie、同源 POST、重新输入当前管理密钥、明确确认。清除当时的所有应用登录记录；并发新登录可能在清除后重新建立；不阻止仍持有正确密钥者新登录，不取消服务器任务，不撤销 Access、GitHub Token。普通退出只撤销当前会话。持久最长90天，会话模式最长12小时。不要将密钥填入诊断。

## 日常运行（暂停期间）

- 现有 Worker 配置：自动化和月度目录启用，旧监控调度关闭；以实际绑定/开关为准。不新增 Cron 或后台付费任务。
- 在设置 → 账户与安全查看三仓状态、恢复预检及报告。未知状态不能自动重试写入；先核对原任务。
- 业务 JSON 与独立知识历史 JSON 分开导出并存放于可信离线位置。业务文件不是整个 D1；不包含实际 Git 对象、附件、会话、队列授权或独立知识历史。报告 SHA-256 用于损坏检测，不是签名或加密。
- 每次实际归档检查身份、范围、容量和恢复记录；现有限额（单文件512 MiB、每次4 GiB等）仍适用。不要把镜像命名或历史成功当作全量覆盖。
- 2027-01 核验首次实际月度目录：保留人工说明与旧历史；不提前伪造未来月份。

## 恢复顺序及回滚

1. 确认三个仓库权限、main、实际 Release、Cloudflare 生产 Worker 版本/提交、D1 实例及恢复书签、Secrets 的存在（不读取值）、既有调度和任务。
2. 阅读 README、本文、[维护合同](MAINTENANCE-1.9.md)、[iOS 验收](ACCEPTANCE-1.7.0.md)、[最终验收](ACCEPTANCE-2.0.0.md)。先建立开发分支，运行 npm install、npm run check、npm test、npm run build:check 及双浏览器；iOS 使用 ios/README.md。
3. 从私有镜像独立克隆和 fsck；从实际归档恢复附件并验证字节。不要执行下载文件。现有工作流手动按已授权项目运行，保存真实 run ID。
4. 在隔离环境验证业务与知识文件，恢复缺失项，保留现有项；历史不重放、新资源暂停。全 D1 恢复需独立授权、明确书签、确认新写入保留，不能直接恢复生产旧书签覆盖后续数据。
5. 本次没有迁移；代码回滚优先使用上一个已核验 Worker 版本，检查任务及 API 兼容；不删除数据、快照、镜像和发行附件。iOS 可回到已核验旧包或原网页；注意签名和本地会话不保证保留。
6. 用户决定再次开发时才开启新版本；在此之前不新增功能或擅自停用站点。

## 不得伪造的稳定验收
真实设备 Cloudflare/MFA 与原站登录、文件分享、真实字节恢复与 D1 隔离恢复、未来月度刷新、在线 AI（未授权时保持关闭）单独记录。可选 LFS、超大附件、App Store 不纳入现有稳定范围。只有验收证据齐备才能去除候选后缀；不因 CI 成功自动发布稳定标签。
