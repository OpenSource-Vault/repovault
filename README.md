<div align="center">

<img src="docs/assets/repovault-banner.svg" alt="RepoVault — 私有开源资源管理与独立备份中心" width="100%">

# RepoVault · 开源资源库

**把分散的 GitHub 收藏整理成自己的长期资源库，把重要项目保存为可独立恢复的备份。**

![Version](https://img.shields.io/badge/version-1.0.0--rc.1-536f62?style=flat-square)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat-square)
![Cloudflare](https://img.shields.io/badge/Cloudflare-Workers%20%2B%20D1-F38020?style=flat-square)
![GitHub Actions](https://img.shields.io/badge/GitHub-Actions-24292f?style=flat-square)
![PWA](https://img.shields.io/badge/mobile-PWA-769e8d?style=flat-square)

[打开网站](https://repovault.abyssinian-pulsar.workers.dev/) · [使用指南](docs/HELP.md) · [开发路线](docs/ROADMAP.md) · [关联项目](#关联项目) · [验收记录](docs/RELEASE-CHECKLIST.md)

</div>

> **发布状态：1.0.0-rc.1（发布候选）**
>
> 已部署私有管理平台；首次独立 Git 镜像已有真实成功记录，发行附件已真实完成部分归档。断点续备、远端附件去重和独立恢复实测仍是正式版前的重点。本项目并非公开访问的第三方服务，需要授权登录。

---

## 目录

- [项目介绍](#项目介绍)
- [界面预览](#界面预览)
- [核心功能](#核心功能)
- [快速开始](#快速开始)
- [AI 智能批量导入](#ai-智能批量导入)
- [独立镜像与发行归档](#独立镜像与发行归档)
- [数据与安全](#数据与安全)
- [技术架构](#技术架构)
- [本地开发与部署](#本地开发与部署)
- [关联项目](#关联项目)
- [当前状态与开发路线](#当前状态与开发路线)
- [文档索引](#文档索引)

## 项目介绍

RepoVault 是 OpenSource-Vault 体系中的私有 Web 管理端，采用移动端优先的设计。它将项目登记、资料整理、Git 代码备份、发行附件归档与任务核对集中到一个工作台。

适用于长期收集开源软件、跟踪开发者项目、保存有权备份的源码与发行文件，以及将收藏导出到 Obsidian 等知识管理工具的个人用户。

它不是 GitHub 的替代品，也不会把一个收藏链接自动变成永久备份。**登记、执行、验证、恢复是四个不同环节。**

## 界面预览

<img src="docs/assets/mobile-workspace.svg" alt="首页、资源库、管理、设置四个移动端页面示意" width="100%">

*基于当前页面结构绘制的界面示意，非实时截图。真实项目内容、数量与状态以登录后的页面为准。*

| 首页 | 资源库 | 管理 | 设置 |
| --- | --- | --- | --- |
| 组织仓库概览、添加资源、近期任务 | 单个登记、AI 批量添加、分类浏览、导出 | 保存与镜像四项、任务中心四项 | 账户与安全、外观、帮助、相关 |

- 顶部放大镜打开独立全屏搜索，支持关键词、分类、保存方式和排序。
- 首页默认显示最新一条任务，点击查看全部原地展开最近三条。
- 管理页直接展示八个入口；列表整卡可点击进入详情。
- 支持系统、浅色、深色模式及黑白、淡青、淡蓝、淡粉、淡紫、米杏、雾绿、自定义 HEX 配色。
- PWA 支持添加到主屏幕；不离线缓存私有资源与原始访问密钥。

## 核心功能

| 模块 | 能力 |
| --- | --- |
| 资源管理 | GitHub 地址登记、项目介绍、标签、分类、备注、暂停、去重、全库分页搜索 |
| AI 导入 | 每条项目独立字段、1–1000 条自定义上限、预览与确认、错误条号提示 |
| 保存方式 | 本地星标收藏、Fork 登记、独立 Git 镜像、历史快照计划 |
| 镜像备份 | 克隆验证、私有目标准备、显式推送、实际执行步骤核对 |
| 上游检查 | 分支与标签引用比较、手动同步、保留目标独有引用 |
| 发行文件 | 全部 / 最新正式版 / 指定版本或附件、分批归档、SHA-256 清单 |
| 任务管理 | 工作流提交、运行对账、失败与部分成功提示、归档索引 |
| 数据安全 | JSON 业务备份、校验与非覆盖式恢复、操作日志 |
| 个性化 | 多主题、自定义配色、可选登录期限、PWA、34 项帮助问答 |

### 四种保存方式

| 模式 | 用途 | 是否已保存代码 |
| --- | --- | --- |
| `star` 星标收藏 | 私有链接与资料登记，可选个人 GitHub Star | 否 |
| `fork` Fork | 研究、二次开发；实际创建需确认公开可见及授权 | 仅在 Fork 实际创建后 |
| `mirror` 独立镜像 | 使用独立私有仓库保存可达 Git 历史 | 仅在正式推送并核验后 |
| `snapshot` 历史快照 | 历史归档计划；通过镜像和归档任务实际保存 | 登记本身不保存 |

## 快速开始

1. 打开 [RepoVault](https://repovault.abyssinian-pulsar.workers.dev/)，完成 Cloudflare Access 验证（如要求）。
2. 输入独立访问密钥，选择本次会话、1 天、7 天、30 天或自定义 1–90 天。Access 的有效期独立计算。
3. 首页添加资源，或进入资源库批量添加。
4. 选择保存方式、填写分类和标签。仅收藏无需创建远程仓库。
5. 在管理页打开对应项目；如需备份，按验证、正式推送、归档的流程执行。
6. 在任务详情核对实际结果；在设置 → 帮助与常见问题中查看操作指南。

iPhone 用户可在 Safari 分享菜单中选择“添加到主屏幕”。外观设置可独立调整颜色模式与主题色；如旧 PWA 图标未更新，可重新添加快捷方式。

## AI 智能批量导入

入口：**资源库 → 批量添加**。

标准格式：每行一个项目，分号分隔字段，等号连接字段和值，竖线分隔标签。

```text
https://github.com/ollama/ollama;分类=人工智能;标签=LLM|本地AI;方式=star;备注=本地模型运行工具
https://github.com/vinzent03/obsidian-git;分类=笔记管理;标签=Obsidian|Git;方式=star;备注=笔记版本管理
```

| 字段 | 规则 |
| --- | --- |
| 链接 | 标准 GitHub owner/repo 地址 |
| 分类 | 独立填写；未指定则使用表单默认值 |
| 标签 | 多个标签以 `|` 或逗号分隔 |
| 方式 | star / fork / mirror / snapshot，默认 star |
| 备注 | 简短用途；字段值不得包含分号或换行 |

普通 GitHub 链接仍可导入。每次最多 N 条（1–1000），规范化数据最多 512 KiB。预览不会写入业务记录；已有链接不会覆盖，同批冲突或格式错误需先修正。批量登记不会自动创建仓库、Star 或触发 Actions。

<details>
<summary><strong>复制给 ChatGPT 或其他 AI 的提示词</strong></summary>

```text
请逐一核实我提供的 GitHub 仓库链接，按真实项目用途整理分类和标签。
输出纯文本，每行一个项目：
链接;分类=分类名称;标签=标签1|标签2;方式=star;备注=简短用途
方式可选 star、fork、mirror、snapshot，默认 star。
统一同类项目的分类名称，不编造资料，不确定时分类填 other。
字段值不得包含分号或换行，重复链接合并。
不要添加序号、Markdown 代码围栏或额外解释。
以下是需要整理的 GitHub 链接：
```

</details>

网站的帮助中心也有标准格式、示例和一键复制提示词；AI 生成的信息需要人工核实。

## 独立镜像与发行归档

<img src="docs/assets/backup-workflow.svg" alt="从资源登记、克隆验证到独立镜像与发行归档的流程图" width="100%">

### 代码备份

入口：管理 → 独立镜像 → 项目详情 → 验证镜像。

- 验证成功后准备独立私有目标，核对来源标记、仓库身份和目标 Actions 是否关闭。
- 明确确认正式推送，使用非强制、原子推送保存分支与标签，不主动删除目标引用。
- 在代码备份 / 同步详情核对实际推送步骤和 GitHub 目标；历史成功不表示当前引用仍然一致。
- 检查更新并按需手动同步；历史冲突不通过强推解决。

### 发行文件备份

入口：管理 → 发行文件备份 → 选择已完成代码备份的项目。

| 范围 | 行为 |
| --- | --- |
| 全部发行版 | 逐版本独立归档，单次最多 100 版 |
| 仅最新正式版 | 读取 GitHub 官方 latest，不含预发行 |
| 指定版本 / 附件 | 勾选最多 20 个版本或备份单个附件 |

每个快照上限 512 MiB；超限版本按附件拆分，单个文件超过 512 MiB 仍不支持。每次任务尝试下载总预算 4 GiB、运行时间 60 分钟。额度不足时分批处理。

发行快照发布到私有镜像的 Releases，使用清单记录原始附件名、大小和 SHA-256。失败不会删除此前保存的快照；批次索引存在不代表全部成功。归档历史可继续备份（核验已有附件），批次执行器现已加入按附件核验和复用机制（真实续备尚待验收）；可重新选择全部或指定版本，已匹配附件不重复上传。单附件直接入口仍未接入去重。

### 独立恢复

成功代码备份任务提供 [独立恢复验证工作流](https://github.com/OpenSource-Vault/vault-sync/actions/workflows/recovery-check.yml)。从私有镜像重新克隆、离线再克隆、检查 Git 对象和引用；真实执行仍待验收。

Git 镜像不等于 GitHub 全站数据备份。LFS 实际对象、Release 附件、Issues、Pull Requests、Wiki 等需独立处理。当前远端 LFS 未启用。请仅备份有权复制的内容并遵守原项目许可。

## 数据与安全

| 保护 | 实现 |
| --- | --- |
| 访问控制 | Cloudflare Access + RepoVault 服务端访问密钥 |
| 会话 | 可撤销 HttpOnly、Secure、SameSite Cookie；D1 存储摘要而非原始密钥 |
| 凭据 | Worker / Actions Secrets 独立配置，不提交到仓库 |
| 写入保护 | 同源检查、显式确认、目标身份核验、活动任务防重 |
| 数据导出 | 资源 JSON / CSV / Markdown；业务 JSON 备份独立入口 |
| 数据恢复 | SHA-256 预检、仅补入缺失资源、默认暂停、不重放任务 |
| 操作日志 | 尽力记录管理请求，不记录密钥和请求正文 |

业务备份上限 2000 行、1 MiB，超限拒绝生成不完整文件。导出包含业务记录，不含 Token、会话、Git 对象或附件实体。历史任务、元数据和监控设置作为迁移参考，不直接恢复为已成功的任务。SHA-256 校验不是加密或数字签名。

## 技术架构

<img src="docs/assets/architecture.svg" alt="Cloudflare Access、Workers、D1、GitHub Actions、私有镜像与索引的关系" width="100%">

| 层级 | 技术 | 职责 |
| --- | --- | --- |
| 客户端 | HTML / CSS / JavaScript / PWA | 移动端管理、搜索、预览和任务交互 |
| API | TypeScript / Cloudflare Workers | 访问控制、D1 操作、GitHub API、任务协调 |
| 存储 | Cloudflare D1 | 资源、会话摘要、任务、监控、日志 |
| 执行器 | GitHub Actions / Python / Git | 克隆、推送、附件归档、完整性校验 |
| 长期副本 | 独立私有 GitHub 仓库与 Releases | 保存 Git 引用和已上传附件 |
| 独立索引 | JSON / JSON Schema | 资源登记规范；尚未与 D1 自动同步 |

### 主要目录

```text
repovault/
├── src/
│   ├── index.ts          # Worker 路由
│   ├── ui.ts             # 移动端页面与交互
│   ├── pwa.ts            # Manifest / 图标 / Service Worker
│   ├── auth.ts           # 登录会话
│   ├── resources.ts      # 资源登记
│   ├── management.ts     # 批量导入 / 搜索 / 项目资料
│   ├── github.ts         # GitHub 读取
│   ├── public-github.ts  # 公开 API 限流回退
│   ├── jobs.ts           # 镜像任务
│   ├── targets.ts        # 私有目标身份
│   ├── monitor.ts        # 上游检查
│   ├── archives.ts       # 发行归档任务
│   └── backup.ts         # 业务备份与恢复
├── migrations/           # D1 数据结构
├── tests/                # 自动化回归测试
├── docs/                 # 使用、部署、开发和验收文档
│   └── assets/           # README 插图（本地 SVG）
├── package.json
└── wrangler.toml
```

## 本地开发与部署

需要 Node.js 22.13+、Git 和 Cloudflare 账户。克隆自己有权访问的项目后执行：

```bash
npm install
npm run check
npm test
npm run build:check
npm run dev
```

生产环境使用 GitHub main 与 Cloudflare Workers Builds 自动部署。自行部署时应创建独立 D1、替换配置中的数据库 ID、核对迁移记录、配置专用 Access 策略及 Secrets；不得直接将本项目生产绑定用于新实例。

| 凭据名称（非值） | 位置 / 用途 |
| --- | --- |
| REPOVAULT_ACCESS_KEY | Worker；管理登录 |
| GITHUB_READ_TOKEN | Worker；读取组织与目标引用 |
| GITHUB_ACTIONS_TOKEN | Worker；vault-sync 工作流提交与核对 |
| GITHUB_MIRROR_ADMIN_TOKEN | Worker；目标身份与可选自动建仓 |
| VAULT_MIRROR_TOKEN | vault-sync Actions；向授权镜像推送与归档 |
| GITHUB_STAR_TOKEN | Worker；可选个人星标授权 |

不要发送或提交凭据值。权限应遵循最小授权原则，自动建仓需要特别审慎评估组织管理权限。详见 [部署说明](docs/DEPLOYMENT.md) 与 [目标管理](docs/TARGETS.md)。

生产 D1 已包含 0001–0009 的业务结构，部分迁移通过管理 API 执行；不可盲目重放非幂等 ALTER TABLE。定时触发器当前关闭，保持免费配置，不擅自开通付费服务。

## 关联项目

| 项目 | 职责 | 入口 |
| --- | --- | --- |
| **RepoVault** | 网站、API、资源与任务管理 | [当前仓库](https://github.com/OpenSource-Vault/repovault) · [网站](https://repovault.abyssinian-pulsar.workers.dev/) |
| **Vault Sync** | Git 镜像、发行归档、恢复工具及 Actions | [仓库](https://github.com/OpenSource-Vault/vault-sync) · [归档说明](https://github.com/OpenSource-Vault/vault-sync/blob/main/docs/REMOTE-ARCHIVE.md) |
| **OpenSource Index** | 独立资源索引、JSON Schema、管理规范 | [仓库](https://github.com/OpenSource-Vault/opensource-index) · [管理规范](https://github.com/OpenSource-Vault/opensource-index/blob/main/docs/POLICY.md) |
| **OpenSource-Vault** | 组织及授权的独立镜像仓库 | [组织主页](https://github.com/OpenSource-Vault) |

关联仓库为私有资源时需使用已授权 GitHub 账号访问。OpenSource Index 不等于当前 D1 资源库，二者尚未自动同步。资源库 → 独立索引备份已提供一致性快照预览、摘要和同一文件下载。v1.0.0 将 Index 升级为独立业务档案与恢复索引，具体见 [接入方案](docs/INDEX-INTEGRATION.md)。

## 当前状态与开发路线

| 验收项目 | 状态 |
| --- | --- |
| 最新功能部署（2026-11-30） | 77/77 自动化测试通过、Workers Builds 成功 |
| 独立 Git 镜像首次推送 | 真实成功 |
| 逐版本发行归档 | 真实部分成功；已修复限流处理，待再次实测 |
| 真实增量同步与独立恢复 | 待验收 |
| 数据导出、导入与移动端完整联调 | 已实现，仍需完整实测 |
| 公开 Fork、个人 Star | 可选授权功能，未完整验收 |
| 定时调度 | 账户免费 Cron 名额已满，关闭 |
| 远端 LFS | 未启用 |

| 版本 | 主要目标 |
| --- | --- |
| **v1.0.0** | 归档清单、断点续备、去重、失败分类、真实恢复、OpenSource Index 独立档案接入和稳定发布 |
| v1.1.0 | 分类 / 标签管理、批量编辑、置顶和浏览记录 |
| v1.2.0 | 增量监控、发行更新、受控自动化备份 |
| v1.3.0 | GitHub 在线搜索、项目发现和同类项目 |
| v1.4.0 | 可选 AI 分析、分类、翻译和比较 |
| v1.5.0 | 个人项目笔记、知识关联、Obsidian 工作流 |
| v2.0.0 | 统一开源资源发现、管理、备份及知识库 |

以上为规划而非已实现功能。详见 [开发路线图](docs/ROADMAP.md) 与 [发布验收清单](docs/RELEASE-CHECKLIST.md)。

## 文档索引

| 文档 | 内容 |
| --- | --- |
| [HELP.md](docs/HELP.md) | 34 项内置帮助、操作与常见问题 |
| [DEPLOYMENT.md](docs/DEPLOYMENT.md) | 部署与配置参考（含早期历史） |
| [JOBS.md](docs/JOBS.md) | 镜像任务状态与权限 |
| [TARGETS.md](docs/TARGETS.md) | 独立镜像目标安全 |
| [MONITOR.md](docs/MONITOR.md) | 更新检查与调度限制 |
| [BACKUP.md](docs/BACKUP.md) | 业务数据导出、恢复与迁移 |
| [INDEX-INTEGRATION.md](docs/INDEX-INTEGRATION.md) | OpenSource Index 接入设计与验收合同 |
| [ROADMAP.md](docs/ROADMAP.md) | 后续版本与验收目标 |
| [RELEASE-CHECKLIST.md](docs/RELEASE-CHECKLIST.md) | 实际验证证据及正式版门槛 |
| [DEVELOPMENT.md](docs/DEVELOPMENT.md) | 独立开发日记与历史决策 |

---

<div align="center">

**RepoVault · OpenSource-Vault**

Collect thoughtfully. Preserve independently. Verify before trusting.

[打开资源库](https://repovault.abyssinian-pulsar.workers.dev/) · [返回顶部](#repovault--开源资源库)

</div>


## I2 独立索引手动同步（候选）
资源库 → 独立索引备份 → 检查仓库连接 → 生成预览 → 确认备份至 GitHub。新增专用 Worker Secret GITHUB_INDEX_TOKEN：fine-grained PAT，组织 OpenSource-Vault，仅 opensource-index，Contents 读写、Metadata 读取；不复用其他管理令牌。固定仓库 ID/私有身份/main 分支校验；服务器重新读取 D1 并核验15分钟内预览摘要，按 snapshots/<内容SHA256>.json 排他创建，不提供更新 SHA，上传后回读原始校验及内容摘要。同内容已存在时复用；不确定结果仅核对，不自动重发。连接成功仅证明读取及身份，不证明写权限。尚未配置专用令牌或真实写入生产数据；历史列表/比较网页与自动调度后续实现。


## I3 历史快照与恢复（候选）
资源库 → 独立索引备份 → 历史快照与恢复。按 GitHub 路径提交历史分页（每页6提交、最多100页）；记录新增、修改或删除，打开时重新核验当前 main 上的内容，而不是宣称历史提交仍可恢复。支持下载、与当前 D1 或同页其他快照比较资源链接及字段变化、恢复缺失资源。差异仅展示每类前50条并给完整计数；历史任务不重放，新增资源暂停。删除的快照需在 GitHub 人工检查历史提交。专用令牌已确认绑定，首次真实同步及手机端历史操作仍待用户登录确认；本次无生产数据写入或新权限。


## I4 镜像与发行核验证据（候选）
资源库 → 独立索引备份 → 镜像与发行备份清单。按已成功推送的项目选择；重新核验私有目标身份、默认分支提交、每页5个远端 Release 的发布状态及 manifest SHA-256、附件 ID/大小/远端 digest。草稿、无效、网络错误分开；批次索引不等于附件完整；只统计本页副本（可能重复），不计算上游覆盖率。清单下载限1 MiB，跳转仅信任指定 HTTPS 资产主机且不转发令牌。确认保存时重读远端并比较内容摘要，固定 catalogs/<SHA256>.json 创建及回读，不覆盖，不保存附件实体。已有令牌即可使用；真实核验/保存待实测，不自动调度或写入生产数据。首次 Index 已出现实际快照提交 c33db47，恢复验收仍待完成。


## I5 手动增量检查与提醒（候选）
资源库 → 独立索引备份 → 同步与更新提醒。手动检查当前九表业务内容指纹对应的私有快照，并回读核验；不存在对应文件时提示预览确认，403/连接异常为待核验。同步尝试及最近确认时间保存在独立运行状态表，不纳入业务快照，避免状态更新引发重复备份。已完成正式镜像的项目可手动检查 GitHub 最新正式版，首次建立基准，ID 或 tag 变化保留提醒至用户确认；404/限流保留上次信息，不表示仓库或发行删除。仅检查 latest，不检测预发行、旧附件修改或实际归档覆盖率。0010 新增两张运行状态表，无覆盖业务数据。未启用定时调度、自动上传或新权限；自动频率设置等实际调度可用后再开放。


## 项目级完整性与续备（候选）
资源库 → 独立索引备份 → 项目备份完整性，或发行文件备份范围选择页。分请求扫描最多100个私有 Release（含非归档）、100个上游发行版、每版最多100附件、总500附件；逐附件比对发行ID、附件ID、大小和当前上游 SHA-256。缺少摘要、扫描不完整及错误均不认定缺失；完整扫描仍仅是非原子观察。显示附件/版本覆盖、已匹配容量和私有副本容量（含重复内容）。可勾选最多20个待处理版本提交原确认归档流程；不会自动上传。恢复链接提供只读 Git 恢复与发行附件恢复工作流；实际执行待用户发起。保持自动调度关闭，不发布稳定版标签。
