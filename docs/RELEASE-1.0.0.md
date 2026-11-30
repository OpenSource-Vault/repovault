# RepoVault v1.0.0

第一版稳定软件：移动端资源库、AI 批量导入、独立 Git 镜像、按版本/附件的发行归档与复用、项目覆盖率、历史任务、独立业务快照与非覆盖恢复。

实际 Git 增量推送、私有 Git 独立恢复、真实附件逐字节恢复、真实已有附件复用（只读）、Index 实际快照隔离恢复已通过；详见 [验收报告](FINAL-ACCEPTANCE.md)。

协同组件：
- Vault Sync: [89be506](https://github.com/OpenSource-Vault/vault-sync/commit/89be506228ba02469bcdf86532a4eac304680820)
- OpenSource Index: [01df28a](https://github.com/OpenSource-Vault/opensource-index/commit/01df28a6921834b841ed9f1976cba7f8b79e031f)

仍有历史发行文件未备份，实际续备需确认；真实手机端全量验收待用户操作。自动调度关闭、远端 LFS未启用；不将这些限制冒充已完成。升级不需新数据库迁移或令牌。
