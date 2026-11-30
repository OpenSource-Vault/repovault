# v1.0.0 · 实际验收报告

日期：2026-11-30。稳定软件版本范围：资源管理、手动 Git 镜像与发行归档、独立 Index 快照与非覆盖恢复、备份清单和手动更新检查。稳定软件不等于用户的每个项目或每个附件均已保存。自动调度、远端 LFS、可选 Star/Fork 等不纳入本次稳定版承诺。

| 验收项目 | 实际证据 |
| --- | --- |
| v1.0.0 网站构建 | [a93e725](https://github.com/OpenSource-Vault/repovault/commit/a93e72515d8d6efe16c4ab52dc5a7441258ba3f1)，92/92、Workers Builds e15ffbe3-3bc2-4d02-8cc3-09a435694953 成功 |
| Git 真实增量同步 | [run 46410895692](https://github.com/OpenSource-Vault/vault-sync/actions/runs/46410895692)，正式推送步骤成功，检查时两端 main 为 83fd7c7d09f9ed478e3296d7fc99b544b467bc25 |
| Vault Sync 最新 Python | [run 46412281319](https://github.com/OpenSource-Vault/vault-sync/actions/runs/46412281319)，89be506 实际37/37 |
| Git 独立恢复 | 同一运行从真实私有镜像重新克隆、fsck、离线再克隆及引用比对全部成功 |
| 发行真实恢复 | 同一运行实际恢复一个附件，30,894,993 字节、SHA-256 校验通过，不联系上游或写入镜像 |
| 已有附件真实复用 | [run 46412917489](https://github.com/OpenSource-Vault/vault-sync/actions/runs/46412917489)，选择真实已保存附件，使用实际远端目录与上游元数据，判定 reused；只读检查，附件下载/上传均0，批次索引写入模拟 |
| Index 真实业务快照 | [c33db47](https://github.com/OpenSource-Vault/opensource-index/commit/c33db47d5cd9cf5729756ae4b9c22a42540b7e41)，15条记录、1资源、0警告 |
| Index 离线工具及隔离恢复 | [run 46412600155](https://github.com/OpenSource-Vault/opensource-index/actions/runs/46412600155)，4/4 Node 测试通过，真实快照在内存 SQLite 恢复1条资源且默认暂停，重复插入0，保留原备注；不写生产 D1 |
| 历史发行批次 | [run 46369035805](https://github.com/OpenSource-Vault/vault-sync/actions/runs/46369035805)，7完整、1部分、12未成功；未宣称已补齐 |
| 发行更新提醒 | 生产 release_watch 已建立基准 |

## 仍需用户侧验收

- iPhone Safari/PWA 完整操作，登录会话、取消确认、下载、配色和搜索。
- 真实归档核验证据写入 Index、历史快照与当前 D1 同步状态页面。
- 为 guoapp 未完成或新发行附件提交实际续备；已有真实复用只读验收不等于一次新的远程批次索引或缺失附件上传。单文件超过512 MiB仍不支持。
- 上游引用检查页面重新执行，既有数据库状态可能为 unchecked。
- 自动调度关闭，扫描有分页上限且不是原子快照，远端 LFS 未启用；业务恢复仅补缺失资源，历史任务不重放。

本次核心软件版本按真实恢复和单附件复用抽样交付，设备和项目级长期运行验收不伪造为已通过。未触发新的生产归档上传、未覆盖数据、未新增用户令牌或付费服务。临时验收工作流不合并主分支。
