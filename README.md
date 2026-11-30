<div align="center">

# RepoVault

**开源资源管理与独立备份中心**

TypeScript · Cloudflare Workers · D1 · GitHub Actions · Mobile First

[访问平台](https://repovault.abyssinian-pulsar.workers.dev/) · [使用指南与常见问题](docs/HELP.md) · [验收清单](docs/RELEASE-CHECKLIST.md) · [开发日记](docs/DEVELOPMENT.md)

</div>

> 当前版本：**1.0.0-rc.1 发布候选**。并非正式稳定版。未通过真实验收的功能不得视为已完成。

## 项目定位

集中登记、分类、收藏开源项目，使用独立私有 Git 镜像保存可达 Git 历史，并按发行版本或附件保存 Release 文件。普通 Fork 与独立镜像不是同一类备份。

## 功能与验收

| 模块 | 功能 | 当前状态 |
| --- | --- | --- |
| 资源库 | 单个及批量登记、分类、标签、备注、全库搜索 | 已部署；新增功能实机待验收 |
| 收藏与 Fork | 本地收藏、可选个人 Star、显式公开 Fork | 本地登记可用；外部写操作待验收 |
| 独立镜像 | 验证、自动建私有仓库、禁用 Actions、非强制推送 | 首次真实推送成功 |
| 上游同步 | 分支及标签比较、手动同步 | 已部署；真实增量同步待验收 |
| 定时任务 | 可选自动检查与同步 | Cloudflare 免费 Cron 额度已满，关闭 |
| Release | 按版本或附件分批备份、SHA-256、离线恢复 | 旧全量任务超预算失败；分批真实上传待验收 |
| Git LFS | 本地对象清点、归档与恢复 | 远端对象保存未启用 |
| 数据安全 | JSON 业务备份、预检、非覆盖恢复、请求日志 | 已部署；真实下载与恢复待验收 |
| 登录 | Cloudflare Access 与服务端可撤销 Cookie 会话 | 已部署；移动端期限验收待完成 |
| 界面 | 四个底部导航（首页、资源库、管理、设置）、多级页面、浅色/深色、PWA | 已部署；真实浏览器验收待完成 |

## 架构

```mermaid
flowchart LR
 U[授权用户] --> A[Cloudflare Access]
 A --> W[RepoVault Worker]
 W --> D[D1 资源与任务]
 W --> G[GitHub API]
 W --> S[Vault Sync Actions]
 S --> M[私有 Git 镜像]
 S --> R[私有 Release 快照]
```

## 使用入口

首页：资源概览与近期任务。资源库：添加、搜索、分类、导出。管理：保存与镜像（星标、Fork、镜像、快照）及任务中心（验证、代码备份、附件归档）。设置：外观、会话、数据与安全、连接诊断。

镜像流程：登记 → 验证克隆 → 准备私有目标 → 确认推送 → 核对执行步骤 → 检查更新与恢复。推送永不强制覆盖或自动删除原有分支和标签；历史任务成功不表示当前与上游一致。

## 本地开发与部署

Node.js 22.13+。运行 `npm install`、`npm run check`、`npm test`、`npm run build:check`。生产 main 通过 Cloudflare Workers Builds 部署。先阅读部署文档，准备独立 D1 和运行时 Secrets；不要提交凭据，不要执行第三方源码，不默认启用付费服务。生产数据库已经包含 0001–0009 的业务结构，部分迁移由管理 API 应用；不可盲目重放 ALTER TABLE。

| 文档 | 用途 |
| --- | --- |
| [部署](docs/DEPLOYMENT.md) | Cloudflare 与环境配置 |
| [镜像任务](docs/JOBS.md) / [目标准备](docs/TARGETS.md) | Git 备份 |
| [监控](docs/MONITOR.md) | 上游检查及调度限制 |
| [备份与恢复](docs/BACKUP.md) | 业务 JSON 与迁移 |
| [发行归档](https://github.com/OpenSource-Vault/vault-sync/blob/main/docs/REMOTE-ARCHIVE.md) | 附件与 LFS |
| [发布验收](docs/RELEASE-CHECKLIST.md) | 真实证据、剩余阻塞项 |
| [开发日记](docs/DEVELOPMENT.md) | 版本演进与历史记录 |

## 关联仓库

[Vault Sync](https://github.com/OpenSource-Vault/vault-sync) — 执行器与恢复工具；[OpenSource Index](https://github.com/OpenSource-Vault/opensource-index) — 独立索引及管理规范（未与 D1 自动同步）。

业务 JSON 不包含密钥、会话、Git 对象或附件实体；仅恢复缺失资源并保持暂停，历史记录供参考。长期保护仍需要独立副本。
### 发行归档修复
全量单快照改为逐版本独立归档，每批最多20版本，单快照512 MiB、总尝试下载4 GiB；超限版本按附件拆分，单文件超限明确失败。任务页支持本页批次/全部版本（不超过20），批次索引即使部分失败也可核对；具体选择记录在工作流输入及批次清单。代码备份任务详情增加立即同步入口。未执行真实归档或同步，仍待验收。

## AI 结构化导入与发行备份导航
批量输入支持每行 `https://github.com/OWNER/REPO;分类=iOS;标签=Swift|工具;方式=star;备注=项目用途`，普通链接仍可用默认分类。N 可设1–1000，规范化、预览、去重、确认后单SQL写入；总规范化内容限512 KiB。已有项目不覆盖，重复冲突提示修正。发行文件备份新增独立项目选择、范围、版本、附件详情与归档历史，最新取 GitHub 官方 latest（不含预发行）；每批最多20版，更多按页分批，仍受4 GiB/512 MiB预算。未启动真实归档。
全部发行版独立确认页面允许最多100版本，显式选择组最多20版本；4 GiB/60分钟及单附件512 MiB限制仍存在，不保证一次运行覆盖任意数量。

### 导航优化
首页近期任务默认显示最新一条，原地展开最近三条。顶部放大镜为独立全屏全库搜索，资源库不再重复设置入口。设置按账户与安全、外观、帮助与常见问题、相关四项分组；退出登录位于账户与安全底部。


### 移动端交互与配色
底部保存、任务合并为管理；详情列表整卡点击，所有普通单选下拉使用站内底部选择面板，输入框去除粗焦点边框（保留键盘操作提示）。外观独立选择明暗模式与低饱和主题配色，可使用系统调色盘或 HEX 自定义；仅保存非敏感本地偏好。主屏幕图标更换为 GitHub 字样与自定义分支图形，已安装 PWA 可能需重新添加以更新图标。
