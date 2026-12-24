# 2026-12-24 · 当前发布与回滚

**合并 main 前按生产变更审阅。** 历史配置为 Workers Builds 跟踪 main。[当前基线](https://github.com/OpenSource-Vault/repovault/commit/a9162e28d610cae9ad9c4cf878c853992eb60eb0) 对应 Workers Builds 成功记录 `b764bebc-7ad7-4f59-8972-a2848d3815cd`，另有 [打包 run](https://github.com/OpenSource-Vault/repovault/actions/runs/47302421303) 和同源构建分支。旧 [热修部署](https://github.com/OpenSource-Vault/repovault/actions/runs/47122041739) 在部署步骤失败。构建结果不能证明当前流量版本或迁移情况。

- 开发分支推送不会触发仓库内生产部署，但会启动外部 Workers Builds 检查。先核对其状态、日志和分支配置。对 main 的 PR 运行类型、测试、dry-run、隔离产物和浏览器检查。涉及 ios/ 时还会执行 macOS 编译及匿名 Access 探测。合并可能触发外部 Workers Builds 和 iOS 编译。IPA 发布已改为显式手动选择，仅 main 可执行，旧 RC3 标签不可覆盖。
- 历史 publish 工作流按各自 main 路径或手动条件运行，不要顺手改动。prepare-queue-hotfix.yml 自身变更合并仍可推送历史构建分支。未发现 tag push 触发部署的工作流。禁止把开发分支当作生产构建源。
- 正式入口为受 Access 保护的 workers.dev，预览 URL 关闭。匿名 GET 首页、/health、/app.js、/api/session 返回指定团队的 302 登录跳转。`node scripts/check-routing.mjs` 要求路由、Worker、D1、开关与已审阅配置一致，且逐个验证跳转。不能从跳转判定用户策略、登录或业务成功。`node scripts/check-production.mjs --bundle` 在 dry-run 后仅验证本地产物。无参数仍严格检查远端匿名响应，遇 Access 会停止。
- 合并前核实 Cloudflare 控制台的构建分支、生产版本及流量，保留回滚版本 ID 与 D1 书签。核对 Access 账户限制、独立应用密钥、Worker repovault、专用 DB → repovault-db 的 ID、迁移至 0019（特别是 0018/0019）、活动任务、额度及原 Cron。缺失迁移先单独审阅，不在本轮运行。
- 只选一个部署渠道。默认让经批准的 main 构建发布，核对构建 SHA 与流量。仅当 Workers Builds 已暂停且明确批准备用部署时，手动从 main 启动 verify-deploy，选 deploy 并输入已审阅的完整 main SHA。旧热修入口仅手动调用同一流程。检查失败先核对已有部署，勿重复下发。上线后检查 Access、登录、权限拒绝、队列和真实运行编号、导出与恢复预检。
- 异常时先确认在途请求，暂停冲突的发布渠道，回退至上线前核实的 Worker 版本，复查入口、绑定、调度、数据和原请求。无新增迁移。保留任务、授权、归档、附件和 D1 新写入。iOS 可回到已核验包或网页。

---

以下为历史部署过程，冲突时以上述记录为准。

# 部署与移动端使用 · 0.5.0-dev

## 1. 当前可部署内容

首页、资源库、独立镜像、任务、设置五个页面；Web App 安装清单、图标、仅首页导航的网络优先 Service Worker；设置页显示数据库及令牌是否配置，不返回密钥。资源和管理凭据不写入浏览器持久缓存；离线时不展示私人数据。尚未在 iPhone 真机验收。

专用 D1 已创建并应用前三个迁移，DB 已写入 Wrangler。现有海外雷达不受影响。workers_dev 与 preview_urls 均为 false，未配置公开路由。

## 2. 本地构建

Node.js 22.13+（CI 使用 24），从仓库根目录运行：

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
