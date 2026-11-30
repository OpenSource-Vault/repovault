# 资源登记开发版

新增 GET /api/resources?offset=0 与 POST /api/resources。均要求服务端 REPOVAULT_ACCESS_KEY；POST 使用 JSON、检查 Origin（若存在），限制请求体 16 KiB。登记只保存计划，不执行 GitHub 写入。重复链接返回 409，不覆盖已有记录。

## D1 配置（未实际创建）
在选定的 Cloudflare 账户中创建专用 D1 数据库 repovault-db，使用 Wrangler 将实际数据库 ID 写入 wrangler.toml 的 [[d1_databases]]，binding = "DB"，database_name = "repovault-db"，database_id = 实际 UUID。保持 workers_dev = false，部署前先配置边界认证及限流。通过 wrangler d1 migrations apply repovault-db --local 验证迁移，再在确认目标及备份后使用 --remote。不要复用海外雷达数据库。未设置真实绑定时 API 返回 503。

本地使用 Node 22.13+（node:sqlite）与 TypeScript，npm run check、npm test。六项资源模块及 SQLite 测试已实际执行，源码和迁移 blob 匹配；完整工程测试入口、真实 D1 与浏览器尚待验收。当前支持编辑登记与暂停/恢复状态；不支持删除、调度、自动分类、实际 Fork 或镜像执行。

## 编辑与导出
PATCH /api/resources/:id 接受 mode、category、tags、notes、status，不修改来源地址。GET /api/resources/export?format=json|csv|md 导出登记记录，最多 1000 条，超限拒绝而非截断。所有接口需访问密钥。暂停是登记状态，不控制尚未联动的备份任务。
