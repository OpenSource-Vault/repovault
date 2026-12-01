# RepoVault v1.2.5-rc.1 发布候选综合验收

记录日期：2026-12-01。此为发布候选，不是稳定版发行证明。

## 已完成的功能与证据

| 阶段 | 代码与 CI 证据 | 状态 |
| --- | --- | --- |
| v1.2.1 批量串行队列 | [PR #9](https://github.com/OpenSource-Vault/repovault/pull/9)，[代码](https://github.com/OpenSource-Vault/repovault/actions/runs/46582747214)，[浏览器](https://github.com/OpenSource-Vault/repovault/actions/runs/46582747207) | 已合并、CI 通过 |
| v1.2.2 排序、跳过、批次通知 | [PR #10](https://github.com/OpenSource-Vault/repovault/pull/10)，[代码](https://github.com/OpenSource-Vault/repovault/actions/runs/46583698335)，[浏览器](https://github.com/OpenSource-Vault/repovault/actions/runs/46583698391) | 已合并、CI 通过，0014 生产迁移已确认 |
| v1.2.3 月度项目目录 | [PR #11](https://github.com/OpenSource-Vault/repovault/pull/11)，[代码](https://github.com/OpenSource-Vault/repovault/actions/runs/46584995016)，[浏览器](https://github.com/OpenSource-Vault/repovault/actions/runs/46584995093) | 已合并、CI 通过 |
| v1.2.4 增量完整性 | [PR #12](https://github.com/OpenSource-Vault/repovault/pull/12)，[代码](https://github.com/OpenSource-Vault/repovault/actions/runs/46586094583)，[浏览器](https://github.com/OpenSource-Vault/repovault/actions/runs/46586094549) | 已合并、CI 通过 |
| v1.2.5-rc.1 | [PR #13](https://github.com/OpenSource-Vault/repovault/pull/13)，[代码](https://github.com/OpenSource-Vault/repovault/actions/runs/46586944051)，[浏览器](https://github.com/OpenSource-Vault/repovault/actions/runs/46586944037) | 已合并，124/124 测试通过 |

## 生产只读核对

Cloudflare 回读：Worker 部署 6028efb6-1bfd-4725-9e72-d6e074640830，版本 500b6137-65b0-4971-be70-842f179fa8fc 承接100%流量，UTC 2026-12-01 05:50:25。该记录未单独建立与 PR #12 合并提交的对应关系，不能据此宣称 v1.2.4 已上线。Cron */5 * * * *；AUTOMATION_SCHEDULER_ENABLED=true、MONTHLY_CATALOG_ENABLED=true、MONITOR_SCHEDULER_ENABLED=false。Index、Actions、读取、镜像管理及访问密钥绑定存在，不代表令牌权限已重新核验。Bark Secret 未配置。

D1 当前：3个 mirror、6个 star；2个自动化任务均 completed，无未释放请求锁；9条镜像任务成功；发行归档成功3条、失败2条；滚动24小时自动提交6次（上限10）。guoapp 已授权后台但 interval_sec=0；dsh-go 无策略记录。因此目前没有已授权定期检查的项目。SQLite PRAGMA integrity_check 被 D1 API 拒绝，未宣称数据库物理完整性检查通过。

## 综合验收与正式发行边界

- [x] v1.2.1–v1.2.5-rc.1 五个阶段 CI 通过并合并。
- [x] 0014 增量迁移并回读确认；原有资源与任务保留。
- [x] 生产调度配置与当前业务数量只读核对。
- [ ] 将最终候选提交与实际 Worker 部署一一对应，并核对 /health 及登录后界面。
- [ ] 使用两个有权复制的小型测试仓库，明确确认批量后台授权；关闭页面后核对先完成 A 再启动 B，检查任务日志与额度。
- [ ] 使用独立测试目标验证暂停/恢复、排序、已确认失败跳过及唯一批次通知；不要用真实重要归档制造故障。
- [ ] 对已授权测试项目设置周期检查，在上游无变化及有变化情况下核对行为；在专用测试归档模拟缺失并验证补备、内容复用和独立恢复。未确认网络异常不可自动重发。
- [ ] 2027-01 月度 Markdown 首次真实刷新及写后回读；确认人工说明保留。可核对 Git 提交历史。
- [ ] iPhone Safari/PWA 实际验收；Bark 可选功能未配置、未验收。
- [ ] 正式源码发行：确切 main 提交完整 CI 通过后创建版本标签与 Release；不覆盖旧发行。生产真实验收另列，不因发行自动勾选。

本次不启动新生产备份、不更改项目授权、不删除历史附件、不新增付费服务。现有连接器没有直接触发新 workflow_dispatch 或创建 Release 的操作；真实测试需通过已授权网站或 GitHub Actions 界面执行。自动核验为有限范围元数据检查，完整历史与独立字节恢复需另行验证。

## 维护与回滚

数据库 0014 保留原状态和跳过字段；不能在已使用跳过功能后无协调回滚到忽略 skipped 的旧代码。先停止后台调度并核对所有请求和已跳过记录，再制定回滚。Worker 版本回滚不等同 D1 恢复。月度目录仅更新保护区域，人工说明由 catalog-descriptions.json 维护。

[项目目录](https://github.com/OpenSource-Vault/opensource-index/blob/main/progress/README.md) · [历史核心验收](FINAL-ACCEPTANCE.md)


## 最终候选收尾补充

PR #13 已合并，合并提交 `effe50ef55ccb28cdbaea24203ea2aa04268981c`；代码 CI 日志确认 124 项测试全部通过、0 失败、0 跳过，构建成功，浏览器验收成功。三仓 README 与独立开发日记已更新。

再次读取 Cloudflare 部署：`7bf7829a-4d6f-43d7-84f6-c9ebb2eb463e`，版本 `26d66069-66f6-45d7-8429-af0832896a08`，UTC 2026-12-01 05:56:55，100% 流量；尚未建立与最终合并提交的对应关系。外部工具无法访问 /health，最终候选生产部署与登录实测保持待核验。

本轮功能开发结束，按 [实际操作验收指南](SMOKE-TEST-1.2.5.md) 进行真实小批次验证。未创建正式稳定标签，也未启动新的生产备份。


## 发行准备与冻结

已通过 GitHub check-runs 核对候选 main `9ca7ac179e9bf88afd2dba077db8556b357aac69` 的 Workers Builds: repovault 成功（[构建详情](https://dash.cloudflare.com/3513e6198b9b6ee0cd6f6c6400f4c93e/workers/services/view/repovault/production/builds/fa8f696a-acef-42f0-b38f-71ac2495a984)）；尚未核对登录后 /health 或真实设备。发行准备版本另须通过对应 CI 与生产构建。使用 [正式发布工作流](https://github.com/OpenSource-Vault/repovault/actions/workflows/publish-v1.2.5.yml) 完成真实验收后创建 Release。当前保留未勾选门槛，不擅自视作通过。[冻结计划](FUTURE-PLAN.md) · [发行说明](RELEASE-1.2.5.md)。


## 用户最终发行决定（2026-12-01）

PR #14 原始提交的 [代码检查](https://github.com/OpenSource-Vault/repovault/actions/runs/46590917561) 和 [浏览器验收](https://github.com/OpenSource-Vault/repovault/actions/runs/46590917574) 已通过。用户明确要求本轮发布并暂停开发，因此正式发行改为代码稳定基线：发布工作流重新核对确切 main 提交、类型检查、全部回归、构建与 Chromium/WebKit；只有成功才创建 v1.2.5 标签及 Release。此前列出的真实生产验收仍未完成，必须保留待验证状态，不伪造人工确认。此次不改变生产数据库、项目授权或现有备份；正式发行状态以 GitHub Releases 实际回读为准。
