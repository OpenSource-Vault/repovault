# v1.7.0 原生 iOS 候选验收

## v1.6.0 收尾实证

PR #29 精确头 315e421a0c453154257123dfa1786698ebdc1d14：151/151 回归、Chromium/WebKit 六组通过。合并 816eff1551f2bab8a11c84d00b3b92a7271e5825；生产 build afea3d83-030c-4679-8927-bbb71b56f736 成功，Worker 8b79ea40-7894-46f6-94bb-fb7fd5296f77 承接100%。[发行流程](https://github.com/OpenSource-Vault/repovault/actions/runs/47062938526) verify/publish 成功，匿名 /health redirect 未验证。不修改数据库、备份授权或调度。

## 本轮门槛

- 独立 Swift package 安全策略测试；Xcode simulator 与 arm64 device 编译；opaque 1024px icon；Info.plist、PrivacyInfo.xcprivacy、ZIP 结构及 SHA-256；只发布未签名 IPA 候选与源码提交摘要。
- 固定 HTTPS 站点、实际 Access auth domain、链接/重定向隔离、拒绝非 HTTPS 与带凭据 URL；无 JS bridge、无证书绕过、无原始访问密钥存储。
- 实机正常 Access 登录和原站密钥登录、会话恢复/退出；若 IdP 拒绝 WebView，Safari 只作替代访问，不共享会话。未授权不得改 Access 策略。
- iPhone/iPad 竖横屏、浅深色、键盘、网页四主导航、返回/重新打开确认、私人导出/系统分享及清理、断网和前后台，均需真机实际验证。
- App 与 Web 后端版本独立；不替换已有稳定发行，不创建 Apple 账号/证书、订阅或上架。macOS CI 可能消耗账户已有额度。签名/安装须使用用户自己的授权方式。
- 回滚：停止使用候选包，继续正常网页/PWA；后端 v1.6.0 不受原生容器影响。禁止恢复旧生产数据库以删除新知识笔记/任务。

## RC2 · 实机反馈及修复（2026-12-03）

用户已签名安装 RC1，但 Cloudflare 登录被原生白名单阻断。只读核对现有 IdP 为 Cloudflare 且 restrict_to_account_members=true；实际匿名探测 [47067741195](https://github.com/OpenSource-Vault/repovault/actions/runs/47067741195) 确认站点 → Access 登录 → dash.cloudflare.com/oauth2/auth → /login → challenges.cloudflare.com Turnstile iframe。没有输入凭据、修改 Access policy、关闭 HTTPS 或改变后端。RC2 仅认证阶段允许官方登录路径与验证码子框架，业务页面不继承认证白名单，不允许外部 IdP/任意 dashboard 页面。错误仅提示域名；增加身份链路及导出 MIME 回归、取消导出与超时、回退不进入登录历史。新 build 2、新 RC2 标签及 SHA256。匿名测试到凭据页面不代表完成真实登录；实际账号/MFA、退出及文件分享须真机验证。
