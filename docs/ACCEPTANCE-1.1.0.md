# RepoVault v1.1.0 · 发布验收

日期：2026-12-01 JST。正式发布待真实设备确认，软件代码与以下已部署版本的验收通过不等于所有用户数据均有完整备份。

## 已核实证据

- RepoVault [最终重构 PR #5](https://github.com/OpenSource-Vault/repovault/pull/5)，提交 `d5b69a497b154baf1bc91175f31b9395827ced5a`；[107/107 自动化测试、类型检查与模拟构建](https://github.com/OpenSource-Vault/repovault/actions/runs/46480203978)。
- [Chromium 与 WebKit](https://github.com/OpenSource-Vault/repovault/actions/runs/46480204018) 各三个尺寸/配色共6组通过。模拟浏览器不是真实设备。
- Cloudflare [最终构建](https://dash.cloudflare.com/3513e6198b9b6ee0cd6f6c6400f4c93e/workers/services/view/repovault/production/builds/ccffc061-9b28-4fb5-81cb-f46f2a5cdacc) 再次通过107项测试，Worker 版本 8c5c1200-d6da-46fd-bbf6-05d4a066311f，核实100%流量。
- [Index PR #3](https://github.com/OpenSource-Vault/opensource-index/pull/3) 与 [实际恢复](https://github.com/OpenSource-Vault/opensource-index/actions/runs/46480411925)：5/5测试，59条生产业务记录的快照在隔离SQLite中恢复8条资源，全部暂停，重复插入0；v2派生测试8条资源及3项合成配置恢复，重复插入0。私有Index主分支快照已回读。
- 真实生产快照为v1，因为生产配置表当时无记录。通过授权仓库连接保存，未宣称网站内Index令牌流程或实际生产v2往返已验收。
- Vault Sync 不修改，本版不重新宣称全部附件归档；上一稳定版抽样恢复证据见 FINAL-ACCEPTANCE.md。

## 正式发布门槛

- [x] 核心代码和生产部署（上述基线）
- [x] 隔离恢复及双引擎浏览器测试
- [ ] 本次版号及发布准备提交的CI、生产构建
- [ ] 用户实际确认 iPhone Safari/PWA 导航、登录、搜索、导入、编辑、主题、下载、恢复预览与退出正常；如未使用PWA，应另行验收，不伪造通过
- [ ] 在现有授权下核实网站内 Index 同步，以及实际用户配置产生的v2快照（不向生产库写入测试数据）
- [ ] 使用手动发布工作流，填写已验收的完整main提交SHA及明确确认，创建不可覆盖的v1.1.0标签和Release

历史附件续备、完整性覆盖率、定时调度、远端LFS、生产性能基准不在本版已通过的范围内。没有变更生产数据库、权限、凭证或计费。
