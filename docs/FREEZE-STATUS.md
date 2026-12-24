# RepoVault · 开发冻结状态与下次开发入口

## 2026-12-24 · 已正式冻结开发

**生效范围**　项目所有者已决定暂停 RepoVault 的开发，直至其明确要求恢复。冻结期间保留现有站点、服务、数据、Cloudflare Access、账户权限及已授权任务和调度。既有任务仍可能正常写入数据。本次冻结不新增业务任务，不部署生产、不正式发行、不归档仓库。

| 基线 | 冻结时的核对结果 |
| --- | --- |
| 代码 | [`46ebbe2653ef0d63bb1ff664127faf7e52c2caad`](https://github.com/OpenSource-Vault/repovault/commit/46ebbe2653ef0d63bb1ff664127faf7e52c2caad) |
| Git 文件树 | `ed6327ff196d482a1f21d48c0e2d21a5e51ce22f` |
| main | [`a9162e28d610cae9ad9c4cf878c853992eb60eb0`](https://github.com/OpenSource-Vault/repovault/commit/a9162e28d610cae9ad9c4cf878c853992eb60eb0) 已包含在冻结代码中。已从 main 向开发分支核对同步，无需合并提交，main 保持不变。 |
| 分支和评审 | 保留 [`codex/repovault-resume`](https://github.com/OpenSource-Vault/repovault/tree/codex/repovault-resume) 和[草稿 PR #42](https://github.com/OpenSource-Vault/repovault/pull/42)。记录本次冻结的文档提交位于代码基线之后。 |
| 离线交接 | `RepoVault-PR42-46ebbe2-handover.zip` 的 SHA-256 为 `879e3168882b5dd78141f32c3338a3f1b413689bfde361898282d9246ef2445a`。此包在冻结决定前生成，包内状态说明以本记录为准。 |

### 冻结代码的验证证据

以下记录对应 [`46ebbe2`](https://github.com/OpenSource-Vault/repovault/commit/46ebbe2653ef0d63bb1ff664127faf7e52c2caad)。冻结文档提交的检查由 GitHub 单独记录。

- [综合检查](https://github.com/OpenSource-Vault/repovault/actions/runs/51611763245) 通过，213 项测试全部通过。Git、发行附件、双本地 D1 和 SQL 副本使用隔离数据。
- [浏览器](https://github.com/OpenSource-Vault/repovault/actions/runs/51611762984)、[匿名 Access 探测](https://github.com/OpenSource-Vault/repovault/actions/runs/51611763156)及 [Workers Builds](https://github.com/OpenSource-Vault/repovault/runs/159525758075) 通过。
- [iOS 第二次运行](https://github.com/OpenSource-Vault/repovault/actions/runs/51611763031/attempts/2) 通过。首次因未分配执行器而取消。重跑使用 Xcode 16.4，Swift 测试 11/11，模拟器及 arm64 未签名编译和 IPA 回读校验通过。部署和发布均跳过。

### 待验收事项

以下保留为交接信息，不启动额外操作。恢复开发前须取得项目所有者的明确指令，之后按[交接说明](FINAL-HANDOVER-2.0.md)核对实际状态及[开发记录](DEVELOPMENT.md)。

| 剩余验收 | 操作与通过依据 |
| --- | --- |
| 生产与预览 | 在 Cloudflare 核对实际构建命令、预览基础配置和分支绑定，确认无生产 D1、密钥或调度。核对正式 Worker 版本、流量、Access 与账户登录。匿名跳转只证明入口受拦截。 |
| 手机与平板 | 用受信签名安装 [SwiftUI + WKWebView 容器](../ios/README.md)。在 iPhone、iPad 和独立 PWA 检查登录续期、键盘、旋转及分屏、分享、断网重连和返回后的筛选。 |
| 真实恢复 | 经授权后将已有镜像的分支、标签及发行附件恢复到隔离目录，逐项核对提交和摘要。将生产 D1 副本导入无调度、无外连的独立环境，核对表结构、行数、外键及抽样数据。业务快照和私人知识分别验收，禁止重放历史任务。 |
| 月度目录 | 首次计划在 2027 年 1 月。届时按真实执行记录、索引提交和人工编辑保留情况验收。 |
| 正式发布 | 合并可能触发生产构建。另行批准后按[上线与回滚](DEPLOYMENT.md)执行。历史发行及热修工作流仍需在复用前单独审阅。 |

---

## 2026-12-03 · 历史冻结记录（以下保留原文）

**冻结日期：2026-12-03。状态：暂停功能开发（维护运行，非停服、非 GitHub Archive）。**

用户决定暂停项目，直至明确要求恢复开发。保留生产站点、已有授权、任务调度、历史记录、所有镜像与归档、发行标签、数据库及原有访问控制。冻结期间不自动开展新版本、不增加后台任务、不更改 Secrets、不停用站点、不改变仓库可写状态。正常既有任务仍可能更新业务数据及索引；这里的冻结是开发基线，而非数据的时间点备份。

## 冻结基线（可追溯）

| 部件 | 冻结时功能基线 | 证据 |
| --- | --- | --- |
| RepoVault | v2.0.0-rc.1，68a7ae6de5913bf533e70cfff8d31da0f9f70dd6 | [源码发行](https://github.com/OpenSource-Vault/repovault/releases/tag/v2.0.0-rc.1) |
| 生产 Worker | 0a81d581-1e14-4d48-bf88-95267454dfa1，部署 aa30e27a-7a28-475f-aada-71e545af72c8，核对时 100% | [PR #34 生产证据](https://github.com/OpenSource-Vault/repovault/pull/34) |
| iOS / iPadOS | v1.7.0-ios-rc.3，Build 3；未签名 IPA | [发行](https://github.com/OpenSource-Vault/repovault/releases/tag/v1.7.0-ios-rc.3) |
| OpenSource Index | 09455421150683e6a5dd0175076a0b628cf041fa | [PR #10](https://github.com/OpenSource-Vault/opensource-index/pull/10) |
| Vault Sync | 578bd20579dfaca740ccd87b389054f4c7cb6591 | [PR #8](https://github.com/OpenSource-Vault/vault-sync/pull/8) |

上述是本轮冻结前的功能提交，不是未来 main 的永久 HEAD；后续文档提交和已授权月度目录变化不修改这一基线。v2.0.0 正式稳定标签尚未创建；既有稳定版本保留。源码、IPA、生产部署与实际业务验证是不同层面。

## 开发进度

采用阶段里程碑计数而非虚构工时百分比：原规划 v1.3.0 至 v2.0.0 共 10 个阶段（包括 v1.3.1、v1.3.2、v1.8、v1.9），均有代码实现及候选交付；按阶段实现计数 10/10（100%），不表示所有子功能、生产验收或稳定发布完成。以下六项最终验收包中，三项已通过，三项待完成，按包计数 3/6（50%），权重相同，不代表工作量估计。

| 阶段 | 已交付 | 仍需核实/限制 |
| --- | --- | --- |
| v1.3.0 | 项目搜索、发现、关注、登记与 UI | 已登录生产操作、真实限流/跟踪 |
| v1.3.1 | Markdown 分类目录、导出、目录保护 | 首次真实月度自动刷新 |
| v1.3.2 | PWA、同源传输、移动适配 | Safari/PWA 真机 |
| v1.4 | AI 草稿、证据、人工确认、批量解析 | 在线 AI 未配置；授权/预算后再实测 |
| v1.5 | 独立知识历史及导入导出 | 真实笔记及设备导出恢复 |
| v1.6 | 覆盖扫描、续备预检、额度及恢复证据 | 全项目覆盖、真实缺失续备、LFS/大附件 |
| v1.7 | SwiftUI + WKWebView，RC3 IPA | RC3 登录/MFA/分享、iPad 等真机验证 |
| v1.8 | 三仓维护状态 | 已登录生产检查 |
| v1.9 | 快照/知识校验、恢复准备、报告 | 当前完整 D1 隔离恢复 |
| v2.0 | 密钥边界、会话撤销、统一版本、三仓交接 | 稳定标签晋升待真实验收 |

### 最终验收包（基于已有证据）
- [x] 主站源码、构建及 UI 回归：155/155，Chromium/WebKit 6/6；[PR #34](https://github.com/OpenSource-Vault/repovault/pull/34)。
- [x] 源码候选发行及精确提交部署：[run 47076639439](https://github.com/OpenSource-Vault/repovault/actions/runs/47076639439) verify/publish 成功；匿名 production_smoke 因 /health 重定向受 Access 限制失败，不计已登录生产通过。
- [x] 独立三仓抽样恢复：Index 12/12，历史生产快照 59 行/8 条资源、重复插入 0；Vault Sync 42/42，真实 Git 独立克隆、fsck、refs 比对及 1 个附件 30,894,993 字节 SHA-256 验证，[恢复 run 47076586274](https://github.com/OpenSource-Vault/vault-sync/actions/runs/47076586274)。
- [ ] 已登录生产与 iOS 真机端到端：RC3 已完成 Swift 9/9、双目标编译、IPA 与校验发行，不替代真实登录/MFA/分享。
- [ ] 当前授权项目真实续备及完整 D1 隔离恢复：现有抽样不代表全量。范围/容量/授权明确后执行。
- [ ] 首次 2027-01 月度目录实际运行及稳定晋升决策：日期到达后核实历史证据；不得伪造未来成功或仅因 CI 成功发布稳定标签。

冻结前最后核对 D1：13 资源、6 队列、5 策略、20 镜像任务记录、12 归档任务记录、0 知识历史。仅为当时数量，不是永久数据状态或独立备份。现有自动化、月度目录启用，旧监控关闭（以恢复时实际配置为准）；不新增调度。

## 恢复开发计划（尚未启动，无承诺日期）

| 优先级 / 建议阶段 | 任务 | 验收门槛 |
| --- | --- | --- |
| P0 / 恢复准备 | 核对 main、发行、Worker 版本、现有任务、权限及费用；阅读交接；建立独立分支 | 当前状态报告；明确测试环境、授权、回滚点 |
| P0 / v2.0 稳定收尾 | 登录生产、RC3 真机及 PWA、会话撤销取消/正常退出、导出分享 | 实际设备记录；不共享凭据；无误派发 |
| P0 / v2.0 恢复收尾 | 检查当前备份覆盖、指定项目真实续备、独立 Git/附件字节、业务/知识/全 D1 隔离恢复 | 真实 run ID、摘要、隔离恢复记录；不得覆盖生产 |
| P0 / 月度核对 | 核对 2027-01 首次目录刷新，或恢复时查实际历史 | 目录月份、受保护区、人工说明、Git 历史一致 |
| P1 / v2.0.1（建议） | 根据实测修复缺陷、安全依赖、CI 及版本一致性，完善未知任务对账、额度/错误提示 | 全量 CI + 对应真实复现测试，必要时修复后再晋升 v2.0 稳定标签 |
| P2 / v2.1（建议） | 自动化可观测性：持久化调度失败证据、队首阻塞解释、远端核验与报告；月度目录并发边界 | 不重复派发、不覆盖人工编辑、不扩权；真实授权任务验收 |
| P2 / v2.2（建议） | 知识库/AI：实际独立导出恢复、搜索/编辑体验；用户同意后评估在线 AI、预算与注入防护 | 人工确认、隐私隔离、预算限制、无授权时关闭 |
| P3 / v2.3（建议） | iOS/iPadOS 更深原生化评估；LFS/超大附件/存储方案可行性评估 | 先验证需求、成本、签名及权限；不默认启用或改变现有架构 |

建议版本号只是恢复时的规划，不是已开始的版本。先处理 P0，功能扩展须由用户重新授权；iOS 仍为独立版本线。维护以现有四个底部导航、二级/三级页面、数据不覆盖及最小权限为约束。

## 下次恢复的一句话

“恢复 RepoVault 开发，先读取 docs/FREEZE-STATUS.md、docs/FINAL-HANDOVER-2.0.md 和 docs/ACCEPTANCE-2.0.0.md，核对当前生产状态，再从 P0 继续，不重复已验收事项。”

- [最终交接及安全配置](FINAL-HANDOVER-2.0.md)
- [最终验收证据](ACCEPTANCE-2.0.0.md)
- [后续开发路线](FUTURE-PLAN.md)
- [独立开发日记](DEVELOPMENT.md)
- [维护与恢复合同](MAINTENANCE-1.9.md)

文档仅记录状态和建议，不启动后续工作，不保留真实凭据，不触发新的任务或提醒。
