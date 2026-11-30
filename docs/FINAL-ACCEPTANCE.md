# v1.0.0 发布候选 · 收尾验收报告

日期：2026-11-30。当前仍为 1.0.0-rc.1，不发布正式标签。此前开发历史保存在 DEVELOPMENT.md 和 RELEASE-CHECKLIST.md。

## 已实际核验

| 项目 | 证据 |
| --- | --- |
| 网站构建与部署 | [268777a](https://github.com/OpenSource-Vault/repovault/commit/268777a2c8ae7d6c5fdc2242e6ea1b12b253d57f)，Workers Builds 3f05bcf9-92df-4897-a88e-0c63676d017b，91/91 测试通过 |
| 首次 Git 正式备份 | [run 46352731014](https://github.com/OpenSource-Vault/vault-sync/actions/runs/46352731014)，mirror 的 Verify destination and publish 成功 |
| 当前 Git 差异 | xanerix/guoapp main 83fd7c7d09f9ed478e3296d7fc99b544b467bc25，镜像 main 8f68b982d5eecab0c0722921c97989531ab495ca；compare 为 ahead 10 / behind 0（检查时刻） |
| 发行批次 | [run 46369035805](https://github.com/OpenSource-Vault/vault-sync/actions/runs/46369035805) 仍为 failure，批次索引已保存；历史结果7完整、1部分、12未完成 |
| 独立业务快照 | [首次提交 c33db47](https://github.com/OpenSource-Vault/opensource-index/commit/c33db47d5cd9cf5729756ae4b9c22a42540b7e41)，读取真实文件独立核验原始SHA-256和内容指纹、15行、1资源、0警告；Markdown 可生成 |
| 发行更新提醒 | 生产 release_watch 已记录 baseline |
| 代码更新检查 | 生产 mirror_monitor 仍记录历史 check_failed，需新检查 |
| 自动调度 | 保持关闭；不增加付费或权限 |

## 上线操作验收（由授权用户明确确认）

1. 管理 → 独立镜像 → guoapp → 检查更新，确认新的引用比较结果；需要同步时明确确认目标，再核对实际运行步骤和新的引用。
2. 资源库 → 独立索引备份 → 项目备份完整性，选择 guoapp。检查已匹配、未匹配、待核验与容量；勾选少量待处理发行版续备，检查日志中的 reused 与新归档结果。原始附件超过512 MiB另行处理；未知或限流不盲目重复。
3. [代码恢复](https://github.com/OpenSource-Vault/vault-sync/actions/workflows/recovery-check.yml)：Run workflow，source=xanerix/guoapp，target=mirror-xanerix-guoapp-bf363d38248d322c。通过实际离线再克隆和 fsck 才验收。
4. [附件恢复](https://github.com/OpenSource-Vault/vault-sync/actions/workflows/release-recovery.yml)：相同 source/target，tag 选择实际有附件的已发布归档（不是批次索引）；成功日志必须显示 restored_and_verified 且核对文件数量、字节和摘要。只读取、不执行附件、不推送，可能消耗 Actions 免费额度。
5. 独立索引备份 → 同步与更新提醒 → 检查当前数据；预览并按需同步。历史快照打开、校验、下载与比较；在独立测试环境恢复缺失资源，验证暂停状态、已有备注不覆盖及历史任务不重放。不要为了测试删除生产资源。
6. 手机 Safari/PWA 测试四导航、全库搜索、批量导入、确认取消、外观、会话、退出与下载。

## 发布门槛

- [x] 核心网站已部署并有真实 Git 备份。
- [x] 真实 Index 快照结构、哈希及离线索引校验。
- [ ] 续备实际执行与去重证据、代码增量同步。
- [ ] Git 独立恢复、实际发行附件恢复、隔离业务库恢复。
- [ ] 完整手机验收、真实归档证据保存、当前同步状态确认。
- [ ] Vault Sync Python 与 Index Node 最新完整测试实际执行。
- [ ] 正式版标签仅在核心验收完成后发布。

## 保留限制

发行附件的单文件直接入口尚未接入去重；批次续备已实现但未实测。项目级扫描有上限且不是原子快照；上游缺少摘要时无法证明字节一致。业务快照只恢复缺失资源，历史状态为参考，不等同于全数据库迁移。远端 LFS、自动定时调度、可选 Star/Fork 未启用或未完整验收，后续另行处理。既有 D1 迁移记录需先核对，禁止盲目重放非幂等 ALTER TABLE。

本报告不包含密钥或私人备注。没有触发新的备份、恢复或生产写入。
