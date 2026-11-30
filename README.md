<div align="center">

# RepoVault

**开源资源管理中心 · Repository Management & Preservation**

让收藏、Fork、独立镜像和历史备份拥有统一的管理入口。

`TypeScript` · `Cloudflare Workers` · `D1` · `Mobile First`

[功能介绍](#功能介绍) · [快速开始](#快速开始) · [开发状态](#开发状态) · [开发日记](docs/DEVELOPMENT.md)

</div>

> **当前版本：0.12.0-dev** — 已部署的受 Access 保护开发预览；资源登记不等于实际备份完成。

## 项目简介

RepoVault 面向长期收藏和保存开源项目的个人用户。将 GitHub 组织中的仓库、外部项目链接及备份计划统一管理，并通过独立的 Vault Sync 工具保护已保存的源代码和发行资源。

## 功能介绍

| 模块 | 功能 | 状态 |
| :-- | :-- | :-- |
| 组织仓库 | 浏览、搜索、类型筛选、语言、许可证、更新时间 | 已编码 |
| 个人资源库 | 收藏记录、Fork 计划、镜像计划、快照计划 | 已编码 |
| 资源维护 | 编辑分类、标签、备注、管理模式；暂停及恢复 | 已编码 |
| 数据导出 | JSON、CSV、Markdown（适合 Obsidian） | 已编码，本地模块测试通过 |
| 私有访问 | 服务端访问密钥校验、GitHub 只读凭据隔离 | 开发预览 |
| 镜像执行 | 手动验证、确认推送、运行状态查询 | 克隆验证与运行对账已实测，推送待验收 |
| 移动端 | 五页导航、PWA 清单、连接状态 | 已编码，静态与模拟检查通过 |
| 自动化 | 定时任务、失败重试与通知 | 待开发 |

移动端已加入首页、资源库、镜像、任务、设置五个导航页面，支持系统深浅色和 PWA 安装配置。尚未完成真实浏览器或 iPhone 验收。

## 系统架构

```mermaid
flowchart LR
  U["个人用户"] --> W["RepoVault · Workers"]
  W --> D["D1 · 资源记录"]
  W --> G["GitHub API · 只读"]
  W --> S["Vault Sync · Actions"]
  S --> M["独立镜像仓库"]
  S --> A["本地发行附件归档"]
```

专用 D1 已创建并初始化，配置已写入 Wrangler，Cloudflare 已确认部署绑定，真实 API 仍待验收；任务中心已编写联动代码，已完成一次真实克隆与运行对账。

## 快速开始

环境：Node.js 22.13+、npm。

```bash
npm install
npm run check
npm test
npm run build:check
```

部署前阅读 [开发预览](docs/PREVIEW.md) 与 [D1 资源配置](docs/RESOURCES.md)。

- 专用 D1 repovault-db 已创建，前三个迁移已应用；Wrangler 已配置 DB，部署后验证运行时绑定。
- 运行时密钥已绑定，真实权限仍待登录验收。
- 正式 workers.dev 入口已开启并配置单一邮箱 Access 策略，预览 URL 关闭；真实登录与限流仍待验收。

## 数据导出

| 格式 | 用途 |
| :-- | :-- |
| JSON | 结构化数据迁移与备份 |
| CSV | Excel 等表格软件 |
| Markdown | Obsidian 与普通笔记 |

当前导出最多 1000 条登记记录，超出上限明确拒绝，不静默截断。导出不包含 Git 对象和安装包。

## 目录结构

```text
repovault/
├── src/              # Worker API、网页、GitHub 与资源管理
├── migrations/       # D1 数据库迁移
├── tests/            # 本地自动化测试
├── docs/             # 使用文档与开发日记
├── wrangler.toml     # Workers 基础配置
└── package.json
```

## 开发状态

- [x] 基础工程与仓库浏览
- [x] 资源登记、编辑、暂停、导出候选代码
- [ ] 完整 Worker 与浏览器验收
- [x] 专用 D1 创建、前三个迁移及绑定配置
- [x] 移动端导航与 PWA 安装配置
- [x] 手动构建、验证及部署工作流
- [x] Worker 首次部署与 D1 绑定确认
- [ ] 运行时密钥与真实 API 联调
- [x] 备份任务联动候选代码
- [ ] 真实镜像执行及恢复验收
- [ ] 定时同步与正式发布

## 相关仓库

| 项目 | 职责 |
| :-- | :-- |
| [Vault Sync](https://github.com/OpenSource-Vault/vault-sync) | 独立镜像、快照与附件归档 |
| [OpenSource Index](https://github.com/OpenSource-Vault/opensource-index) | 项目索引、分类与管理规范 |

安全：不提交密钥，不执行未知上游代码，不默认启用付费服务。详细开发过程统一记录于 [开发日记](docs/DEVELOPMENT.md)。

## 镜像任务中心

先验证克隆，再确认目标名称后正式推送。独立目标仓库需要提前创建并关闭 Actions；任务接受不代表成功备份。详见 [镜像任务配置](docs/JOBS.md)。

## 部署与移动端

参见 [部署指南](docs/DEPLOYMENT.md) 与 [手动验证工作流](https://github.com/OpenSource-Vault/repovault/actions/workflows/verify-deploy.yml)。Cloudflare Git 集成已连接 main 并完成首次部署；正式入口已配置 Access，运行时密钥已绑定。自动构建须先通过类型检查和测试。手动工作流默认只验证，不部署。未生成依赖锁文件。

访问入口：https://repovault.abyssinian-pulsar.workers.dev/ （仅授权用户；邮箱验证后输入独立管理密钥）。

设置页支持实际只读连接诊断：D1 查询、组织仓库读取及 Actions 工作流读取。读取成功不证明写入或触发权限，镜像验收仍需实际执行。

### 验收进展

手机端已成功登录并读取三个组织仓库；实际 D1 通过独立临时记录的写入、查询、更新及清理测试。此测试通过 Cloudflare 管理 API 执行，不代表 Worker 写入链路已验收。镜像任务新增六项本地回归测试，真实 Actions 触发和远程恢复仍待验收。

## 独立镜像目标准备

成功验证后，任务中心可检查目标及确认自动创建私有空仓库、绑定来源描述、关闭 Actions。可选独立管理令牌未配置时保留手动方案。详见 [目标管理](docs/TARGETS.md)。真实自动建仓及正式推送仍待验收。

## 上游监控与同步

首次正式镜像 xanerix/guoapp 已成功推送（run 46352731014）。新增引用对比、手动检查、逐项目可选自动检查与同步；默认全部关闭。需要现有读取令牌增加 Contents read。详见 [监控配置](docs/MONITOR.md)。

账户级免费 Cron Trigger 已满，自动调度未启用；监控页保留手动检查和立即同步。未升级套餐或修改其他 Worker。

## 发行附件归档

已成功正式 Git 备份的项目可在任务中心提交独立 Release 归档任务，查阅实际运行及确认发布后的链接；使用现有令牌，无需 R2。每次上限 512 MiB、99附件。Git LFS 本地清点与校验已编写，远端 LFS 传输未启用。真实附件上传和恢复尚待验收。详见 [Vault Sync 归档说明](https://github.com/OpenSource-Vault/vault-sync/blob/main/docs/REMOTE-ARCHIVE.md)。

## 0.9.1-dev 多级导航与分批归档

真实发行归档失败原因是 512 MiB 总预算，不是令牌。新增公开发行目录、按版本/单附件选择与独立任务范围记录；资源库采用添加、登记、分类、导出入口，保存页按星标/Fork/镜像/快照分组，任务页按验证/推送/附件归档及状态分组，列表每页12条已加载数据、详情单独展示。收藏与 Fork 仍是登记，不自动执行远程操作。保留现有域名和身份验证，未重试失败任务。

## 0.9.2-dev 可选保留登录

登录时选择浏览器会话（服务端最长12小时）、1/7/30天或自定义1–90天。默认7天，可改为本次会话。浏览器只接收随机 HttpOnly、Secure、SameSite=Strict、host-only Cookie；D1 只保存使用访问密钥进行 HMAC 的会话摘要及到期时间，不保存明文密钥或会话令牌。退出撤销当前会话，修改访问密钥使旧会话失效；原有 Bearer API 保留，Cookie 写操作必须同源。Cloudflare Access 的独立登录期限仍以原有策略为准，浏览器清理数据或限制 Cookie 也可能要求再次登录。生产迁移为0007，已创建表。

## 0.10.0-dev 资源管理

新增最多15条的原子批量登记、公开项目元数据缓存、基于关键词的分类建议（不覆盖用户分类）、数据库全库分页搜索、Star 排序及显式 GitHub 操作。公开 Fork 需确认公开可见，使用组织管理令牌，GitHub 要求 Administration write 与 Contents read；异步提交需核对真实目标，若 Actions 未关闭须人工检查，拒绝覆盖冲突仓库。个人 GitHub Star 需要可选 GITHUB_STAR_TOKEN（个人资源所有者、Starring write）；不配置仍可本地收藏。不自动创建任何真实 Fork 或 Star，不修改已有令牌。真实外部操作尚待验收。

## v0.11.0-dev 移动端视觉与交互

统一线性 SVG 图标、首页快捷操作及近期任务、组织仓库分页、分类卡片、详情布局、系统/浅色/深色外观（仅保存非敏感偏好）、可取消的确认弹窗；保留现有二级导航及后端鉴权。域名、Access、数据库和凭据未修改；未启动真实任务。iPhone 实机验收仍待完成。

## v0.12.0-dev 数据备份与恢复

设置 → 数据与安全：JSON 业务快照包含九张白名单业务表与 SHA-256 校验，最多2000行、1 MiB，超限拒绝而非截断。原始访问密钥、Token、会话、内部迁移表不导出。预检及恢复仅补入缺失资源（暂停），不覆盖已有记录、不恢复历史任务执行状态或自动调度。请求日志自新版启用后记录成功处理的管理请求，独立尽力写入，非不可篡改审计或远程成功证明。实际 Git 对象和附件需从对应镜像及 Release 单独备份；元数据、任务和监控配置保留在 JSON 供迁移参考。无新付费服务。详见 docs/BACKUP.md。
