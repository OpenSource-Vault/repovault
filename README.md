# RepoVault

> **2026-12-24 · 开发已正式冻结**　代码基线为 [`46ebbe2`](https://github.com/OpenSource-Vault/repovault/commit/46ebbe2653ef0d63bb1ff664127faf7e52c2caad)，直至项目所有者明确要求恢复开发。保留[草稿 PR #42](https://github.com/OpenSource-Vault/repovault/pull/42)、现有服务、数据、访问控制和已授权任务。详见[冻结记录](docs/FREEZE-STATUS.md)和[交接指南](docs/FINAL-HANDOVER-2.0.md)。

**私人 GitHub 资源管理与独立备份中心** · v2.0.0 最终封存候选

[生产网站](https://repovault.abyssinian-pulsar.workers.dev/) · [源码发行](https://github.com/OpenSource-Vault/repovault/releases) · [iOS 工程](ios/README.md) · [最终交接](docs/FINAL-HANDOVER-2.0.md)

> 2026-12-03 的历史发行基线为 v2.0.0-rc.1。保持既有生产服务与已授权自动化；不将 CI、匿名登录探测或历史恢复抽样冒充完整稳定验收。最终发行及实际构建状态以 Releases、Actions 与 Cloudflare 为准。

## 一个工作台，三个独立仓库

| 仓库 | 职责 |
| --- | --- |
| [RepoVault](https://github.com/OpenSource-Vault/repovault) | Cloudflare Worker、D1、网页、PWA、iOS 容器、任务管理 |
| [OpenSource Index](https://github.com/OpenSource-Vault/opensource-index) | 独立私有业务档案、月度分类目录、离线核验与恢复 |
| [Vault Sync](https://github.com/OpenSource-Vault/vault-sync) | 已授权 Git 镜像、发行附件、归档与真实独立恢复 |

管理端通过既有授权调用执行器；索引只保存业务档案及核验证据，不承担执行任务，不保存真实 Git 对象或附件实体。

## 功能与入口

| 页面 | 功能 |
| --- | --- |
| 首页 | 组织仓库概览、发现项目、近期任务 |
| 资源库 | 单个/批量登记、分类标签、项目索引、搜索、AI 草稿、知识笔记 |
| 管理 | 串行任务、镜像与发行文件、更新检查、覆盖扫描、续备与恢复预检 |
| 设置 | 账户与安全、三仓维护报告、业务导出/恢复、日志、外观与帮助 |

保存方式：star（收藏记录）、fork（派生计划）、mirror（独立镜像）、snapshot（历史快照）。登记不等于远端保存成功；AI 建议须人工确认。任务未确认时先核对，不自动重复派发。知识历史独立导出，不混入常规业务快照。

## 快速使用

1. 打开生产网站，完成 Cloudflare Access 与独立管理密钥验证。
2. 添加资源或批量导入，检查分类、标签、保存方式与授权。只收藏无需触发备份。
3. 需要独立保存时，通过管理确认私有镜像与附件范围，核对实际远端任务结果。
4. 在索引中查看 [分类目录](https://github.com/OpenSource-Vault/opensource-index/blob/main/progress/README.md)；在设置执行三仓状态、恢复预检与报告导出。
5. 分别导出业务 JSON、私人知识 JSON；妥善离线保存。真实字节恢复必须用独立恢复工具验证。

批量格式示例：

```text
https://github.com/OWNER/REPO;分类=iOS;标签=Swift|工具;方式=star;备注=简短用途
```

AI 整理时仅用真实仓库根地址，合并重复，不确定用途标为待核实；不得提供私有凭据。

## iOS / iPadOS

SwiftUI + WKWebView，iOS/iPadOS 16+。保留同源登录、官方 Access 认证路径、原生菜单、分享、离线状态和本机诊断。源代码版本与 IPA 版本独立；从 Releases 选择明确的 iOS 标签和未签名 IPA，再用自己的兼容签名方式安装。真实 MFA、会话和分享仍需真机验收。不能把网页容器称为所有页面均由 Swift 重写。

## 安全、配置与部署

不要提交任何真实 Token、Cookie、管理密钥、签名证书或私有导出。配置名称、最小权限、密钥长度（32–1017 字符）、90 天上限、全部应用会话撤销及轮换流程见 [最终交接](docs/FINAL-HANDOVER-2.0.md)。保留 Cloudflare Access；不得用公开入口规避。当前自动化及月度目录使用既有授权和调度；本轮没有新增 Cron、付费服务或迁移。

本地开发（Node.js >=22.19，推荐 24）：

```sh
npm ci
npm run check
npm test
npm run build:check
npm run dev
```

本地配置使用独立测试 D1 与测试密钥，不能误连生产。部署前核对 wrangler.toml、目标账户及生产数据库；只部署通过 CI 的准确提交。iOS 构建步骤见 ios/README.md。

## 文档与开发恢复

| 文档 | 用途 |
| --- | --- |
| [FREEZE-STATUS](docs/FREEZE-STATUS.md) | 当前冻结决定、代码基线及待验收事项 |
| [FINAL-HANDOVER-2.0](docs/FINAL-HANDOVER-2.0.md) | 最终封存、权限、日常维护与恢复开发 |
| [ACCEPTANCE-2.0.0](docs/ACCEPTANCE-2.0.0.md) | 2026-12-03 历史验收证据、未通过项目 |
| [MAINTENANCE-1.9](docs/MAINTENANCE-1.9.md) | 三仓只读维护与恢复报告 |
| [HELP](docs/HELP.md) | 详细使用指南 |
| [APP-API](docs/APP-API.md) | 同源客户端 API |
| [ACCEPTANCE-1.7.0](docs/ACCEPTANCE-1.7.0.md) | iOS 真实验收 |
| [FUTURE-PLAN](docs/FUTURE-PLAN.md) | 历史路线与恢复开发顺序 |
| [DEVELOPMENT](docs/DEVELOPMENT.md) | 独立开发日记 |
| [ROADMAP](docs/ROADMAP.md) | 版本历史与路线 |

## 明确的边界

历史任务成功不是当前所有附件完整覆盖证明；业务快照不包含全 D1、会话、自动化授权、私人知识正文、真实 Git 与附件实体。既有限额仍适用，远端 LFS、超大单附件、在线 AI 和 App Store 不默认启用。当前需要真实设备、已登录生产、当前字节恢复、D1 隔离恢复、首次月度自动刷新等独立证据后，才能晋升完整稳定版。

本轮仅交付开发分支和草稿 PR。生产部署、数据恢复和稳定发行须单独决策。
