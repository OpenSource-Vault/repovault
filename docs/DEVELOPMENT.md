# 开发日记

## v0.0.1
初始化 TypeScript、健康检查端点和 D1 候选迁移。尚未构建验证、部署或接入认证。

## 0.1.0-dev 只读管理预览（可视化阶段提前开发）
新增响应式网页、组织仓库读取和服务端共享密钥校验。实际后端源码与提交 blob 一致，使用 UI 替代模块进行本地 TypeScript 编译及七项模拟断言通过；新增完整工程测试入口，尚未执行该完整入口及浏览器验收。未部署，D1、正式登录、限流、GitHub 写操作和远程镜像验收仍待完成。

## 0.2.0-dev 资源登记
新增资源模型、D1 迁移、鉴权登记/列表 API、分页及网页登记界面。资源模块和迁移与本地实际测试源码 blob 匹配；六项本地 SQLite/TypeScript 测试通过。未验收完整 Worker、浏览器、真实 D1，未启用远程写操作或部署。

## 0.3.0-dev 资源维护与导出
新增 PATCH 编辑、暂停及恢复登记，JSON/CSV/Markdown 导出，网页操作入口及保存会话修复。实际资源模块 blob aa7294c507fd121a1e159c4b2bbf08cc544e57a8 与本地 TypeScript 编译源码一致，六项本地 SQLite 模块测试通过。完整 Worker、浏览器、云端 D1 仍未验收。统一重写三个仓库 README，开发日记独立保留。

## 0.4.0-dev 镜像任务中心
新增持久化任务记录、GitHub Actions 提交、运行 ID 对账、前置验证与显式发布确认、网页任务中心及文档。迁移 SQL blob da66ba95ebb815aa77493b37c86b6aec88b37373 与本地执行内容一致；四项 SQLite 约束通过。未执行真实 Actions、完整 TypeScript 工程、浏览器或远程恢复测试。未启用定时任务。

### Cloudflare 基础资源
在当前唯一授权账户中创建独立 D1 repovault-db；通过 Cloudflare API 应用仓库前三个迁移（十条 SQL 全部成功），核对迁移记录、业务表及活动任务唯一索引。Wrangler 已配置 DB；未创建或部署 Worker，未修改海外雷达资源，未启用付费功能。运行时绑定尚未验证。

## 0.5.0-dev 移动端与部署准备
新增五页导航、设置状态接口、PWA 清单和图标、仅首页导航的 Service Worker、手动 CI 验证和部署入口、关闭公开及版本 URL。已从 GitHub 读取真实 UI 源码验证 JavaScript 语法、44 个唯一 ID 和五个导航目标；PWA 清单及 Service Worker 语法与模拟请求绕过检查通过。未完成全量编译、真机或 CI 执行。Cloudflare 仓库查询与创建连接均返回 404，创建连接报告 Git 账户断开，需要用户重新授权组织。未创建 Worker，未改变海外雷达或启用付费套餐。

### 2026-11-30 云端部署
用户完成 GitHub 组织授权；Cloudflare 确认 main 仓库连接、首次构建成功、100% 部署版本及 DB 绑定。workers.dev 与预览 URL 关闭。自动构建命令已设为 npm run check && npm test，部署命令 npm run deploy。首轮全量验证因 Node 第三方类型解析失败而阻止部署；修正 tsconfig 的 Bundler 模块解析与显式空 ambient types，测试统一使用项目配置并覆盖 CommonJS 模块解析。待确认复验结果。未设置运行时密钥或开放访问。

### 2026-11-30 受保护入口
Zero Trust 已启用；创建 RepoVault 专用可复用邮箱 Allow 策略及精确域名应用，核验绑定后开启 workers.dev，预览仍关闭。三项运行时密钥已绑定，构建环境无多余密钥。Wrangler 同步开启正式入口；未更改其他 Worker。实际交互登录、匿名 HTTP 重定向、GitHub Token 和 D1 读写未验证。备用 GitHub Actions 仅验证，生产使用 Workers Builds。

### 首次手机端登录排查
用户截图确认首页与导航已显示，GitHub 读取失败；新增仅对已授权管理员返回的安全错误分类及状态码，不返回上游正文或凭据。失败统计改用破折号，避免误认为真实仓库数为零。新增 401/403/404/429 模拟测试，实际 Token 权限仍待复验。

### GitHub 读取异常细化
手机端显示 network_or_response_error，未收到可分类的 GitHub HTTP 错误。读取凭据增加首尾空白清理及字符格式校验；安全手动跟随最多三次限定 GitHub API 组织仓库路径的重定向；区分请求超时、网络失败、无效 JSON 与响应数据。新增回归断言。真实根因仍需部署后用户刷新核实，未修改任何密钥或权限。
