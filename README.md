# RepoVault

OpenSource-Vault 私有仓库管理平台。当前为未部署的资源登记开发预览。

支持组织仓库读取、搜索、类型筛选、元数据、移动端适配和自动深浅色。服务端验证独立访问密钥，GitHub 只读凭据保留在服务端。镜像前缀不是备份验收证明。

Node.js 22+，运行 `npm install`、`npm run check`、`npm test`。部署与安全限制见 [开发预览](docs/PREVIEW.md)。D1 实际绑定、镜像任务、GitHub 写操作及正式部署尚未完成。开发日记见 [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)。

## 个人资源登记

支持收藏记录、Fork / 独立镜像 / 快照计划、分类、标签、备注、重复链接保护及分页。不会实际执行 GitHub 写入。配置详见 [资源登记](docs/RESOURCES.md)。
