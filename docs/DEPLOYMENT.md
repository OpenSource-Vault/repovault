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
