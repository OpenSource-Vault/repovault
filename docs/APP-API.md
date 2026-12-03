# RepoVault · 客户端接口基础（r1）

本合同为未来 SwiftUI/WKWebView 封装准备，并未提供原生令牌签发、IPA 或 Swift 代码。当前仍使用同源网页会话。

## 只读版本协商

`GET /health` 保持原响应 `{service,version}`。`GET /app-info` 返回固定服务名、版本、`apiRevision:1`、`minimumClientApiRevision:1`、`authentication:"same-origin-session"`、`privateOfflineCache:false`。两个端点无业务数据，仍受部署外层 Access 保护。全部响应 no-store。

客户端须确认 HTTPS 可信 origin、服务名及协议字段；客户端修订号小于 minimum 时停止操作并提示更新；未知接口或响应结构拒绝处理，不以版本字符串排序替代协议判断。r1 仅声明现有同源契约，不承诺已完成所有接口版本化或原生认证。

## 会话及安全

- `GET /api/session` 核对会话；`POST /api/session` 明确用户登录（key/days）；`DELETE /api/session` 明确退出。会话 Cookie 为 HttpOnly、Secure、SameSite=Strict；不要将访问密钥、GitHub/Cloudflare Token 交给 JS bridge、持久化或日志。
- 通过正常 Cloudflare Access 及原站登录流程；不禁用 TLS/ATS、不绕过 Access、不跨 origin 共享 cookie。外部链接由系统浏览器打开，未来原生容器需要专门的导航白名单与测试。
- 401：重新登录；403：拒绝；409：冲突；429：限流；5xx/连接中断：状态可能未确认。外层 3xx/HTML 非 API 响应须提示访问验证，不自动跟随或解析为业务数据。仅显式重读 GET，任何 POST/PATCH/DELETE 不自动重放。
- 既有资源库、索引、备份及任务接口保持路径与授权规则；写操作必须保留原预览/确认机制。未来原生 API 凭据设计另行审计，不新增通用 bearer 认证。
- PWA 无私人 Cache API、无离线业务队列。断网仅提供提示及手动重连；后台运行的既有服务器任务不因网页关闭而改变。

## 待后续原生开发

WKWebView 导航策略、外部浏览器返回、认证会话集成、原生返回手势/导航栈、系统键盘安全区域、文件分享、Keychain 需求及签名/分发均须独立实现和真机验收。本次不创建未经验证的 IPA。
