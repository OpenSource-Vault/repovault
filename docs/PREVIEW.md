# 只读开发预览

当前提供组织仓库浏览、搜索、类型过滤和元数据展示。镜像命名仅依据前缀，不证明真实备份成功。

## 验证
Node.js 22+，npm install 后运行 npm run check 与 npm test。当前已在本地以 UI 替代模块编译并验证实际后端源码七项断言，完整 UI 构建及浏览器验收仍需运行。

## 部署前
- 保持 workers_dev = false，不配置公开路由；后续部署时优先使用 Cloudflare Access 等边界鉴权、访问频率限制和 HTTPS。
- 通过 Workers Secrets 配置 REPOVAULT_ACCESS_KEY（至少 32 字符高熵随机密钥）与 GITHUB_READ_TOKEN（最小权限、仅允许指定组织仓库 Metadata read）。两者不能相同；不要提交或分享密钥。
- 当前共享密钥只是单人只读开发预览机制，不是完整账户登录。密钥仅在页面内存保存，不存入浏览器持久存储；GitHub 凭据不发送给浏览器。
- GET /api/repositories 先验证服务端配置及访问密钥，再读取 GitHub。只返回允许的元数据字段。最多读取 20 页，超过上限明确报错。
- 未部署，未创建 D1，未启用付费功能。不得以此版本执行镜像、创建仓库或写入 GitHub。
