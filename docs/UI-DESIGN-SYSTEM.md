# RepoVault · 统一 App 设计系统


## v1.3 · 统一 App 设计系统

参考官方 Apple HIG（https://developer.apple.com/design/human-interface-guidelines/layout 与 lists-and-tables、tab-bars）、Google Material 3（https://developer.android.com/design/ui/mobile/guides/components/material-overview）、GitHub Primer（https://primer.style/product/ui-patterns/progressive-disclosure/）、Microsoft Fluent 2（https://fluent2.microsoft.design/components/web/react/core/accordion/usage/）。采用有限主导航、渐进披露、统一右侧 chevron、明确的任务入口和状态反馈。不复制品牌视觉资产。统一设计变量、卡片圆角、行高、层级、移动触控；首页三个指标等宽居中，组织统计为单面板2×2，桌面4列，浏览组织仓库和管理共享折叠样式。自动化首页只显示运行摘要与四个入口：单项备份（手动启动首次自动流程）、批量备份、任务控制、通知。单项与批量各自独立页面、高级选项折叠。取消首页直接展示持久队列；任务控制页按单项展开，完成/跳过收纳，暂停、恢复、安全跳过、核对、周期授权及所有后端约束保留，不删除任何记录，不中止已提交任务。新建备份后显示任务控制或返回概览。实际手机与原生封装仍待验收。

验收：移动端与平板浅/深色；首页指标几何居中、折叠标记一致、横向无溢出、自动化二级返回、任务控制可达、操作权限和额度不变。

补充：单项/批量表单同一会话内切换不清空，后台刷新不会重置页面标题；任务展开状态保留，完成及跳过项折叠。新增有暂停和完成任务的模拟测试，验证首页不显示任务列表、二级页可以展开控制（只读测试不提交任何操作）。

WebKit 非空历史列表首测发现原生 details 嵌套可见性差异，统一关闭态显式 display:none（仅内容，不隐藏 summary），再次回归；不降低测试断言。


## 2026-12-03 · v1.3.0 体验收尾候选

PR #23 WebKit 折叠异常已修复并合并；140项回归与六组双引擎检查通过，生产构建成功。本候选继续修复资源库当前查询刷新、发现当前查询/关注记录刷新、错误查询重试与禁止收藏失败搜索、离开子页后清除过期回调、后台资源读取不覆盖动态界面、会话复查竞态、触控与安全区域。无后端、生产数据、授权、定时器变更。真实设备与生产登录验收仍待完成，不发正式稳定版。具体计划见 APP-READINESS.md。
