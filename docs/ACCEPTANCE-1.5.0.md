# v1.5.0 联合候选验收

## v1.3.2 收尾

PR #27 合并 `e6d3ca9d935334e77e1fc6104b9b30841a6f1c0f`；145/145、Chromium/WebKit 六组通过。发行 [47055910091](https://github.com/OpenSource-Vault/repovault/actions/runs/47055910091) verify/publish 成功，匿名 HTTP 受重定向阻拦。Cloudflare build `5b9c990d-6a7b-4c5b-826a-6ecf59b22232` 成功，Worker `4dc1a028-c2ef-4940-8759-ef16a88aa261` 100% 流量。

## 联合候选验收门槛

- 精确提交 TypeScript、全量回归、Wrangler dry-run、双浏览器；知识库版本、搜索、导入恢复、不覆盖、权限、AI 公共证据及额度、批量解析。
- 0017 迁移仅增加 knowledge_revisions、knowledge_ai_budget 及索引。CI 通过、D1 Time Travel 恢复书签及旧表计数核对后才应用。禁止删除/覆盖旧表或回滚历史业务数据。
- 生产构建、版本、发行及实际数据库表读回；外层 Access 不放宽。真实登录下的新增笔记、导出恢复、模型调用及物理设备另行核验，不创建真实测试私人数据或启用模型费用。
- 无在线 AI 配置变更。发布候选不是稳定版，真实月度任务仍待 2027-01 核验。

## 回滚

优先 Worker 回滚至 `4dc1a028-c2ef-4940-8759-ef16a88aa261`，保留 0017 新表与任何新笔记，先导出知识库；不恢复旧数据库时间点覆盖新任务/笔记。仅在明确数据损坏且另行确认后才考虑 Time Travel。
