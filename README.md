<div align="center">

<img src="docs/assets/repovault-banner.svg" alt="RepoVault — 私有开源资源管理与独立备份中心" width="100%">

# RepoVault · 开源资源库

**把分散的 GitHub 收藏整理成自己的长期资源库，把重要项目保存为可独立恢复的备份。**

![Version](https://img.shields.io/badge/version-1.6.0--rc.1-536f62?style=flat-square)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat-square)
![Cloudflare](https://img.shields.io/badge/Cloudflare-Workers%20%2B%20D1-F38020?style=flat-square)
![GitHub Actions](https://img.shields.io/badge/GitHub-Actions-24292f?style=flat-square)
![PWA](https://img.shields.io/badge/mobile-PWA-769e8d?style=flat-square)

[打开网站](https://repovault.abyssinian-pulsar.workers.dev/) · [使用指南](docs/HELP.md) · [后续开发计划](docs/FUTURE-PLAN.md) · [开发路线](docs/ROADMAP.md) · [关联项目](#关联项目) · [验收记录](docs/RELEASE-CHECKLIST.md)

</div>

> **v1.3.2-rc.1 已发行及生产部署（145项回归、六组双浏览器；匿名 HTTP 受重定向限制）；v1.4.0 与 v1.5.0 联合开发为 v1.5.0-rc.1。** 正式稳定源码版仍为 v1.2.5；本轮候选部署以实际记录为准。
>
> 资源库新增项目索引、筛选导出、月度更新预览与历史；详见 [v1.3.1 验收](docs/ACCEPTANCE-1.3.1.md)。

---

## 三个仓库，一套体系

| [RepoVault](https://github.com/OpenSource-Vault/repovault) | [Vault Sync](https://github.com/OpenSource-Vault/vault-sync) | [OpenSource Index](https://github.com/OpenSource-Vault/opensource-index) |
| --- | --- | --- |
| 管理端 · Workers + D1 | 执行端 · Git + Python + Actions | 档案端 · JSON + Node.js |
| 收藏、搜索、任务与状态 | 镜像、发行归档与独立恢复 | 业务快照、比较与恢复 |

[使用手册](docs/HELP.md) · [版本说明](docs/RELEASE-1.5.0-rc.1.md) · [GitHub Releases](https://github.com/OpenSource-Vault/repovault/releases) · [实际验收](docs/ACCEPTANCE-1.5.0.md)

## 目录

- [项目介绍](#项目介绍)
- [界面预览](#界面预览)
- [核心功能](#核心功能)
- [快速开始](#快速开始)
- [AI 智能批量导入](#ai-智能批量导入)
- [独立镜像与发行归档](#独立镜像与发行归档)
- [独立索引备份与完整性](#独立索引备份与完整性)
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
| 资源总览、快捷操作、最近任务 | 内容优先列表、分类标签、筛选、批量导入与导出 | 备份、任务证据、核验和恢复 | 安全、外观、数据与帮助 |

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
| 发行文件 | 全部 / 最新正式版 / 指定版本或附件、原名兼容、原始发行说明、分批归档与 SHA-256 清单 |
| 任务管理 | 工作流提交、运行对账、失败与部分成功提示、归档索引 |
| 数据安全 | JSON 业务备份、校验与非覆盖式恢复、操作日志 |
| 个性化 | 多主题、自定义配色、可选登录期限、PWA、43 项帮助问答 |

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

入口：**资源库 → 批量导入**。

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

普通 GitHub 链接仍可导入；候选解析器兼容代码围栏、常见列表前缀、全角分隔符及仓库子页面，可拆分可识别的同行记录；明确的非 GitHub 链接跳过并提示。每次最多 N 条（1–1000），规范化数据最多 512 KiB。预览不会写入业务记录；已有链接不会覆盖，同批冲突或格式错误需先修正。批量登记不会自动创建仓库、Star 或触发 Actions。

<details>
<summary><strong>复制给 ChatGPT 或其他 AI 的提示词</strong></summary>

```text
请逐一核实我提供的 GitHub 仓库链接，按真实项目用途整理分类和标签。

输出格式：
https://github.com/OWNER/REPO;分类=分类名称;标签=标签1|标签2;方式=star;备注=简短用途

要求：

* 所有结果放在同一个纯文本代码块中。
* 每个仓库独占一行，必须保留真实换行符。
* 使用英文半角分号、等号和竖线。
* 方式可选 star、fork、mirror、snapshot，默认 star。
* 自动将 GitHub 链接规范化为仓库根地址。
* 排除非 GitHub 仓库链接。
* 重复仓库自动合并。
* 不得编造资料，不确定时分类使用 other，并注明待核实。
* 字段值不得包含分号或换行。
* 代码块之外不要输出任何内容。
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

发行快照发布到私有镜像的 Releases，使用清单记录原始附件名、大小和 SHA-256。失败不会删除此前保存的快照；批次索引存在不代表全部成功。归档历史可继续备份（核验已有附件），批次执行器现已加入按附件核验和复用机制（已有真实附件复用只读验收）；可重新选择全部或指定版本，已匹配附件不重复上传。单附件入口与批次统一核验复用；根归档清单链接指向实际子快照或已保存副本。

### 独立恢复

成功代码备份任务提供 [独立恢复验证工作流](https://github.com/OpenSource-Vault/vault-sync/actions/workflows/recovery-check.yml)。从私有镜像重新克隆、离线再克隆、检查 Git 对象和引用；实际独立 Git 恢复及一份真实附件恢复已通过。

Git 镜像不等于 GitHub 全站数据备份。LFS 实际对象、Release 附件、Issues、Pull Requests、Wiki 等需独立处理。当前远端 LFS 未启用。请仅备份有权复制的内容并遵守原项目许可。

## 独立索引备份与完整性

入口：资源库 → 更多 → 独立索引备份。OpenSource Index 是私有、可版本化的业务档案，不是第二个实时数据库。

| 功能 | 使用方法 |
| --- | --- |
| 手动同步 | 检查连接 → 生成预览 → 确认备份至 GitHub；相同内容回读核验、不重复创建 |
| 历史快照与恢复 | 查看提交历史、核验当前文件、下载、资源字段差异、恢复缺失资源（默认暂停） |
| 镜像与发行备份清单 | 核验目标、默认分支、每页归档摘要和附件；确认保存证据至 Index catalogs/ |
| 项目备份完整性 | 分请求扫描当前公开发行与私有归档；按 ID、大小、SHA-256 比对，选择最多20个待处理版本续备 |
| 同步与更新提醒 | 手动检查业务快照及 latest 正式版；已授权项目可周期检查 |

首份 Index 快照已从真实私有仓库独立校验（15行、1资源、0警告）。覆盖率受扫描上限与接口状态限制，不代表实际附件重新下载；未知不视为缺失。Git 及发行文件的独立恢复须执行对应工作流。详见 [当前验收报告](docs/FINAL-ACCEPTANCE.md)。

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
| 独立索引 | JSON / JSON Schema | 独立业务快照、历史版本与归档核验证据；手动同步 |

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
│   ├── backup.ts         # 业务备份与恢复
│   ├── index-sync.ts     # 独立索引提交与历史
│   ├── inventory.ts      # 远端归档核验
│   └── sync-status.ts    # 手动增量状态与发行提醒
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
| GITHUB_INDEX_TOKEN | Worker；仅 Index 仓库 Contents 读写、Metadata 读取 |
| GITHUB_STAR_TOKEN | Worker；可选个人星标授权 |

不要发送或提交凭据值。权限应遵循最小授权原则，自动建仓需要特别审慎评估组织管理权限。详见 [部署说明](docs/DEPLOYMENT.md) 与 [目标管理](docs/TARGETS.md)。

生产 D1 已包含 0001–0010 的业务结构，部分迁移通过管理 API 执行；不可盲目重放非幂等 ALTER TABLE。定时触发器当前关闭，保持免费配置，不擅自开通付费服务。

## 关联项目

| 项目 | 职责 | 入口 |
| --- | --- | --- |
| **RepoVault** | 网站、API、资源与任务管理 | [当前仓库](https://github.com/OpenSource-Vault/repovault) · [网站](https://repovault.abyssinian-pulsar.workers.dev/) |
| **Vault Sync** | Git 镜像、发行归档、恢复工具及 Actions | [仓库](https://github.com/OpenSource-Vault/vault-sync) · [归档说明](https://github.com/OpenSource-Vault/vault-sync/blob/main/docs/REMOTE-ARCHIVE.md) |
| **OpenSource Index** | 独立业务快照、历史恢复、备份核验证据 | [仓库](https://github.com/OpenSource-Vault/opensource-index) · [管理规范](https://github.com/OpenSource-Vault/opensource-index/blob/main/docs/POLICY.md) |
| **OpenSource-Vault** | 组织及授权的独立镜像仓库 | [组织主页](https://github.com/OpenSource-Vault) |

关联仓库为私有资源时需使用已授权 GitHub 账号访问。OpenSource Index 不等于当前 D1 资源库；支持逐项目授权的成功后快照同步及月度目录，非实时双向数据库。资源库 → 更多 → 独立索引备份支持手动远程同步、快照历史、差异比较、非覆盖式恢复、逐页备份证据与项目覆盖率；首份真实快照已独立校验，具体见 [接入方案](docs/INDEX-INTEGRATION.md)。

## 当前状态与开发路线

| 验收项目 | 状态 |
| --- | --- |
| 最新已验收功能部署 | v1.2.1–v1.2.4 阶段 CI 通过；最终生产部署与正式发行待核对 |
| 独立 Git 镜像首次推送 | 真实成功 |
| 逐版本发行归档 | 历史批次7完整、1部分、12未成功；真实已有附件复用只读通过；未完成归档仍需续备 |
| 真实增量同步与独立恢复 | 已通过（Git、一个真实附件、Index 隔离资源恢复） |
| 数据导出、导入与移动端完整联调 | 已实现，仍需完整实测 |
| 公开 Fork、个人 Star | 可选授权功能，未完整验收 |
| 定时调度 | 生产每5分钟；逐项目授权及非零周期才持续检查 |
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

v1.2.5 发行准备完成后暂停功能开发，生产全局调度已开启，但仍需逐项目授权及周期设置。详见 [开发路线图](docs/ROADMAP.md) 与 [发布验收清单](docs/RELEASE-CHECKLIST.md)。

## 文档索引

| 文档 | 内容 |
| --- | --- |
| [HELP.md](docs/HELP.md) | 39 项内置帮助、操作与常见问题 |
| [DEPLOYMENT.md](docs/DEPLOYMENT.md) | 部署与配置参考（含早期历史） |
| [JOBS.md](docs/JOBS.md) | 镜像任务状态与权限 |
| [TARGETS.md](docs/TARGETS.md) | 独立镜像目标安全 |
| [MONITOR.md](docs/MONITOR.md) | 更新检查与调度限制 |
| [BACKUP.md](docs/BACKUP.md) | 业务数据导出、恢复与迁移 |
| [INDEX-INTEGRATION.md](docs/INDEX-INTEGRATION.md) | OpenSource Index 接入设计与验收合同 |
| [ROADMAP.md](docs/ROADMAP.md) | 后续版本与验收目标 |
| [FINAL-ACCEPTANCE.md](docs/FINAL-ACCEPTANCE.md) | 最新实际验收、剩余操作与正式版门槛 |
| [RELEASE-CHECKLIST.md](docs/RELEASE-CHECKLIST.md) | 实际验证证据及正式版门槛 |
| [DEVELOPMENT.md](docs/DEVELOPMENT.md) | 独立开发日记与历史决策 |

---

<div align="center">

**RepoVault · OpenSource-Vault**

Collect thoughtfully. Preserve independently. Verify before trusting.

[打开资源库](https://repovault.abyssinian-pulsar.workers.dev/) · [返回顶部](#repovault--开源资源库)

</div>



## 智能资源管理（v1.1 候选）

### 怎样使用智能资源管理？

- **入口：** 资源库（直接浏览）；读取整个资源库并按页浏览，不限于已加载的首页记录。
- **分类：** 输入父级或父级 / 子级，选择图标并确认保存；已有分类不被自动改名。点击分类浏览项目，父级筛选包含子级。
- **标签：** 输入标签名称、选择颜色；点击标签筛选精确匹配。移除配置只删除样式，不删除项目字段。
- **置顶：** 项目卡片点击置顶或取消；置顶优先排序，可按置顶状态筛选。

### 如何批量编辑和合并标签？

- **选择：** 勾选项目（跨页最多100个）；更换筛选会清空选择。
- **编辑：** 展开批量管理，选择移动分类、添加/移除/替换标签；先预览变更，再明确确认。
- **合并：** 填写完整来源和目标标签名，预览全部匹配记录；移动整个分类只匹配该分类本身，不自动移动子级。
- **保护：** 原始值变化会要求重新预览；保留备注、保存方式和状态，不触发备份。

### 如何保存和恢复分类图标、标签颜色与置顶？

- **快照：** 有资源库配置时业务备份采用 v2，旧 v1 九表快照仍可核验。
- **恢复：** 预览显示缺失资源及配置，确认只补入缺失项；已存在配置不覆盖，新增资源暂停。
- **边界：** 恢复不重放历史任务、不恢复令牌；若两步恢复中断，可安全重试。


## v1.1 全站 UI 重构候选

- 资源库直接浏览，分类与标签编辑分离到子页面；线性图标通过原有 Emoji 存储值映射，旧快照格式不变。
- 默认隐藏筛选表单和多选框；支持列表、紧凑、网格视图、筛选条件提示、分类移动及标签合并预览。
- 首页显示真实资源总数和分类、标签数量；组织仓库统计独立折叠。管理页聚焦备份与恢复入口，设置分组。
- 新增模拟服务端的 Chromium 浏览器验收；不连接生产库、不执行写入。通过 CI 后才部署；实际 iPhone Safari/PWA 验收仍需用户操作。
- 完整分类重命名（含子级及样式迁移）、标签关联删除、批量置顶与导出、全部任务详情独立重构以及生产 v2 快照恢复不在本批次完成范围内。


## 分类与标签生命周期（v1.1 开发）

- 管理分类 → 编辑 → 重命名 / 合并：子分类与样式随迁移，目标已有样式优先；删除分类必须选择迁移目标，所有关联资源保留。
- 管理标签 → 编辑 → 重命名 / 合并或删除标签关联：完整名称匹配，不影响其他标签；删除样式与删除关联分开。
- 资源库 → 选择 → 更多操作：支持批量置顶、取消置顶和选中资源 JSON、CSV、Markdown 导出（最多100项）。导出不含源码和附件。
- 资源字段和配置使用 D1 batch 原子事务；确认前预览，变更时拒绝旧计划。沿用 v2 快照结构。
- 任务详情增加证据状态区，未保存独立恢复结果不宣称通过。浏览器使用隔离数据，真实手机和生产恢复仍待验收。


### 自动化备份中心（v1.2 候选）

管理 → 自动化备份：首次备份队列、逐项目后台授权、增量检查、站内通知、Index 同步和可选 Bark。D1 0012–0014 已迁移；生产 Cron 每5分钟检查一次，逐项目授权仍默认关闭，需确认实际部署与真实验收。可选 Secret `BARK_DEVICE_KEY`（固定 api.day.app，通用状态）；既有 Index 专用令牌仍必须核实实际写权限。自动提交最多10次/24小时，失败归档最多2次重试，不强推、不删历史，不将元数据检查等同于附件字节恢复。队列、通知和调度策略不纳入可恢复业务快照，防止恢复后误执行。


## 月度 Markdown 项目索引（v1.2.3 候选）

在 [OpenSource Index 项目目录](https://github.com/OpenSource-Vault/opensource-index/tree/main/progress) 按用途查找原仓库、私有镜像及归档入口。每月通过现有 Cron 刷新，人工说明单独维护，不将登记或历史成功冒充完整备份；见 [月度目录说明](docs/MONTHLY-CATALOG-1.2.3.md)。真实调度及生产写入待验收。


## 批量备份快速指南

进入管理 → 自动化备份，粘贴1–20个 GitHub 仓库根地址，选择策略、重试次数和周期；勾选后台授权，预览并确认。队首完成后再推进下一项。未开始的任务可排序，安全跳过仅限未开始或已有已确认失败证据的任务；未知远端结果必须先核对。全局 Cron 开启不代表所有项目持续监控；周期为仅首次时不会持续检查。见 [批量备份](docs/BATCH-AUTOMATION-1.2.1.md)、[队列控制](docs/QUEUE-MANAGEMENT-1.2.2.md)、[归档核验](docs/INTEGRITY-1.2.4.md)、[综合验收](docs/ACCEPTANCE-1.2.5.md)。


## 本轮开发冻结

本轮功能以 v1.2.5 为发行目标。正式 Release 以 GitHub 实际发布记录为准；确切 main 提交的 CI 验收通过后由 [发布工作流](https://github.com/OpenSource-Vault/repovault/actions/workflows/publish-v1.2.5.yml)。后续版本任务已完整归档至 [后续开发计划](docs/FUTURE-PLAN.md)，目前不启动 v1.3.0。现有授权、调度、数据与服务保持原状。


### v1.2.6 发行仓库维护

[开发计划与验收范围](docs/RELEASE-AWARENESS-1.2.6.md) · 先完成原始发行信息、兼容命名与备份覆盖率，v1.3+ 不提前启动。候选代码未合并前不代表上线。


### v1.2.6 发布候选

新增可核验 Git 分支/标签覆盖、原始发行信息、原名下载映射、发行优先设置及帮助。正式发行仍以实际 Release 为准；详见 [验收清单](docs/ACCEPTANCE-1.2.6.md)。


## v1.3.0 A · 项目发现首批（候选）

用户明确要求继续 v1.3.0，基线 v1.2.6-rc.1 已正式预发行。独立发现入口：实时 GitHub 公共仓库搜索、结构化语言/主题/开发者/星标/推送日期筛选、相关度/星标/更新排序、每页20项（最多前1000）、公开身份过滤、限流提示、原始项目资料预览、跨页选择最多100项、原有批量预览/确认/去重登记。只登记本地，不调用远端 Star/Fork/镜像，不开启授权或后台任务。搜索不持久化；已有资源、策略、数据库结构保持不变。热门/相似、关注与搜索历史属于后续批次。前版真机和实际发行优先周期验收仍未完成，不能因新版本开发视为通过。


## v1.3.0 B · 智能发现（候选）

A 阶段 133/133 回归、6组双浏览器通过，PR #19 已合并并获生产构建成功（15854c4f-2f9a-40e9-b930-c45c94e5e001）。B 阶段：最近30天推送且至少100星按累计星标排序（非实时增长榜）、90天内新建且至少10星按累计星标排序、8个用途主题探索、从参考公开仓库实时确认主题/主要语言并查找相似候选，排除参考仓库；所有推荐可预览、选择并确认登记。点击才读取，无后台爬取、无AI费用、无新增数据库表或令牌。说明排序依据，限流提示建议重试时间，不自动重试。后续 C/D 仍待开发；物理设备与生产登录交互仍待验收。


## v1.3.0 C/D · 个人发现与全站界面整理（候选）

B阶段135项回归及双浏览器通过，PR #20 已合并。C/D：0016 增加独立个人发现表，关注、保存搜索、显式启用本页历史、待处理/已浏览记录；关注对象手动检查最近20个公开仓库（首次基线，后续变化，5分钟冷却），站内未读变化可确认清除。不是完整事件流或后台推送，不增加Cron、Token、付费服务，不启动远端Star/Fork/备份。个人发现记录有容量限制，暂不纳入原业务快照/Index，避免恢复后误启用或泄露历史。UI重构：首页两项主操作+其他折叠，资源库分类标签按需展开、工具按整理/数据分组，发现三个页签、批量栏仅选中后出现，管理入口分组，设置直接进入的数据页返回设置，账户内入口返回账户；发现来源回调恢复原页及筛选、分页、滚动。浏览器测试覆盖首页/资源库返回、工具与设置导航。尚需生产迁移、真实登录操作和物理设备验收；不宣称稳定发行。


## v1.3.0 · App 化单入口精修

首页只保留项目发现作为主动功能入口，资源库负责添加/批量导入/全库筛选，移除资源库项目发现及更多。管理页四个默认折叠分组：按保存方式管理、任务记录、核验与恢复、资源工具。资源工具统一承载分类管理、标签管理、导出资料、独立索引备份。管理主入口保留自动化备份、发行归档、监控与同步；独立镜像在按保存方式管理，恢复验证在代码任务详情。移除重复的索引核验按钮、账户内数据/日志重复项及首页添加等快捷按钮；保留项目详情的上下文操作和帮助文档指路。底部导航跟随实际所属模块，管理分类/标签嵌套返回上一级，回到管理时保留折叠状态；首页发现返回首页。无数据库、定时器、权限或备份策略变更。实际 iOS App 封装及真机验收仍未完成。


## v1.3 · 统一 App 设计系统

参考官方 Apple HIG（https://developer.apple.com/design/human-interface-guidelines/layout 与 lists-and-tables、tab-bars）、Google Material 3（https://developer.android.com/design/ui/mobile/guides/components/material-overview）、GitHub Primer（https://primer.style/product/ui-patterns/progressive-disclosure/）、Microsoft Fluent 2（https://fluent2.microsoft.design/components/web/react/core/accordion/usage/）。采用有限主导航、渐进披露、统一右侧 chevron、明确的任务入口和状态反馈。不复制品牌视觉资产。统一设计变量、卡片圆角、行高、层级、移动触控；首页三个指标等宽居中，组织统计为单面板2×2，桌面4列，浏览组织仓库和管理共享折叠样式。自动化首页只显示运行摘要与四个入口：单项备份（手动启动首次自动流程）、批量备份、任务控制、通知。单项与批量各自独立页面、高级选项折叠。取消首页直接展示持久队列；任务控制页按单项展开，完成/跳过收纳，暂停、恢复、安全跳过、核对、周期授权及所有后端约束保留，不删除任何记录，不中止已提交任务。新建备份后显示任务控制或返回概览。实际手机与原生封装仍待验收。


## v1.3.1 · 项目分类与镜像索引

资源库 → 项目索引：分类/标签筛选、原仓库与私有镜像链接、Releases 和归档记录、MD/JSON/CSV 导出。预览不写远端；确认刷新仅更新 `progress/README.md` 的受保护生成区域，核对预览摘要、人工说明 SHA 与目录文件 SHA，写后回读。Git 历史可追溯；并发冲突或不确定写入须重新核对，不自动重复写。原有月度调度、D1、备份权限与任务不变。未知用途不编造，导出不含私人备注字段，成功记录不等于远端实时/完整覆盖。真实登录及首次月度运行待验收。


## v1.3.2 · App 化基础候选

保留四主导航和现有图标，增加移动安全区域与键盘适配、PWA 安装与独立窗口识别、无私人数据的离线启动页、前后台会话核对、网络异常及重定向提示、`/app-info` 版本与协议修订。仅同源网络访问，不自动重放写操作，不缓存私人资料。接口约定见 [APP-API](docs/APP-API.md)，完整验收见 [ACCEPTANCE-1.3.2](docs/ACCEPTANCE-1.3.2.md)。原生导航/签名/IPA、真实 iPhone/iPad、已登录生产验收及实际月度更新仍待核实。


## v1.4.0 + v1.5.0 · AI 与私人知识库联合候选

资源库新增个人知识库 / AI 助手；单一二级入口及资源详情上下文，原四导航不变。公开资料证据、严格 JSON 草稿、人工确认分类标签、JSON 数组批量导入、笔记与版本、关联、收藏阅读、全局搜索、Markdown/JSON 独立导出及非覆盖导入。0017 为独立附加表，不纳入普通业务快照与月度项目索引；须单独备份私人 JSON。在线 AI 默认关闭，明确授权与配置后方可调用，每日3次，不发送私人笔记，不执行远端操作。真实登录、物理设备与模型验收仍保留。详见 [KNOWLEDGE-AI](docs/KNOWLEDGE-AI.md) 及 [ACCEPTANCE-1.5.0](docs/ACCEPTANCE-1.5.0.md)。


## v1.6.0 · 高级备份与恢复候选

v1.4/1.5 联合候选已合并、完成0017迁移、生产部署及发行；149项和六组浏览器通过，匿名 HTTP 仍受访问验证限制。v1.6.0 增强覆盖、SHA-256去重容量、续备范围及容量预检、暂停与未知状态保护、滚动额度、历史独立恢复运行证据。无新增迁移、自动任务或收费服务；超大附件/LFS/实际账单、物理设备和真实生产恢复仍待独立验收。详见 [高级备份说明](docs/ADVANCED-BACKUP.md) 与 [验收报告](docs/ACCEPTANCE-1.6.0.md)。


## v1.7.0 · iPhone / iPad 原生容器候选

v1.6.0-rc.1 已发行、151 项源码与六组双浏览器验收、生产构建及部署核对完成。原生容器位于 `ios/`，SwiftUI + WKWebView 复用现有生产业务，iOS/iPadOS 16+；明确站点/Access 域、外链系统浏览器、WebKit 会话、返回/原生菜单、临时私人文件与分享、后台隐私遮罩。独立 Swift 安全策略测试与 Xcode simulator/device 编译、未签名 IPA 和 SHA-256 工作流。App 发行标签独立，不改后端版本、Access、DB、任务或权限。真实登录、真机签名/安装、文件分享、物理设备验收待验证；不创建开发者证书、订阅或上架。详见 [iOS 工程](ios/README.md) 与 [验收](docs/ACCEPTANCE-1.7.0.md)。

### iOS 发行与验收

[RC2 IPA（未签名）](https://github.com/OpenSource-Vault/repovault/releases/tag/v1.7.0-ios-rc.2) 已正式发行，RC3 增加离线提示、隐私诊断及导出回调隔离。后端仍独立部署；真实账号/MFA、真机导出与会话恢复尚待验证。请以 [iOS 说明](ios/README.md) 和 [验收记录](docs/ACCEPTANCE-1.7.0.md) 为准，不将预发行误认为稳定版。


## v1.8 / v1.9 联合候选

用户要求同批完成两个阶段。统一候选 `v1.9.0-rc.1`：在既有账户与安全子页增加三仓只读状态和恢复预检，独立知识历史、当前 Index 指纹、聚合任务及额度、报告 SHA-256 与导出。保留四主导航、原执行/恢复确认、数据和调度；不新增迁移、付费服务或权限。详见 [维护指南](docs/MAINTENANCE-1.9.md)。真实登录、字节恢复、D1 全量恢复及月度刷新仍独立验收，v2.0.0 未启动。源码和 iOS 发行独立。
