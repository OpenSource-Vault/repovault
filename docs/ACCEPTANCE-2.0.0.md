# v2.0.0 最终验收记录（2026-12-03）

> **开发冻结 · 2026-12-03**：v2.0.0-rc.1 已发行并部署，iOS RC3 已发行。当前暂停新增功能，保留原有站点、数据、授权与任务。下次从 [冻结状态、完成度与恢复开发路线](FREEZE-STATUS.md) 开始；历史计划不是当前进度。正式稳定版仍待真实验收。


## 已核实的上游基线
- v1.9 精确 PR 头 8fe8448c16031cdad7fcc5b30f0344bb595f6a00：[153 项](https://github.com/OpenSource-Vault/repovault/actions/runs/47073944290)、[六组浏览器](https://github.com/OpenSource-Vault/repovault/actions/runs/47073944274)；合并 c9270c6e6b046751a7f86395154c3882ca68d09d。
- [v1.9.0-rc.1 正式发行](https://github.com/OpenSource-Vault/repovault/releases/tag/v1.9.0-rc.1)：verify/publish 成功，匿名生产 smoke 被 Access 拦截。Cloudflare 版本 a2d8a983-073c-4fe6-ac48-9388f885e7aa 构建提交对应 main，100% 生产。只读 D1 数量：资源13、队列6、策略5、镜像20、归档12、知识历史0。
- Index #9、Vault Sync #7 已合并，文档协同，不修改执行或快照数据。Index [47073577610](https://github.com/OpenSource-Vault/opensource-index/actions/runs/47073577610)：12/12 测试通过，真实历史快照 59 行、8 条资源隔离恢复成功，全部暂停、重复插入 0；v2 合成配置扩展测试 62 行、3 条配置。Vault Sync [47073607428](https://github.com/OpenSource-Vault/vault-sync/actions/runs/47073607428)：42/42 通过。真实历史快照恢复不是当前完整 D1 恢复。
- iOS RC2 已发行；RC3 已合并且 Swift 9/9、候选 IPA 已编译。[main 发行](https://github.com/OpenSource-Vault/repovault/actions/runs/47070518198) 重跑成功，SHA-256 核验和 [RC3 Release](https://github.com/OpenSource-Vault/repovault/releases/tag/v1.7.0-ios-rc.3) 已确认。
- 历史抽样实际 Git、附件恢复及 Index 隔离恢复证据见 [FINAL-ACCEPTANCE](FINAL-ACCEPTANCE.md)，不等于当前所有项目已完整恢复。

## 本版新增门槛
- 密钥边界、Cookie 和 Bearer 兼容、同源、错误密钥、会话撤销范围、取消确认不派发、版本一致性；现有全量源码和双浏览器检查。
- 精确 main 源候选构建发行；部署与匿名 HTTP 分别报告；不修改实际密钥、不执行真实注销。
- README、三仓交接、恢复路径和风险边界完成。无新迁移。

## 仍需独立核实（不得标通过）
- [ ] 已登录生产的完整流程、iPhone/iPad 真机登录（含 Access/MFA）、会话和文件分享。
- [ ] 真实授权项目的当前 Git/发行附件独立恢复、完整 D1 隔离恢复；实际续备不是模拟测试。
- [ ] 首次 2027-01 月度目录自动刷新。
- [ ] 可选在线 AI 实际授权与额度；未配置保持关闭。
- [ ] v2.0.0 稳定版晋升。现有发布为 RC，源码、iOS、生产流量、业务恢复是不同验收维度。

## 最终冻结实证

- PR #34 最终头 0bfe68922411d4b8153952de92848c8070a7005a：155/155 与六组双浏览器通过；main 68a7ae6de5913bf533e70cfff8d31da0f9f70dd6；[源码发行 run](https://github.com/OpenSource-Vault/repovault/actions/runs/47076639439) verify/publish 成功，匿名生产 smoke /health 重定向失败。
- Worker 0a81d581-1e14-4d48-bf88-95267454dfa1，部署 aa30e27a-7a28-475f-aada-71e545af72c8，精确源码构建成功、核对时100%流量。
- [真实恢复抽样](https://github.com/OpenSource-Vault/vault-sync/actions/runs/47076586274) 成功：私有镜像独立恢复、Git fsck/refs 比对、42项回归及1个历史附件 30,894,993 字节 SHA-256 核验。一次性验收分支未合并到 main；没有远端写入。不代表当前所有项目、实际续备或完整 D1 恢复通过。
- 未来验收按 FREEZE-STATUS.md；暂停开发，现有服务保持。
