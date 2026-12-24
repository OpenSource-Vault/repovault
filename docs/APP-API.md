# RepoVault · 客户端接口基础（r1）

原生容器 Swift 代码已进入 v1.7.0 候选分支；仍使用同源网页会话，不新增原生令牌签发。IPA 状态以实际 CI 和发行记录为准。

## 只读版本协商

`GET /health` 保持原响应 `{service,version}`。`GET /app-info` 返回固定服务名、版本、`apiRevision:1`、`minimumClientApiRevision:1`、`authentication:"same-origin-session"`、`privateOfflineCache:false`。两个端点无业务数据，仍受部署外层 Access 保护。全部响应 no-store。

客户端须确认 HTTPS 可信 origin、服务名及协议字段；客户端修订号小于 minimum 时停止操作并提示更新；未知接口或响应结构拒绝处理，不以版本字符串排序替代协议判断。r1 仅声明现有同源契约，不承诺已完成所有接口版本化或原生认证。

## 会话及安全

- `GET /api/session` 核对会话；`POST /api/session` 明确用户登录（key/days）；`DELETE /api/session` 明确退出。会话 Cookie 为 HttpOnly、Secure、SameSite=Strict；不要将访问密钥、GitHub/Cloudflare Token 交给 JS bridge、持久化或日志。
- 通过正常 Cloudflare Access 及原站登录流程；不禁用 TLS/ATS、不绕过 Access、不跨 origin 共享 cookie。外部链接由系统浏览器打开，未来原生容器需要专门的导航白名单与测试。
- 401：重新登录；403：拒绝；409：冲突；429：限流；5xx/连接中断：状态可能未确认。外层 3xx/HTML 非 API 响应须提示访问验证，不自动跟随或解析为业务数据。仅显式重读 GET，任何 POST/PATCH/DELETE 不自动重放。
- 既有资源库、索引、备份及任务接口保持路径与授权规则；写操作必须保留原预览/确认机制。未来原生 API 凭据设计另行审计，不新增通用 bearer 认证。
- PWA 无私人 Cache API、无离线业务队列。断网仅提供提示及手动重连；后台运行的既有服务器任务不因网页关闭而改变。

## 待后续原生开发

WKWebView 导航策略、外部浏览器返回、认证会话集成、原生返回手势/导航栈、系统键盘安全区域、文件分享、Keychain 需求及签名/分发均须独立实现和真机验收。本次不创建未经验证的 IPA。


## v1.7.0 · iPhone / iPad 原生容器候选

v1.6.0-rc.1 已发行、151 项源码与六组双浏览器验收、生产构建及部署核对完成。原生容器位于 `ios/`，SwiftUI + WKWebView 复用现有生产业务，iOS/iPadOS 16+；明确站点/Access 域、外链系统浏览器、WebKit 会话、返回/原生菜单、临时私人文件与分享、后台隐私遮罩。独立 Swift 安全策略测试与 Xcode simulator/device 编译、未签名 IPA 和 SHA-256 工作流。App 发行标签独立，不改后端版本、Access、DB、任务或权限。真实登录、真机签名/安装、文件分享、物理设备验收待验证；不创建开发者证书、订阅或上架。详见 [iOS 工程](../ios/README.md) 与 [验收](ACCEPTANCE-1.7.0.md)。

## 2026-12-24 · 队列核对与分页

`GET /api/automation?offset=0` 延续现有会话与访问限制。offset 为 100 的非负整数倍，默认 0。items 最多 100 行，policies 对应当页。nextOffset 为空表示已到底。counts.pending / attention 为全局待处理和需留意数。serialHead 仍为队首 ID，head 提供队首详情。排序优先列出执行锁、队首。列表动态更新，翻页期间可能变化，操作继续按任务 ID 和最新状态校验。

可选 `filter=all|pending|attention` 在分页前生效，默认 all，非法值返回 400。pending 排除已跳过和已完成项，attention 包含持锁项以及未跳过的暂停和受阻项。counts.total、pending、attention 均跨页且不随筛选改变。lockOwner 返回全局锁的 id、source、locked_at 或 null。items[].can_skip 为 0 或 1，提交时重新检查原操作、运行结果和锁，列表结果不能代替授权。

`GET /api/automation?q=...` 可组合 filter 和 offset。q 最多 160 字符，按来源仓库、目标名称、当前和历史请求编号做不区分英文大小写的字面子串匹配，在分页前生效。空值返回原视图。删除的任务始终不可见。全局锁、队首和统计继续跨搜索范围返回，筛选结果不用于推断排序邻居。归档任务还检查发行版 ID 与资产范围，范围不匹配时禁止推进、跳过或自动重试。

业务恢复将缺失资源和分类配置放入同一批事务，重复导入保留已有值。失败或响应中断请重新预检，核对新增和跳过数。私人知识需走独立入口，不恢复执行中任务、访问凭据或调度授权。

手动 reconcile 只检查原目标或工作流并更新本地状态，后台未授权也可操作。核对成功不代表已完成下一阶段。对账扫描按请求创建时间留一小时余量，最多 5 页，每页 100 次运行。超出范围或匹配冲突需人工核实。暂停和移出不取消在途工作流。后续推进须沿用已有授权。

## 2026-12-24 · 请求记录与恢复确认

- `GET /api/automation?history=<任务UUID>` 只查询当前任务的本地自动请求记录，无远端访问。每页最多 10 条，按最新登记倒序。用 `before=<nextBefore>` 取更早一页，null 表示结束。沿用原认证，已删除任务不返回历史。缺少匹配记录时不能证明请求未发出。
- 返回 requestId、createdAt（秒）、kind、runId、status。unknown 表示证据不足，rejected 表示派发被拒，pending 与 linked 分别表示等待关联和已关联，failed 表示运行未通过，manifest-pending 表示归档运行成功但本地未确认清单，run-success 仅表示本地运行结果，完整恢复能力需另行验证。
- 业务文件预检和 Index 详情预检增加 resourceConflicts、preferenceConflicts 和 planSha256。冲突计数只比较模式、分类、标签、备注及配置值，不返回现有备注或配置内容。确认时保留原有 confirm，并回传 planSha256。文件校验值和匹配记录位置、差异标志共同决定预检范围，范围变化须重新预检。只提交原计划中缺失的条目，禁止覆盖和孤立置顶。recheck 为真时，写入期间出现变化，请刷新后再次预检。
- 旧客户端可继续只传文件确认值，沿用原来的仅补缺逻辑。该兼容路径没有新增的预检范围约束。私人知识保留独立流程。

## 2026-12-24 · 指定恢复运行与任务归属

- `GET /api/recovery-evidence?id=<资源ID>&kind=git&run=<运行编号>` 只读。发行附件使用 `kind=release` 并附 `tag=repovault-archive-<运行>-<次数>-r<发行ID>`，可再加 `-a<附件ID>`。沿用会话及项目身份检查。不会启动工作流。
- `workflow_passed` 仅确认指定历史尝试。返回 kind、source、target、tag、runId、attempt、sha、checkedAt、url、note。sha 是恢复工作流提交，checkedAt 取 GitHub 运行的更新时间，链接固定到该次尝试。核对单一作业所属运行、尝试次数、提交和必要步骤的顺序及结果，再读运行排除核对期间发生的重跑。运行未成功时返回 `not-passed`，证据不完整或已变化时拒绝确认。客户端修改查询条件后应清除旧证据。
- 自动派发前要求锁、任务和本地请求记录一致。对账、推进和安全跳过均拒绝其他队列已认领的编号和同时出现在两个工作流表中的编号。历史无登记项保留原有身份与范围检查，不回填或重新派发。
- 归档元数据核验同时检查远端附件 ID 唯一、文件与标签限定的发行及附件范围一致，批次索引不得作为含文件的快照。元数据匹配不能替代逐字节恢复。

## 2026-12-24 · 资源统计与正式任务核验

- `GET /api/library` 在原有总数、分类、标签与样式之外返回 `modes`，包含 star、fork、mirror、snapshot 的登记数量。统计覆盖所有登记记录，含暂停项，不受当前搜索页影响。镜像登记数不能证明成功备份。分类 count 继续表示直接归属数。首页汇总一级分类时包含子分类，与 category 查询一致。旧响应缺少 modes 时仍可按分类浏览。
- 正式镜像成功须核对 vault-sync 的工作流、提交、运行编号、尝试次数和唯一镜像作业中的推送步骤。正式归档核对发布记录与唯一非空清单的编号和摘要格式。核对镜像推送步骤或归档发布记录后多一次只读运行查询，重跑、权限不足或响应不确定时保留原请求，等待再次核对。
- 周期检查按本地运行编号和选定发行 ID 核对批次。引用的远端发行或附件有 ID 证据时检查其一致性。发现错配先人工检查原记录，不以身份变化作为触发续备的缺失证据。旧批次缺少附件 ID 时仍按文件范围、大小和 SHA-256 核验。
