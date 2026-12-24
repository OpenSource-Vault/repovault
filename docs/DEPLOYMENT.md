# 2026-12-24 · 当前发布与回滚

**合并 main 前按生产变更审阅。** 历史配置为 Workers Builds 跟踪 main。[当前基线](https://github.com/OpenSource-Vault/repovault/commit/a9162e28d610cae9ad9c4cf878c853992eb60eb0) 对应 Workers Builds 成功记录 `b764bebc-7ad7-4f59-8972-a2848d3815cd`，另有 [打包 run](https://github.com/OpenSource-Vault/repovault/actions/runs/47302421303) 和同源构建分支。旧 [热修部署](https://github.com/OpenSource-Vault/repovault/actions/runs/47122041739) 在部署步骤失败。构建结果不能证明当前流量版本或迁移情况。

- 开发分支推送不会触发仓库内生产部署，但会启动外部 Workers Builds 检查。先核对其状态、日志和分支配置。对 main 的 PR 运行类型、测试、dry-run、隔离产物和浏览器检查。涉及 ios/ 时还会执行 macOS 编译及匿名 Access 探测。合并可能触发外部 Workers Builds 和 iOS 编译。IPA 发布已改为显式手动选择，仅 main 可执行，旧 RC3 标签不可覆盖。
- 当前 PR 的 verify-deploy、ui-browser、ios-candidate 使用固定提交的 Node 24 操作。[checkout v7.0.1](https://github.com/actions/checkout/blob/v7.0.1/action.yml) 和 [setup-node v7.2.0](https://github.com/actions/setup-node/blob/v7.2.0/action.yml) 不持久化检出凭据或启用自动包管理器缓存。iOS 在构建任务中用 [upload-artifact v7.0.2](https://github.com/actions/upload-artifact/blob/v7.0.2/action.yml) 上传后用 [download-artifact v8.0.2](https://github.com/actions/download-artifact/blob/v8.0.2/action.yml) 回读，逐项比对提交、清单、SHA-256 和包结构。检查 PR 时按 head SHA 核对各任务的注释及日志。未签名包的 SOURCE-COMMIT 可能是 PR 临时合并提交，需核对第二父提交及文件树。
- 第九阶段将 [Wrangler 固定到 4.177.0](https://github.com/cloudflare/workers-sdk/blob/wrangler%404.177.0/packages/wrangler/package.json)，最低 Node.js 22.19。生产构建环境另行核对 Node 版本，CI 使用 24。Playwright 1.56.1 与 Wrangler 共用锁文件，浏览器任务也使用 `npm ci`。若需回退构建工具，同步还原 package.json、package-lock.json 和浏览器工作流，使用原工具链重验预览。
- iOS 使用 [download-artifact 的原始下载选项](https://github.com/actions/download-artifact/blob/v8.0.2/action.yml)，保留摘要不匹配即失败。解包前检查原始 ZIP 只含唯一的 IPA、SOURCE-COMMIT.txt 和 SHA256SUMS.txt。构建和手动发布通过 [YAML 锚点](https://docs.github.com/en/actions/reference/workflows-and-actions/reusing-workflow-configurations) 共用下载与解包步骤。未添加令牌或扩大权限。
- 历史 publish 和 prepare-queue-hotfix 工作流仍引用旧版操作，升级前需单独审阅并隔离触发条件。历史 publish 工作流按各自 main 路径或手动条件运行。prepare-queue-hotfix.yml 自身变更合并仍可推送历史构建分支。未发现 tag push 触发部署的工作流。禁止把开发分支当作生产构建源。
- 正式入口为受 Access 保护的 workers.dev，预览 URL 关闭。匿名 GET 首页、/health、/app.js、/api/session 返回指定团队的 302 登录跳转。`node scripts/check-routing.mjs` 要求路由、Worker、D1、开关与已审阅配置一致，且逐个验证跳转。不能从跳转判定用户策略、登录或业务成功。`node scripts/check-production.mjs --bundle` 在 dry-run 后仅验证本地产物。无参数仍严格检查远端匿名响应，遇 Access 会停止。
- 合并前核实 Cloudflare 控制台的构建分支、生产版本及流量，保留回滚版本 ID 与 D1 书签。核对 Access 账户限制、独立应用密钥、Worker repovault、专用 DB → repovault-db 的 ID、迁移至 0019（特别是 0018/0019）、活动任务、额度及原 Cron。缺失迁移先单独审阅，不在本轮运行。
- 只选一个部署渠道。默认让经批准的 main 构建发布，核对构建 SHA 与流量。仅当 Workers Builds 已暂停且明确批准备用部署时，手动从 main 启动 verify-deploy，选 deploy 并输入已审阅的完整 main SHA。旧热修入口仅手动调用同一流程。检查失败先核对已有部署，勿重复下发。上线后检查 Access、登录、权限拒绝、队列和真实运行编号、导出与恢复预检。
- 异常时先确认在途请求，暂停冲突的发布渠道，回退至上线前核实的 Worker 版本，复查入口、绑定、调度、数据和原请求。无新增迁移。保留任务、授权、归档、附件和 D1 新写入。iOS 可回到已核验包或网页。

---

## 2026-12-24 · PR #42 的 Workers Builds 排查

### 第四阶段的封闭预览

`209f9d5` 的 Workers Builds `cfbc2173-ca22-4163-bcc0-01665dc37831` 在 23 秒后失败，GitHub 只提供构建编号和控制台链接。已修复锁定版 Wrangler 在默认预览路径下能复现的配置缺失。该路径的实测范围和账户端设置分开记录。

- 沿用生产 `workers_dev = true`、`preview_urls = false`、原 Access、D1、变量与 Cron。预览只供构建验证，[独立的预览配置](https://developers.cloudflare.com/workers/previews/configuration/)只声明编译保护、运行时标记和关闭的调度、AI 开关。不声明数据库、服务绑定、路由或凭据。没有供用户登录的公开预览页面。
- Wrangler 在预览构建替换 `REPOVAULT_PREVIEW_BUILD`。即使环境绑定异常，预览也先于会话、静态内容、D1、外部 API 和审计处理返回空白 403，定时入口直接退出。普通构建也识别运行时 `REPOVAULT_PREVIEW` 标记。生产不要设置这个标记。
- 锁文件安装后依次运行 `npm run build:check`、`node scripts/diagnose-build.mjs --local`、`node tests/preview-isolation.mjs`。最后一项只把 CLI 指向随机本地端口，使用临时配置、虚构账户、独立目录及出站限制。先从配置副本移除预览块，断言旧失败可复现，再按有预览块的普通 CLI 路径检查实际打包的绑定与模块。测试覆盖六个 HTTP 路径、定时入口、运行时标记和普通构建健康检查。不能据此断言云端已经部署或云端没有继承额外设置。
- 合并前用具体构建 UUID 和完整 SHA 查验真实触发命令及结果。核实控制台的 Previews Base 和既有分支预览没有生产数据库、令牌或服务绑定，不能依赖仓库文件清除控制台已有密钥。不要为解决缺少绑定提示而接入生产 D1，不开启预览 URL。若自定义命令使用 versions upload，需另查命令、权限及上传步骤。对照[构建配置](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/#preview-command)。
- 原有部署与回滚步骤不变。分支验证异常时保留访问保护，先核查外部构建日志。没有新迁移，无需回滚 D1。PR 改用[标准 macOS Intel 运行器](https://docs.github.com/en/actions/reference/runners/github-hosted-runners)，仅影响 PR 检查，main 和手动路径仍用 macos-15。

### 第三阶段的离线复现（历史配置）

`8c13ff7` 的外部构建 `ffcadf28-741f-4a4f-b5c4-5903f0278729` 在 20 秒后失败，GitHub 检查没有错误注释。本地 Wrangler 4.169.1 读取当前配置，发现预览 URL 关闭、没有 `previews` 块，生产绑定包含 D1 和一个 Cron。`node scripts/diagnose-build.mjs --local` 可在安装锁定依赖后复核，无需令牌。

用临时目录、虚构账户和数据库标识、禁用网络连接、忽略控制台基准配置，在非交互环境单独检查锁定版 Wrangler 的 preview 配置解析。CLI 以状态 1 退出，报告 `Your Wrangler configuration is missing a previews block`。其建议包含待配置的 D1、调度开关及 Cron 限制。[Cloudflare 文档](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/#preview-command)列出的默认预览命令会走这条路径。两种 dry-run 均不经过这个步骤。远端有可能使用自定义命令或更早失败，尚不能确认同因。

1. 取得已有的只读权限后，执行 `node scripts/diagnose-build.mjs <构建UUID> <完整提交SHA>`。脚本先读取[构建元数据](https://developers.cloudflare.com/api/builds/methods/get/)，核对 UUID、仓库、提交，输出固定命令分类后再读日志。提供 UUID 单一参数可单独诊断日志。不要把原始构建元数据贴入 PR，其中可能有环境变量。
2. 如果命令标识为 preview，且首个错误为 preview-config-missing，核对开发分支是否确实需要可访问的预览。只有打包需求时可评审非生产命令改用已验证的 dry-run，保留失败检查。若确需预览，应先单独评审隔离 D1、关闭调度和通知、独立身份及访问拒绝测试，不能继承生产绑定。勿直接添加空配置、开启公开 URL 或部署试错。
3. 若实际命令是 versions upload 或自定义命令，按日志定位安装、编译、权限或上传问题。构建设置和生产保护本轮未变。

### 历史对照

核对 GitHub 检查与 `git rev-parse <sha>^{tree}`。历史上有三组开发分支失败、main 成功且文件树相同的记录。

| 开发提交 | main 提交 | 相同树的前 12 位 |
| --- | --- | --- |
| f940887 | 79d6089 | 6cc8fed9f3e0 |
| 5ec9d1e | d095fc7 | 4cc40a6b50a7 |
| 58312b6 | d93741a | 9a8422b7c780 |

`43b2a17` 对应构建 `c068e89f-0ef3-47ea-8ad8-2c8007715a3a` 失败，GitHub 无错误正文或注释。本机没有已登录的 Wrangler 或可用日志凭据。这个差异支持优先检查分支相关设置，不足以确认本次根因。本机登录状态与远端构建权限分别核查。

1. 从具体 SHA 的外部检查链接进入对应 UUID，记录首个失败阶段、退出码、Node 和 Wrangler 版本。分别比对依赖安装、构建命令、生产命令、[预览命令](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/#preview-command)、工作目录、绑定和执行身份。检查是否使用独立预览或版本上传，不能仅凭配置文件猜测。
2. 若已有 Workers CI Read 访问，可在安全环境中运行 `node scripts/diagnose-build.mjs <构建UUID>`。[只读日志 API](https://developers.cloudflare.com/api/builds/methods/logs/) 从环境读取 CLOUDFLARE_API_TOKEN。脚本只打印页数、行数和固定分类，不存原文。分类只供定位，空结果也要查看首个失败步骤。不要粘贴令牌或把日志放入 PR。
3. 用锁文件安装后执行 `npm run build:check` 和 `npm run build:version:check`。两者只打包，不能证明远端命令、上传、预览或绑定可用。不得用真实上传、重试部署或放宽 Access 来排障。核对非生产资源隔离及失败原因后再决定是否需要调整 Cloudflare。保留 workers_dev、preview_urls 和现有检查。

---

以下为历史部署过程，冲突时以上述记录为准。

# 部署与移动端使用 · 0.5.0-dev

## 1. 当前可部署内容

首页、资源库、独立镜像、任务、设置五个页面；Web App 安装清单、图标、仅首页导航的网络优先 Service Worker；设置页显示数据库及令牌是否配置，不返回密钥。资源和管理凭据不写入浏览器持久缓存；离线时不展示私人数据。尚未在 iPhone 真机验收。

专用 D1 已创建并应用前三个迁移，DB 已写入 Wrangler。现有海外雷达不受影响。workers_dev 与 preview_urls 均为 false，未配置公开路由。

## 2. 本地构建

Node.js 22.19+（CI 使用 24），从仓库根目录运行：

```sh
npm install
npm run check
npm test
npm run build:check
```

目前直接依赖已固定版本，但尚未生成 package-lock.json；首次完整构建后应生成并提交锁文件，再使用 npm ci。dry-run 不代表远程部署成功。

## 3. GitHub Actions 手动验证与部署

进入仓库 Actions → Verify and deploy RepoVault → Run workflow，默认 deploy=false，仅安装依赖、类型检查、测试及 Wrangler dry-run。该工作流不会定时运行。使用私有仓库 Actions 前检查账户额度。

若选择 GitHub Actions 作为实际部署渠道：在 repovault 仓库设置 Secrets and variables → Actions，添加 CLOUDFLARE_API_TOKEN（限制到该 Cloudflare 账户、Worker 部署所需最小权限），添加变量 CLOUDFLARE_ACCOUNT_ID（从 Cloudflare 控制台复制）。验证通过后才可在 main 上选择 deploy=true。不要将 Token 发到聊天。默认不会配置公网路由或自动运行数据库迁移。

## 4. Cloudflare Workers Builds（当前部署渠道）

GitHub 组织授权已恢复。2026-11-30 首次 Cloudflare 构建成功，Worker repovault 已部署并绑定专用 D1。main 自动构建已连接，构建命令为 npm run check && npm test，部署命令为 npm run deploy；验证失败不更新已部署版本。勿同时启用两套自动部署渠道。

## 5. 运行时密钥与入口

Worker 创建后，在 Cloudflare 的 Variables and Secrets 中添加 REPOVAULT_ACCESS_KEY（独立高熵随机密钥，至少 32 字符）、GITHUB_READ_TOKEN（组织仓库只读），必要时添加 GITHUB_ACTIONS_TOKEN（仅 vault-sync 的 Actions write）。与 Vault Sync 的 VAULT_MIRROR_TOKEN 分离。管理密钥、GitHub 凭据不得提交源码。部署后验证真实 D1、授权 API、未授权拒绝、镜像任务与恢复；设置页的“已配置”不代表令牌权限通过。

在确认边界认证（例如 Cloudflare Access）、访问限流和运行时测试之前，不开放公网路由或版本 URL。后续从受保护 HTTPS 地址使用 Safari 分享 → 添加到主屏幕。

## 6. 本轮验收范围

通过实际 GitHub 提交的 UI JavaScript 解析、44 个元素 ID 唯一性及引用核对、五个导航目标校验、PWA manifest 解析、Service Worker JavaScript 解析和模拟请求的私有 API 绕过检查。新增可重现的 Node 测试。完整 TypeScript/Worker 构建、CI 实际运行、Safari 真机和真实远程联调尚未验收。Worker 已创建并首次部署，未开放路由、未开通付费套餐。完整验证构建首次因第三方类型解析失败，已提交修正，需核对后续构建结果。

## 7. 正式访问入口（最新状态）

Zero Trust 已初始化。已建立 RepoVault 专用可复用 Allow 策略，仅允许当前 Cloudflare 登录账户邮箱；应用仅覆盖 repovault.abyssinian-pulsar.workers.dev。正式 workers.dev 已启用，preview_urls 保持 false，源码同步。三个运行时 Secret 已确认绑定；构建环境无多余密钥。访问时先邮箱验证码，再输入 REPOVAULT_ACCESS_KEY。Cloudflare API 已核对策略及入口配置；浏览器实际登录、Token 权限、D1 读写及镜像仍待验收。外部抓取未能访问受保护地址，无法据此确认实际重定向。当前只使用 Workers Builds 自动部署；备用 GitHub Actions 的部署保护检查仍禁止启用公网路由，因此仅用于验证，不作为部署渠道。若需撤回入口，先禁用 workers.dev，再同步源码为 false；不要先删除 Access 策略。
