# RepoVault

OpenSource-Vault 私有仓库管理平台，采用 TypeScript、Cloudflare Workers、D1。当前为未部署的基础工程。

`npm install` 后运行 `npm run check`。`src/index.ts` 提供健康检查；`migrations/` 保存数据库迁移。镜像执行由 vault-sync 负责。尚未接入用户鉴权，禁止公开部署管理接口。

开发日记见 `docs/DEVELOPMENT.md`。
