# RepoVault v1.3.2 · App 基础验收

## 上一阶段核对

v1.3.1 PR #26 已合并，main `bc3daa307b29a1a278dec59d5592390a3efe6700`。发行 run [47053122806](https://github.com/OpenSource-Vault/repovault/actions/runs/47053122806)：143/143、Chromium/WebKit 六组、verify 与 publish 成功；production_smoke 因 `/health` 重定向失败，不是源码发行失败。Cloudflare build `dd40095c-e38c-4f22-a044-06ce97b9ee13` 成功，Worker `4a46c7a6-1644-4f36-bb2d-4c6db19294af` 回读 100% 流量。真实登录、刷新目录、首次真实月度更新仍待确认。

## 本候选

- A：安全区、横屏、键盘、触控与减少动画；已有导航结构保留。
- B：PWA 独立窗口、可用时显式安装、静态离线启动页；原图标保留。
- C：连接状态、回前台与联网会话核对、外层 Access 重定向处理、离线拒绝写入，无重放。
- D：版本/协议能力端点及客户端接口约定；不是完整原生导航栈或认证实现。
- E：精确提交回归、Wrangler dry-run、双浏览器模拟；实际 CI 与部署以平台记录为准。

## 真实验收（尚未完成）

iPhone Safari/PWA 添加到主屏幕、冷启动、外层 Access + 会话登录、切换后台与网络、键盘、安全区、横竖屏；iPad 分屏/横屏、外链、版本核对；生产只读业务检查及经用户确认的目录更新。禁止为了通过匿名检查而放宽访问权限。首次实际月度窗口 2027-01 仍待核对。现有授权和备份策略不变。

## 回滚

无数据库迁移。若发生登录/布局回归，优先回滚 Worker 到已核实的 v1.3.1 版本 `4a46c7a6-1644-4f36-bb2d-4c6db19294af`，保留 D1、Secrets、Cron、任务及索引历史。不强推、不覆盖历史 Release。回滚后重新打开网页，并核对 /health 与实际流量；若受 Access 阻拦，使用正常登录验收。
