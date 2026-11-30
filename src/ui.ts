export const HTML = `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="color-scheme" content="light dark"><meta name="theme-color" content="#212121"><meta name="apple-mobile-web-app-capable" content="yes"><link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" href="/icon-192.png?v=2"><title>RepoVault · 开源资源库</title><link rel="stylesheet" href="/style.css"><script src="/app.js" defer></script></head>
<body><header><div class="brand"><span class="brand-mark"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4h18v5H3z M5 9v11h14V9m-9 4h4"/></svg></span>RepoVault <small>1.1 开发版</small></div><button id="global-search" class="header-search" aria-label="全库搜索" title="全库搜索" hidden><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 4a6 6 0 1 0 0 12 6 6 0 0 0 0-12 M15 15l5 5"/></svg></button></header>
<main><section class="intro"><p class="eyebrow">OPENSOURCE-VAULT</p><h1>开源资源工作台</h1><p>收集、整理、保存与独立恢复。</p></section>
<section id="login" class="panel"><h2>访问私有资源库</h2><label for="key">管理访问密钥</label><input id="key" type="password" autocomplete="off" placeholder="输入独立访问密钥"><label for="login-duration">保存登录状态</label><select id="login-duration"><option value="0">本次浏览器会话</option><option value="1">1 天</option><option value="7" selected>7 天</option><option value="30">30 天</option><option value="custom">自定义（1–90 天）</option></select><div id="login-custom" hidden><label for="login-days">保留天数</label><input id="login-days" type="number" min="1" max="90" step="1" value="14" inputmode="numeric"></div><button id="connect" class="primary">连接资源库</button><p class="muted">仅保存安全登录会话，不保存原始密钥。共享设备请选择本次会话。</p></section>
<p id="notice" role="status" aria-live="polite"></p>
<section id="dashboard" hidden><section id="page-home" class="page"><div class="home-heading"><h2>工作台</h2><span id="home-connection" class="state-label">未读取</span></div><div id="home-library-summary" class="dashboard-summary"></div><details class="organization-section"><summary>GitHub 组织仓库统计</summary><div class="stats"><div class="panel"><span>全部仓库</span><strong id="total">—</strong></div><div class="panel"><span>Fork</span><strong id="forks">—</strong></div><div class="panel"><span>镜像命名</span><strong id="mirrors">—</strong></div><div class="panel"><span>已归档</span><strong id="archived">—</strong></div></div></details>
<div class="home-actions"><button id="home-add" class="primary"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>添加资源</button><button id="home-bulk">批量导入</button><button id="home-library">资源库</button><button id="home-manage">备份中心</button></div><div id="home-recent" class="panel dashboard-recent"></div><div class="panel home-activity"><div class="toolbar"><h2>近期任务</h2><button id="home-tasks" aria-expanded="false" aria-controls="home-activity">查看全部</button></div><div id="home-activity"></div></div><details class="organization-section"><summary>浏览组织仓库</summary><div class="toolbar"><h2>组织仓库</h2><button id="refresh">刷新</button></div><div class="filters"><input id="search" type="search" placeholder="搜索名称、描述、语言或标签" aria-label="搜索仓库"><select id="filter" aria-label="筛选类型"><option value="all">全部类型</option><option value="fork">Fork</option><option value="mirror">镜像命名</option><option value="other">其他仓库</option><option value="archived">已归档</option></select></div><p class="muted" id="count"></p><div id="list"></div><div id="home-pager" class="pager"></div></details></section><section id="page-resources" class="registry page" hidden><div class="toolbar"><h2 id="resource-title">资源库</h2><button id="registry-refresh">刷新</button></div><div id="resource-menu" class="section-menu"></div><div id="resource-body" hidden><button id="resource-back" class="back">‹ 返回资源库</button><div id="library-panel" hidden></div><div id="resource-form" class="panel registration" hidden><label for="source">GitHub 仓库链接</label><input id="source" type="url" placeholder="https://github.com/OWNER/REPO"><label for="mode">管理方式</label><select id="mode"><option value="star">收藏记录</option><option value="fork">Fork 计划</option><option value="mirror">独立镜像计划</option><option value="snapshot">历史快照计划</option></select><details id="resource-extra"><summary>更多选项 · 分类、标签、备注</summary><div class="registration"><label for="category">分类</label><input id="category" maxlength="60" placeholder="例如 iOS、AI、工具"><label for="tags">标签（逗号分隔）</label><input id="tags" maxlength="300"><label for="notes">备注</label><textarea id="notes" maxlength="2000" rows="3"></textarea><label for="resource-status">管理状态</label><select id="resource-status"><option value="registered">正常登记</option><option value="paused">暂停管理</option></select></div></details><button class="primary" id="register">保存登记</button><button id="cancel-edit" hidden>取消编辑</button><p class="muted">仅登记计划，不创建 GitHub 仓库、不触发备份，也不执行 GitHub Star。</p></div><p id="registry-notice" role="status"></p><div id="resource-bulk" class="panel registration" hidden><h2>AI 智能导入</h2><p class="muted">推荐每行一个项目；可直接粘贴 AI 代码块或普通链接。解析会显示跳过与修正提示，确认前请核对。</p><details><summary>查看格式 / AI 提示词</summary><pre id="bulk-example">https://github.com/example/repo;分类=iOS;标签=Swift|工具;方式=star</pre><button id="bulk-copy">复制 AI 导入提示词</button><button id="bulk-help">查看完整导入指南 ›</button></details><label for="bulk-limit">本次最多导入 N 条（1–1000）</label><input id="bulk-limit" type="number" min="1" max="1000" step="1" value="1000"><label for="bulk-urls">粘贴 AI 整理后的内容或普通链接</label><textarea id="bulk-urls" rows="9" placeholder="粘贴 GitHub 链接或 AI 输出代码块"></textarea><label for="bulk-mode">默认保存方式（未指定时）</label><select id="bulk-mode"><option value="star">本地收藏</option><option value="fork">Fork 计划</option><option value="mirror">独立镜像计划</option><option value="snapshot">历史快照计划</option></select><label for="bulk-category">默认分类（未指定时）</label><input id="bulk-category" maxlength="60" placeholder="例如 iOS"><button class="primary" id="bulk-preview">解析并预览</button><div id="bulk-result" role="status"></div><div id="bulk-preview-list"></div><div id="bulk-pager" class="pager"></div><button class="primary" id="bulk-save" disabled>确认批量收藏 / 登记</button><p class="muted">仅登记；不自动触发 GitHub 操作。</p></div><section id="index-panel" class="panel registration" hidden><h2>独立索引备份</h2><p class="muted">OpenSource Index · 业务快照</p><p>将当前 D1 的收藏、分类、备注、项目资料、任务记录和历史关联打包为可独立校验的 JSON。文件含私人业务数据，请妥善保存。</p><p class="muted">预览后可下载或确认上传至固定私有 OpenSource Index 仓库。自动同步尚未启用。</p><div id="index-connection-status" class="muted">尚未检查专用令牌</div><button id="index-connect">检查仓库连接</button><button id="index-preview" class="primary">生成并预览快照</button><div id="index-summary"></div><button id="index-sync" class="primary" disabled>确认备份至 GitHub</button><button id="index-download" disabled>下载本次快照</button><div id="index-sync-result"></div><button id="index-history-open">历史快照与恢复 ›</button><button id="inventory-open">镜像与发行备份清单 ›</button><button id="coverage-open">项目备份完整性 ›</button><button id="sync-status-open">同步与更新提醒 ›</button><p id="index-notice" role="status"></p><p><a href="https://github.com/OpenSource-Vault/opensource-index/blob/main/docs/SNAPSHOTS.md" target="_blank" rel="noopener noreferrer">离线校验、版本保存与比较说明 ›</a></p></section><section id="index-history-panel" class="panel registration" hidden><p class="muted">GitHub 提交历史 · 打开后核验当前文件</p><button id="index-history-back">‹ 返回独立索引备份</button><button id="index-history-refresh">读取历史</button><div id="index-history-list"></div><div id="index-history-pager" class="pager"></div><p id="index-history-notice" role="status"></p></section><section id="inventory-panel" class="panel registration" hidden><p class="muted">核验私有镜像、归档清单及远端附件摘要。仅代表本页，不代表上游发行覆盖率或离线恢复成功。</p><button id="inventory-back">‹ 返回独立索引备份</button><div id="inventory-list"></div><div id="inventory-pager" class="pager"></div><p id="inventory-notice" role="status"></p></section><section id="sync-status-panel" class="panel registration" hidden><h2>同步与更新提醒</h2><p class="muted">当前仅手动检查，自动调度关闭。检查不会上传文件或触发备份。</p><button id="sync-status-back">‹ 返回独立索引备份</button><div id="sync-status-summary"></div><button id="sync-status-check">检查当前数据是否已备份</button><button id="sync-status-preview" class="primary">生成快照并确认同步</button><h2>发行版本提醒</h2><p class="muted">首次读取建立基准，最新正式版本变化会保留提醒，直到你确认。不会自动归档。</p><div id="release-watch-list"></div><div id="release-watch-pager" class="pager"></div><p id="sync-status-notice" role="status"></p></section><section id="coverage-panel" class="panel registration" hidden><h2>项目备份完整性</h2><p class="muted">对比当前公开发行附件和私有归档摘要。扫描不是原子快照，未下载所有附件。</p><button id="coverage-back">‹ 返回独立索引备份</button><div id="coverage-list"></div><div id="coverage-pager" class="pager"></div><p id="coverage-notice" role="status"></p></section><div id="resource-results" hidden><input id="resource-search" type="search" placeholder="搜索已加载资源" aria-label="搜索资源"><div id="resource-exports" class="filters"><button id="export-json">JSON 导出</button><button id="export-csv">CSV 导出</button><button id="export-md">Markdown 导出</button></div><div id="registry-list"></div><button id="registry-more" hidden>加载更多资源</button><div id="resource-pager" class="pager"></div></div></div></section><section id="page-manage" class="registry page" hidden><div class="toolbar"><h2>备份与管理</h2></div><p class="muted">执行、核对与恢复独立备份；仅登记的项目不会自动执行。</p><div id="manage-primary" class="section-menu"></div><details class="organization-section"><summary>按保存方式管理</summary><h2 class="manage-heading">保存与镜像</h2><div id="manage-saved" class="section-menu"></div></details><h2 class="manage-heading">任务中心</h2><div id="manage-tasks" class="section-menu"></div><h2 class="manage-heading">备份与恢复工具</h2><div id="manage-tools" class="section-menu"></div></section><section id="page-mirrors" class="registry page" hidden><button id="manage-saved-back" class="back">‹ 返回管理</button><div class="toolbar"><h2 id="mirror-title">保存与镜像</h2><button id="mirrors-refresh">刷新</button></div><div id="mirror-menu" class="section-menu"></div><div id="mirror-body" hidden><button id="mirror-back" class="back">‹ 返回分类</button><input id="mirror-search" type="search" placeholder="搜索此类项目" aria-label="搜索此类项目"><div id="mirrors-list"></div><button id="mirrors-more" hidden>加载更多资源</button><div id="mirror-pager" class="pager"></div></div></section><section id="page-jobs" class="registry page" hidden><button id="manage-tasks-back" class="back">‹ 返回管理</button><div class="toolbar"><h2 id="job-title">任务中心</h2><button id="jobs-refresh">读取任务</button></div><div id="job-menu" class="section-menu"></div><div id="job-body" hidden><button id="job-back" class="back">‹ 返回任务中心</button><div id="archive-wizard" hidden><div id="archive-step" class="muted"></div><div id="archive-screen"></div></div><div id="job-tabs" class="tabs"></div><p id="jobs-notice" role="status"></p><div id="jobs-list"></div><div id="archive-body" hidden><div class="toolbar"><h2>归档历史</h2><button id="archive-refresh">刷新</button></div><p class="muted">逐版本批次或单附件归档；每个快照最多512 MiB。</p><p id="archive-notice" role="status"></p><div id="archive-list"></div></div><div id="job-pager" class="pager"></div></div></section><section id="page-settings" class="registry page" hidden><div id="settings-detail" hidden><button id="settings-back" class="back">‹ 返回设置</button><section id="backup-panel" class="panel registration" hidden><h2>数据备份与恢复</h2><p class="muted">导出收藏、备注、项目资料、任务记录、监控配置和日志；不包含 Token、登录凭据、实际 Git 对象或附件文件。文件含私有数据，请妥善保存。</p><button id="backup-download" class="primary">下载 JSON 完整业务备份</button><hr><h2>恢复资源</h2><p class="muted">仅补回缺失的资源，已有记录保持原样。新增资源以暂停状态恢复；历史任务与配置仅供参考，不自动重新执行。</p><label for="backup-file">选择 RepoVault JSON 备份（最大1 MiB）</label><input id="backup-file" type="file" accept=".json,application/json"><button id="backup-preview">校验并预览</button><div id="backup-summary"></div><button id="backup-restore" class="primary" disabled>确认恢复缺失资源</button><p id="backup-notice" role="status"></p></section><section id="audit-panel" class="panel install" hidden><h2>操作日志</h2><p class="muted">记录本版本启用后已处理的管理请求，不等于远程任务成功证明；不记录密钥、备注或请求正文。</p><button id="audit-refresh">刷新日志</button><div id="audit-list"></div><button id="audit-more" hidden>加载更早记录</button><p id="audit-notice" role="status"></p></section><section id="help-panel" hidden><div class="help-heading"><h2 id="help-title">帮助与常见问题</h2><p id="help-subtitle" class="muted">使用指南、常见问题与故障排查</p></div><div id="help-search-box"><label for="help-search">搜索使用问题</label><input id="help-search" type="search" placeholder="例如：批量导入、发行备份、登录"></div><div id="help-content"></div><p id="help-notice" role="status"></p></section><section id="account-panel" hidden><h2 class="page-title">账户与安全</h2><div class="panel install"><h2>登录与安全</h2><p id="session-info" class="muted">尚未读取会话</p><button id="session-change">退出并重新设置登录期限</button></div><div class="panel install"><h2>服务连接诊断</h2><p class="muted">检查 D1、GitHub 和 Actions，不显示密钥。</p><div id="configuration"></div><button id="config-refresh">检查连接</button></div><div class="panel install"><h2>数据与安全</h2><div class="settings-actions"><button id="backup-open">数据备份与恢复 ›</button><button id="audit-open">操作日志 ›</button></div></div><button id="logout" class="logout-action" hidden>退出登录</button></section><section id="appearance-panel" hidden><h2 class="page-title">外观</h2><div class="panel install"><h2>颜色模式</h2><label for="appearance">主题</label><select id="appearance"><option value="system">跟随系统</option><option value="light">浅色</option><option value="dark">深色</option></select><p class="muted">仅保存此设备的外观偏好。</p></div><div class="panel install"><h2>主题配色</h2><p class="muted">浅色 / 深色模式与主题配色可独立设置。</p><div id="palette-options" class="palette-options" role="group" aria-label="主题配色"></div><label for="custom-color">自定义颜色</label><div class="custom-color-row"><input id="custom-color" type="color" value="#9ec9c0" aria-label="自定义主题颜色"><input id="custom-hex" type="text" value="#9ec9c0" maxlength="7" placeholder="#9ec9c0" aria-label="十六进制颜色"><button id="custom-apply">应用</button></div><p id="palette-notice" class="muted" role="status"></p></div><div class="panel install"><h2>添加到主屏幕</h2><p>iPhone：Safari 分享菜单 → 添加到主屏幕。安装后可选择保留登录会话，资源及原始密钥不离线缓存。旧图标可能需移除主屏幕快捷方式并重新添加；不要删除网站数据。</p><p class="muted">Android 或桌面浏览器可使用浏览器提供的安装入口（如支持）。</p></div></section><section id="related-panel" hidden><h2 class="page-title">相关</h2><div class="panel install"><h2>关于 RepoVault</h2><p>开源资源管理与独立备份中心。</p><p class="muted">1.0.0 · 稳定版</p></div><div class="panel install"><h2>相关项目</h2><p><a href="https://github.com/OpenSource-Vault/repovault" target="_blank" rel="noopener noreferrer">RepoVault</a></p><p class="muted">网站、管理接口、资源数据库与移动端界面。</p><p><a href="https://github.com/OpenSource-Vault/vault-sync" target="_blank" rel="noopener noreferrer">Vault Sync</a></p><p class="muted">Git 镜像、发行归档与恢复工具。</p><p><a href="https://github.com/OpenSource-Vault/opensource-index" target="_blank" rel="noopener noreferrer">OpenSource Index</a></p><p class="muted">独立业务快照、历史与核验证据；支持手动同步。</p></div><div class="panel install"><h2>项目文档</h2><p><a href="https://github.com/OpenSource-Vault/repovault/blob/main/docs/HELP.md" target="_blank" rel="noopener noreferrer">使用手册</a></p><p><a href="https://github.com/OpenSource-Vault/repovault/blob/main/docs/RELEASE-CHECKLIST.md" target="_blank" rel="noopener noreferrer">正式发布验收清单</a></p><p><a href="https://github.com/OpenSource-Vault/repovault/blob/main/docs/DEVELOPMENT.md" target="_blank" rel="noopener noreferrer">开发日记</a></p></div></section></div><div id="settings-main"><h2 class="page-title">设置</h2><p class="muted">私人工作空间 · 账户、外观与数据</p><h3 class="settings-group-heading">通用</h3><div class="panel settings-list"><button id="account-open" class="settings-row"><span><strong>账户与安全</strong><small>登录、服务连接、数据与安全</small></span><span aria-hidden="true">›</span></button><button id="appearance-open" class="settings-row"><span><strong>外观</strong><small>颜色模式、添加到主屏幕</small></span><span aria-hidden="true">›</span></button></div><h3 class="settings-group-heading">数据与支持</h3><div class="panel settings-list"><button id="settings-data-shortcut" class="settings-row"><span><strong>数据备份与恢复</strong><small>本地业务快照</small></span><span aria-hidden="true">›</span></button><button id="settings-audit-shortcut" class="settings-row"><span><strong>操作日志</strong><small>查看管理操作记录</small></span><span aria-hidden="true">›</span></button><button id="help-open" class="settings-row"><span><strong>帮助与常见问题</strong><small>使用指南、AI 导入、故障排查</small></span><span aria-hidden="true">›</span></button><button id="related-open" class="settings-row"><span><strong>关于与关联仓库</strong><small>项目介绍、版本与文档</small></span><span aria-hidden="true">›</span></button></div></div></section><section id="global-search-page" aria-label="全库搜索" hidden><div class="search-shell"><div class="search-top"><button id="search-back" aria-label="返回上一页">‹</button><h2 id="search-title">全库搜索</h2><button id="search-close">取消</button></div><form id="discover-form" class="search-form"><div class="search-input-wrap"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 4a6 6 0 1 0 0 12 6 6 0 0 0 0-12 M15 15l5 5"/></svg><input id="discover-query" type="search" aria-label="搜索整个资源库" placeholder="搜索项目、标签、备注…" autocomplete="off"><button id="discover-go" type="submit">搜索</button></div><details id="discover-filters"><summary>筛选与排序</summary><div class="registration"><label for="discover-mode">保存方式</label><select id="discover-mode"><option value="">全部</option><option value="star">收藏</option><option value="fork">Fork</option><option value="mirror">镜像</option><option value="snapshot">快照</option></select><label for="discover-category">分类（精确匹配）</label><input id="discover-category" maxlength="60" placeholder="例如 iOS"><label for="discover-sort">排序</label><select id="discover-sort"><option value="">最近登记</option><option value="stars">Star 数量（已获取资料）</option></select></div></details></form><p id="discover-status" class="muted" role="status"></p><div id="discover-list"></div><div id="discover-pager" class="pager"></div></div></section><nav id="bottom-nav" aria-label="主导航"><button data-page="home" aria-current="page"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10 12 3l9 7v11h-6v-7H9v7H3z"/></svg>首页</button><button data-page="resources"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4h4v16H4z M10 4h4v16h-4z M16 5l4-1 3 15-4 1z"/></svg>资源库</button><button data-page="manage"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="15" rx="2"/><path d="M8 5V3h8v2M3 11h18M10 11v3h4v-3"/></svg>管理</button><button data-page="settings"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v3m0 12v3M3 12h3m12 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2 M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12"/></svg>设置</button></nav></section>
</main><dialog id="choice-dialog" aria-labelledby="choice-title"><div class="choice-head"><h2 id="choice-title">选择</h2><button id="choice-cancel" type="button">取消</button></div><div id="choice-options"></div></dialog><dialog id="action-dialog" aria-labelledby="action-title" aria-describedby="action-message"><h2 id="action-title">确认操作</h2><p id="action-message"></p><div class="dialog-actions"><button id="action-cancel">取消</button><button id="action-ok" class="primary">确认执行</button></div></dialog><footer>RepoVault · 私有资源库</footer></body></html>`;

export const CSS = `
header{z-index:8}.section-menu{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:14px 0}.section-menu button{display:grid;text-align:left;align-content:space-between;min-height:112px;padding:16px;border-radius:16px;gap:5px}.section-menu button strong{font-size:17px}.section-menu button .menu-icon{font-size:24px;line-height:1}.section-menu button small{letter-spacing:0;font-size:12px}.back{border:0!important;background:transparent!important;color:var(--muted)!important;padding-left:0!important;margin:0 0 8px}.tabs,.pager{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0}.tabs button{padding:6px 10px;min-height:36px;font-size:13px}.tabs button[aria-current=true]{background:var(--accent);color:var(--on)}.pager{align-items:center;justify-content:space-between}.compact{display:flex;align-items:center;justify-content:space-between;gap:12px}.compact button{margin:0}.compact .item-main{min-width:0;flex:1}.detail-card .muted{overflow-wrap:anywhere}.registration details{border-top:1px solid var(--line);border-bottom:1px solid var(--line);padding:12px 0}.registration details summary{cursor:pointer;color:var(--muted);font-size:14px}.registration details .registration{margin-top:12px}.registration input,.registration select,.registration textarea{width:100%}#resource-search,#mirror-search{width:100%;margin-bottom:6px}.archive-picker{border-top:1px solid var(--line);padding-top:12px;margin-top:12px}.archive-picker button{width:100%;text-align:left;margin:6px 0}.archive-picker .small-action{width:auto}.intro[hidden]{display:none!important}

:root{color-scheme:light dark;--bg:#fafaf9;--panel:#fff;--text:#202020;--muted:#686868;--line:#e5e5e2;--accent:#222;--on:#fff}
@media(prefers-color-scheme:dark){:root{--bg:#212121;--panel:#2b2b2b;--text:#eee;--muted:#b0b0b0;--line:#444;--accent:#eee;--on:#222}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:16px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}header{position:sticky;top:0;background:var(--bg);border-bottom:1px solid var(--line);display:flex;justify-content:space-between;align-items:center;padding:14px max(18px,calc((100vw - 900px)/2))}.brand{font-weight:700;font-size:20px}small,.eyebrow{font-size:11px;letter-spacing:.1em;color:var(--muted)}main{max-width:900px;margin:auto;padding:24px 18px}.intro{margin:14px 0 30px}h1{font-size:clamp(26px,5vw,38px);line-height:1.2;margin:10px 0}h2{font-size:18px;margin:0 0 12px}p{margin:8px 0}.muted,.intro p,footer,.stats span{color:var(--muted);font-size:13px}.panel,.repo{padding:18px;border:1px solid var(--line);border-radius:16px;background:var(--panel)}button,input,select{font:inherit;color:inherit;background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:11px 14px;min-height:44px}button{cursor:pointer}.primary{background:var(--accent);color:var(--on);font-weight:600}#login{max-width:420px}#login input,#login select,#connect{display:block;width:100%;margin:8px 0 14px}.stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}.stats strong{display:block;font-size:30px;font-weight:600}.toolbar{display:flex;align-items:center;justify-content:space-between;margin:26px 0 12px}.toolbar h2{margin:0}.filters{display:flex;gap:8px}.filters input{flex:1;min-width:0}.repo{margin:10px 0;overflow-wrap:anywhere}.repo a{font-weight:650;color:inherit;text-decoration:none}.repo a:hover{text-decoration:underline}.tags{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}.tag{border:1px solid var(--line);border-radius:20px;padding:2px 9px;color:var(--muted);font-size:12px}footer{max-width:900px;margin:auto;padding:18px;text-align:center}[hidden]{display:none!important}textarea{font:inherit;color:inherit;background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:11px 14px;resize:vertical}.registration{display:grid;gap:8px}.registration label{font-size:13px;color:var(--muted)}.registry{margin-top:32px}body:has(#dashboard:not([hidden])){padding-bottom:calc(78px + env(safe-area-inset-bottom))}#bottom-nav{position:fixed;z-index:5;bottom:0;left:0;right:0;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;padding:8px max(12px,calc((100vw - 600px)/2)) calc(8px + env(safe-area-inset-bottom));background:var(--panel);border-top:1px solid var(--line)}#bottom-nav button{border:0;background:transparent;color:var(--muted);font-size:12px;min-width:0;padding:4px 2px;display:grid;justify-items:center;gap:2px}#bottom-nav button span{font-size:22px;line-height:1.1}#bottom-nav button[aria-current="page"]{background:var(--bg);color:var(--text);font-weight:700}.page.registry{margin-top:0}.install{margin-top:12px}.install a{color:inherit}.repo button{margin-top:8px;margin-right:8px}button:disabled{opacity:.5}#notice{overflow-wrap:anywhere}@media(max-width:560px){.stats{grid-template-columns:repeat(2,minmax(0,1fr))}.filters{flex-direction:column}.panel,.repo{padding:14px}}

:root{--soft:#efefec;--ok:#23734d;--warn:#8b5a09;--bad:#a53a35;--bg:#f7f7f5}
@media(prefers-color-scheme:dark){:root{--soft:#343632;--ok:#8bd8ab;--warn:#e7bf78;--bad:#f2a19b;--bg:#202120}}
:root[data-theme=light]{color-scheme:light;--bg:#f7f7f5;--panel:#fff;--text:#202123;--muted:#66686c;--line:#e4e4e0;--accent:#242524;--on:#fff;--soft:#efefec;--ok:#23734d;--warn:#8b5a09;--bad:#a53a35}
:root[data-theme=dark]{color-scheme:dark;--bg:#202120;--panel:#292a29;--text:#f0f0ee;--muted:#b6b7b2;--line:#3e403d;--accent:#efefeb;--on:#222;--soft:#343632;--ok:#8bd8ab;--warn:#e7bf78;--bad:#f2a19b}
header{background:var(--panel);padding-top:calc(10px + env(safe-area-inset-top));padding-bottom:10px}.brand{display:flex;align-items:center;gap:8px;letter-spacing:-.04em}.brand small{font-weight:500;letter-spacing:0;border:1px solid var(--line);padding:2px 6px;border-radius:6px}.brand-mark,.menu-icon{display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:10px;background:var(--soft)}svg{width:22px;height:22px;flex-shrink:0}main{padding:20px 16px;max-width:960px}.intro{margin:6px 0 22px}.intro h1{letter-spacing:-.045em;font-size:clamp(25px,5vw,36px)}.panel,.repo{border-radius:17px}button,input,select,textarea{border-radius:11px}button:focus-visible,input:focus-visible,select:focus-visible,a:focus-visible,textarea:focus-visible{outline:2px solid var(--muted);outline-offset:3px}button{touch-action:manipulation}#bottom-nav button{font-size:11px;gap:4px;min-height:51px;border-radius:13px;padding:7px 2px}#bottom-nav button[aria-current=page]{background:var(--soft)}.toolbar{margin:17px 0 12px;gap:10px}.toolbar h2,.page-title{font-size:23px;letter-spacing:-.035em}.toolbar button{font-size:13px;min-height:40px;padding:8px 11px}.home-heading{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px}.home-heading h2{margin:0}.stats{gap:9px}.stats .panel{padding:13px}.stats strong{font-size:28px;font-variant-numeric:tabular-nums}.home-actions{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:12px 0 18px}.home-actions button{display:flex;align-items:center;justify-content:center;gap:8px}.home-activity .toolbar{margin:0 0 6px}.home-activity .toolbar h2{font-size:16px}.home-activity .compact{border:0;border-top:1px solid var(--line);border-radius:0;padding:10px 0;margin:0}.section-menu{gap:10px}.section-menu button{min-height:124px;padding:14px;gap:8px;align-content:start}.section-menu button small{line-height:1.45}.compact{padding:12px;gap:8px}.compact .item-main p{margin:4px 0 0}.compact button{border:0;padding:6px;min-width:44px;min-height:44px;background:transparent;color:var(--muted)}.detail-card{display:flex;flex-direction:column;gap:8px}.detail-card>p{margin:1px 0}.detail-card>button,.detail-card>a{margin:0!important;min-height:44px;border:1px solid var(--line);border-radius:11px;padding:10px 12px;text-align:left}.state-label{display:inline-flex;align-items:center;gap:5px;font-size:12px;font-weight:600;color:var(--muted)}.state-label:before{content:"";width:7px;height:7px;background:currentColor;border-radius:50%}.state-label.success{color:var(--ok)}.state-label.active{color:var(--warn)}.state-label.failed{color:var(--bad)}.tabs{padding:4px;background:var(--soft);border-radius:12px;gap:3px;flex-wrap:nowrap}.tabs button{flex:1;border:0;background:transparent;padding:7px 3px;font-size:12px;white-space:nowrap}.tabs button[aria-current=true]{background:var(--panel);color:var(--text);font-weight:650}.registration{gap:10px}.registration details{border:0;background:var(--soft);padding:12px;border-radius:12px}.registration input,.registration textarea,.registration select{font-size:16px}.install select{width:100%;margin:7px 0}#action-dialog{border:1px solid var(--line);background:var(--panel);color:var(--text);border-radius:22px;padding:20px;width:min(420px,calc(100% - 32px));max-height:85vh;overflow:auto}#action-dialog::backdrop{background:#0007}#action-message{white-space:pre-wrap;overflow-wrap:anywhere;font-size:14px;color:var(--muted);margin:16px 0 20px}.dialog-actions{display:grid;grid-template-columns:1fr 1fr;gap:8px}#notice{font-size:13px}.repo .tag{background:var(--soft);border:0}.pager button{font-size:13px}.detail-card .state-label{align-self:flex-start}@media(min-width:700px){.section-menu{grid-template-columns:repeat(3,minmax(0,1fr))}.home-actions{max-width:500px}main{padding:26px 24px}}
.settings-actions{display:grid;gap:8px;margin-top:12px}.settings-actions button{text-align:left}#backup-panel hr{width:100%;border:0;border-top:1px solid var(--line);margin:10px 0}#backup-summary p{margin:4px 0}#backup-file{max-width:100%}#audit-list article{border-bottom:1px solid var(--line);padding:12px 0}#audit-list article:last-child{border:0}
#bulk-example{white-space:pre-wrap;overflow-wrap:anywhere;font-size:12px;color:var(--muted)}#bulk-result{white-space:pre-wrap;font-size:13px;line-height:1.5}#bulk-preview-list .repo{margin:8px 0}#archive-step{font-size:12px;margin:8px 0 14px}#archive-screen .repo{margin-bottom:10px}#archive-screen .compact button{flex-shrink:0}#archive-screen .item-main strong{overflow-wrap:anywhere}
.library-controls{display:grid;gap:10px;margin-bottom:12px}.library-controls label{display:grid;gap:4px;font-size:13px;color:var(--muted)}.library-catalog,.library-chips,.library-actions{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}.library-row{display:grid;grid-template-columns:24px minmax(0,1fr);gap:10px;margin-bottom:8px}.library-row input[type=checkbox]{width:18px;height:18px;accent-color:var(--accent);margin:4px 0}.library-row strong{overflow-wrap:anywhere}.library-chip{display:inline-block;border-radius:999px;padding:4px 9px;font-size:12px;color:var(--text);background:var(--soft);border:1px solid var(--line)}.lib-teal{border-color:#52998c}.lib-blue{border-color:#629bd4}.lib-purple{border-color:#9875cc}.lib-pink{border-color:#ce79ab}.lib-amber{border-color:#c5984d}.lib-green{border-color:#6ba472}.help-steps{display:grid;gap:10px;margin:12px 0 18px}.help-step{border:1px solid var(--line);border-radius:12px;padding:12px;background:var(--soft);overflow-wrap:anywhere}.help-step strong{display:block;font-size:14px;margin-bottom:5px}.help-step p{margin:0;line-height:1.65}.help-entry{display:flex;align-items:center;justify-content:space-between;width:100%;text-align:left;gap:12px;padding:12px}.help-entry small,.help-row small{display:block;margin-top:4px;letter-spacing:0;font-size:12px}.help-heading h2{font-size:23px;line-height:1.35;margin:4px 0 8px}.help-heading p{margin:0 0 16px}#help-search-box{margin-bottom:14px}#help-search-box input{width:100%;margin:5px 0;font-size:16px}.help-list,.help-answer{padding:16px;margin-bottom:12px}.help-list h3,.help-answer h3{font-size:16px;margin:0 0 12px}.help-row{display:flex;align-items:center;justify-content:space-between;text-align:left;width:100%;gap:12px;min-height:50px;border:0;border-bottom:1px solid var(--line);border-radius:0;background:transparent;padding:12px 0}.help-row:last-child{border-bottom:0}.help-row strong{font-size:15px;font-weight:550}.help-row>span{min-width:0;flex:1}.help-row svg{width:16px;height:16px;color:var(--muted)}.help-answer p{line-height:1.75;overflow-wrap:anywhere;font-size:15px;margin:0 0 14px}.help-answer button{width:100%;margin:0 0 14px}.help-code{white-space:pre-wrap;overflow-wrap:anywhere;background:var(--soft);padding:12px;border-radius:10px;font-size:13px;line-height:1.65;user-select:text;-webkit-user-select:text}#help-notice{color:var(--muted);font-size:13px}
.header-search{display:grid;place-items:center;width:44px;height:44px;padding:8px;border:0;background:transparent}.header-search svg{width:24px;height:24px}.home-actions{grid-template-columns:1fr;max-width:none}.settings-list{padding:4px 16px}.settings-row{width:100%;display:flex;align-items:center;justify-content:space-between;gap:12px;text-align:left;border:0;border-bottom:1px solid var(--line);border-radius:0;background:transparent;padding:16px 0;min-height:68px}.settings-row:last-child{border-bottom:0}.settings-row strong{font-size:16px}.settings-row small{display:block;letter-spacing:0;font-size:12px;margin-top:3px;color:var(--muted)}.settings-row>span:last-child{font-size:22px;color:var(--muted)}.logout-action{width:100%;color:var(--bad);margin-top:10px}body.search-open{overflow:hidden}#global-search-page{position:fixed;inset:0;z-index:100;background:var(--bg);overflow:auto;overscroll-behavior:contain;padding:calc(12px + env(safe-area-inset-top)) 16px calc(20px + env(safe-area-inset-bottom));color:var(--text)}.search-shell{max-width:760px;margin:auto}.search-top{display:flex;align-items:center;gap:12px;margin-bottom:16px}.search-top h2{flex:1;margin:0;font-size:22px}.search-top button{background:transparent;border:0;min-height:44px;padding:8px 10px}.search-top #search-back{font-size:30px;line-height:1}.search-input-wrap{display:flex;align-items:center;gap:8px;background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:5px 8px}.search-input-wrap>svg{color:var(--muted);width:19px;height:19px}.search-input-wrap input{flex:1;min-width:0;border:0;background:transparent;font-size:16px;padding:9px 0}.search-input-wrap button{min-height:40px;padding:7px 12px}.search-form details{margin:12px 0;background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:10px 12px}.search-form details summary{font-size:13px;color:var(--muted)}.search-form details .registration{margin-top:10px}#discover-status{font-size:13px;margin:16px 0}#discover-list .repo{margin-bottom:10px}

#bottom-nav{grid-template-columns:repeat(4,minmax(0,1fr))}
:root[data-palette]:not([data-palette=mono]){--bg:color-mix(in srgb,var(--palette-seed) 18%,#fafafa);--panel:color-mix(in srgb,var(--palette-seed) 8%,#fff);--soft:color-mix(in srgb,var(--palette-seed) 30%,#f3f3f3);--line:color-mix(in srgb,var(--palette-seed) 27%,#dedede);--accent:color-mix(in srgb,var(--palette-seed) 32%,#1d2324);--on:#fff}
@media(prefers-color-scheme:dark){:root[data-palette]:not([data-palette=mono]):not([data-theme=light]){--bg:color-mix(in srgb,var(--palette-seed) 8%,#191b1c);--panel:color-mix(in srgb,var(--palette-seed) 11%,#252728);--soft:color-mix(in srgb,var(--palette-seed) 20%,#303334);--line:color-mix(in srgb,var(--palette-seed) 15%,#3c3f40);--accent:color-mix(in srgb,var(--palette-seed) 48%,#fff);--on:#172021}}
:root[data-theme=dark][data-palette]:not([data-palette=mono]){--bg:color-mix(in srgb,var(--palette-seed) 8%,#191b1c);--panel:color-mix(in srgb,var(--palette-seed) 11%,#252728);--soft:color-mix(in srgb,var(--palette-seed) 20%,#303334);--line:color-mix(in srgb,var(--palette-seed) 15%,#3c3f40);--accent:color-mix(in srgb,var(--palette-seed) 48%,#fff);--on:#172021}
input,textarea,select,.choice-trigger{border:1px solid transparent;background:var(--soft);border-radius:12px}input:focus,textarea:focus,select:focus{outline:none;border-color:color-mix(in srgb,var(--muted) 28%,transparent)}button:focus-visible,a:focus-visible{outline:2px solid color-mix(in srgb,var(--accent) 55%,transparent);outline-offset:2px}button:focus:not(:focus-visible),a:focus:not(:focus-visible){outline:none}input,button,select,textarea{-webkit-tap-highlight-color:transparent}.search-input-wrap{background:var(--soft);border:0;padding:5px 10px}.search-input-wrap input,.search-input-wrap input:focus{background:transparent;border:0;outline:0;box-shadow:none}.search-input-wrap:focus-within{box-shadow:0 0 0 1px color-mix(in srgb,var(--muted) 18%,transparent)}.search-input-wrap button{background:transparent;border:0;color:var(--accent);font-weight:600}.search-form details{border:0;background:var(--soft);padding:9px 12px}.search-form details .registration input,.search-form details .choice-trigger{background:var(--panel)}.search-form details:not([open]){width:max-content;max-width:100%}
.clickable-card{display:flex;width:100%;text-align:left;align-items:center;justify-content:space-between;gap:10px;min-height:60px;background:var(--panel);color:var(--text);font-weight:400}.clickable-card .item-main{display:block;flex:1;min-width:0}.clickable-card .row-subtitle{display:block;margin-top:4px;font-size:13px}.clickable-card .state-label{display:flex;margin-top:4px}.clickable-card>svg{color:var(--muted);width:17px;height:17px}.clickable-card:active,.settings-row:active{background:var(--soft)}.home-activity .clickable-card{min-height:64px}
.palette-options{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:12px 0 18px}.palette-option{display:grid;justify-items:center;gap:6px;font-size:12px;padding:9px 3px;background:transparent;border:1px solid transparent}.palette-option[aria-pressed=true]{border-color:var(--line);background:var(--soft);font-weight:650}.palette-swatch{width:34px;height:34px;border-radius:50%;border:1px solid var(--line)}.custom-color-row{display:flex;gap:8px;align-items:center;margin-top:8px}.custom-color-row input[type=color]{width:48px;height:44px;padding:4px;flex-shrink:0}.custom-color-row input[type=text]{flex:1;min-width:0;font-size:16px}.custom-color-row button{flex-shrink:0}
.choice-trigger{display:flex;align-items:center;justify-content:space-between;text-align:left;gap:10px;min-height:44px;width:100%;padding:10px 13px}.choice-trigger svg{width:15px;height:15px;color:var(--muted);transform:rotate(90deg)}.choice-trigger:focus-visible{outline:2px solid color-mix(in srgb,var(--accent) 35%,transparent);outline-offset:1px}.filters .choice-trigger{width:auto;min-width:135px}.registration .choice-trigger,#login .choice-trigger,.install .choice-trigger{width:100%}#login .choice-trigger{margin:8px 0 14px}.install .choice-trigger{margin:7px 0}#choice-dialog{border:0;border-radius:20px;background:var(--panel);color:var(--text);padding:16px;width:min(440px,calc(100% - 24px));max-height:75dvh;overflow:auto;margin:auto auto max(12px,env(safe-area-inset-bottom));box-shadow:0 8px 36px #0002}#choice-dialog::backdrop{background:#0005}.choice-head{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:8px}.choice-head h2{margin:0;font-size:17px}.choice-head button{border:0;background:transparent;padding:6px;color:var(--muted)}.choice-option{display:flex;justify-content:space-between;align-items:center;gap:12px;text-align:left;width:100%;padding:13px 10px;border:0;border-radius:10px;background:transparent;min-height:46px}.choice-option[aria-pressed=true]{background:var(--soft);font-weight:650}.choice-check{color:var(--accent);font-size:18px}@media(max-width:560px){.filters .choice-trigger{width:100%}}

.manage-heading{font-size:17px;margin:22px 0 8px}#page-manage .section-menu{margin-top:8px}.state-label.partial{color:var(--warn)}.release-select-row{display:flex;gap:8px;align-items:center}.release-select-row input[type=checkbox]{width:22px;height:22px;min-height:0;accent-color:var(--accent);flex-shrink:0}.release-select-row .clickable-card{flex:1;min-width:0}.tabs{flex-wrap:wrap}

 .task-evidence{border-top:1px solid var(--line);padding-top:12px}.task-steps{display:grid;gap:10px;margin:12px 0}.task-step{display:grid;grid-template-columns:28px 1fr;gap:10px;align-items:start}.task-step-dot{border:1px solid var(--line);border-radius:50%;width:26px;height:26px;display:grid;place-items:center;background:var(--soft);font-weight:700}.task-step-dot.yes{color:var(--ok)}.task-step-dot.no,.danger-action{color:var(--bad)}.task-step p{margin:3px 0}.selection-bar{flex-wrap:wrap}
/* RepoVault design system 2: content-first, compact, mobile-first. */
:root:not([data-theme=dark]){--bg:#f7f7f8;--panel:#fff;--soft:#ececee;--line:#e3e4e7;--text:#202123;--muted:#707278;--accent:#252628;--on:#fff;--brand:#638a80}
@media(prefers-color-scheme:dark){:root:not([data-theme=light]){--bg:#171717;--panel:#212121;--soft:#303030;--line:#3b3b3b;--text:#f2f2f2;--muted:#aaa;--accent:#eee;--on:#202020;--brand:#88b1a5}}
:root[data-theme=dark]{--bg:#171717;--panel:#212121;--soft:#303030;--line:#3b3b3b;--brand:#88b1a5}
header{border-bottom:1px solid var(--line);padding-top:calc(6px + env(safe-area-inset-top));padding-bottom:6px}
main{max-width:1024px;padding:16px 16px 24px}h1,h2,h3{letter-spacing:-.025em}h3{font-size:16px;margin:0}.toolbar{margin:8px 0 12px}.toolbar h2,.page-title{font-size:22px}.panel,.repo{padding:14px;border-radius:14px}.panel h2{font-size:18px}.repo{margin:8px 0}.brand small{font-size:10px}.toolbar button,.tabs button{min-height:44px}.home-actions{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.intro{margin:0 0 18px}.intro h1{font-size:26px}.intro .eyebrow{display:none}body:has(#dashboard:not([hidden])) .intro{display:none!important}
#bottom-nav{padding-top:5px;padding-bottom:calc(5px + env(safe-area-inset-bottom));border-top:1px solid var(--line)}#bottom-nav button{min-height:50px;gap:3px}#bottom-nav button[aria-current=page]{background:var(--soft);font-weight:650}
.section-menu button{min-height:98px;padding:12px;gap:5px}.section-menu button strong{font-size:15px}.section-menu .menu-icon{width:30px;height:30px}.section-menu button small{line-height:1.35}
.dashboard-summary{margin:12px 0}.dashboard-metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.dashboard-metric{display:grid;gap:4px;justify-items:start;text-align:left;padding:12px;min-width:0}.dashboard-metric svg{color:var(--brand);width:19px;height:19px}.dashboard-metric strong{font-size:25px;font-variant-numeric:tabular-nums}.dashboard-metric .muted{font-size:12px}.dashboard-recent,.home-activity{margin:12px 0}.dashboard-recent .compact{border:0;border-bottom:1px solid var(--line);border-radius:0;margin:0;padding:10px 0}.organization-section{border:1px solid var(--line);background:var(--panel);border-radius:12px;padding:12px;margin:12px 0}.organization-section summary{cursor:pointer;font-size:14px}.organization-section .stats{margin-top:12px}
.library-browse,.library-subpage{min-width:0}.library-top{display:grid;gap:8px}.library-search{display:flex;align-items:center;gap:5px;background:var(--soft);padding:4px 6px;border-radius:13px}.library-search input{flex:1;min-width:0;background:transparent;border:0;font-size:16px;padding:8px 6px}.icon-action{display:inline-grid;place-items:center;min-height:44px;width:44px;padding:9px;background:transparent;border:0;flex:none}.icon-action[aria-pressed=true]{color:var(--brand);background:var(--soft)}.icon-action svg{width:20px;height:20px}.library-modebar,.library-toolrow,.list-actions,.active-filters{display:flex;gap:6px;align-items:center;flex-wrap:wrap}.library-toolrow>button{flex:1;padding:8px;min-width:0;font-size:13px}.mode-chip{border-radius:999px;min-height:40px;padding:6px 13px;background:transparent;border:1px solid var(--line);font-size:13px}.mode-chip[aria-pressed=true]{background:var(--accent);color:var(--on);border-color:transparent}.library-filter summary{color:var(--muted);font-size:13px;cursor:pointer;padding:6px 0}.library-filter:not([open]){display:none}.library-filter .panel{display:grid;gap:10px;margin:6px 0}.library-filter input,.library-filter select,.library-controls input,.library-controls select{width:100%;min-width:0}.section-head{display:flex;align-items:center;justify-content:space-between;gap:6px;margin:12px 0 6px}.section-head h3{font-size:16px}.text-action{border:0;background:transparent;color:var(--muted);font-size:13px;padding:6px 4px;min-height:44px}.library-overview{margin:6px 0 14px}.category-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.category-tile{display:grid;grid-template-columns:24px minmax(0,1fr);gap:4px 8px;text-align:left;padding:10px 12px;min-height:68px;align-items:center}.category-tile svg{grid-row:span 2;color:var(--brand)}.category-tile strong{font-size:14px;overflow-wrap:anywhere}.category-tile small{letter-spacing:0;font-size:11px}.library-chips{gap:5px;margin:4px 0}.library-chip{padding:4px 9px;font-size:12px;border-radius:999px;min-height:0}.library-chips button.library-chip,.active-filters button{min-height:36px}.library-row{display:flex;align-items:center;gap:4px;padding:6px 8px;margin:6px 0}.library-row.selecting{gap:8px}.library-row input[type=checkbox]{width:20px;height:20px;min-height:0;flex:none;margin:0 4px}.library-item{display:flex;flex:1;min-width:0;align-items:flex-start;gap:10px;text-align:left;border:0;background:transparent;padding:8px 4px;min-height:60px}.resource-mark{width:34px;height:34px;border-radius:10px;background:var(--soft);display:grid;place-items:center;flex:none;color:var(--brand)}.resource-mark svg{width:18px;height:18px}.library-item-body{flex:1;min-width:0;display:grid;gap:2px}.library-item-body strong{font-size:14px;display:flex;align-items:center;gap:4px;overflow-wrap:anywhere;min-width:0}.library-item-body strong svg{width:14px;height:14px;color:var(--brand)}.library-item-body small{font-size:12px;letter-spacing:0;overflow-wrap:anywhere}.library-row .icon-action{margin:0}.view-compact .library-item{min-height:44px}.view-compact .resource-mark,.view-compact .library-chips{display:none}.view-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.view-grid .library-row{margin:0;flex-wrap:wrap;align-items:start}.view-grid .library-item{flex-direction:column}.view-grid .library-item-body{width:100%}.view-grid .icon-action{width:32px}.selection-bar{display:flex;gap:6px;align-items:center;background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:8px;position:sticky;top:64px;z-index:3}.selection-bar>span{flex:1}.selection-bar button{font-size:13px;padding:8px}.empty-library{display:grid;justify-items:center;gap:8px;padding:30px 12px;color:var(--muted)}.sub-title{font-size:20px;margin:8px 0 12px}.library-subpage .panel{margin:8px 0}.library-subpage>.back{min-height:44px}.taxonomy-list{display:grid;gap:8px}.taxonomy-row{display:flex;gap:5px;align-items:center;border-bottom:1px solid var(--line);padding:7px 0}.taxonomy-name{flex:1;min-width:0;display:grid;grid-template-columns:22px minmax(0,1fr);align-items:center;gap:4px 8px}.taxonomy-name svg,.taxonomy-name .color-dot{grid-row:span 2}.taxonomy-name strong{font-size:14px;overflow-wrap:anywhere}.taxonomy-name small{grid-column:2;letter-spacing:0}.taxonomy-row button{font-size:12px;padding:5px 8px}.icon-picker{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px}.icon-picker .icon-action{width:100%;border:1px solid var(--line);background:var(--soft)}.icon-picker .icon-action[aria-pressed=true]{outline:2px solid var(--brand)}.color-picker{display:flex;gap:8px;flex-wrap:wrap}.color-option{width:44px;min-height:44px;border-radius:50%;padding:0;border:3px solid var(--panel)}.color-option[aria-pressed=true]{outline:2px solid var(--text)}.color-dot{width:14px;height:14px;border-radius:50%}.color-option.lib-gray,.color-dot.lib-gray{background:#9ca3af}.color-option.lib-teal,.color-dot.lib-teal{background:#52998c}.color-option.lib-blue,.color-dot.lib-blue{background:#629bd4}.color-option.lib-purple,.color-dot.lib-purple{background:#9875cc}.color-option.lib-pink,.color-dot.lib-pink{background:#ce79ab}.color-option.lib-amber,.color-dot.lib-amber{background:#c5984d}.color-option.lib-green,.color-dot.lib-green{background:#6ba472}
.help-step{border:0;background:var(--soft);padding:12px}.help-answer p{margin:0 0 8px}.help-step p{margin:0}.settings-row{min-height:56px;padding:10px 0}.settings-row strong{font-size:15px}.detail-card>a:first-child{font-size:16px;overflow-wrap:anywhere}.detail-card>button{font-size:14px}.tabs{gap:4px}.tabs button{min-width:max-content}.repo,.panel,button,select,textarea{max-width:100%}.panel input[type=text],.panel textarea{min-width:0}
@media(min-width:800px){body:has(#dashboard:not([hidden])){padding-left:176px;padding-bottom:0}body:has(#dashboard:not([hidden])) #bottom-nav{top:0;bottom:0;right:auto;width:176px;display:flex;flex-direction:column;align-items:stretch;gap:8px;padding:100px 12px 20px;border-top:0;border-right:1px solid var(--line)}#bottom-nav button{display:flex;align-items:center;justify-content:flex-start;gap:12px;padding:10px 14px;font-size:14px}.category-grid{grid-template-columns:repeat(4,minmax(0,1fr))}.home-actions{grid-template-columns:repeat(4,minmax(0,1fr))}.view-grid{grid-template-columns:repeat(3,minmax(0,1fr))}.library-toolrow{max-width:420px}main{padding:24px 28px}.view-grid .library-item{flex-direction:row}}
@media(max-width:370px){main{padding:12px}.category-tile{padding:8px}.mode-chip{padding:5px 9px}.view-grid{grid-template-columns:1fr}.library-toolrow>button{font-size:12px}}
@media(prefers-reduced-motion:reduce){*,*::before,*::after{scroll-behavior:auto!important;animation-duration:0s!important;transition-duration:0s!important}}


.detail-hero{display:flex;align-items:center;gap:12px;padding:4px 0 10px}.detail-hero .resource-mark{width:48px;height:48px}.detail-hero h2{margin:0;overflow-wrap:anywhere}.detail-hero p{margin:3px 0}.detail-section{border-top:1px solid var(--line);padding-top:12px}.detail-section h3{margin:8px 0 5px}.detail-section p{overflow-wrap:anywhere}.settings-group-heading{color:var(--muted);font-size:13px;margin:20px 0 8px}.settings-list{margin-bottom:12px}.library-subpage>.section-menu{margin:8px 0}.library-subpage>button:not(.back){display:flex;gap:10px;align-items:center;width:100%;text-align:left;margin:8px 0}.library-subpage>button small{margin-left:auto;letter-spacing:0}.library-subpage>button .menu-icon{flex:none}.library-subpage .library-controls p{margin:0}.library-list .repo{overflow:hidden}.library-chips{overflow-wrap:anywhere}.library-row .library-item-body strong{display:block}.library-row .library-item-body strong svg{vertical-align:middle;margin-left:3px}#resource-bulk textarea{min-height:160px}#resource-bulk details{margin:4px 0}#resource-bulk h2{margin:0}.help-heading h2{font-size:22px}.help-list,.help-answer{padding:14px}

`;

export const JS = `
"use strict";
const $ = id => document.getElementById(id);
const iconPaths={"home":"M3 10 12 3l9 7v11h-6v-7H9v7H3z","library":"M4 4h4v16H4z M10 4h4v16h-4z M16 5l4-1 3 15-4 1z","bookmark":"M6 3h12v18l-6-4-6 4z","clock":"M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18 M12 7v5l3 2","settings":"M12 3v3m0 12v3M3 12h3m12 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2 M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12","plus":"M12 5v14M5 12h14","list":"M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01","grid":"M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z","download":"M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4","search":"M10 4a6 6 0 1 0 0 12 6 6 0 0 0 0-12 M15 15l5 5","star":"m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9z","fork":"M6 4v6q0 6 6 6v4M18 4v6q0 6-6 6 M4 3h4v4H4z M16 3h4v4h-4z M10 18h4v4h-4z","mirror":"M8 8h12v12H8z M16 8V4H4v12h4","archive":"M3 4h18v5H3z M5 9v11h14V9m-9 4h4","check":"M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18 M8 12l3 3 5-6","chevron":"m9 6 6 6-6 6"};
Object.assign(iconPaths,{"folder":"M3 5h7l2 2h9v12H3z","phone":"M7 3h10v18H7z M11 18h2","tools":"M4 20 14 10 M14 10a5 5 0 0 0 6-6l-4 4-4-4a5 5 0 0 0 2 6 M4 4l5 5","monitor":"M3 4h18v13H3z M12 17v4m-4 0h8","globe":"M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18 M3 12h18 M12 3q8 9 0 18 M12 3q-8 9 0 18","brain":"M8 5a4 4 0 0 1 4-2v18a4 4 0 0 1-4-3 4 4 0 0 1-3-6 4 4 0 0 1 3-7 M16 5a4 4 0 0 0-4-2m4 2a4 4 0 0 1 3 7 4 4 0 0 1-3 6 4 4 0 0 1-4 3","book":"M3 4q5-1 9 2 4-3 9-2v16q-5-1-9 2-4-3-9-2z M12 6v16","game":"M7 7h10q3 0 4 6l1 4q-1 3-4 1l-3-3H9l-3 3q-3 2-4-1l1-4q1-6 4-6 M7 10v5m-2-2.5h4m7-1h.01m3 2h.01","lock":"M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3","palette":"M12 3a9 9 0 1 0 0 18h2a2 2 0 0 0 0-4h-1a2 2 0 0 1 0-4h4a4 4 0 0 0 4-4q-2-6-9-6 M7 9h.01 M10 6h.01 M15 6h.01","bolt":"M13 2 4 14h7l-1 8 10-12h-8z","puzzle":"M3 8h5V3h5q-2 5 3 5h5v5q-5-2-5 3v5h-5q2-5-3-5H3z","tag":"M3 3h8l10 10-8 8L3 11z M7 7h.01","pin":"M9 3h6l-1 6 4 4v2H6v-2l4-4z M12 15v6","filter":"M4 6h16 M7 12h10 M10 18h4"});
function iconNode(name){const ns="http://www.w3.org/2000/svg",s=document.createElementNS(ns,"svg"),p=document.createElementNS(ns,"path");for(const [k,v] of Object.entries({viewBox:"0 0 24 24",fill:"none",stroke:"currentColor","stroke-width":"1.65","stroke-linecap":"round","stroke-linejoin":"round","aria-hidden":"true"}))s.setAttribute(k,v);p.setAttribute("d",iconPaths[name]||iconPaths.grid);s.append(p);return s;}
let authenticated=false, sessionInfo=null, repos = [], generation = 0, sessionEpoch = 0, authBusy=false;
const mode = r => r.fork ? "fork" : r.full_name.split("/")[1].startsWith("mirror-") ? "mirror" : "other";
function el(tag,text,cls){const x=document.createElement(tag);if(text!==undefined)x.textContent=text;if(cls)x.className=cls;return x;}
let homePage=0,homeTasksExpanded=false;
function render(){
  $("total").textContent=repos.length;
  $("forks").textContent=repos.filter(r=>r.fork).length;
  $("mirrors").textContent=repos.filter(r=>mode(r)==="mirror").length;
  $("archived").textContent=repos.filter(r=>r.archived).length;
  const q=$("search").value.trim().toLowerCase(), filter=$("filter").value;
  const rows=repos.filter(r=>(filter==="all"||(filter==="archived"?r.archived:mode(r)===filter))&&[r.full_name,r.description,r.language,...r.topics].join(" ").toLowerCase().includes(q));
  rows.sort((a,b)=>(b.pushed_at||"").localeCompare(a.pushed_at||""));
  $("count").textContent="显示 "+rows.length+" / "+repos.length+" 个仓库";
  $("list").replaceChildren();
  if(!rows.length)$("list").append(el("p","没有符合条件的仓库","muted"));
  for(const r of paginate(rows,homePage,$("home-pager"),p=>{homePage=p;render();})){
    const card=el("article",undefined,"repo"), link=el("a",r.full_name.split("/")[1]);
    link.href="https://github.com/"+r.full_name;link.target="_blank";link.rel="noopener noreferrer";card.append(link);
    const tags=el("div",undefined,"tags");
    for(const t of [mode(r)==="mirror"?"镜像命名":r.fork?"Fork":"普通仓库",r.private?"Private":"Public",r.archived?"已归档":null,r.language,...r.topics].filter(Boolean))tags.append(el("span",t,"tag"));
    card.append(tags,el("p",r.description||"暂无项目简介","muted"),el("p","更新："+(r.pushed_at?r.pushed_at.slice(0,10):"未知")+" · "+(r.license?.spdx_id||"许可证未识别"),"muted"));
    $("list").append(card);
  }
}
async function load(){
  const g=++generation;$("notice").textContent="正在获取仓库…";$("connect").disabled=true;$("refresh").disabled=true;
  try{
    const options={headers:{},cache:"no-store"};
    const auth=await fetch("/api/session",options);
    if(g!==generation)return;
    if(!auth.ok){if(auth.status===401){resetLogin("登录已过期，请重新输入访问密钥");return;}throw Error(auth.status===503?"服务端尚未配置":"无法验证访问权限");}
    sessionInfo=await auth.json();if(g!==generation)return;authenticated=true;displaySession();
    $("login").hidden=true;$("dashboard").hidden=false;$("logout").hidden=false;$("global-search").hidden=false;$("notice").textContent="";$("home-connection").textContent="已连接";$("home-connection").className="state-label success";
    loadRegistry();loadJobs();renderDashboardLibrary();
    const response=await apiFetch("/api/repositories",options);
    const data=await response.json();if(g!==generation)return;
    if(!response.ok){
      for(const id of ["total","forks","mirrors","archived"])$(id).textContent="—";
      $("list").replaceChildren();
      const messages={invalid_token:"GitHub Token 无效或已过期 (401)",permission_denied:"GitHub 拒绝授权 (403)：检查组织审批及仓库权限",rate_limited:"GitHub API 请求达到限制",organization_unavailable:"GitHub 组织不可访问 (404)",upstream_error:"GitHub 服务返回异常",invalid_response:"GitHub 返回格式异常",invalid_token_format:"GitHub 读取密钥格式不正确（请检查是否粘贴了完整 Token，而非名称或 Bearer 前缀）",request_timeout:"GitHub 请求超时",request_failed:"Worker 请求 GitHub 失败（尚未收到 HTTP 响应）",redirect_rejected:"GitHub 跳转地址未通过安全校验",redirect_limit:"GitHub 跳转次数过多",invalid_json:"GitHub 响应不是有效 JSON",pagination_limit:"仓库数量超过读取上限",network_or_response_error:"GitHub 响应处理异常"};
      throw Error((response.status===503?"GitHub 读取令牌尚未配置":messages[data.code]||"无法读取 GitHub 仓库")+(Number.isInteger(data.upstreamStatus)?" [HTTP "+data.upstreamStatus+"]":"")+"；仍可使用本地资源库");
    }
    repos=data.repositories;render();
  }catch(e){if(g===generation)$("notice").textContent=e.message;}
  finally{if(g===generation){$("connect").disabled=false;$("refresh").disabled=false;}}
}
function displaySession(){
 const info=$("session-info");if(!sessionInfo){info.textContent="尚未登录";return;}
 info.textContent=(sessionInfo.duration_days?sessionInfo.duration_days+" 天登录":"本次浏览器会话（最长12小时）")+" · 到期："+new Date(sessionInfo.expires_at*1000).toLocaleString();
}
function resetLogin(message){
 closeChoice();
 cancelAction();closeGlobalSearch(false);resetBackup();homePage=0;homeTasksExpanded=false;$("home-connection").textContent="未读取";$("home-connection").className="state-label";$("home-activity").replaceChildren();$("home-pager").replaceChildren();
 generation++;sessionEpoch++;authenticated=false;sessionInfo=null;repos=[];$("list").replaceChildren();resetRegistry();resetJobs();showPage("home");$("configuration").replaceChildren();$("dashboard").hidden=true;$("logout").hidden=true;$("global-search").hidden=true;$("login").hidden=false;$("notice").textContent=message;$("connect").disabled=false;$("refresh").disabled=false;$("key").value="";displaySession();
}
$("login-duration").onchange=()=>{$("login-custom").hidden=$("login-duration").value!=="custom";};
async function connect(){
 if(authBusy)return;
 const duration=$("login-duration").value,days=duration==="custom"?Number($("login-days").value):Number(duration);
 if(!Number.isInteger(days)||days<0||days>90||(duration==="custom"&&days<1)){$("notice").textContent="请输入1至90天";return;}
 const value=$("key").value;if(!value){$("notice").textContent="请输入访问密钥";return;}
 $("key").value="";authBusy=true;$("connect").disabled=true;$("notice").textContent="正在登录…";
 try{
  const res=await fetch("/api/session",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({key:value,days}),cache:"no-store"});
  if(!res.ok){const data=await res.json();throw Error(data.error||"登录失败");}
  sessionEpoch++;await load();
 }catch(e){$("notice").textContent=e.message;}
 finally{authBusy=false;$("connect").disabled=false;}
}
async function logout(){
 if(authBusy)return;authBusy=true;$("logout").disabled=true;
 try{
  const res=await fetch("/api/session",{method:"DELETE",cache:"no-store"});
  if(!res.ok)throw Error("退出未确认，请重试");
  resetLogin("已退出 · 登录会话已撤销");
 }catch(e){$("notice").textContent=e.message;}
 finally{authBusy=false;$("logout").disabled=false;}
}
async function apiFetch(path,options){
 const session=sessionEpoch;
 const response=await fetch(path,options);
 if(response.status===401&&authenticated&&session===sessionEpoch)resetLogin("登录已过期，请重新输入访问密钥");
 return response;
}
async function restoreLogin(){
 if(authBusy)return;
 authBusy=true;$("connect").disabled=true;
 try{
  const res=await fetch("/api/session",{cache:"no-store"});
  if(res.ok){if(authenticated){sessionInfo=await res.json();displaySession();}else await load();}
  else if(res.status===401&&authenticated)resetLogin("登录已过期，请重新输入访问密钥");
  else if(res.status!==401)$("notice").textContent="无法检查登录状态，请重新登录";
 }catch{$("notice").textContent="暂时无法连接，请重新登录";}
 finally{authBusy=false;$("connect").disabled=false;}
}
$("connect").onclick=connect;
$("key").onkeydown=e=>{if(e.key==="Enter")connect();};
$("refresh").onclick=load;
$("search").oninput=()=>{homePage=0;render();};$("filter").onchange=()=>{homePage=0;render();};
$("logout").onclick=logout;$("session-change").onclick=logout;
let registryGeneration=0, nextOffset=null, saving=false, editingId=null, registryRows=[];
function clearEdit(){ $("resource-extra").open=false;editingId=null;$("source").disabled=false;$("register").textContent="保存登记";$("cancel-edit").hidden=true;$("resource-status").value="registered";$("resource-status").disabled=true;for(const id of ["source","category","tags","notes"])$(id).value="";$("mode").value="star";}
function editResource(r){if(saving)return;editingId=r.id;openResource("form");$("resource-extra").open=true;$("source").value=r.upstream_url;$("source").disabled=true;$("mode").value=r.mode;$("category").value=r.category;$("tags").value=r.tags;$("notes").value=r.notes;$("resource-status").disabled=false;$("resource-status").value=r.status;$("register").textContent="保存修改";$("cancel-edit").hidden=false;$("source").scrollIntoView({block:"center"});}
$("resource-status").disabled=true;$("cancel-edit").onclick=()=>{if(!saving){clearEdit();openLibrary();}};
function resetRegistry(){
  managementBusy=false;discoverEpoch++;$("bulk-urls").value="";$("bulk-category").value="";clearBulkPreview();$("bulk-limit").value="1000";$("discover-query").value="";$("discover-category").value="";$("discover-list").replaceChildren();$("discover-pager").replaceChildren();
  libraryEpoch++;dashboardLibraryEpoch++;$("home-library-summary").replaceChildren();$("home-recent").replaceChildren();$("library-panel").replaceChildren();registryGeneration++;nextOffset=null;saving=false;registryRows=[];renderMirrors();clearEdit();
  $("registry-list").replaceChildren();$("registry-notice").textContent="";resourceView="menu";mirrorView="menu";resourceDetail=mirrorDetail=null;renderResource();renderMirrors();
  $("registry-more").hidden=true;$("register").disabled=false;
  for(const id of ["source","category","tags","notes"])$(id).value="";
  $("mode").value="star";
}
async function loadRegistry(append=false){
  const g=++registryGeneration, session=sessionEpoch, offset=append?nextOffset:0;
  if(offset===null)return;
  $("registry-more").hidden=true;
  $("registry-notice").textContent="读取登记记录…";
  try{
    const res=await apiFetch("/api/resources?offset="+offset,{headers:{},cache:"no-store"});
    const data=await res.json();if(g!==registryGeneration||session!==sessionEpoch||!authenticated)return;
    if(!res.ok)throw Error(res.status===503?"数据库尚未配置":"无法读取登记记录");
    if(!append)registryRows=[];registryRows.push(...data.resources);
    nextOffset=data.nextOffset;renderResource();renderMirrors();
    $("registry-notice").textContent=registryRows.length?"":"尚未登记资源";renderDashboardLibrary();
  }catch(e){if(g===registryGeneration&&session===sessionEpoch)$("registry-notice").textContent=e.message;}
}
async function saveResource(){
  if(saving||!authenticated)return;
  const session=sessionEpoch;saving=true;$("register").disabled=true;
  try{
    const id=editingId;const data={status:$("resource-status").value,url:$("source").value,mode:$("mode").value,category:$("category").value.trim()||"other",tags:$("tags").value,notes:$("notes").value};
    const res=await apiFetch(id===null?"/api/resources":"/api/resources/"+id,{method:id===null?"POST":"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});
    if(session!==sessionEpoch||!authenticated)return;
    if(!res.ok)throw Error(res.status===409?"这个仓库已登记":res.status===503?"数据库尚未配置":res.status===400?"请检查仓库链接和字段长度":"保存失败");
    clearEdit();openResource("all");
    await loadRegistry();
    if(session===sessionEpoch)$("registry-notice").textContent="保存成功（未触发备份）";
  }catch(e){if(session===sessionEpoch)$("registry-notice").textContent=e.message;}
  finally{if(session===sessionEpoch){saving=false;$("register").disabled=false;}}
}
$("register").onclick=saveResource;$("registry-refresh").onclick=()=>resourceView==="library"?openLibrary():loadRegistry();$("registry-more").onclick=()=>loadRegistry(true);

async function exportRegistry(format){
  if(!authenticated)return;
  const session=sessionEpoch;
  try{
    const response=await apiFetch("/api/resources/export?format="+format,{headers:{},cache:"no-store"});
    if(!response.ok)throw Error("导出失败，请检查数据库及记录数量");
    const blob=await response.blob();if(session!==sessionEpoch||!authenticated)return;
    const url=URL.createObjectURL(blob), a=document.createElement("a");a.href=url;a.download="repovault."+format;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }catch(e){if(session===sessionEpoch)$("registry-notice").textContent=e.message;}
}
for(const format of ["json","csv","md"])$("export-"+format).onclick=()=>exportRegistry(format);
let jobsEpoch=0, jobBusy=false, mirrorJobs=[],archiveJobs=[];
let resourceView="menu",mirrorView="menu",jobView="menu",jobStatus="all",resourceDetail=null,mirrorDetail=null,jobDetail=null,resourcePage=0,mirrorPage=0,jobPage=0;
let archiveEpoch=0,archiveBusy=false,wizardEpoch=0,wizardProject=null,wizardStep="projects",wizardPage=1,wizardRelease=0,wizardLabel="";
function resetJobs(){wizardEpoch++;wizardProject=null;wizardStep="projects";$("archive-screen").replaceChildren();mirrorJobs=[];archiveJobs=[];jobView="menu";jobDetail=null;renderJobMenu();jobsEpoch++;archiveEpoch++;archiveBusy=false;$("archive-list").replaceChildren();$("archive-notice").textContent="";jobBusy=false;$("jobs-list").replaceChildren();$("jobs-notice").textContent="";}
async function jobRequest(path,body){
  const opts={headers:{},cache:"no-store"};
  if(body!==undefined){opts.method="POST";opts.headers["Content-Type"]="application/json";opts.body=JSON.stringify(body);}
  const res=await apiFetch(path,opts),data=await res.json();
  if(!res.ok)throw Error(data.error||"任务请求失败");
  return data;
}
async function loadJobs(){
  const session=sessionEpoch,seq=++jobsEpoch;
  try{
    const data=await jobRequest("/api/jobs");
    if(session!==sessionEpoch||seq!==jobsEpoch||!authenticated)return;
    mirrorJobs=data.jobs;renderJobMenu();loadArchives();
  }catch(e){if(session===sessionEpoch&&seq===jobsEpoch)$("jobs-notice").textContent=e.message;}
}
function taskEvidence(j,archive=false){
 const section=el("section",undefined,"task-evidence"),steps=el("div",undefined,"task-steps");section.append(el("h3","执行与核验"),el("p","以下仅反映已记录证据，不代表全部历史数据完整。","muted"));
 const step=(label,description,state)=>{const row=el("div",undefined,"task-step");row.append(el("span",state==="yes"?"✓":state==="no"?"!":"·","task-step-dot "+state),el("div"));row.lastChild.append(el("strong",label),el("p",description,"muted"));steps.append(row);};
 step("任务提交",j.run_id?"已关联 GitHub Actions":"尚未关联运行编号",j.run_id?"yes":"unknown");
 step("执行结果",j.state==="completed"?(j.conclusion||"未报告"):"尚待核对",j.state==="completed"?(j.conclusion==="success"?"yes":"no"):"unknown");
 if(archive)step("归档清单",j.archive_url?"已记录清单链接，需进一步校验":"尚未确认清单",j.archive_url?"yes":"unknown");else step(j.publish?"正式推送":"克隆验证",j.conclusion==="success"&&j.state==="completed"?"任务记录报告成功，实际覆盖以核验为准":"尚未确认成功",j.conclusion==="success"&&j.state==="completed"?"yes":"unknown");
 step("独立恢复","此处没有独立恢复结果，不将任务成功视作恢复验收。","unknown");section.append(steps);return section;
}
function renderMirrorJob(j,card){
      card.append(el("strong",j.source),el("p","目标："+j.target,"muted"),el("p",(j.publish?"正式推送":"仅验证")+" · "+({dispatching:"提交中",submitted:"已受理",unknown:"待核实",rejected:"请求被拒绝",completed:"已结束"}[j.state]||j.state)+(j.conclusion?" / "+j.conclusion:""),"muted"),el("p","任务 ID："+j.id,"muted"),taskEvidence(j));
      if(!j.run_id){const a=el("a","查看 GitHub 工作流记录");a.href="https://github.com/OpenSource-Vault/vault-sync/actions/workflows/manual-mirror.yml";a.target="_blank";a.rel="noopener noreferrer";card.append(a);}if(j.run_id){const a=el("a","查看 GitHub Actions");a.href="https://github.com/OpenSource-Vault/vault-sync/actions/runs/"+j.run_id;a.target="_blank";a.rel="noopener noreferrer";card.append(a);}
      if(["submitted","unknown","dispatching"].includes(j.state)){const b=el("button","核对运行状态");b.onclick=()=>refreshMirror(j.id);card.append(b);}
      if(!j.publish&&j.state==="completed"&&j.conclusion==="success"){const prepare=el("button","检查 / 准备目标");prepare.onclick=()=>prepareMirrorTarget(j);card.append(prepare);const b=el("button","正式推送");b.onclick=()=>submitMirror(j.resource_id,true,j.target);card.append(b);}
      if(j.publish&&j.state==="completed"&&j.conclusion==="success" ){const sync=el("button","立即同步代码");sync.onclick=()=>submitMirror(j.resource_id,true,j.target);card.append(sync);const recovery=el("a","独立恢复验证（GitHub Actions）");recovery.href="https://github.com/OpenSource-Vault/vault-sync/actions/workflows/recovery-check.yml";recovery.target="_blank";recovery.rel="noopener noreferrer";card.append(recovery);const a=el("button","备份 Release 附件");a.onclick=()=>openReleasePicker(j,card);card.append(a);const link=el("a","历史发行归档");link.href="https://github.com/OpenSource-Vault/"+j.target+"/releases";link.target="_blank";link.rel="noopener noreferrer";card.append(link);}
}
async function loadArchives(){
 const session=sessionEpoch,seq=++archiveEpoch;
 try{
  const data=await jobRequest("/api/archives");
  if(session!==sessionEpoch||seq!==archiveEpoch||!authenticated)return;
  archiveJobs=data.jobs;renderJobMenu();
  const pending=archiveJobs.find(j=>j.run_id&&["submitted","unknown","dispatching"].includes(j.state));
  if(pending&&!archiveBusy){try{const updated=await jobRequest("/api/archives/"+pending.id+"/refresh",{});if(session!==sessionEpoch||seq!==archiveEpoch||!authenticated)return;archiveJobs=archiveJobs.map(j=>j.id===updated.id?{...j,...updated}:j);if(jobView==="archive"||jobView==="menu")renderJobMenu();}catch(e){if(session===sessionEpoch&&seq===archiveEpoch)$("archive-notice").textContent="自动核对未完成："+e.message;}}
 }catch(e){if(session===sessionEpoch&&seq===archiveEpoch)$("archive-notice").textContent=e.message;}
}
function renderArchiveJob(j,card){
   card.append(el("strong",j.source),el("p",(j.publish?"持久归档":"仅下载验证")+" · "+j.state+(j.conclusion?" / "+j.conclusion:""),"muted"),el("p",j.archive_url?("归档清单已发布 · 核对所选范围与附件结果"):j.state==="completed"?(j.conclusion==="success"?"尚未确认持久归档（可能没有 Release 或查询失败）":"归档执行失败 · 查看 GitHub Actions 日志") :"需核对运行结果","muted"),taskEvidence(j,true));
   const log=el("a","查看 GitHub Actions");log.href=j.run_id?"https://github.com/OpenSource-Vault/vault-sync/actions/runs/"+j.run_id:"https://github.com/OpenSource-Vault/vault-sync/actions/workflows/release-archive.yml";log.target="_blank";log.rel="noopener noreferrer";card.append(log);
   if(j.archive_url&&j.conclusion!=="success"){card.append(el("p","批次已保存索引；可继续选择范围。新批次会核验既有附件，相同内容尽量复用；无上游哈希时仍需下载验证。","muted"));const retry=el("button","继续备份（核验已有附件）");retry.onclick=()=>startArchive(j);card.append(retry);}
   if(j.archive_url){const a=el("a","打开归档清单（下载 manifest.json）");a.href=j.archive_url;a.target="_blank";a.rel="noopener noreferrer";card.append(a);}
   if(["submitted","unknown","dispatching"].includes(j.state)||(j.publish&&j.state==="completed"&&!j.archive_url)){const b=el("button","核对归档");b.onclick=()=>refreshRelease(j.id);card.append(b);}
   card.append(el("p",j.release_id?"发行 ID "+j.release_id+(j.asset_id?" · 附件 ID "+j.asset_id:" · 整个发行版"):"全部/选定发行版本批次（旧任务可能为全量模式）","muted"));
}
async function submitRelease(j,releaseId,assetId,label,batchIds=[]){
 if(!authenticated||archiveBusy)return;
 const session=sessionEpoch;
 if(!await askAction("备份发行附件","确认有权备份 "+label+"？"+(releaseId?"单次最多512 MiB。":"按版本独立处理，全部模式最多100版、选择模式最多20版、总尝试下载4 GiB；失败版本不会影响已完成版本；相同附件通过清单核验后复用。")+"消耗 Actions 额度。目标："+j.target)||session!==sessionEpoch||!authenticated||archiveBusy)return;
 const confirmation=j.target;
 wizardEpoch++;wizardProject=null;
 showPage("jobs");openJobs("archive");
 archiveBusy=true;
 try{const result=await jobRequest("/api/archives",{resourceId:j.resource_id,publish:true,confirm:confirmation,releaseId,assetId,batchIds});if(session!==sessionEpoch)return;openJobs("archive");await loadArchives();if(session===sessionEpoch)$("archive-notice").textContent="归档任务："+result.state+"；核对后才确认发布。";}
 catch(e){if(session===sessionEpoch)$("archive-notice").textContent=e.message;}
 finally{if(session===sessionEpoch)archiveBusy=false;}
}
async function refreshRelease(id){
 if(!authenticated||archiveBusy)return;
 const session=sessionEpoch;archiveBusy=true;
 try{await jobRequest("/api/archives/"+id+"/refresh",{});if(session===sessionEpoch)await loadArchives();}
 catch(e){if(session===sessionEpoch)$("archive-notice").textContent=e.message;}
 finally{if(session===sessionEpoch)archiveBusy=false;}
}
$("archive-refresh").onclick=loadArchives;
async function prepareMirrorTarget(job){
  if(!authenticated||jobBusy)return;
  const session=sessionEpoch;jobBusy=true;
  try{
    const path="/api/targets/"+job.resource_id;
    let t=await jobRequest(path);if(session!==sessionEpoch||!authenticated)return;
    if(t.state==="not_configured"){ $("jobs-notice").textContent="自动建仓未配置管理令牌。可手动创建私有空仓库，描述："+t.description+"，关闭 Actions。";return; }
    if(t.state==="ready"){ $("jobs-notice").textContent="目标身份正确，Actions 已关闭；仍须配置推送令牌。";return; }
    if(t.state==="identity_conflict"){ $("jobs-notice").textContent="目标身份冲突，禁止修改或推送。";return; }
    if(!await askAction("准备私有镜像","确认有权备份，并创建私有仓库且关闭 Actions？目标："+t.target)||session!==sessionEpoch||!authenticated)return;
    const confirmName=t.target;
    t=await jobRequest(path,{confirm:confirmName});
    if(session===sessionEpoch)$("jobs-notice").textContent=t.state==="ready"?"目标准备完成，Actions 已关闭；仍须配置推送令牌。":"目标未就绪，请检查。";
  }catch(e){if(session===sessionEpoch)$("jobs-notice").textContent=e.message;}
  finally{if(session===sessionEpoch)jobBusy=false;}
}
async function submitMirror(id,publish,target){
  if(!authenticated||jobBusy)return;
  const session=sessionEpoch;let confirmation="";
  if(publish){if(!await askAction("正式推送","确认有权备份并推送至私有目标："+target+"？不会强制覆盖或删除引用。")||session!==sessionEpoch||!authenticated||jobBusy)return;confirmation=target;}
  else if(!await askAction("验证镜像","启动一次 GitHub Actions 验证？可能消耗组织额度，不会推送代码。")||session!==sessionEpoch||!authenticated||jobBusy)return;
  jobBusy=true;
  try{const j=await jobRequest("/api/jobs",{resourceId:id,publish,confirm:confirmation});if(session!==sessionEpoch)return;showPage("jobs");openJobs(publish?"publish":"validate");await loadJobs();if(session===sessionEpoch)$("jobs-notice").textContent="任务状态："+j.state+"；请核对实际运行结果。";}
  catch(e){if(session===sessionEpoch)$("jobs-notice").textContent=e.message;}
  finally{if(session===sessionEpoch)jobBusy=false;}
}
async function refreshMirror(id){
  if(!authenticated||jobBusy)return;
  const session=sessionEpoch;jobBusy=true;
  try{await jobRequest("/api/jobs/"+id+"/refresh",{});if(session===sessionEpoch)await loadJobs();}
  catch(e){if(session===sessionEpoch)$("jobs-notice").textContent=e.message;}
  finally{if(session===sessionEpoch)jobBusy=false;}
}
$("jobs-refresh").onclick=loadJobs;

const pages=["home","resources","manage","mirrors","jobs","settings"];
let currentPage="home";
function showPage(page){
 closeChoice();
  if(!pages.includes(page))return;
  if(globalSearchOpen)closeGlobalSearch(false);
  if(page!=="resources")clearIndexPreview();
  currentPage=page;
  for(const name of pages)$("page-"+name).hidden=name!==page;
  for(const b of $("bottom-nav").querySelectorAll("button[data-page]")){
    if(b.dataset.page===(["mirrors","jobs"].includes(page)?"manage":page))b.setAttribute("aria-current","page");else b.removeAttribute("aria-current");
  }
  document.querySelector(".intro").hidden=page!=="home";
  if(page==="resources"){if(authenticated&&(resourceView==="menu"||resourceView==="library")){openLibrary();}else renderResource();}
  if(page==="mirrors")renderMirrors();
  if(page==="jobs")renderJobMenu();
  if(page==="settings"&&authenticated)openSettings("main");
  syncChoices();window.scrollTo(0,0);
}
const resourceModes=[["star","星标收藏","star","链接与备注"],["fork","Fork","fork","派生项目登记"],["mirror","独立镜像","mirror","Git 历史与同步"],["snapshot","历史快照","archive","归档计划"]];
const modeLabel=v=>resourceModes.find(x=>x[0]===v)?.[1]||v;
function menuTile(label,icon,detail,action){const b=el("button");const mark=el("span",undefined,"menu-icon");mark.append(iconNode(icon));b.append(mark,el("strong",label),el("small",detail));b.onclick=action;return b;}
function paginate(rows,page,pager,setPage){
 const n=Math.max(1,Math.ceil(rows.length/12)),p=Math.min(page,n-1);pager.replaceChildren();
 if(n>1){const prev=el("button","上一页"),next=el("button","下一页");prev.disabled=p===0;next.disabled=p>=n-1;prev.onclick=()=>setPage(p-1);next.onclick=()=>setPage(p+1);pager.append(prev,el("span",(p+1)+" / "+n,"muted"),next);}
 return rows.slice(p*12,p*12+12);
}
function compactRow(title,subtitle,open){const card=el("button",undefined,"repo compact clickable-card"),main=el("span",undefined,"item-main");card.type="button";main.append(el("strong",title),el("span",subtitle,"muted row-subtitle"));card.append(main,iconNode("chevron"));card.onclick=open;return card;}
function resourceMatches(r,q){return [r.upstream_url,r.category,r.tags,r.notes,modeLabel(r.mode)].join(" ").toLowerCase().includes(q.toLowerCase());}
function openResource(view){clearIndexPreview();resourceView=view;resourceDetail=null;resourcePage=0;renderResource();syncChoices();window.scrollTo(0,0);}
function renderResource(){
 const menu=$("resource-menu"),body=$("resource-body"),list=$("registry-list");menu.hidden=resourceView!=="menu";body.hidden=resourceView==="menu";menu.replaceChildren();
 $("resource-back").hidden=resourceView==="library";$("resource-back").textContent=resourceDetail!==null?"‹ 返回资源列表":"‹ 返回资源库";
 $("resource-title").textContent=resourceView==="form"?(editingId?"编辑资源":"添加资源"):resourceView==="all"?"全部登记":resourceView==="library"?"资源库":resourceView==="bulk"?"批量添加":resourceView==="index"?"独立索引备份":resourceView==="index-history"?"历史快照与恢复":resourceView==="inventory"?"备份清单":resourceView==="sync-status"?"同步与更新提醒":resourceView==="coverage"?"项目备份完整性":"资源库";
 if(resourceView!=="library"){$("library-panel").hidden=true;$("library-panel").replaceChildren();}
 if(resourceView==="menu"){
  menu.append(menuTile("添加资源","plus","仅填写链接和管理方式",()=>{clearEdit();openResource("form");}),menuTile("全部登记","list",registryRows.length+" 条已加载",()=>openResource("all")),menuTile("智能资源管理","grid","分类、标签、置顶与批量编辑",openLibrary),menuTile("导出资料","download","JSON / CSV / Markdown",()=>openResource("export")),menuTile("批量添加","plus","AI 分类、标签 · 自定义数量",()=>openResource("bulk")),menuTile("独立索引备份","archive","业务快照 · OpenSource Index",()=>openResource("index")));
  return;
 }
 $("library-panel").hidden=resourceView!=="library";
 $("resource-form").hidden=resourceView!=="form";
 $("resource-bulk").hidden=resourceView!=="bulk";$("index-panel").hidden=resourceView!=="index";$("index-history-panel").hidden=resourceView!=="index-history";$("inventory-panel").hidden=resourceView!=="inventory";$("sync-status-panel").hidden=resourceView!=="sync-status";$("coverage-panel").hidden=resourceView!=="coverage";
 $("resource-results").hidden=!["all","export"].includes(resourceView);
 $("resource-search").hidden=resourceView!=="all"||resourceDetail!==null;
 $("resource-exports").hidden=resourceView!=="export";
 $("registry-more").hidden=resourceView!=="all"||resourceDetail!==null||nextOffset===null;
 list.replaceChildren();$("resource-pager").replaceChildren();
 if(resourceView!=="all")return;
 const selected=registryRows.find(r=>r.id===resourceDetail);
 if(selected){const card=resourceCard(selected,false);list.append(card);return;}
 const rows=registryRows.filter(r=>resourceMatches(r,$("resource-search").value));
 for(const r of paginate(rows,resourcePage,$("resource-pager"),p=>{resourcePage=p;renderResource();}))list.append(compactRow(r.upstream_url.replace("https://github.com/",""),modeLabel(r.mode)+" · "+r.category+" · "+(r.status==="paused"?"已暂停":"已登记"),()=>{resourceDetail=r.id;renderResource();window.scrollTo(0,0);}));
 if(!rows.length)list.append(el("p","没有匹配的已加载资源","muted"));
}

let dashboardLibraryEpoch=0;
async function renderDashboardLibrary(){
 if(!authenticated)return;
 const seq=++dashboardLibraryEpoch,session=sessionEpoch,summary=$("home-library-summary"),recent=$("home-recent");
 const valid=()=>authenticated&&seq===dashboardLibraryEpoch&&session===sessionEpoch;
 try{
  const [data,rows]=await Promise.all([jobRequest("/api/library"),jobRequest("/api/library/search?sort=newest")]);if(!valid())return;
  const grid=el("div",undefined,"dashboard-metrics");
  for(const [title,value,ic] of [["已登记资源",data.total,"library"],["分类",data.categories.length,"folder"],["标签",data.tags.length,"tag"]]){
   const tile=el("button",undefined,"dashboard-metric");tile.append(iconNode(ic),el("span",title,"muted"),el("strong",String(value)));tile.onclick=()=>{resourceView="menu";showPage("resources");};grid.append(tile);
  }
  summary.replaceChildren(grid);
  const head=el("div",undefined,"section-head"),all=el("button","查看资源库","text-action");all.onclick=()=>{resourceView="menu";showPage("resources");};head.append(el("h3","资源速览"),all);recent.replaceChildren(head);
  for(const row of rows.resources.slice(0,3))recent.append(compactRow(row.upstream_url.replace("https://github.com/",""),modeLabel(row.mode)+" · "+row.category,()=>{resourceView="menu";showPage("resources");openLibrary({detail:row});}));
  if(!rows.resources.length)recent.append(el("p","还没有登记资源，可先添加或批量导入。","muted"));
 }catch(e){if(valid()){summary.replaceChildren(el("p","资源统计暂不可用","muted"));recent.replaceChildren(el("p","资源读取失败，请刷新重试。","muted"));}}
}

let libraryEpoch=0;
async function openLibrary(options={}){
 openResource("library");const root=$("library-panel"),seq=++libraryEpoch,session=sessionEpoch;
 root.replaceChildren(el("p","正在读取资源库…","muted"));
 const active=()=>authenticated&&session===sessionEpoch&&seq===libraryEpoch&&resourceView==="library"&&currentPage==="resources";
 try{
  const data=await jobRequest("/api/library");if(!active())return;
  const browse=el("div",undefined,"library-browse"),sub=el("div",undefined,"library-subpage");sub.hidden=true;root.replaceChildren(browse,sub);
  const toolbar=el("div",undefined,"library-top"),catalog=el("div",undefined,"library-overview"),filters=el("div",undefined,"panel library-controls"),list=el("div",undefined,"library-list"),pager=el("div",undefined,"pager"),notice=el("p","","muted"),preview=el("div",undefined,"panel library-preview"),selection=new Set();preview.hidden=true;
  const input=(label,placeholder="")=>{const box=el("label",label),v=el("input");v.placeholder=placeholder;v.setAttribute("aria-label",label);box.append(v);return [box,v];};
  const select=(label,options)=>{const box=el("label",label),v=el("select");v.setAttribute("aria-label",label);for(const [value,title] of options){const o=el("option",title);o.value=value;v.append(o);}box.append(v);return [box,v];};
  const btn=(title,fn,cls="")=>{const b=el("button",title,cls);b.type="button";b.onclick=fn;return b;};
  const iconBtn=(title,ic,fn)=>{const b=btn("",fn,"icon-action");b.append(iconNode(ic));b.setAttribute("aria-label",title);b.title=title;return b;};
  const heading=(title,action)=>{const h=el("div",undefined,"section-head");h.append(el("h3",title));if(action)h.append(action);return h;};
  let busy=false,request=0,offset=0,multi=false,layout="list",subScroll=0;
  try{const v=localStorage.getItem("repovault-library-layout");if(["list","compact","grid"].includes(v))layout=v;}catch{}
  const subNotice=el("p","","muted");subNotice.setAttribute("role","status");
  const feedback=message=>{notice.textContent=message;subNotice.textContent=message;};
  const run=async(fn)=>{if(busy||!active())return;busy=true;try{await fn();}catch(e){if(active())feedback(e.message);}finally{busy=false;}};
  const showSub=(title,...children)=>{subScroll=window.scrollY;preview.hidden=true;browse.hidden=true;sub.hidden=false;subNotice.textContent="";sub.replaceChildren(btn("‹ 返回资源库",()=>closeSub(),"back"),el("h2",title,"sub-title"),subNotice,...children);window.scrollTo(0,0);};
  const closeSub=()=>{sub.hidden=true;sub.replaceChildren();browse.hidden=false;preview.hidden=true;window.scrollTo(0,subScroll);};
  const savePref=(kind,name,value,remove=false)=>run(async()=>{
   if(!await askAction(remove?"移除样式":"保存设置","仅修改资源库设置，不执行远程任务。")||!active())return;
   await jobRequest("/api/library",{action:"preference",preference:{kind,name,value},remove,confirm:true});if(active())await openLibrary({filters:Object.fromEntries(params()),message:"设置已保存"});
  });
  const iconMap={"📁":"folder","📱":"phone","🛠️":"tools","💻":"monitor","🌐":"globe","🤖":"brain","📚":"book","🎮":"game","🔒":"lock","🎨":"palette","⚡":"bolt","🧩":"puzzle","🗂️":"library","⭐":"star","📦":"archive"};
  const colorNames={gray:"灰",teal:"青",blue:"蓝",purple:"紫",pink:"粉",amber:"橙",green:"绿"};
  const categoryName=x=>x.name;
  function editCategory(entry){
   const form=el("div",undefined,"panel library-controls"),[nameLabel,name]=input("分类名称","例如 开发 / iOS");name.value=entry?.name||"";name.readOnly=Boolean(entry);
   let value=entry?.icon||"📁";const grid=el("div",undefined,"icon-picker");
   for(const v of data.icons){const b=iconBtn("选择图标 "+v,iconMap[v]||"folder",()=>{value=v;for(const item of grid.children)item.setAttribute("aria-pressed",String(item===b));});b.setAttribute("aria-pressed",String(v===value));grid.append(b);}
   form.append(nameLabel,el("p","二级分类使用 父级 / 子级","muted"),el("strong","选择图标"),grid,btn("保存分类",()=>savePref("category",name.value,value),"primary"));
   if(entry)form.append(btn("重命名 / 合并分类",()=>moveOrMerge("category",entry)),btn("删除分类并迁移资源",()=>deleteTaxonomy("category",entry),"danger-action"),btn("移除图标配置（保留项目）",()=>savePref("category",entry.name,entry.icon,true)));
   showSub(entry?"编辑分类":"新建分类",form);
  }
  function editTag(entry){
   const form=el("div",undefined,"panel library-controls"),[nameLabel,name]=input("标签名称","例如 Swift");name.value=entry?.name||"";name.readOnly=Boolean(entry);
   let value=entry?.color||"gray";const grid=el("div",undefined,"color-picker");
   for(const v of data.colors){const b=btn("",()=>{value=v;for(const item of grid.children)item.setAttribute("aria-pressed",String(item===b));},"color-option lib-"+v);b.setAttribute("aria-label",colorNames[v]||v);b.setAttribute("aria-pressed",String(v===value));grid.append(b);}
   form.append(nameLabel,el("strong","标签颜色"),grid,btn("保存标签",()=>savePref("tag",name.value,value),"primary"));
   if(entry)form.append(btn("重命名 / 合并标签",()=>moveOrMerge("tag",entry)),btn("删除标签关联",()=>deleteTaxonomy("tag",entry),"danger-action"),btn("移除颜色配置（保留标签）",()=>savePref("tag",entry.name,entry.color,true)));
   showSub(entry?"编辑标签":"新建标签",form);
  }
  function moveOrMerge(kind,entry){
   const form=el("div",undefined,"panel library-controls"),[fromLabel,from]=input(kind==="tag"?"来源标签":"来源分类"),[toLabel,to]=input(kind==="tag"?"目标标签":"目标分类");
   from.value=entry?.name||"";form.append(fromLabel,toLabel,el("p",kind==="tag"?"按完整标签名匹配并保留其他标签；目标已有颜色时保留目标颜色。":"重命名包含下属分类，保留子级结构；目标已有图标时保留目标图标。","muted"),btn("预览变更",()=>plan({action:kind==="tag"?"renameTag":"renameCategory",from:from.value,to:to.value}),"primary"));
   showSub(kind==="tag"?"重命名 / 合并标签":"重命名 / 合并分类",form);
  }
  function deleteTaxonomy(kind,entry){
   const form=el("div",undefined,"panel library-controls");
   if(kind==="category"){
    const [targetLabel,target]=input("资源迁移到","例如 other");target.value="other";
    form.append(el("p","将此分类及其子分类中的资源全部迁移至目标分类，并移除原分类样式。不会删除任何项目或备份。","muted"),targetLabel,btn("预览删除与迁移",()=>plan({action:"deleteCategory",from:entry.name,to:target.value}),"primary"));
   }else form.append(el("p","仅移除所有项目中的这个标签及其颜色，不删除项目，也不影响其他标签。","muted"),btn("预览移除标签",()=>plan({action:"deleteTag",from:entry.name}),"primary"));
   showSub(kind==="category"?"删除分类":"删除标签",form);
  }
  function manage(kind){
   const section=el("div",undefined,"panel taxonomy-list"),items=kind==="category"?data.categories:data.tags;
   section.append(btn(kind==="category"?"＋ 新建分类":"＋ 新建标签",()=>kind==="category"?editCategory():editTag(),"primary"));
   for(const x of items){const row=el("div",undefined,"taxonomy-row"),name=el("div",undefined,"taxonomy-name");
    if(kind==="category")name.append(iconNode(iconMap[x.icon]||"folder"));else name.append(el("span","","color-dot lib-"+x.color));
    name.append(el("strong",x.name),el("small",x.count+" 个项目","muted"));
    row.append(name,btn("编辑",()=>kind==="category"?editCategory(x):editTag(x)),btn(kind==="category"?"改名":"合并",()=>moveOrMerge(kind,x)));section.append(row);
   }
   if(!items.length)section.append(el("p","暂无记录，点击新建开始整理。","muted"));
   showSub(kind==="category"?"管理分类":"管理标签",section);
  }
  const [qLabel,q]=input("搜索资源","项目、分类、标签、备注"),[cLabel,c]=select("分类",[["","全部分类"],...data.categories.map(x=>[x.name,x.name])]),[tLabel,t]=select("标签",[["","全部标签"],...data.tags.map(x=>[x.name,x.name])]),[mLabel,m]=select("保存方式",[["","全部"],...resourceModes.map(x=>[x[0],x[1]])]),[sLabel,st]=select("登记状态",[["","全部"],["registered","已登记"],["paused","已暂停"]]),[lLabel,lang]=input("语言","例如 Swift"),[pLabel,pin]=select("置顶",[["","全部"],["yes","仅置顶"],["no","未置顶"]]),[bLabel,bak]=select("历史正式镜像任务",[["","全部"],["yes","有成功记录"],["no","无成功记录"]]),[oLabel,sort]=select("排序",[["newest","最新登记"],["oldest","最早登记"],["name","名称"],["stars","GitHub Star"],["checked","资料最近核对"]]);
  for(const [key,v] of Object.entries({q,category:c,tag:t,mode:m,status:st,language:lang,pinned:pin,backup:bak,sort})){const saved=options.filters?.[key];if(typeof saved==="string")v.value=saved;}
  const params=()=>new URLSearchParams({q:q.value,category:c.value,tag:t.value,mode:m.value,status:st.value,language:lang.value,pinned:pin.value,backup:bak.value,sort:sort.value,offset:String(offset)});
  const filterState=el("div",undefined,"active-filters"),modeBar=el("div",undefined,"library-modebar"),selectionBar=el("div",undefined,"selection-bar"),status=el("span","已选择 0 个项目","muted");
  selectionBar.hidden=true;
  const updateSelection=()=>{status.textContent="已选择 "+selection.size+" 个项目";};
  const clearSelection=()=>{selection.clear();updateSelection();};
  const reset=()=>{for(const v of [q,c,t,m,st,lang,pin,bak])v.value="";sort.value="newest";load(true);};
  const updateFilters=()=>{
   filterState.replaceChildren();for(const [v,label] of [[q,"关键词"],[c,"分类"],[t,"标签"],[m,"方式"],[st,"状态"],[lang,"语言"],[pin,"置顶"],[bak,"镜像"]])if(v.value){const text=v.tagName==="SELECT"?v.options[v.selectedIndex]?.textContent:v.value;filterState.append(btn(label+"："+text+" ×",()=>{v.value="";load(true);},"library-chip"));}
   if(filterState.children.length)filterState.append(btn("清除全部",reset,"text-action"));
   for(const b of modeBar.children)b.setAttribute("aria-pressed",String(b.dataset.mode==="pinned"?pin.value==="yes":pin.value!=="yes"&&m.value===b.dataset.mode));
  };
  const detailView=row=>{showSub("资源详情",resourceCard(row,false));};
  async function load(resetPage=false){
   if(resetPage){offset=0;clearSelection();preview.hidden=true;}
   updateFilters();const req=++request;list.replaceChildren();pager.replaceChildren();notice.textContent="正在读取…";list.className="library-list view-"+layout;
   try{const r=await jobRequest("/api/library/search?"+params().toString());if(!active()||req!==request)return;
    notice.textContent=r.resources.length?"本页 "+r.resources.length+" 条 · 置顶优先":"没有匹配项目";
    for(const row of r.resources){
     const card=el("article",undefined,"repo library-row"+(multi?" selecting":"")),check=el("input");check.type="checkbox";check.hidden=!multi;check.checked=selection.has(row.id);check.setAttribute("aria-label","选择 "+row.upstream_url);
     check.onchange=()=>{if(check.checked&&selection.size>=100){check.checked=false;feedback("最多选择100个项目");return;}if(check.checked)selection.add(row.id);else selection.delete(row.id);updateSelection();preview.hidden=true;};
     const main=btn("",()=>multi?check.click():detailView(row),"library-item"),mark=el("span",undefined,"resource-mark"),body=el("span",undefined,"library-item-body"),title=el("strong",row.upstream_url.replace("https://github.com/","")),catInfo=data.categories.find(x=>x.name===row.category);
     mark.append(iconNode(iconMap[catInfo?.icon]||"folder"));if(row.pinned)title.append(iconNode("pin"));
     body.append(title,el("small",row.category+" · "+modeLabel(row.mode)+(row.language?" · "+row.language:""),"muted"));
     if(row.backed_up)body.append(el("small","有历史镜像成功记录","muted"));
     const chips=el("span",undefined,"library-chips");for(const v of String(row.tags||"").split(",").map(x=>x.trim()).filter(Boolean)){const style=data.tags.find(x=>x.name===v)?.color||"gray";chips.append(el("span",v,"library-chip lib-"+style));}body.append(chips);
     main.append(mark,body);const action=iconBtn(row.pinned?"取消置顶":"置顶","pin",()=>savePref("pin",row.upstream_url,"1",Boolean(row.pinned)));action.hidden=multi;action.setAttribute("aria-pressed",String(Boolean(row.pinned)));
     card.append(check,main,action);list.append(card);
    }
    if(!r.resources.length){const empty=el("div",undefined,"empty-library");empty.append(iconNode("folder"),el("strong","没有匹配的资源"),btn("重置筛选",reset,"text-action"));list.append(empty);}
    if(offset>0)pager.append(btn("上一页",()=>{offset=Math.max(0,offset-12);load();}));
    if(r.nextOffset!==null)pager.append(btn("下一页",()=>{offset=r.nextOffset;load();}));
   }catch(e){if(active()&&req===request){feedback(e.message);list.append(btn("重试",()=>load()));}}
  }
  const filterDetails=el("details",undefined,"library-filter");filterDetails.append(el("summary","高级筛选与排序"),filters);filters.append(cLabel,tLabel,mLabel,sLabel,lLabel,pLabel,bLabel,oLabel,btn("应用筛选",()=>{filterDetails.open=false;load(true);},"primary"),btn("重置筛选",()=>{filterDetails.open=false;reset();}));
  const searchForm=el("form",undefined,"library-search");q.type="search";searchForm.append(q,iconBtn("搜索","search",()=>load(true)),iconBtn("筛选","filter",()=>{filterDetails.open=!filterDetails.open;}));searchForm.onsubmit=e=>{e.preventDefault();load(true);};
  for(const [value,title] of [["","全部"],["star","收藏"],["fork","Fork"],["mirror","镜像"],["snapshot","快照"],["pinned","置顶"]]){const b=btn(title,()=>{m.value=value==="pinned"?"":value;pin.value=value==="pinned"?"yes":"";load(true);},"mode-chip");b.dataset.mode=value;modeBar.append(b);}
  const tools=el("div",undefined,"library-toolrow");tools.append(btn("＋ 添加",()=>{clearEdit();openResource("form");},"primary"),btn("批量导入",()=>openResource("bulk")),btn("更多",()=>{showSub("资源工具",menuTile("导出资料","download","JSON / CSV / Markdown",()=>openResource("export")),menuTile("独立索引备份","archive","OpenSource Index",()=>openResource("index")),menuTile("分类管理","folder","图标及移动",()=>manage("category")),menuTile("标签管理","tag","颜色及合并",()=>manage("tag")));}));
  toolbar.append(searchForm,modeBar,tools,filterDetails,filterState);
  const catGrid=el("div",undefined,"category-grid"),tagGrid=el("div",undefined,"library-chips");
  const categories=[...data.categories].sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name));
  for(const x of categories.slice(0,4)){const b=btn("",()=>{c.value=x.name;load(true);},"category-tile");b.append(iconNode(iconMap[x.icon]||"folder"),el("strong",categoryName(x)),el("small",x.count+" 个项目","muted"));if(x.name.includes(" / "))b.title=x.name;catGrid.append(b);}
  if(!categories.length)catGrid.append(btn("＋ 新建分类",()=>editCategory()));
  for(const x of [...data.tags].sort((a,b)=>b.count-a.count).slice(0,8))tagGrid.append(btn(x.name,()=>{t.value=x.name;load(true);},"library-chip lib-"+x.color));
  if(!data.tags.length)tagGrid.append(el("span","暂无标签","muted"));
  catalog.append(heading("我的分类",btn("管理分类",()=>manage("category"),"text-action")),catGrid,heading("常用标签",btn("管理标签",()=>manage("tag"),"text-action")),tagGrid);
  const listActions=el("div",undefined,"list-actions"),toggle=btn("选择",()=>{multi=!multi;toggle.textContent=multi?"取消选择":"选择";selectionBar.hidden=!multi;clearSelection();load();},"text-action"),view=iconBtn("切换列表显示","grid",()=>{layout=layout==="list"?"compact":layout==="compact"?"grid":"list";try{localStorage.setItem("repovault-library-layout",layout);}catch{}load();});
  listActions.append(toggle,view);const listHead=heading("全部资源",listActions);
  const [destLabel,dest]=input("移动到分类（留空保留）","父级 / 子级"),[opLabel,op]=select("标签操作",[["keep","保留"],["add","添加"],["remove","移除"],["replace","替换（空值清除）"]]),[tagsLabel,tagValues]=input("标签（逗号分隔）");
  async function plan(body){
   await run(async()=>{const p=await jobRequest("/api/library",{...body,preview:true});if(!active())return;
    const box=el("div",undefined,"panel library-preview");box.append(el("h3","变更预览 · "+p.count+" 个资源字段记录"),el("p","配置变更："+(p.preferenceCount||0)+" 项","muted"));
    for(const item of p.items)box.append(el("p",item.url.replace("https://github.com/","")+"：分类 "+item.oldCategory+" → "+item.category+"；标签 "+(item.oldTags||"无")+" → "+(item.tags||"无")));
    for(const pref of p.preferences||[])box.append(el("p",pref.operation+" · "+pref.name+" · "+({category:"分类样式",tag:"标签样式",pin:"置顶状态"}[pref.kind]||pref.kind),"muted"));
    if(p.truncated)box.append(el("p","每类最多显示30项；确认将处理全部预览数量。","muted"));
    const apply=btn("确认应用全部变更",()=>run(async()=>{if(!await askAction("确认批量修改","资源字段 "+p.count+" 项，配置 "+(p.preferenceCount||0)+" 项。不删除项目、不触发远程任务。")||!active())return;const result=await jobRequest("/api/library",{...body,confirm:p.sha});if(active())await openLibrary({filters:Object.fromEntries(params()),message:"已修改 "+result.changed+" 项资源字段、"+(result.preferencesChanged||0)+" 项配置"});}),"primary");apply.disabled=!p.count&&!p.preferenceCount;box.append(apply);
    showSub("确认变更",box);
   });
  }
  function batchEdit(){if(!selection.size){feedback("请先选择资源");return;}const form=el("div",undefined,"panel library-controls");form.append(el("p","已选 "+selection.size+" 项，最多100项。","muted"),destLabel,opLabel,tagsLabel,btn("预览批量修改",()=>plan({action:"edit",ids:[...selection],...(dest.value.trim()?{category:dest.value.trim()}:{}),tagOp:op.value,tags:tagValues.value}),"primary"));showSub("批量编辑",form);}
  function selectedAction(){
   if(!selection.size){feedback("请先选择资源");return;}
   const ids=[...selection];
   const form=el("div",undefined,"panel library-controls");
   form.append(el("p","已选择 "+ids.length+" 个项目","muted"),btn("全部置顶",()=>plan({action:"batchPin",ids,pinned:true})),btn("全部取消置顶",()=>plan({action:"batchPin",ids,pinned:false})),el("h3","导出选中资源"));
   for(const format of ["json","csv","md"])form.append(btn("导出 "+format.toUpperCase(),()=>run(async()=>{
    const out=await jobRequest("/api/library",{action:"exportSelected",ids,format});if(!active())return;
    const blob=new Blob([out.body],{type:out.type}),url=URL.createObjectURL(blob),a=el("a");a.href=url;a.download="repovault-selection."+out.extension;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);feedback("已生成选中资源导出文件");
   })));
   showSub("批量操作",form);
  }
  selectionBar.append(status,btn("批量编辑",batchEdit,"primary"),btn("更多操作",selectedAction),btn("清除",()=>{clearSelection();load();}));
  browse.append(toolbar,catalog,listHead,selectionBar,notice,preview,list,pager);
  await load(true);if(active()&&options.message)feedback(options.message);if(active()&&options.detail)detailView(options.detail);
 }catch(e){if(active()){const b=el("button","重试");b.onclick=()=>openLibrary();root.replaceChildren(el("p",e.message),b);}}
}

function resourceCard(r,mirror){
 const card=el("article",undefined,"repo detail-card"),link=el("a","打开 GitHub 原始仓库 ›"),hero=el("div",undefined,"detail-hero"),mark=el("span",undefined,"resource-mark"),body=el("div");mark.append(iconNode("folder"));body.append(el("h2",r.upstream_url.replace("https://github.com/","")),el("p",modeLabel(r.mode)+" · "+(r.status==="paused"?"已暂停":"已登记"),"muted"));hero.append(mark,body);card.append(hero);
 link.href=r.upstream_url;link.target="_blank";link.rel="noopener noreferrer";
 const info=el("section",undefined,"detail-section");info.append(el("h3","分类与标签"),el("p",r.category),el("p",r.tags||"无标签","muted"),el("h3","个人备注"),el("p",r.notes||"无备注"));card.append(link,info);
 const edit=el("button","编辑资料 / 暂停管理");edit.onclick=()=>{showPage("resources");editResource(r);};card.append(edit);
 const metadata=el("div",undefined,"archive-picker");metadata.append(el("h3","项目资料"),el("p","从公开 GitHub 读取","muted"));
 const read=el("button","获取 / 更新项目资料");read.onclick=()=>readMetadata(r,metadata);card.append(metadata,read);
 if(r.checked_at)showMetadata(r,metadata);else loadCachedMetadata(r,metadata);
 if(r.status==="registered"&&["star","fork"].includes(r.mode)){const box=el("div",undefined,"archive-picker");const action=el("button",r.mode==="star"?"同步个人 GitHub 星标":"创建公开 Fork"),check=el("button","核对 GitHub 状态");action.onclick=()=>runResourceOperation(r,box,true);check.onclick=()=>runResourceOperation(r,box,false);card.append(action,check,box);loadResourceOperation(r,box);}
 if(r.mode==="mirror"&&r.status==="registered"){
  card.append(el("h3","独立备份"));const mon=el("div",undefined,"muted"),inspect=el("button","监控 / 同步"),check=el("button","检查更新"),verify=el("button","验证镜像");
  inspect.onclick=()=>showMonitor(r,mon);check.onclick=()=>runMonitor(r,mon,true);verify.onclick=()=>submitMirror(r.id,false);card.append(mon,inspect,check,verify);
  const last=mirrorJobs.find(j=>j.resource_id===r.id&&j.publish&&j.conclusion==="success");
  if(last){const backup=el("button","备份发行附件");backup.onclick=()=>openReleasePicker(last,card);const dest=el("a","打开独立镜像");dest.href="https://github.com/OpenSource-Vault/"+last.target;dest.target="_blank";dest.rel="noopener noreferrer";card.append(backup,dest);}
 }else if(r.mode!=="mirror"){card.append(el("p","登记本身不触发 GitHub 操作；历史快照仍需通过镜像及归档任务完成。","muted"));}
 return card;
}
let managementBusy=false,discoverEpoch=0,globalSearchOpen=false,searchDetailBack=null,searchOrigin=null,searchScroll=0;
function showMetadata(m,box){
 box.replaceChildren(el("strong","项目资料"),el("p",m.description||"暂无公开描述"),el("p",(m.language||"未知语言")+" · ★ "+m.stars+" · "+(m.license||"许可证未识别"),"muted"),el("p",m.topics||"无公开主题","muted"),el("p","建议分类："+m.suggested_category+"（不会覆盖原分类）","muted"));
}
async function loadCachedMetadata(r,box){
 const session=sessionEpoch;
 try{
  const data=await jobRequest("/api/resources/"+r.id+"/metadata");
  if(session!==sessionEpoch||!box.isConnected||!authenticated)return;
  if(data.metadata)showMetadata(data.metadata,box);else await readMetadata(r,box);
 }catch(e){if(session===sessionEpoch&&box.isConnected)box.textContent=e.message;}
}
async function readMetadata(r,box){
 if(!authenticated||managementBusy)return;
 const session=sessionEpoch;managementBusy=true;box.textContent="正在读取…";
 try{const m=await jobRequest("/api/resources/"+r.id+"/metadata",{});if(session===sessionEpoch&&box.isConnected)showMetadata(m,box);}
 catch(e){if(session===sessionEpoch&&box.isConnected)box.textContent=e.message;}
 finally{if(session===sessionEpoch)managementBusy=false;}
}
function showOperation(box,m){
 box.replaceChildren(el("p",m.detail||"尚未执行","muted"));
 if(typeof m.target==="string"&&m.target.startsWith("https://github.com/")){const a=el("a","打开 GitHub 目标");a.href=m.target;a.target="_blank";a.rel="noopener noreferrer";box.append(a);}
}
async function loadResourceOperation(r,box){
 const session=sessionEpoch;
 try{const data=await jobRequest("/api/resources/"+r.id+"/operations");if(session!==sessionEpoch||!box.isConnected)return;const m=data.operations.find(x=>x.kind===r.mode);if(m)showOperation(box,m);}
 catch(e){if(session===sessionEpoch&&box.isConnected)box.textContent=e.message;}
}
async function runResourceOperation(r,box,execute){
 if(!authenticated||managementBusy)return;
 const source=r.upstream_url.replace("https://github.com/","");
 const session=sessionEpoch;
 if(execute&&(!await askAction(r.mode==="fork"?"创建公开 Fork":"同步 GitHub 星标",r.mode==="fork"?"确认创建公开 Fork？任何人可能看见它，且它不等同于独立私有备份。仅在有权复制时继续。":"确认将此项目添加到你个人 GitHub 的 Star？")||session!==sessionEpoch||!authenticated||managementBusy))return;
 managementBusy=true;box.textContent="正在处理…";
 try{const m=await jobRequest("/api/resources/"+r.id+"/operations",{kind:r.mode,action:execute?"execute":"check",confirm:source});if(session===sessionEpoch&&box.isConnected)showOperation(box,m);}
 catch(e){if(session===sessionEpoch&&box.isConnected)box.textContent=e.message;}
 finally{if(session===sessionEpoch)managementBusy=false;}
}
let bulkProof=null,bulkSeq=0,bulkPage=0;
const aiImportPrompt="请逐一核实我提供的 GitHub 仓库链接，按真实项目用途整理分类和标签。\\n\\n输出格式：\\nhttps://github.com/OWNER/REPO;分类=分类名称;标签=标签1|标签2;方式=star;备注=简短用途\\n\\n要求：\\n\\n* 所有结果放在同一个纯文本代码块中。\\n* 每个仓库独占一行，必须保留真实换行符。\\n* 使用英文半角分号、等号和竖线。\\n* 方式可选 star、fork、mirror、snapshot，默认 star。\\n* 自动将 GitHub 链接规范化为仓库根地址。\\n* 排除非 GitHub 仓库链接。\\n* 重复仓库自动合并。\\n* 不得编造资料，不确定时分类使用 other，并注明待核实。\\n* 字段值不得包含分号或换行。\\n* 代码块之外不要输出任何内容。";
function clearBulkPreview(){bulkProof=null;bulkSeq++;bulkPage=0;$("bulk-result").textContent="";$("bulk-preview-list").replaceChildren();$("bulk-pager").replaceChildren();$("bulk-save").disabled=true;$("bulk-preview").disabled=false;}
for(const id of ["bulk-urls","bulk-mode","bulk-category","bulk-limit"])$(id).addEventListener("input",clearBulkPreview);
$("bulk-copy").onclick=async()=>{try{await navigator.clipboard.writeText(aiImportPrompt);$("bulk-result").textContent="已复制 AI 提示词";}catch{$("bulk-result").textContent=aiImportPrompt;}};
function renderBulkPreview(result){
 const list=$("bulk-preview-list");list.replaceChildren();
 for(const item of paginate(result.items,bulkPage,$("bulk-pager"),p=>{bulkPage=p;renderBulkPreview(result);})){
  const row=el("article",undefined,"repo");row.append(el("strong",item.url.replace("https://github.com/","")),el("p",item.category+" · "+modeLabel(item.mode)+(item.existing?" · 已存在，跳过":""),"muted"),el("p",item.tags||"无标签","muted"));if(item.notes)row.append(el("p",item.notes));list.append(row);
 }
}
$("bulk-preview").onclick=async()=>{
 if(!authenticated||managementBusy)return;clearBulkPreview();
 const text=$("bulk-urls").value,limit=Number($("bulk-limit").value),session=sessionEpoch,seq=bulkSeq;
 if(!Number.isInteger(limit)||limit<1||limit>1000){$("bulk-result").textContent="N 必须为1至1000";return;}
 const body={text,limit,mode:$("bulk-mode").value,category:$("bulk-category").value.trim()||"other"};
 managementBusy=true;$("bulk-preview").disabled=true;
 try{const result=await jobRequest("/api/resources/bulk",{...body,preview:true});if(session!==sessionEpoch||seq!==bulkSeq)return;
 const warningRows=result.warnings||[],notices=warningRows.slice(0,20).map(x=>"第"+x.index+"行："+x.message).join(String.fromCharCode(10))+(warningRows.length>20?String.fromCharCode(10)+"另有 "+(warningRows.length-20)+" 项提示，请检查原文。":"");
 if(!result.accepted){$("bulk-result").textContent=result.invalid.slice(0,20).map(x=>"第"+x.index+"行："+x.error).join(String.fromCharCode(10))+(result.invalid.length>20?"；另有错误":"")+(notices?String.fromCharCode(10)+notices:"");return;}
 bulkProof={body,result};$("bulk-result").textContent="已识别 "+result.items.length+" 个项目 · 新增 "+result.add+" · 重复 "+result.duplicates+(notices?String.fromCharCode(10)+notices:"");renderBulkPreview(result);$("bulk-save").disabled=result.add===0;
 }catch(e){if(session===sessionEpoch&&seq===bulkSeq)$("bulk-result").textContent=e.message;}
 finally{if(session===sessionEpoch){managementBusy=false;$("bulk-preview").disabled=false;}}
};
$("bulk-save").onclick=async()=>{
 if(!authenticated||managementBusy||!bulkProof)return;
 const session=sessionEpoch,proof=bulkProof,seq=bulkSeq;
 if(!await askAction("确认批量导入","预计新增 "+proof.result.add+" 条，保留已有记录，仅本地登记，不自动触发远程操作。")||session!==sessionEpoch||seq!==bulkSeq||managementBusy||!authenticated)return;
 managementBusy=true;$("bulk-save").disabled=true;
 try{const result=await jobRequest("/api/resources/bulk",proof.body);if(session!==sessionEpoch||seq!==bulkSeq)return;
 if(!result.accepted)throw Error("导入未通过校验");
 $("bulk-urls").value="";clearBulkPreview();await loadRegistry();if(session===sessionEpoch)$("bulk-result").textContent="新增 "+result.inserted+" 条 · 重复 "+result.duplicates+" 条。";
 }catch(e){if(session===sessionEpoch&&seq===bulkSeq){$("bulk-result").textContent=e.message;$("bulk-save").disabled=false;}}
 finally{if(session===sessionEpoch)managementBusy=false;}
};
function openGlobalSearch(){
 if(!authenticated||globalSearchOpen)return;
 closeChoice();
 globalSearchOpen=true;searchOrigin=document.activeElement;searchScroll=window.scrollY;searchDetailBack=null;
 $("global-search-page").hidden=false;document.body.classList.add("search-open");$("bottom-nav").inert=true;
 for(const p of pages)$("page-"+p).inert=true;
 document.querySelector("header").inert=true;
 $("search-title").textContent="全库搜索";$("discover-form").hidden=false;
 $("discover-query").value="";$("discover-mode").value="";$("discover-category").value="";$("discover-sort").value="";$("discover-filters").open=false;
 $("discover-list").replaceChildren();$("discover-pager").replaceChildren();$("discover-status").textContent="搜索全部已登记资源，而不只是当前加载的列表。";
 $("global-search-page").scrollTop=0;syncChoices();
}
function closeGlobalSearch(restoreFocus=true){
 closeChoice();
 if(!globalSearchOpen)return;
 globalSearchOpen=false;discoverEpoch++;searchDetailBack=null;
 $("global-search-page").hidden=true;document.body.classList.remove("search-open");$("bottom-nav").inert=false;
 for(const p of pages)$("page-"+p).inert=false;
 document.querySelector("header").inert=false;
 $("discover-list").replaceChildren();$("discover-pager").replaceChildren();$("discover-status").textContent="";
 $("discover-query").value="";$("discover-category").value="";$("discover-mode").value="";$("discover-sort").value="";
 if(restoreFocus){window.scrollTo(0,searchScroll);if(searchOrigin&&searchOrigin.isConnected)searchOrigin.focus({preventScroll:true});}
 searchOrigin=null;
}
function searchBack(){
 if(searchDetailBack){const back=searchDetailBack;searchDetailBack=null;$("search-title").textContent="全库搜索";$("discover-form").hidden=false;back();return;}
 closeGlobalSearch();
}
async function discover(offset=0,filters){
 if(!authenticated||!globalSearchOpen)return;
 const session=sessionEpoch,seq=++discoverEpoch;
 const params=new URLSearchParams(filters||{q:$("discover-query").value,mode:$("discover-mode").value,category:$("discover-category").value.trim(),sort:$("discover-sort").value});
 params.set("offset",String(offset));const list=$("discover-list"),pager=$("discover-pager");
 searchDetailBack=null;$("search-title").textContent="全库搜索";$("discover-form").hidden=false;
 $("discover-status").textContent="正在搜索…";list.replaceChildren();pager.replaceChildren();
 try{
  const result=await jobRequest("/api/resources/search?"+params.toString());
  if(session!==sessionEpoch||seq!==discoverEpoch||!globalSearchOpen)return;
  $("discover-status").textContent=result.resources.length?"本页 "+result.resources.length+" 条结果":"没有匹配资源";
  for(const r of result.resources)list.append(compactRow(r.upstream_url.replace("https://github.com/",""),modeLabel(r.mode)+" · "+r.category+(r.checked_at?" · ★ "+r.stars:""),()=>{
   searchDetailBack=()=>discover(offset,params);$("search-title").textContent="资源详情";$("discover-form").hidden=true;$("discover-status").textContent="";
   list.replaceChildren(resourceCard(r,false));pager.replaceChildren();$("global-search-page").scrollTop=0;
  }));
  if(offset>0){const b=el("button","上一页");b.onclick=()=>discover(Math.max(0,offset-12),params);pager.append(b);}
  if(result.nextOffset!==null){const b=el("button","下一页");b.onclick=()=>discover(result.nextOffset,params);pager.append(b);}
  $("global-search-page").scrollTop=0;
 }catch(e){if(session===sessionEpoch&&seq===discoverEpoch&&globalSearchOpen)$("discover-status").textContent=e.message;}
}
$("global-search").onclick=openGlobalSearch;
$("search-close").onclick=()=>closeGlobalSearch();
$("search-back").onclick=searchBack;
$("discover-form").onsubmit=e=>{e.preventDefault();document.activeElement?.blur();discover();};
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&globalSearchOpen&&!$("action-dialog").open&&!$("choice-dialog").open){e.preventDefault();searchBack();}});
function openMirror(view){mirrorView=view;mirrorDetail=null;mirrorPage=0;renderMirrors();window.scrollTo(0,0);}
function renderMirrors(){
 const saved=$("manage-saved");saved.replaceChildren();for(const [value,label,icon,desc] of resourceModes)saved.append(menuTile(label,icon,desc+" · "+registryRows.filter(r=>r.mode===value).length+" 条已加载",()=>{openMirror(value);showPage("mirrors");}));
 $("manage-saved-back").hidden=mirrorView!=="menu";
 const menu=$("mirror-menu"),body=$("mirror-body"),list=$("mirrors-list");menu.hidden=mirrorView!=="menu";body.hidden=mirrorView==="menu";menu.replaceChildren();
 $("mirror-back").textContent=mirrorDetail!==null?"‹ 返回项目列表":"‹ 返回管理";
 $("mirror-title").textContent=mirrorView==="menu"?"保存与镜像":modeLabel(mirrorView);
 if(mirrorView==="menu"){for(const [value,label,icon,desc] of resourceModes)menu.append(menuTile(label,icon,desc+" · "+registryRows.filter(r=>r.mode===value).length+" 条已加载",()=>openMirror(value)));return;}
 list.replaceChildren();$("mirror-pager").replaceChildren();
 $("mirror-search").hidden=mirrorDetail!==null;
 $("mirrors-more").hidden=mirrorDetail!==null||nextOffset===null;
 const selected=registryRows.find(r=>r.id===mirrorDetail&&r.mode===mirrorView);
 if(selected){list.append(resourceCard(selected,true));return;}
 const rows=registryRows.filter(r=>r.mode===mirrorView&&resourceMatches(r,$("mirror-search").value));
 for(const r of paginate(rows,mirrorPage,$("mirror-pager"),p=>{mirrorPage=p;renderMirrors();}))list.append(compactRow(r.upstream_url.replace("https://github.com/",""),r.category+" · "+(r.status==="paused"?"已暂停":"已登记"),()=>{mirrorDetail=r.id;renderMirrors();window.scrollTo(0,0);}));
 if(!rows.length)list.append(el("p","该分类暂无已加载记录","muted"));
}
const taskKinds=[["validate","克隆验证","check"],["publish","代码备份 / 同步","mirror"],["archive","发行归档历史","archive"]];
function statusLabel(j){const state=taskState(j);return el("span",j.conclusion==="publish_unverified"?"推送未核实":state==="success"?"执行成功":state==="active"?"待核对":state==="partial"?"未全部成功 · 索引已保存":"执行失败","state-label "+state);}
function renderHomeActivity(){
 const box=$("home-activity");box.replaceChildren();
 const rows=[...mirrorJobs.map(j=>({...j,kind:j.publish?"publish":"validate"})),...archiveJobs.map(j=>({...j,kind:"archive"}))].sort((a,b)=>String(b.updated_at||b.created_at||"").localeCompare(String(a.updated_at||a.created_at||""))).slice(0,3);
 const toggle=$("home-tasks");toggle.hidden=rows.length<2;toggle.textContent=homeTasksExpanded?"收起":"查看全部";toggle.setAttribute("aria-expanded",String(homeTasksExpanded));
 if(!rows.length){box.append(el("p","暂无已读取的近期任务","muted"));return;}
 for(const j of rows.slice(0,homeTasksExpanded?3:1)){const item=compactRow(j.source,taskKinds.find(x=>x[0]===j.kind)?.[1]||"任务",()=>{showPage("jobs");openJobs(j.kind);jobDetail=j.id;renderJobMenu();window.scrollTo(0,0);});item.querySelector(".item-main").append(statusLabel(j));box.append(item);}
}
function taskState(j){if(["dispatching","submitted","unknown"].includes(j.state))return "active";if(j.state==="completed"&&j.conclusion==="success")return "success";if(j.state==="completed"&&j.archive_url)return "partial";return "failed";}
function taskRows(type){return type==="archive"?archiveJobs:mirrorJobs.filter(j=>type==="publish"?j.publish:!j.publish);}
function openJobs(view){jobView=view;jobDetail=null;jobPage=0;jobStatus="all";renderJobMenu();window.scrollTo(0,0);}
function renderJobMenu(){
 const navigate=(view,fn)=>{showPage("resources");openResource(view);if(fn)fn();};
 $("manage-primary").replaceChildren(menuTile("独立镜像","mirror","代码与历史",()=>{openMirror("mirror");showPage("mirrors");}),menuTile("发行归档","archive","Release 与附件",()=>startArchive()),menuTile("监控与同步","clock","手动检查更新",()=>navigate("sync-status",()=>loadSyncStatus(0))),menuTile("恢复验证","check","成功代码任务中的恢复入口",()=>{openJobs("publish");showPage("jobs");loadJobs();}));
 $("manage-tools").replaceChildren(menuTile("独立索引备份","library","业务数据快照",()=>navigate("index")),menuTile("历史快照与恢复","clock","核验并恢复缺失数据",()=>navigate("index-history",()=>loadIndexHistory(1))),menuTile("备份清单","list","核对已保存数据",()=>navigate("inventory",()=>loadInventoryProjects(0))),menuTile("项目备份完整性","check","扫描已知覆盖范围",()=>navigate("coverage",()=>loadCoverageProjects(0))));
 const tasks=$("manage-tasks");tasks.replaceChildren(menuTile("发行文件备份","archive","全部 / 最新 / 指定版本",()=>startArchive()));for(const [kind,label,icon] of taskKinds){const rows=taskRows(kind);tasks.append(menuTile(label,icon,rows.length+" 条近期 · "+rows.filter(j=>taskState(j)==="active").length+" 待核对",()=>{openJobs(kind);showPage("jobs");loadJobs();}));}
 $("manage-tasks-back").hidden=jobView!=="menu";
 $("jobs-refresh").hidden=jobView==="archive-create";
 renderHomeActivity();
 const menu=$("job-menu"),body=$("job-body"),list=$("jobs-list"),archive=$("archive-list");menu.hidden=jobView!=="menu";body.hidden=jobView==="menu";menu.replaceChildren();
 $("job-back").textContent=jobDetail!==null?"‹ 返回任务列表":"‹ 返回管理";
 $("job-title").textContent=jobView==="menu"?"任务中心":jobView==="archive-create"?"发行文件备份":taskKinds.find(x=>x[0]===jobView)?.[1]||"任务中心";
 if(jobView==="menu"){menu.append(menuTile("发行文件备份","archive","全部 / 最新 / 指定版本",()=>startArchive()));for(const [kind,label,icon] of taskKinds){const rows=taskRows(kind);menu.append(menuTile(label,icon,rows.length+" 条近期 · "+rows.filter(j=>taskState(j)==="active").length+" 待核对",()=>openJobs(kind)));}return;}
 $("archive-wizard").hidden=jobView!=="archive-create";
 if(jobView==="archive-create"){$("archive-body").hidden=true;list.hidden=true;$("jobs-notice").hidden=true;$("job-tabs").hidden=true;$("job-pager").replaceChildren();$("job-back").textContent="‹ 返回上一级";return;}
 $("archive-body").hidden=jobView!=="archive";list.hidden=jobView==="archive";$("jobs-notice").hidden=jobView==="archive";list.replaceChildren();archive.replaceChildren();$("job-pager").replaceChildren();
 const tabs=$("job-tabs");tabs.replaceChildren();tabs.hidden=jobDetail!==null;
 for(const [value,label] of [["all","全部"],["active","待核对"],["success","执行成功"],["partial","未全部成功"],["failed","失败"]]){const b=el("button",label);b.setAttribute("aria-current",String(value===jobStatus));b.onclick=()=>{jobStatus=value;jobPage=0;renderJobMenu();};tabs.append(b);}
 const target=jobView==="archive"?archive:list,rows=taskRows(jobView),selected=rows.find(j=>j.id===jobDetail);
 if(selected){const card=el("article",undefined,"repo detail-card");card.append(statusLabel(selected));if(jobView==="archive")renderArchiveJob(selected,card);else renderMirrorJob(selected,card);target.append(card);return;}
 const filtered=rows.filter(j=>jobStatus==="all"||taskState(j)===jobStatus);
 for(const j of paginate(filtered,jobPage,$("job-pager"),p=>{jobPage=p;renderJobMenu();})){const item=compactRow(j.source,(j.state==="completed"?(j.conclusion==="success"?"执行成功":j.archive_url?"未全部成功":"执行失败"):j.state==="unknown"?"待核实":j.state==="rejected"?"请求拒绝":"待核对")+(j.updated_at?" · "+j.updated_at:""),()=>{jobDetail=j.id;renderJobMenu();});item.querySelector(".item-main").append(statusLabel(j));target.append(item);}
 if(!filtered.length)target.append(el("p","该分类暂无近期任务","muted"));
}
$("resource-back").onclick=()=>{if(resourceDetail!==null){resourceDetail=null;renderResource();}else{clearEdit();openLibrary();}};
$("mirror-back").onclick=()=>{if(mirrorDetail!==null){mirrorDetail=null;renderMirrors();}else showPage("manage");};
$("job-back").onclick=()=>{if(jobView==="archive-create"){wizardBack();return;}if(jobDetail!==null){jobDetail=null;renderJobMenu();}else showPage("manage");};
$("resource-search").oninput=()=>{resourcePage=0;renderResource();};
$("mirror-search").oninput=()=>{mirrorPage=0;renderMirrors();};
function startArchive(j=null){
 wizardProject=j;wizardStep=j?"scope":"projects";wizardPage=1;wizardRelease=0;wizardLabel="";
 showPage("jobs");openJobs("archive-create");renderArchiveWizard();
}
function openReleasePicker(j){startArchive(j);}
function wizardBack(){
 if(wizardStep==="assets"){wizardStep="versions";wizardRelease=0;wizardPage=1;}
 else if(wizardStep==="versions"||wizardStep==="latest"||wizardStep==="all"){wizardStep="scope";wizardPage=1;}

 else if(wizardStep==="scope"){wizardStep="projects";wizardProject=null;wizardPage=1;}
 else{wizardEpoch++;showPage("manage");return;}renderArchiveWizard();
}
function wizardTile(box,label,icon,desc,fn){box.append(menuTile(label,icon,desc,fn));}
function wizardNav(box,next,fn){
 const nav=el("div",undefined,"pager");
 if(wizardPage>1){const b=el("button","上一页");b.onclick=()=>{wizardPage--;fn();};nav.append(b);}
 if(next){const b=el("button","下一页");b.onclick=()=>{wizardPage++;fn();};nav.append(b);}box.append(nav);
}
async function renderArchiveWizard(){
 const session=sessionEpoch,seq=++wizardEpoch,screen=$("archive-screen"),step=$("archive-step");
 const valid=()=>session===sessionEpoch&&seq===wizardEpoch&&authenticated&&jobView==="archive-create";
 screen.replaceChildren();step.textContent="发行文件备份 / "+({projects:"选择项目",scope:"备份范围",versions:"发行版本",assets:"附件详情",latest:"最新正式版",all:"全部发行版"}[wizardStep]);
 if(wizardProject){const hero=el("article",undefined,"repo");hero.append(el("strong",wizardProject.source),el("p","独立私有镜像 · 已有成功代码备份","muted"));screen.append(hero);}
 if(wizardStep==="all"){
  const card=el("article",undefined,"repo detail-card");card.append(el("strong","逐版本保存全部公开发行版"),el("p","每个版本独立归档；新批次核验已有清单，复用相同 SHA-256 附件。超过512 MiB的版本按附件拆分。"),el("p","单次最多100版、4 GiB尝试下载、60分钟。超过限制需按页继续；单个超过512 MiB的附件仍需另行处理。","muted"));const b=el("button","开始全部版本备份","primary");b.onclick=()=>submitRelease(wizardProject,0,0,"全部公开发行版");card.append(b);const select=el("button","改为分组选取版本");select.onclick=()=>{wizardStep="versions";wizardPage=1;renderArchiveWizard();};card.append(select);screen.append(card);return;
 }
 if(wizardStep==="scope"){
  const menu=el("div",undefined,"section-menu");screen.append(menu);
  wizardTile(menu,"全部发行版","archive","逐版本备份全部 · 最多100个版本",()=>{wizardStep="all";renderArchiveWizard();});
  wizardTile(menu,"仅最新正式版","clock","GitHub 标记的最新正式发行版",()=>{wizardStep="latest";renderArchiveWizard();});
  wizardTile(menu,"指定版本 / 附件","list","浏览版本与文件大小",()=>{wizardStep="versions";wizardPage=1;renderArchiveWizard();});
  wizardTile(menu,"项目备份完整性","archive","扫描当前发行与已备份附件",()=>{const j=wizardProject;showPage("resources");openResource("coverage");scanCoverage(j,0);});
  return;
 }
 const box=el("div");screen.append(box);box.append(el("p","正在读取…","muted"));
 try{
  if(wizardStep==="projects"){
   const data=await jobRequest("/api/archive-projects?offset="+((wizardPage-1)*12));if(!valid())return;box.replaceChildren();
   for(const j of data.projects)box.append(compactRow(j.source,"已备份代码 · 选择发行文件",()=>{wizardProject=j;wizardStep="scope";wizardPage=1;renderArchiveWizard();}));
   if(!data.projects.length)box.append(el("p","没有已成功备份的镜像项目","muted"));wizardNav(box,data.nextOffset!==null,renderArchiveWizard);return;
  }
  const j=wizardProject;
  if(wizardStep==="latest"){
   const data=await jobRequest("/api/archive-catalog/"+j.resource_id+"?latest=1");if(!valid())return;box.replaceChildren();
   const v=data.latest,card=el("article",undefined,"repo detail-card");card.append(el("strong",v.tag),el("p",v.name||"最新正式版"),el("p",v.published||"","muted"));
   const b=el("button","备份最新版本（超限按附件拆分）","primary");b.onclick=()=>submitRelease(j,0,0,"最新正式版 "+v.tag,[v.id]);card.append(b);const detail=el("button","查看附件");detail.onclick=()=>{wizardRelease=v.id;wizardLabel=v.tag;wizardStep="assets";wizardPage=1;renderArchiveWizard();};card.append(detail);box.append(card);return;
  }
  const data=await jobRequest("/api/archive-catalog/"+j.resource_id+"?release="+(wizardStep==="assets"?wizardRelease:0)+"&page="+wizardPage);if(!valid())return;box.replaceChildren();
  if(wizardStep==="assets"){
   const card=el("article",undefined,"repo");card.append(el("strong",wizardLabel),el("p","每个快照最多512 MiB · 单个过大文件不提交","muted"));
   const all=el("button","备份此版本全部附件","primary");all.onclick=()=>submitRelease(j,0,0,wizardLabel,[wizardRelease]);card.append(all);box.append(card);
   for(const item of data.assets){const row=el("article",undefined,"repo compact"),main=el("div",undefined,"item-main");main.append(el("strong",item.name),el("p",(item.size/1048576).toFixed(1)+" MiB"+(item.size>536870912?" · 超限":""),"muted"));const b=el("button","备份");b.disabled=item.size>536870912;b.onclick=()=>submitRelease(j,wizardRelease,item.id,wizardLabel+" / "+item.name);row.append(main,b);box.append(row);}
   if(!data.assets.length)box.append(el("p","没有附件，可保存版本元数据","muted"));
  }else{
   if(data.releases.length){const panel=el("article",undefined,"repo detail-card");
    if(wizardPage===1){const all=el("button","逐版本备份全部发行版","primary");all.onclick=()=>submitRelease(j,0,0,"全部发行版");panel.append(all);}
    const batch=el("button","备份本页 "+data.releases.length+" 个版本");batch.onclick=()=>submitRelease(j,0,0,"本页发行版",data.releases.map(x=>x.id));panel.append(batch);
    panel.append(el("p","本页最多20个版本；全部模式最多100个版本。每次4 GiB总预算。","muted"));box.append(panel);}
   const picked=new Set();const selected=el("button","备份所选版本（0）","primary");selected.disabled=true;selected.onclick=()=>submitRelease(j,0,0,"所选 "+picked.size+" 个发行版",[...picked]);if(data.releases.length)box.append(selected);
   for(const item of data.releases){const row=el("div",undefined,"release-select-row"),check=el("input");check.type="checkbox";check.setAttribute("aria-label","选择 "+item.tag);check.onchange=()=>{if(check.checked)picked.add(item.id);else picked.delete(item.id);selected.textContent="备份所选版本（"+picked.size+"）";selected.disabled=!picked.size;};row.append(check,compactRow(item.tag,(item.name||"发行版")+" · "+item.published,()=>{wizardRelease=item.id;wizardLabel=item.tag;wizardPage=1;wizardStep="assets";renderArchiveWizard();}));box.append(row);}
   if(!data.releases.length)box.append(el("p","没有公开发行版本","muted"));
  }
  wizardNav(box,data.next,renderArchiveWizard);
 }catch(e){if(valid())box.textContent=e.message;}
}
async function runMonitor(r,box,check){
  const session=sessionEpoch;try{
    box.textContent="正在查询…";
    const m=await jobRequest("/api/monitor/"+r.id+(check?"/check":""),check?{}:undefined);
    if(session!==sessionEpoch||!authenticated||!box.isConnected)return;
    displayMonitor(box,m);
  }catch(e){if(session===sessionEpoch&&box.isConnected)box.textContent=e.message;}
}
function displayMonitor(box,m){
  const states={unchecked:"未检查",checking:"检查中",current:"引用已覆盖",changes:"发现差异",busy:"已有任务",blocked:"需要人工处理",submitted:"已尝试提交",check_failed:"检查失败"};
  const modes={off:"关闭",check:"自动检查",sync:"自动同步"};
  box.replaceChildren(el("p","监控："+modes[m.mode]+" · "+(states[m.state]||m.state),"muted"),el("p",m.detail||"尚无检查结果","muted"));
  box.append(el("p",m.backedUp?"曾成功备份 · 是否最新请检查更新":"最近正式备份尚未确认成功","muted"));
  if(!m.schedulerAvailable)box.append(el("p","自动调度未启用 · 可手动检查和同步","muted"));
  if(m.checked_at)box.append(el("p","最近检查："+new Date(m.checked_at*1000).toLocaleString(),"muted"));
}
async function showMonitor(r,box){
  if(!authenticated||jobBusy)return;
  const session=sessionEpoch;jobBusy=true;
  try{
    const url="/api/monitor/"+r.id,m=await jobRequest(url);
    if(session!==sessionEpoch||!box.isConnected)return;
    displayMonitor(box,m);
    if(m.backedUp){const sync=el("button","立即同步");sync.onclick=()=>submitMirror(r.id,true,m.target);box.append(sync);}
    for(const [mode,label] of (m.schedulerAvailable?[["off","关闭监控"],["check","仅自动检查"],["sync","自动同步"]]:[["off","关闭监控"]])){
      const b=el("button",label);
      b.onclick=async()=>{
        if(!authenticated||jobBusy)return;
        let confirmation="";
        if(mode==="sync"){if(!await askAction("启用自动同步","自动同步可能消耗 Actions 额度；不会强制覆盖或删除。目标："+m.target)||session!==sessionEpoch||!authenticated||jobBusy)return;confirmation=m.target;}
        jobBusy=true;
        try{const next=await jobRequest(url,{mode,confirm:confirmation});if(session===sessionEpoch&&box.isConnected)displayMonitor(box,next);}
        catch(e){if(session===sessionEpoch&&box.isConnected)box.append(el("p",e.message,"muted"));}
        finally{if(session===sessionEpoch)jobBusy=false;}
      };box.append(b);
    }
  }catch(e){if(session===sessionEpoch&&box.isConnected)box.textContent=e.message;}
  finally{if(session===sessionEpoch)jobBusy=false;}
}
let configurationSequence=0;
async function loadConfiguration(){
  const session=sessionEpoch, seq=++configurationSequence;
  $("configuration").textContent="正在实际检测服务连接…";
  $("config-refresh").disabled=true;
  try{
    const res=await apiFetch("/api/diagnostics",{headers:{},cache:"no-store"});
    const data=await res.json();if(session!==sessionEpoch||seq!==configurationSequence||!authenticated)return;
    if(!res.ok)throw Error("无法执行连接检测");
    $("configuration").replaceChildren();
    const messages={query_failed:"数据库查询失败",invalid_token_format:"令牌格式异常",invalid_token:"令牌无效或过期",permission_denied:"权限不足",rate_limited:"请求受限",organization_unavailable:"组织不可访问",request_failed:"请求失败",request_timeout:"请求超时",redirect_rejected:"跳转安全校验失败",workflow_read_failed:"无法读取工作流",workflow_not_active:"工作流未启用",invalid_workflow:"工作流响应异常"};
    for(const [name,value,success] of [["D1 数据库",data.database,"查询正常（未验证写入）"],["GitHub 读取令牌",data.githubRead,"读取正常 · "+data.githubRead.count+" 个仓库"],["Actions 任务令牌",data.githubActions,"工作流读取正常（未验证触发权限）"]]){
      const detail=value.state==="ok"?success:value.state==="missing"?"未配置":"检测失败 · "+(messages[value.code]||value.code||"未知原因")+(Number.isInteger(value.httpStatus)?" (HTTP "+value.httpStatus+")":"");
      $("configuration").append(el("p",name+"："+detail));
    }
    $("configuration").append(el("p","最近检查："+new Date(data.checkedAt).toLocaleString(),"muted"));
  }catch(e){if(session===sessionEpoch&&seq===configurationSequence&&authenticated)$("configuration").textContent=e.message;}
  finally{if(seq===configurationSequence)$("config-refresh").disabled=false;}
}
for(const b of $("bottom-nav").querySelectorAll("button[data-page]"))b.onclick=()=>{const p=b.dataset.page;if(p==="resources"){clearEdit();resourceView="menu";}showPage(p);};

$("manage-saved-back").onclick=$("manage-tasks-back").onclick=()=>showPage("manage");
$("mirrors-refresh").onclick=()=>loadRegistry();
$("mirrors-more").onclick=()=>loadRegistry(true);
$("config-refresh").onclick=loadConfiguration;
let backupData=null,backupProof=null,backupEpoch=0,backupBusy=false,auditCursor=0,auditEpoch=0;
let settingsView="main",helpGroup=null,helpQuestion=null,helpEpoch=0,indexEpoch=0,indexData=null,indexBusy=false,indexConnectionEpoch=0,indexHistoryEpoch=0,indexHistoryPage=1,indexHistoryRows=[],indexDetailData=null,indexRestoreBusy=false;
function openSettings(view){
 closeChoice();
 settingsView=view;helpEpoch++;clearIndexPreview();
 $("settings-main").hidden=view!=="main";$("settings-detail").hidden=view==="main";
 $("backup-panel").hidden=view!=="backup";$("audit-panel").hidden=view!=="audit";$("help-panel").hidden=view!=="help";$("account-panel").hidden=view!=="account";$("appearance-panel").hidden=view!=="appearance";$("related-panel").hidden=view!=="related";$("settings-back").textContent=["backup","audit"].includes(view)?"‹ 返回账户与安全":"‹ 返回设置";window.scrollTo(0,0);
}
function resetBackup(){
 clearIndexPreview();
 helpEpoch++;helpGroup=null;helpQuestion=null;$("help-search").value="";$("help-content").replaceChildren();$("help-notice").textContent="";
 backupEpoch++;auditEpoch++;backupBusy=false;backupData=null;backupProof=null;auditCursor=0;
 $("backup-file").value="";$("backup-summary").replaceChildren();$("backup-notice").textContent="";
 $("backup-restore").disabled=true;$("backup-preview").disabled=false;$("backup-download").disabled=false;
 $("audit-list").replaceChildren();$("audit-notice").textContent="";$("audit-more").hidden=true;
}
$("settings-back").onclick=()=>{if(settingsView==="help"){helpBack();return;}openSettings(["backup","audit"].includes(settingsView)?"account":"main");};
$("account-open").onclick=()=>{openSettings("account");loadConfiguration();};
$("appearance-open").onclick=()=>openSettings("appearance");
$("related-open").onclick=()=>openSettings("related");
const helpGroups=[{"id":"start","title":"快速入门","icon":"home","items":[["workflow","正确使用 RepoVault 的完整流程",["第1步｜登录：通过入口身份验证和独立访问密钥，选择登录期限。","第2步｜收集：资源库 → 添加或批量导入；先选择用途，再设置分类、标签和备注。","第3步｜核对：批量解析预览检查数量、重复与警告，再确认登记；只想收藏可到此结束。","第4步｜保存代码：重要项目选 mirror，管理 → 独立镜像 → 验证 → 准备私有目标 → 正式推送 → 核对。","第5步｜保存附件：管理 → 发行文件备份 → 选范围 → 确认 → 核对归档清单和 SHA-256；未完成则续备。","第6步｜独立验证：从成功代码任务打开恢复验证，抽样恢复附件，项目备份完整性扫描仅在已知范围内判断。","第7步｜保存业务资料：资源库 → 更多 → 独立索引备份 → 预览 → 下载或确认同步；定期导出 JSON/Markdown。","第8步｜日常维护：全库搜索、更新项目资料、手动检查上游和最新发行版，保留旧备份；自动调度当前关闭。"],"add"],["what","RepoVault 能帮我做什么？",["定位｜RepoVault 是私有 GitHub 资源管理与独立备份工作台，适合长期收藏工具、源码和发行文件。","登记｜分类、标签、备注及保存方式是业务资料，登记不会自动复制远程数据。","备份｜需要保存代码或发行附件时，必须实际执行镜像或归档，并核对任务及恢复结果。"]],["first","第一次登录后，从哪里开始？",["登录｜完成 Cloudflare Access 验证（如要求），输入独立访问密钥并选择有效期。","登记｜资源库 → 添加；有多个链接时选批量添加。输入仓库链接，设置分类、标签、备注。","选择｜只想收藏选 star；需要开发选 fork；需要独立保存代码选 mirror。","验收｜需要备份时再进入管理完成验证、准备私有目标、正式推送及核对；最后可同步 Index 业务档案。"],"add"],["home","首页能查看哪些信息？",["概览｜首页展示组织仓库、近期任务和快捷入口，不代表全部本地收藏数量。","操作｜点击添加资源登记项目；顶部放大镜打开全库搜索。","任务｜默认显示最近一条，查看全部展开最近三条；历史成功不代表当前上游同步。"],"home"],["nav","首页、资源库、管理、设置各自负责什么？",["首页｜组织概览、添加资源、最近任务。","资源库｜单个或批量登记、全部记录、分类浏览、导出、独立索引。","管理｜四种保存方式与四类任务入口，执行镜像、同步及归档。","设置｜账户与安全、外观、帮助与常见问题、相关仓库。"]]]},{"id":"resources","title":"资源库与 AI 导入","icon":"library","items":[["single","怎样登记、修改或暂停一个项目？",["路径｜资源库 → 添加资源。填写 GitHub 仓库根地址并选择保存方式。","资料｜展开更多选项，填写分类、标签、备注；保存后进入全部登记查看。","维护｜打开项目详情可编辑或暂停。暂停不会删除记录和备份，也不等于取消正在运行的远程任务。"],"add"],["bulk","怎样一次导入多个项目并保留各自分类？",["准备｜资源库 → 批量导入；粘贴普通仓库链接或 AI 整理的多行文本，代码围栏也可以保留。","解析｜选择 N（1–1000）及默认方式、分类，点击解析并预览。每条显式字段优先于默认值。","核对｜检查识别数量、跳过说明、重复项目、分类标签及备注；冲突或错误按原始行修正后重试。","确认｜确认批量登记，仅保存本地记录，不触发远程操作。规范化数据最多512 KiB，超限分批。"],"bulk","format"],["syntax","哪些批量导入格式可以直接粘贴？",["标准｜每个仓库一行，链接后用英文分号分隔字段，等号连接字段和值，标签之间用竖线。","兼容｜可识别代码围栏、常见列表前缀、全角分隔符、GitHub 子页面及部分同行结构化记录；明确的非 GitHub 链接会跳过并提示。","字段｜分类、标签、方式、备注可选；缺失字段使用默认值。方式限 star、fork、mirror、snapshot。","边界｜分类最多60字符，标签总长300字符，备注2000字符；字段值不得包含分号或换行。无法可靠识别的内容需要修正。"],"bulk","format"],["ai","如何用 ChatGPT 整理链接，再导入 RepoVault？",["复制｜点击下方按钮复制完整提示词，发给 ChatGPT 或其他 AI，再附上仓库链接。","整理｜让 AI 核实真实用途、规范化地址、合并重复，输出一个纯文本代码块。","导入｜复制整个代码块或其中内容 → 资源库 → 批量导入 → 解析并预览。","检查｜AI 可能弄错项目用途或链接，解析通过只代表格式可用，不等于项目已核实或备份成功。"],"bulk","prompt"],["duplicates","重复链接、格式错误和跳过提示如何处理？",["已有记录｜按规范化仓库根地址去重，不覆盖以前的分类、标签、备注或保存方式。","同批记录｜完全相同的记录自动合并；分类、方式等冲突仍需人工确认，防止静默丢失资料。","失败处理｜非 GitHub 链接及可识别说明文字跳过并提示；不明确的格式错误会阻止整批写入，按原始行号修正后预览。"],"bulk"],["search","怎样快速找到已收藏的项目？",["路径｜顶部放大镜进入全库搜索，输入链接、分类、标签、备注或缓存项目资料。","筛选｜选择保存方式或分类，按登记时间或 Star 排序。","更新｜打开详情编辑字段或更新项目资料；系统分类建议不会自动覆盖你的分类。"],"search"],["export","怎样把资源库导出到 Obsidian 或表格？",["路径｜资源库 → 更多 → 导出资料 → JSON、CSV 或 Markdown。","用途｜Markdown 可放入 Obsidian，CSV 适合表格，JSON 适合程序处理。","范围｜最多1000条登记索引，不含源码和附件；完整业务备份使用设置中的数据备份与恢复。"],"export"],["index-guide","如何使用独立索引备份与完整性检查？",["同步｜资源库 → 更多 → 独立索引备份 → 检查连接 → 生成预览 → 确认备份至 GitHub；回读核验同内容不重复创建。","历史｜历史快照与恢复 → 查看、核验、下载、比较；只补缺失资源，新增暂停。","证据｜镜像与发行备份清单按页检查实际目标和附件，可确认保存至 Index；不保存附件实体。","完整性｜项目备份完整性 → 逐页扫描 → 选择最多20个待处理版本续备；未知不等于缺失。"],"index"],["library-guide","怎样使用智能资源管理？",["入口｜资源库（直接浏览）；读取整个资源库并按页浏览，不限于已加载的首页记录。","分类｜输入父级或父级 / 子级，选择图标并确认保存；已有分类不被自动改名。点击分类浏览项目，父级筛选包含子级。","标签｜输入标签名称、选择颜色；点击标签筛选精确匹配。移除配置只删除样式，不删除项目字段。","置顶｜项目卡片点击置顶或取消；置顶优先排序，可按置顶状态筛选。"],"library"],["library-batch","如何批量编辑和合并标签？",["选择｜点击“选择”进入多选，勾选项目（跨页最多100个）；更换筛选会清空选择。","编辑｜点击“批量编辑”，选择移动分类、添加/移除/替换标签；先预览变更，再明确确认。","合并｜填写完整来源和目标标签名，预览全部匹配记录；重命名分类保留子级结构，删除分类须迁移全部关联资源。","保护｜原始值变化会要求重新预览；保留备注、保存方式和状态，不触发备份。"],"library"],["library-backup","如何保存和恢复分类图标、标签颜色与置顶？",["快照｜有资源库配置时业务备份采用 v2，旧 v1 九表快照仍可核验。","恢复｜预览显示缺失资源及配置，确认只补入缺失项；已存在配置不覆盖，新增资源暂停。","边界｜恢复不重放历史任务、不恢复令牌；若两步恢复中断，可安全重试。"],"index"]]},{"id":"save","title":"收藏、Fork 与独立镜像","icon":"bookmark","items":[["modes","四种保存方式怎么选？",["star｜仅收藏链接、分类和备注；可另行同步个人 GitHub Star。","fork｜适合二次开发，保留上游关系，可能公开可见；不等于独立私有备份。","mirror｜独立私有 Git 仓库，实际推送且核验后才能确认代码已保存。","snapshot｜历史归档计划；还需实际执行镜像与发行归档，登记本身不保存文件。"],"saved"],["star","本地收藏和 GitHub Star 有什么区别？",["本地收藏｜添加时选择 star，无需额外个人令牌。","远程 Star｜管理 → 按保存方式管理 → 星标收藏 → 项目详情 → 同步个人 GitHub 星标，需要 GITHUB_STAR_TOKEN 的 Starring 读写权限。","检查｜未配置时继续使用本地收藏；两种状态不同，不能混淆。"],"saved"],["fork","怎样创建真正的 GitHub Fork？",["准备｜按 fork 登记，管理 → 按保存方式管理 → Fork → 项目详情。","确认｜选择创建公开 Fork，先阅读公开可见风险；需要组织管理令牌具备相应 Administration 写、Contents 读权限。","核验｜创建是异步的，检查 GitHub 实际结果及目标 Actions 是否关闭；该功能尚未完整真实验收。"],"saved"],["mirror","怎样从零完成一次独立代码镜像？",["登记｜资源库 → 添加资源 → 独立镜像。","验证｜管理 → 独立镜像 → 项目详情 → 验证镜像；完成克隆验证后进入成功任务。","准备｜检查或准备私有目标，核对源、目标身份与 Actions 禁用状态。","推送｜明确确认正式推送，再核对运行状态和私有仓库分支、标签、代码。克隆成功不等于正式备份，禁止强推覆盖历史。"],"saved"],["update","上游有新提交，怎样安全同步？",["检查｜管理 → 独立镜像 → 项目详情 → 检查更新；也可打开监控 / 同步。","执行｜已有成功代码备份后选立即同步，或在代码备份 / 同步成功任务详情执行。","核对｜看实际推送步骤及目标引用；若发生历史改写、标签变化或冲突，保留旧备份并排查，不强推。"],"saved"],["offline","原项目消失后，如何从私有镜像恢复？",["前提｜只有实际保存并可读取的私有镜像数据才能脱离上游恢复。","操作｜成功代码备份任务 → 独立恢复验证工作流，填入源和目标，重新克隆、离线再克隆及核验对象。","证据｜guoapp 真实代码恢复已通过；仍不能保证其他项目、尚未同步提交、LFS 实体或未归档附件可恢复。"],"tasks"]]},{"id":"release","title":"发行文件与历史归档","icon":"archive","items":[["release-start","如何保存 IPA、APK、ZIP 等 Release 附件？",["前提｜先完成代码独立镜像，并确认有权备份发行文件。","路径｜管理 → 任务中心 → 发行文件备份 → 选项目和范围 → 确认。也可从成功代码任务进入。","验收｜打开发行归档历史核对发布清单和附件，软件只保存和校验，不执行附件。"],"release"],["release-scope","如何选择全部、最新或指定发行附件？",["全部｜按版本独立归档，每次最多100版。","最新正式版｜使用 GitHub latest，不含预发行。","指定｜选单个附件、一个版本或本页最多20个版本。","限制｜每任务尝试下载4 GiB、60分钟；每快照与单文件最多512 MiB，较大版本按附件拆分。"],"release"],["release-fail","发行归档失败、限流或超限时怎么办？",["定位｜发行归档历史 → 任务详情 → GitHub Actions，查看失败步骤。","处理｜限流、预算或时间不足时选择更少版本或单附件继续；超过512 MiB的单文件暂不直接支持。","保护｜已发布的成功快照保留；批次和单附件统一核验复用，草稿或未校验副本不算成功。"],"history"],["release-result","怎样核对并下载已归档附件？",["路径｜管理 → 发行归档历史 → 对应任务 → 核对归档。","查看｜下载 manifest.json，核对各版本、附件、原始文件名、大小、SHA-256 和实际链接。","恢复｜从独立私有镜像 Releases 下载文件并比对哈希；批次索引存在不代表全部附件完整。真实单附件恢复已抽样通过。"],"history"],["lfs","Git 镜像是否包含 Git LFS 大文件？",["原理｜普通 Git 镜像保存 LFS 指针，不保证实际大文件对象。","能力｜Vault Sync 支持已下载 LFS 对象的本地清点、校验、归档和恢复。","限制｜远端 LFS 下载、上传尚未启用；代码推送成功不能视作 LFS 已完整保存。"]]]},{"id":"tasks","title":"任务与故障排查","icon":"clock","items":[["task-state","如何理解任务状态和实际成功？",["待核对｜提交中、已受理或未知状态都不是完成；打开详情核对。","成功｜代码任务须确认实际正式推送；发行任务须核对实际发布和清单。","失败｜查看 Actions 日志，区分部分完成和失败；未知结果先核对，避免重复提交。"],"tasks"],["actions","提交任务后为什么还要核对运行结果？",["原因｜网站提交任务，GitHub Actions 异步执行，页面受理不是执行完成。","操作｜在详情打开工作流链接查看步骤，结束后点击核对。","异常｜若已有任务 ID 但找不到运行，先检查权限、额度和运行器状态，不反复提交。"],"tasks"],["cron","为什么自动调度关闭，如何手动替代？",["现状｜当前 RepoVault 自动调度关闭，原记录显示 Cloudflare 免费 Cron 名额已满。","替代｜使用手动检查、立即同步及手动 Index 快照。","原则｜释放名额或另行选择调度方式需要评估并确认，不自动付费或删除其他 Worker 触发器。"],"saved"],["diag","连接失败、401、403 或 404 怎么排查？",["路径｜设置 → 账户与安全 → 服务连接诊断 → 检查连接。","判断｜401 常见为授权错误；403 可能权限或限流；404 可能不存在或无权访问。","边界｜读取成功不证明写权限或任务触发成功；不要公开令牌和访问密钥。"]]]},{"id":"security","title":"登录、外观与数据安全","icon":"settings","items":[["login","为什么网站有两层登录验证？",["第一层｜Cloudflare Access（如启用）保护网站入口。","第二层｜RepoVault 独立访问密钥保护管理 API，两层会话分别过期。","设置｜登录时可选本次会话、1天、7天、30天或自定义1–90天；清除 Cookie 或任一层到期可能需重登。"]],["duration","怎样更改登录期限并安全退出？",["路径｜设置 → 账户与安全 → 登录与安全；退出并重新设置期限。","安全｜退出撤销当前 RepoVault 会话，修改服务端访问密钥使旧会话失效。","建议｜共享设备选本次浏览器会话（服务端最长12小时）。"]],["theme","如何调整主题并安装到 iPhone 主屏幕？",["配色｜设置 → 外观，跟随系统、浅色或深色；另选预设低饱和主题或自定义 HEX。","安装｜iPhone Safari 分享 → 添加到主屏幕；图标未更新时可重新添加。","隐私｜外观仅保存在当前设备；主屏幕应用与 Safari 登录状态可能独立，不离线缓存私人资源和密钥。"]],["backup","怎样保存资源库自身的业务数据？",["本地｜设置 → 账户与安全 → 数据备份与恢复 → 下载完整业务 JSON；最多2000行、1 MiB，超限不截断。","独立索引｜资源库 → 更多 → 独立索引备份 → 生成预览 → 核对摘要 → 下载或在已有专用令牌下确认上传。","区别｜业务档案含分类、标签、备注、任务记录等，不含 Token、会话、Git 对象或实际附件；请妥善保存。"],"backup"],["restore","如何安全恢复业务资料而不覆盖现有记录？",["路径｜设置 → 账户与安全 → 数据备份与恢复 → 选择 JSON → 校验并预览。","确认｜只恢复缺失资源；已有记录不覆盖，新项目默认暂停；历史任务不会重放。","校验｜SHA-256 检测意外变化，不等于加密或数字签名；可通过 Index 历史快照比较并恢复缺失记录。"],"backup"],["audit","在哪里查看操作日志，它能证明什么？",["路径｜设置 → 账户与安全 → 操作日志。","用途｜查看登记、修改、任务提交及核对等管理动作，辅助追踪故障。","边界｜尽力记录、不保存请求正文和密钥；不是不可篡改审计，也不证明远程执行成功。"],"audit"]]},{"id":"about","title":"关于与项目说明","icon":"grid","items":[["repos","三个关联仓库各自承担什么职责？",["RepoVault｜网站、API、D1 和用户管理界面。","Vault Sync｜独立 Git 镜像、发行归档、校验与恢复执行器。","OpenSource Index｜独立私有业务快照、历史对比、非覆盖恢复和核验证据。","入口｜设置 → 相关；三者职责不同，Index 不是第二个实时数据库。"]],["status","当前哪些能力已验收，哪些仍有限制？",["已验收｜v1.0.0 已正式发布；guoapp 真实 Git 增量、独立代码恢复、单附件恢复抽样和 Index 隔离恢复通过。","未完成｜历史附件续备、手机端完整验收、生产证据保存仍需确认；不能把抽样当成全部完整。","限制｜自动调度关闭、远端 LFS 未启用、远程 Star/Fork 需授权。详见 README 和正式验收报告。"]]]}];
const helpFormat="https://github.com/OWNER/REPO;分类=分类名称;标签=标签1|标签2;方式=star;备注=项目用途";
const helpExample="https://github.com/ollama/ollama;分类=人工智能;标签=LLM|本地AI;方式=star;备注=本地模型运行工具"+String.fromCharCode(10)+"https://github.com/vinzent03/obsidian-git;分类=笔记管理;标签=Obsidian|Git;方式=star;备注=笔记版本管理";
function findHelp(query){
 const terms=query.trim().toLowerCase().split(" ").filter(Boolean);
 return helpGroups.flatMap(g=>g.items.map(item=>({group:g,item}))).filter(({group,item})=>terms.every(t=>[group.title,item[1],...item[2],item[4]==="prompt"?aiImportPrompt:"",item[4]==="format"?helpFormat:""].join(" ").toLowerCase().includes(t)));
}
function openHelp(group=null,question=null){
 showPage("settings");openSettings("help");helpGroup=group;helpQuestion=question;
 $("help-search").value="";renderHelp();window.scrollTo(0,0);
}
function helpBack(){
 helpEpoch++;
 if(helpQuestion){helpQuestion=null;renderHelp();}
 else if(helpGroup||$("help-search").value){helpGroup=null;$("help-search").value="";renderHelp();}
 else openSettings("main");
 window.scrollTo(0,0);
}
function helpRow(title,desc,action){
 const row=el("button",undefined,"help-row"),body=el("span");
 body.append(el("strong",title));if(desc)body.append(el("small",desc,"muted"));
 row.append(body,iconNode("chevron"));row.onclick=action;return row;
}
function helpGo(target){
 if(target==="home"){showPage("home");return;}
 if(target==="search"){openGlobalSearch();return;}
 if(["add","bulk","export"].includes(target)){showPage("resources");if(target==="add")clearEdit();openResource({add:"form",bulk:"bulk",export:"export"}[target]);return;}
 if(target==="saved"){showPage("manage");return;}
 if(target==="release"){startArchive();return;}
 if(target==="tasks"){showPage("manage");return;}if(target==="history"){openJobs("archive");showPage("jobs");loadJobs();return;}
 if(target==="library"){showPage("resources");openLibrary();return;}
 if(target==="index"){showPage("resources");openResource("index");return;}
 if(target==="backup"||target==="audit"){openSettings(target);if(target==="audit")loadAudit(false);}
}
function helpCopy(box,label,value){
 const pre=el("pre",value,"help-code"),b=el("button",label),notice=$("help-notice");
 b.onclick=async()=>{const seq=helpEpoch;try{await navigator.clipboard.writeText(value);if(seq===helpEpoch)notice.textContent="已复制";}catch{if(seq===helpEpoch)notice.textContent="无法自动复制，请长按上方文本手动复制。";}};
 box.append(pre,b);
}
function renderHelp(){
 helpEpoch++;const root=$("help-content"),search=$("help-search"),q=search.value.trim();
 root.replaceChildren();$("help-notice").textContent="";$("help-search-box").hidden=Boolean(helpQuestion);
 const group=helpGroups.find(g=>g.id===helpGroup);
 $("settings-back").textContent=helpQuestion?"‹ 返回问题列表":group||q?"‹ 返回帮助中心":"‹ 返回设置";
 const item=group?.items.find(i=>i[0]===helpQuestion);
 if(item){
  $("help-title").textContent=item[1];$("help-subtitle").textContent="帮助与常见问题 / "+group.title;
  const article=el("article",undefined,"panel help-answer");article.append(el("h3","解答"));
  const steps=el("div",undefined,"help-steps");
  for(const p of item[2]){const card=el("div",undefined,"help-step"),i=p.indexOf("｜");if(i>0){card.append(el("strong",p.slice(0,i)),el("p",p.slice(i+1)));}else card.append(el("p",p));steps.append(card);}article.append(steps);
  if(item[4]==="format"){article.append(el("h3","标准格式"));helpCopy(article,"复制标准格式",helpFormat);article.append(el("h3","示例"));helpCopy(article,"复制示例",helpExample);}
  if(item[4]==="prompt"){article.append(el("h3","可直接交给 AI 的提示词"));helpCopy(article,"复制 AI 提示词",aiImportPrompt);}
  if(item[3]){const b=el("button","前往对应功能 ›","primary");b.onclick=()=>helpGo(item[3]);article.append(b);}
  root.append(article);
  const related=el("div",undefined,"panel help-list");related.append(el("h3","相关问题"));
  for(const next of group.items.filter(x=>x[0]!==item[0]))related.append(helpRow(next[1],"",()=>{helpQuestion=next[0];renderHelp();window.scrollTo(0,0);}));
  root.append(related);return;
 }
 $("help-title").textContent=q?"搜索结果":group?group.title:"帮助与常见问题";
 $("help-subtitle").textContent=q?"在全部使用指南中搜索":group?"选择问题查看详细解答":"使用指南、常见问题与故障排查";
 if(q||group){
  const matches=q?findHelp(q):group.items.map(item=>({group,item}));
  const list=el("div",undefined,"panel help-list");list.append(el("p",matches.length+" 个问题","muted"));
  for(const row of matches)list.append(helpRow(row.item[1],q?row.group.title:"",()=>{helpGroup=row.group.id;helpQuestion=row.item[0];renderHelp();window.scrollTo(0,0);}));
  if(!matches.length)list.append(el("p","未找到相关问题，请换个关键词。","muted"));root.append(list);return;
 }
 const featured=el("div",undefined,"panel help-list");featured.append(el("h3","从这里开始"),el("p","先阅读完整使用流程，再按需要查看具体操作。","muted"));
 for(const [g,id] of [["start","workflow"],["start","first"],["resources","ai"],["resources","syntax"],["save","mirror"],["release","release-start"]]){
  const section=helpGroups.find(x=>x.id===g),entry=section.items.find(x=>x[0]===id);featured.append(helpRow(entry[1],"",()=>{helpGroup=g;helpQuestion=id;renderHelp();window.scrollTo(0,0);}));
 }
 root.append(featured);
 const menu=el("div",undefined,"section-menu");for(const g of helpGroups)menu.append(menuTile(g.title,g.icon,g.items.length+" 个问题",()=>{helpGroup=g.id;renderHelp();window.scrollTo(0,0);}));root.append(menu);
}
$("help-open").onclick=()=>openHelp();
$("bulk-help").onclick=()=>openHelp("resources","syntax");
$("help-search").oninput=()=>{helpGroup=null;helpQuestion=null;renderHelp();};

let inventoryEpoch=0,inventoryBusy=false;
let syncStatusEpoch=0,syncStatusBusy=false;
let coverageEpoch=0;
function clearIndexPreview(){
 coverageEpoch++;$("coverage-list").replaceChildren();$("coverage-pager").replaceChildren();$("coverage-notice").textContent="";
 syncStatusEpoch++;syncStatusBusy=false;$("sync-status-summary").replaceChildren();$("release-watch-list").replaceChildren();$("release-watch-pager").replaceChildren();$("sync-status-notice").textContent="";$("sync-status-check").disabled=false;
 inventoryEpoch++;inventoryBusy=false;$("inventory-list").replaceChildren();$("inventory-pager").replaceChildren();$("inventory-notice").textContent="";
 indexEpoch++;indexConnectionEpoch++;indexHistoryEpoch++;indexHistoryRows=[];indexDetailData=null;indexRestoreBusy=false;$("index-history-list").replaceChildren();$("index-history-pager").replaceChildren();$("index-history-notice").textContent="";indexData=null;indexBusy=false;$("index-connect").disabled=false;$("index-connection-status").textContent="尚未检查专用令牌";$("index-sync-result").replaceChildren();$("index-sync").disabled=true;$("index-summary").replaceChildren();$("index-notice").textContent="";$("index-preview").disabled=false;$("index-download").disabled=true;
}





function summarizeCoverage(releases,records,complete){
 const index=new Map(),objects=new Map();
 for(const r of records){
  if(r.state!=="metadata_verified"||r.kind!=="snapshot")continue;
  for(const a of r.assets){
   const key=a.release_id+":"+a.asset_id;
   if(!index.has(key))index.set(key,[]);
   index.get(key).push(a);
   const object=a.archive_release_id+":"+a.archive_asset_id;
   if(!objects.has(object))objects.set(object,a.size);
  }
 }
 const counts={verified:0,unmatched:0,unknown:0,total:0,bytes:0,verifiedBytes:0,remoteBytes:[...objects.values()].reduce((a,b)=>a+b,0),remoteCopies:objects.size,complete:0,partial:0,unconfirmed:0,noAssets:0};
 const versions=releases.map(r=>{
  const assets=r.assets.map(a=>{
   const matches=index.get(r.id+":"+a.id)||[];
   const match=typeof a.digest==="string"&&/^[a-f0-9]{64}$/.test(a.digest)&&matches.find(m=>m.sha256===a.digest&&m.size===a.size);
   const state=match?"verified":!complete||!a.digest?"unknown":"unmatched";
   counts[state]++;counts.total++;counts.bytes+=a.size;if(match)counts.verifiedBytes+=a.size;
   return {...a,state,evidence:match||null};
  });
  const verified=assets.filter(a=>a.state==="verified").length;
  const state=!r.assetsComplete?"unconfirmed":!assets.length?"noAssets":verified===assets.length?"complete":verified?"partial":"unconfirmed";
  counts[state]++;
  return {...r,assets,state,verified};
 });
 return {counts,versions,complete};
}
function coverageActive(){return authenticated&&currentPage==="resources"&&resourceView==="coverage";}
$("coverage-open").onclick=()=>{openResource("coverage");loadCoverageProjects(0);};
$("coverage-back").onclick=()=>openResource("index");
async function loadCoverageProjects(offset){
 if(!coverageActive())return;
 const seq=++coverageEpoch,session=sessionEpoch,valid=()=>seq===coverageEpoch&&session===sessionEpoch&&coverageActive(),list=$("coverage-list"),pager=$("coverage-pager"),notice=$("coverage-notice");
 list.replaceChildren();pager.replaceChildren();notice.textContent="读取已备份项目…";
 try{const d=await jobRequest("/api/inventory-projects?offset="+offset);if(!valid())return;
 for(const j of d.projects)list.append(compactRow(j.source,"附件覆盖率与恢复",()=>scanCoverage(j,offset)));
 notice.textContent=d.projects.length?"选择项目开始只读扫描":"暂无已确认的代码备份项目";
 if(offset){const b=el("button","上一页");b.onclick=()=>loadCoverageProjects(Math.max(0,offset-12));pager.append(b);}
 if(d.nextOffset!==null){const b=el("button","下一页");b.onclick=()=>loadCoverageProjects(d.nextOffset);pager.append(b);}
 }catch(e){if(valid())notice.textContent=e.message;}
}
async function scanCoverage(j,offset){
 if(!coverageActive())return;
 const seq=++coverageEpoch,session=sessionEpoch,valid=()=>seq===coverageEpoch&&session===sessionEpoch&&coverageActive(),list=$("coverage-list"),pager=$("coverage-pager"),notice=$("coverage-notice");
 list.replaceChildren();pager.replaceChildren();list.append(el("h3",j.source));
 const back=el("button","‹ 返回项目 / 停止扫描");back.onclick=()=>loadCoverageProjects(offset);list.append(back);
 const records=[],versions=[],seenRemote=new Set(),seenRelease=new Set(),issues=[];
 let remoteComplete=true,upstreamComplete=true,remotePage=1,upstreamPage=1,assetCount=0,repositoryId=null,code=null;
 const note=s=>{if(issues.length<12)issues.push(s);};
 try{
 while(remotePage&&remotePage<=20){
  notice.textContent="核验私有归档 · 第 "+remotePage+" 页";
  const d=await jobRequest("/api/inventory?id="+j.resource_id+"&page="+remotePage);if(!valid())return;
  if(d.body.source!==j.source||d.body.target!==j.target||(repositoryId!==null&&repositoryId!==d.body.repositoryId))throw Error("镜像身份变化");
  repositoryId=d.body.repositoryId;code=d.body.code;
  for(const row of d.body.records){
   if(seenRemote.has(row.id)){remoteComplete=false;note("远端分页期间记录变化");continue;}
   seenRemote.add(row.id);records.push(row);
   if(row.state==="unknown"){remoteComplete=false;note("存在待核验归档");}
  }
  remotePage=d.body.nextPage;if(d.body.limitReached)remoteComplete=false;
 }
 if(remotePage){remoteComplete=false;note("私有归档达到100条 Release 上限");}
 }catch(e){remoteComplete=false;note("私有归档："+e.message);}
 if(!valid())return;
 try{
 while(upstreamPage&&upstreamPage<=5){
  notice.textContent="读取公开发行版 · 第 "+upstreamPage+" 页";
  const d=await jobRequest("/api/archive-catalog/"+j.resource_id+"?page="+upstreamPage);if(!valid())return;
  if(d.source!==j.source)throw Error("上游身份变化");
  for(const v of d.releases){
   if(seenRelease.has(v.id)){upstreamComplete=false;note("上游分页期间记录变化");continue;}
   seenRelease.add(v.id);
   const row={...v,assets:[],assetsComplete:true};versions.push(row);
   let page=1;const seen=new Set();
   try{while(page&&page<=5&&assetCount<500){
    notice.textContent="读取 "+v.tag+" 附件 · 已扫描 "+assetCount+" 个";
    const a=await jobRequest("/api/archive-catalog/"+j.resource_id+"?release="+v.id+"&page="+page);if(!valid())return;
    if(a.source!==j.source||a.release!==v.id)throw Error("发行身份变化");
    for(const file of a.assets){
     if(seen.has(file.id)||assetCount>=500){row.assetsComplete=false;upstreamComplete=false;continue;}
     seen.add(file.id);row.assets.push(file);assetCount++;
    }
    page=a.next;
   }
   if(page){row.assetsComplete=false;upstreamComplete=false;note("附件分页或500文件预算达到上限");}
   }catch(e){row.assetsComplete=false;upstreamComplete=false;note(v.tag+"："+e.message);}
   if(assetCount>=500){upstreamComplete=false;break;}
  }
  upstreamPage=d.next;if(assetCount>=500)break;
 }
 if(upstreamPage){upstreamComplete=false;note("上游发行版扫描达到100版或附件预算");}
 }catch(e){upstreamComplete=false;note("上游发行："+e.message);}
 if(!valid())return;
 const d=summarizeCoverage(versions,records,remoteComplete&&upstreamComplete),c=d.counts;
 list.append(el("p",d.complete?"已遍历本次可见发行与归档列表（非原子快照）":"扫描不完整；未匹配附件按待核验处理","muted"),
 el("strong","附件 "+c.verified+" / "+c.total+" 已核验"+(d.complete&&c.total?" · "+Math.round(c.verified/c.total*100)+"%":"")),
 el("p","未找到匹配 "+c.unmatched+" · 待核验 "+c.unknown),
 el("p","发行版：完整 "+c.complete+" · 部分 "+c.partial+" · 待核验 "+c.unconfirmed+" · 无附件 "+c.noAssets),
 el("p","当前附件容量 "+(c.bytes/1048576).toFixed(2)+" MiB · 已匹配 "+(c.verifiedBytes/1048576).toFixed(2)+" MiB"),
 el("p","已扫描私有附件副本 "+c.remoteCopies+" · "+(c.remoteBytes/1048576).toFixed(2)+" MiB（含不同归档的重复内容）","muted"));
 if(code)list.append(el("p",code.state==="default_ref_verified"?"默认分支 "+code.defaultBranch+" · "+code.sha.slice(0,12):"默认分支待核验","muted"));
 for(const issue of issues)list.append(el("p",issue,"muted"));
 const selected=new Set(),retry=el("button","续备所选版本（0）","primary");retry.disabled=true;
 retry.onclick=()=>{if(valid()&&selected.size)submitRelease(j,0,0,"所选 "+selected.size+" 个待核验/未匹配版本",[...selected]);};list.append(retry);
 const pending=d.versions.filter(v=>v.assets.some(a=>a.state!=="verified")||!v.assetsComplete);
 const auto=el("button","选择前20个待处理版本");auto.disabled=!pending.length;
 const inputs=new Map();
 function update(){retry.disabled=!selected.size;retry.textContent="续备所选版本（"+selected.size+"）";}
 auto.onclick=()=>{selected.clear();for(const v of pending.slice(0,20))selected.add(v.id);for(const [id,input] of inputs)input.checked=selected.has(id);update();};list.append(auto);
 for(const v of d.versions){
 const card=el("article",undefined,"repo"),details=el("details");
 details.append(el("summary",v.tag+" · "+v.verified+"/"+v.assets.length+" 已核验"+(v.assetsComplete?"":" · 未扫描完整")));
 for(const a of v.assets){
 const line=el("div",undefined,"detail-card");
 line.append(el("p",a.name+" · "+(a.size/1048576).toFixed(2)+" MiB"),el("p",a.state==="verified"?"SHA-256 已匹配":a.state==="unmatched"?"未找到当前摘要的匹配副本":"待核验（无上游哈希或扫描不完整）","muted"));
 if(a.evidence){const link=el("a","查看归档");link.href=a.evidence.url;link.target="_blank";link.rel="noopener noreferrer";line.append(link);}
 details.append(line);
 }
 if(!v.assets.length)details.append(el("p","无可见附件；不代表发行元数据已经归档。","muted"));
 card.append(details);
 if(pending.includes(v)){const label=el("label"),check=el("input");check.type="checkbox";check.setAttribute("aria-label","续备 "+v.tag);inputs.set(v.id,check);
 check.onchange=()=>{if(check.checked&&selected.size>=20){check.checked=false;notice.textContent="每批最多20个版本";return;}if(check.checked)selected.add(v.id);else selected.delete(v.id);update();};
 label.append(check,el("span"," 选择此版本续备"));card.append(label);}
 list.append(card);
 }
 const recover=el("button","独立恢复验证 ›");recover.onclick=()=>{if(valid())renderRecoveryLinks(j,list);};list.append(recover);
 notice.textContent="扫描结束。覆盖率仅依据当前上游摘要与已核验远端清单。";
}
function renderRecoveryLinks(j,list){
 const card=el("article",undefined,"repo detail-card");
 card.append(el("h3","独立恢复验收"),el("p","在 GitHub Actions 手动运行，只读私有镜像，不依赖上游。任务可能消耗免费额度。"),el("pre",["source: "+j.source,"target: "+j.target].join(String.fromCharCode(10)),"help-code"));
 for(const [name,path] of [["Git 代码独立恢复","recovery-check.yml"],["发行附件实际下载与恢复","release-recovery.yml"]]){
 const a=el("a",name);a.href="https://github.com/OpenSource-Vault/vault-sync/actions/workflows/"+path;a.target="_blank";a.rel="noopener noreferrer";card.append(el("p"),a);
 }
 card.append(el("p","发行恢复另需选择已发布归档 tag；批次索引不是附件备份。实际结果以运行日志为准。","muted"));list.append(card);
}

function syncStatusActive(){return authenticated&&currentPage==="resources"&&resourceView==="sync-status";}
$("sync-status-open").onclick=()=>{openResource("sync-status");loadSyncStatus(0);};
$("sync-status-back").onclick=()=>openResource("index");
$("sync-status-preview").onclick=()=>{openResource("index");$("index-preview").click();};
function showSyncStatus(s){
 const states={unchecked:"尚未检查",checking:"检查中或待核对",current:"当前内容已备份",changed:"当前内容需要备份",saved:"已保存",unchanged:"相同内容已存在",reconciled:"远端已核对",unknown:"待核验"};
 const box=$("sync-status-summary");
 box.replaceChildren(el("strong",states[s.state]||"待核验"),el("p",s.detail||"请先检查当前数据","muted"),el("p","最近尝试："+(s.checked_at?new Date(s.checked_at*1000).toLocaleString():"无")),el("p","最近确认："+(s.verified_at?new Date(s.verified_at*1000).toLocaleString():"无")));
 if(s.verified_digest)box.append(el("p","已核验内容摘要 "+s.verified_digest.slice(0,16)+"…","muted"));
}
async function loadSyncStatus(offset){
 if(!syncStatusActive()||syncStatusBusy)return;
 const seq=++syncStatusEpoch,session=sessionEpoch,valid=()=>seq===syncStatusEpoch&&session===sessionEpoch&&syncStatusActive(),notice=$("sync-status-notice"),list=$("release-watch-list"),pager=$("release-watch-pager");
 list.replaceChildren();pager.replaceChildren();notice.textContent="读取同步记录…";
 try{
 const state=await jobRequest("/api/sync-status");if(!valid())return;showSyncStatus(state);
 const data=await jobRequest("/api/release-watch?offset="+offset);if(!valid())return;
 notice.textContent=data.projects.length?"选择项目检查最新正式发行版":"暂无已成功备份的镜像项目";
 for(const j of data.projects){
 const card=el("article",undefined,"repo"),w=j.watch;
 const labels={baseline:"首次基准",unchanged:"无待确认变化",changed:"最新正式版已变化",unknown:"待核验",checking:"检查中"};
 card.append(el("strong",j.source),el("p",labels[w?.state]||"未检查","muted"));
 if(w){card.append(el("p","基准："+(w.baseline_tag||"未知")+" · 最近观察："+(w.latest_tag||"未知")),el("p",w.detail||"","muted"));if(w.checked_at)card.append(el("p",new Date(w.checked_at*1000).toLocaleString(),"muted"));}
 async function action(path,body){
 if(!valid()||syncStatusBusy)return;
 syncStatusBusy=true;notice.textContent="正在处理…";
 try{await jobRequest(path,body);if(!valid())return;syncStatusBusy=false;await loadSyncStatus(offset);}
 catch(e){if(valid())notice.textContent=e.message;}
 finally{if(valid())syncStatusBusy=false;}
 }
 const check=el("button","检查最新正式版");check.onclick=()=>action("/api/release-check?id="+j.resource_id,{});card.append(check);
 if(w?.state==="changed"){const ack=el("button","确认已读提醒");ack.onclick=()=>action("/api/release-ack?id="+j.resource_id,{revision:w.revision,latestId:w.latest_id});card.append(ack);}
 list.append(card);
 }
 if(offset){const b=el("button","上一页");b.onclick=()=>loadSyncStatus(Math.max(0,offset-12));pager.append(b);}
 if(data.nextOffset!==null){const b=el("button","下一页");b.onclick=()=>loadSyncStatus(data.nextOffset);pager.append(b);}
 }catch(e){if(valid())notice.textContent=e.message;}
}
$("sync-status-check").onclick=async()=>{
 if(!syncStatusActive()||syncStatusBusy)return;
 const seq=syncStatusEpoch,session=sessionEpoch,valid=()=>seq===syncStatusEpoch&&session===sessionEpoch&&syncStatusActive();
 syncStatusBusy=true;$("sync-status-check").disabled=true;
 try{const s=await jobRequest("/api/sync-check",{});if(valid())showSyncStatus(s);}
 catch(e){if(valid())$("sync-status-notice").textContent=e.message;}
 finally{if(valid()){syncStatusBusy=false;$("sync-status-check").disabled=false;}}
};

function inventoryActive(){return authenticated&&currentPage==="resources"&&resourceView==="inventory";}
$("inventory-open").onclick=()=>{openResource("inventory");loadInventoryProjects(0);};
$("inventory-back").onclick=()=>openResource("index");
async function loadInventoryProjects(offset){
 if(!inventoryActive()||inventoryBusy)return;
 const seq=++inventoryEpoch,session=sessionEpoch,list=$("inventory-list"),pager=$("inventory-pager"),notice=$("inventory-notice");
 list.replaceChildren();pager.replaceChildren();notice.textContent="读取已备份项目…";
 try{const d=await jobRequest("/api/inventory-projects?offset="+offset);
 if(seq!==inventoryEpoch||session!==sessionEpoch||!inventoryActive())return;
 notice.textContent=d.projects.length?"选择需要核验的项目":"暂无已成功推送的镜像项目";
 for(const j of d.projects)list.append(compactRow(j.source,"核验 Git 与发行附件",()=>loadInventory(j,1,offset)));
 if(offset){const b=el("button","上一页");b.onclick=()=>loadInventoryProjects(Math.max(0,offset-12));pager.append(b);}
 if(d.nextOffset!==null){const b=el("button","下一页");b.onclick=()=>loadInventoryProjects(d.nextOffset);pager.append(b);}
 }catch(e){if(seq===inventoryEpoch&&session===sessionEpoch)notice.textContent=e.message;}
}
async function loadInventory(j,page,offset){
 if(!inventoryActive()||inventoryBusy)return;
 const seq=++inventoryEpoch,session=sessionEpoch,list=$("inventory-list"),pager=$("inventory-pager"),notice=$("inventory-notice"),valid=()=>seq===inventoryEpoch&&session===sessionEpoch&&inventoryActive();
 list.replaceChildren();pager.replaceChildren();notice.textContent="正在读取并核验远端清单…";
 const back=el("button","‹ 返回项目");back.onclick=()=>loadInventoryProjects(offset);list.append(back);
 try{const d=await jobRequest("/api/inventory?id="+j.resource_id+"&page="+page);if(!valid())return;
 list.append(el("h3",d.body.source),el("p","私有镜像："+d.body.target,"muted"),el("p",d.body.code.state==="default_ref_verified"?"默认分支已确认："+d.body.code.defaultBranch+" · "+d.body.code.sha.slice(0,12):"默认分支待核验"),el("p","第 "+page+" 页 · 核验 "+d.counts.verified+" 个归档 · 草稿 "+d.counts.drafts+" · 待核验 "+d.counts.unknown),el("p","本页附件副本 "+d.counts.assets+" · "+(d.counts.bytes/1048576).toFixed(2)+" MiB（可能含重复副本）","muted"));
 for(const row of d.body.records){
 const card=el("article",undefined,"repo");card.append(el("strong",row.tag),el("p",row.state==="metadata_verified"?(row.kind==="batch_index"?"批次索引已核验 · 不代表附件完整":"清单及远端摘要已核验"):row.state==="draft"?"草稿 · 未保存确认":"待核验 · "+row.reason,"muted"));
 if(row.releases.length)card.append(el("p",row.releases.map(x=>x.tag).join(" · "),"muted"));
 for(const a of row.assets){const details=el("details");details.append(el("summary",a.name+" · "+(a.size/1048576).toFixed(2)+" MiB"),el("p",a.release_tag+" · 附件 #"+a.asset_id),el("pre",a.sha256,"help-code"));const link=el("a","打开私有归档");link.href=a.url;link.target="_blank";link.rel="noopener noreferrer";details.append(link);card.append(details);}
 list.append(card);
 }
 if(!d.body.records.length)list.append(el("p","本页暂无符合归档命名的发行记录；不代表未备份。","muted"));
 const save=el("button","保存本页核验证据至 Index","primary");
 save.disabled=!d.counts.verified&&d.body.code.state!=="default_ref_verified";
 save.onclick=async()=>{if(!valid()||inventoryBusy)return;
 if(!await askAction("保存核验证据","将本页镜像与发行附件清单保存到私有 OpenSource Index，不上传附件实体。确认？")||!valid()||inventoryBusy)return;
 inventoryBusy=true;save.disabled=true;
 try{const result=await jobRequest("/api/inventory-save",{confirm:"OpenSource-Vault/opensource-index",resourceId:j.resource_id,page,contentSha256:d.contentSha256});if(!valid())return;notice.textContent=result.state==="unchanged"?"相同清单已存在":"清单已保存并回读核验";const a=el("a","查看 Index 清单");a.href=result.url;a.target="_blank";a.rel="noopener noreferrer";list.append(a);}
 catch(e){if(valid())notice.textContent=e.message;}finally{if(valid()){inventoryBusy=false;save.disabled=false;}}};
 list.append(save);
 if(page>1){const b=el("button","上一页");b.onclick=()=>loadInventory(j,page-1,offset);pager.append(b);}
 if(d.body.nextPage){const b=el("button","下一页");b.onclick=()=>loadInventory(j,d.body.nextPage,offset);pager.append(b);}
 notice.textContent="核验完成：远端摘要核对不等同于下载所有字节或独立恢复。";
 }catch(e){if(valid())notice.textContent=e.message;}
}

function indexHistoryActive(){return authenticated&&currentPage==="resources"&&resourceView==="index-history";}
$("index-history-open").onclick=()=>{openResource("index-history");loadIndexHistory(1);};
$("index-history-back").onclick=()=>openResource("index");
$("index-history-refresh").onclick=()=>loadIndexHistory(1);
async function loadIndexHistory(page){
 if(!indexHistoryActive()||indexRestoreBusy)return;
 const seq=++indexHistoryEpoch,session=sessionEpoch;
 indexDetailData=null;indexHistoryRows=[];indexHistoryPage=page;
 const list=$("index-history-list"),pager=$("index-history-pager"),notice=$("index-history-notice");
 list.replaceChildren();pager.replaceChildren();notice.textContent="读取私有仓库提交历史…";
 try{
 const data=await jobRequest("/api/index-history?page="+page);
 if(seq!==indexHistoryEpoch||session!==sessionEpoch||!indexHistoryActive())return;
 indexHistoryRows=data.entries;
 notice.textContent=data.entries.length?"选择快照查看校验与恢复预检。":"本页暂无快照提交记录。";
 if(data.limitReached)notice.textContent+=" 已到历史读取上限，更多请在 GitHub 查看。";
 for(const row of data.entries){
 const state={added:"新增",modified:"修改",removed:"删除",renamed:"重命名",copied:"复制",changed:"变化",unchanged:"未变"}[row.change]||row.change;
 list.append(compactRow(row.digest.slice(0,16)+"…",row.committedAt.replace("T"," ").replace("Z"," UTC")+" · "+state,()=>loadIndexDetail(row)));
 }
 if(page>1){const b=el("button","上一页");b.onclick=()=>loadIndexHistory(page-1);pager.append(b);}
 if(data.nextPage!==null){const b=el("button","下一页");b.onclick=()=>loadIndexHistory(data.nextPage);pager.append(b);}
 }catch(e){if(seq===indexHistoryEpoch&&session===sessionEpoch)notice.textContent=e.message;}
}
async function loadIndexDetail(row){
 if(!indexHistoryActive()||indexRestoreBusy)return;
 const seq=++indexHistoryEpoch,session=sessionEpoch,list=$("index-history-list"),notice=$("index-history-notice");
 indexDetailData=null;list.replaceChildren();$("index-history-pager").replaceChildren();
 const back=el("button","‹ 返回历史列表");back.onclick=()=>loadIndexHistory(indexHistoryPage);list.append(back);
 const commit=el("a","查看历史提交");commit.href=row.url;commit.target="_blank";commit.rel="noopener noreferrer";list.append(commit);
 notice.textContent="核验当前远端快照…";
 try{
 const item=await jobRequest("/api/index-detail?digest="+row.digest);
 if(seq!==indexHistoryEpoch||session!==sessionEpoch||!indexHistoryActive())return;
 indexDetailData=item;
 list.append(el("strong","当前快照校验通过"),el("p","生成时间："+item.createdAt),el("p","资源："+item.preview.counts.resources+" · 可补入："+item.preview.add+" · 已存在："+item.preview.skip),el("p","分类 / 标签 / 置顶配置：待补入 "+(item.preview.preferencesAdd||0)+" · 保留 "+(item.preview.preferencesSkip||0)),el("p","原始 SHA-256","muted"),el("pre",item.sha256,"help-code"));
 const download=el("button","下载此快照");download.onclick=()=>{
 if(!indexHistoryActive()||indexDetailData!==item)return;
 const url=URL.createObjectURL(new Blob([JSON.stringify(item.backup)],{type:"application/json"})),a=document.createElement("a");a.href=url;a.download="repovault-index-"+item.contentSha256+".json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
 };list.append(download);
 const diff=el("div"),compare=el("button","与当前资源库对比");
 const choice=el("div");for(const other of [...new Map(indexHistoryRows.filter(x=>x.digest!==row.digest&&x.change!=="removed").map(x=>[x.digest,x])).values()].slice(0,6)){
 const b=el("button","对比 "+other.digest.slice(0,12)+"…");b.onclick=()=>compareIndex(other.digest);choice.append(b);}
 async function compareIndex(other){
 if(!indexHistoryActive()||indexDetailData!==item)return;
 const marker=++indexConnectionEpoch;diff.replaceChildren(el("p","正在比较…","muted"));
 try{const d=await jobRequest("/api/index-compare?base="+row.digest+"&other="+other);
 if(seq!==indexHistoryEpoch||marker!==indexConnectionEpoch||session!==sessionEpoch||indexDetailData!==item)return;
 diff.replaceChildren(el("strong","资源变化（所选快照 → 对比目标）"),el("p","新增 "+d.counts.added+" · 缺失 "+d.counts.missing+" · 修改 "+d.counts.changed),el("p","资源库配置变化 "+(d.counts.preferencesChanged||0)));
 for(const url of d.added)diff.append(el("p","＋ "+url));
 for(const url of d.missing)diff.append(el("p","－ "+url));
 for(const x of d.changed)diff.append(el("p",x.url+" · "+x.fields.join(" / ")));
 if(d.truncated)diff.append(el("p","每类仅展示前50项，完整计数见上方。","muted"));
 }catch(e){if(seq===indexHistoryEpoch&&marker===indexConnectionEpoch&&session===sessionEpoch)diff.replaceChildren(el("p",e.message));}
 }
 compare.onclick=()=>compareIndex("current");list.append(compare,choice,diff);
 const restore=el("button","恢复缺失资源与配置","primary");restore.disabled=item.preview.add===0&&!(item.preview.preferencesAdd>0);
 restore.onclick=async()=>{
 if(indexRestoreBusy||!indexHistoryActive()||indexDetailData!==item)return;
 if(!await askAction("恢复缺失资源","仅补入缺失资源与配置，新资源全部暂停，不覆盖已有记录，不重放历史任务。确认恢复？")||seq!==indexHistoryEpoch||session!==sessionEpoch||indexRestoreBusy||indexDetailData!==item)return;
 indexRestoreBusy=true;restore.disabled=true;notice.textContent="重新校验并恢复…";
 try{const result=await jobRequest("/api/index-restore",{digest:row.digest,confirm:item.sha256});
 if(seq!==indexHistoryEpoch||session!==sessionEpoch)return;
 notice.textContent="已恢复 "+result.inserted+" 条（暂停），保留原有 "+result.skipped+" 条；配置新增 "+(result.preferencesInserted||0)+"。";await loadRegistry();
 }catch(e){if(seq===indexHistoryEpoch&&session===sessionEpoch){notice.textContent=e.message;restore.disabled=false;}}
 finally{if(seq===indexHistoryEpoch&&session===sessionEpoch)indexRestoreBusy=false;}
 };list.append(el("p","历史任务仅供参考；恢复不覆盖原记录。","muted"),restore);
 notice.textContent="校验通过；此处不是实际镜像文件恢复。";
 }catch(e){if(seq===indexHistoryEpoch&&session===sessionEpoch)notice.textContent=e.message;}
}

$("index-connect").onclick=async()=>{
 if(!authenticated||currentPage!=="resources"||resourceView!=="index")return;
 const seq=++indexConnectionEpoch,session=sessionEpoch;$("index-connect").disabled=true;$("index-connection-status").textContent="核对仓库身份…";
 try{const result=await jobRequest("/api/index-connection");if(seq!==indexConnectionEpoch||session!==sessionEpoch)return;
 $("index-connection-status").textContent=result.state==="ready"?"私有仓库读取已核验（写入待验证）":result.state==="missing"?"需要配置 GITHUB_INDEX_TOKEN（仅 Index 仓库 Contents 读写）":result.note;
 }catch(e){if(seq===indexConnectionEpoch&&session===sessionEpoch)$("index-connection-status").textContent=e.message;}
 finally{if(seq===indexConnectionEpoch&&session===sessionEpoch)$("index-connect").disabled=false;}
};
$("index-sync").onclick=async()=>{
 if(!authenticated||currentPage!=="resources"||resourceView!=="index"||!indexData||indexBusy)return;
 const data=indexData,seq=indexEpoch,session=sessionEpoch;
 if(!await askAction("备份至 OpenSource Index","本次预览含私人备注及业务历史。确认写入固定私有仓库 OpenSource-Vault/opensource-index？已有内容不覆盖。")||seq!==indexEpoch||session!==sessionEpoch||indexBusy||!authenticated)return;
 indexBusy=true;$("index-sync").disabled=true;$("index-preview").disabled=true;$("index-sync-result").replaceChildren();$("index-notice").textContent="正在核验并保存远端快照…";
 try{const result=await jobRequest("/api/index-sync",{confirm:"OpenSource-Vault/opensource-index",createdAt:data.backup.payload.createdAt,sha256:data.backup.sha256,contentSha256:data.contentSha256});
 if(seq!==indexEpoch||session!==sessionEpoch)return;
 const box=$("index-sync-result"),link=el("a","查看 GitHub 快照");link.href=result.url;link.target="_blank";link.rel="noopener noreferrer";
 box.append(el("strong",result.state==="saved"?"已保存并回读验证":result.state==="unchanged"?"相同内容已存在，未重复提交":"远端已核对确认"),el("p","保存时间："+result.createdAt),el("p","文件校验值："+result.sha256,"muted"),link);
 if(result.commitSha){const a=el("a","查看本次提交");a.href="https://github.com/OpenSource-Vault/opensource-index/commit/"+result.commitSha;a.target="_blank";a.rel="noopener noreferrer";box.append(a);}
 $("index-notice").textContent="远端内容核验通过。";
 }catch(e){if(seq===indexEpoch&&session===sessionEpoch)$("index-notice").textContent=e.message;}
 finally{if(seq===indexEpoch&&session===sessionEpoch){indexBusy=false;$("index-sync").disabled=false;$("index-preview").disabled=false;}}
};
$("index-preview").onclick=async()=>{
 if(!authenticated||indexBusy||(currentPage!=="resources"||resourceView!=="index"))return;clearIndexPreview();
 const seq=indexEpoch,session=sessionEpoch;$("index-preview").disabled=true;$("index-notice").textContent="正在生成一致性快照…";
 try{
 const result=await jobRequest("/api/index-snapshot");
 if(seq!==indexEpoch||session!==sessionEpoch||!authenticated||(currentPage!=="resources"||resourceView!=="index"))return;
 indexData=result;
 const summary=$("index-summary");
 summary.append(el("strong","快照已生成（尚未上传）"),el("p","生成时间："+result.backup.payload.createdAt),el("p","业务记录："+result.totalRows+" 行 · "+(result.bytes/1024).toFixed(1)+" KiB"),el("p","资源："+result.counts.resources+" · 代码任务："+result.counts.mirror_jobs+" · 发行任务："+result.counts.archive_jobs),el("p","内容 SHA-256","muted"),el("pre",result.contentSha256,"help-code"),el("p","原始文件 SHA-256","muted"),el("pre",result.backup.sha256,"help-code"));
 $("index-download").disabled=false;$("index-sync").disabled=false;$("index-notice").textContent="可下载本次快照，或确认上传至私有仓库。预览有效期15分钟。";
 }catch(e){if(seq===indexEpoch&&session===sessionEpoch)$("index-notice").textContent=e.message;}
 finally{if(seq===indexEpoch&&session===sessionEpoch)$("index-preview").disabled=false;}
};
$("index-download").onclick=()=>{
 if(!authenticated||(currentPage!=="resources"||resourceView!=="index")||!indexData)return;
 const data=indexData,blob=new Blob([JSON.stringify(data.backup)],{type:"application/json"});
 const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="repovault-index-"+data.contentSha256+".json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
 $("index-notice").textContent="已发起下载；请在文件 App 确认保存。未上传 GitHub。";
};

$("backup-open").onclick=()=>openSettings("backup");
$("audit-open").onclick=()=>{openSettings("audit");loadAudit(false);};
$("backup-file").onchange=()=>{backupEpoch++;backupData=null;backupProof=null;$("backup-summary").replaceChildren();$("backup-restore").disabled=true;$("backup-notice").textContent="";};
$("backup-download").onclick=async()=>{
 if(!authenticated||backupBusy)return;const session=sessionEpoch;backupBusy=true;$("backup-download").disabled=true;
 try{const response=await apiFetch("/api/backup",{cache:"no-store"});
 if(!response.ok){const data=await response.json();throw Error(data.error||"备份失败");}
 const blob=await response.blob();if(session!==sessionEpoch||!authenticated)return;
 const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="repovault-backup-"+new Date().toISOString().slice(0,10)+".json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
 $("backup-notice").textContent="已发起下载，请在文件 App 中确认保存。";}
 catch(e){if(session===sessionEpoch)$("backup-notice").textContent=e.message;}
 finally{if(session===sessionEpoch){backupBusy=false;$("backup-download").disabled=false;}}
};
$("backup-preview").onclick=async()=>{
 if(!authenticated||backupBusy)return;
 const file=$("backup-file").files[0];if(!file||file.size>1048576){$("backup-notice").textContent="请选择不超过1 MiB的 JSON 备份";return;}
 const session=sessionEpoch,seq=++backupEpoch;backupBusy=true;backupData=null;backupProof=null;$("backup-preview").disabled=true;$("backup-restore").disabled=true;$("backup-summary").replaceChildren();$("backup-notice").textContent="正在预检…";
 try{
 const data=JSON.parse(await file.text());if(session!==sessionEpoch||seq!==backupEpoch)return;
 const result=await jobRequest("/api/backup/preview",data);if(session!==sessionEpoch||seq!==backupEpoch)return;
 backupData=data;backupProof=result;$("backup-summary").append(el("strong","SHA-256 校验通过"),el("p","备份时间："+result.createdAt),el("p","待新增："+result.add+" · 已存在跳过："+result.skip),el("p","资源库配置：待新增 "+(result.preferencesAdd||0)+" · 已存在 "+(result.preferencesSkip||0)),el("p","历史镜像任务："+result.counts.mirror_jobs+" · 归档任务："+result.counts.archive_jobs+"（仅参考）","muted"),el("p","恢复的新资源均暂停，不执行远程任务。","muted"));
 $("backup-restore").disabled=result.add===0&&!(result.preferencesAdd>0);$("backup-notice").textContent="预检完成";
 }catch(e){if(session===sessionEpoch&&seq===backupEpoch)$("backup-notice").textContent=e.message;}
 finally{if(session===sessionEpoch){backupBusy=false;$("backup-preview").disabled=false;}}
};
$("backup-restore").onclick=async()=>{
 if(!authenticated||backupBusy||!backupData||!backupProof)return;
 const session=sessionEpoch,seq=backupEpoch,data=backupData,proof=backupProof;
 if(!await askAction("恢复缺失资源","只补回缺失资源与配置，新资源全部暂停；不覆盖、不恢复历史任务执行状态。确认继续？")||session!==sessionEpoch||seq!==backupEpoch||!authenticated||backupBusy)return;
 backupBusy=true;$("backup-restore").disabled=true;
 try{const result=await jobRequest("/api/backup/restore",{backup:data,confirm:proof.sha256});if(session!==sessionEpoch||seq!==backupEpoch)return;
 backupData=null;backupProof=null;$("backup-summary").replaceChildren();$("backup-notice").textContent="恢复完成："+result.inserted+" 条新增（暂停），"+result.skipped+" 条原有记录保留；配置新增 "+(result.preferencesInserted||0)+"。";await loadRegistry();}
 catch(e){if(session===sessionEpoch&&seq===backupEpoch)$("backup-notice").textContent=e.message;}
 finally{if(session===sessionEpoch){backupBusy=false;}}
};
const auditNames={resource_register:"登记资源",resource_bulk:"批量登记",resources_change:"修改资源",resources_metadata:"读取项目资料",resources_operations:"GitHub 操作",targets_change:"准备目标",monitor_change:"监控配置",monitor_check:"上游检查",mirror_request:"镜像任务请求",archive_request:"附件归档请求",task_reconcile:"任务核对",backup_restore:"备份恢复"};
async function loadAudit(append){
 if(!authenticated)return;const session=sessionEpoch,seq=++auditEpoch,before=append?auditCursor:0;
 if(append&&!before)return;$("audit-more").hidden=true;
 try{const result=await jobRequest("/api/audit?before="+before);if(session!==sessionEpoch||seq!==auditEpoch)return;
 if(!append)$("audit-list").replaceChildren();
 for(const row of result.events){const item=el("article");item.append(el("strong",auditNames[row.kind]||row.kind),el("p",row.created_at+(row.resource_id?" · 资源 #"+row.resource_id:""),"muted"),el("p",row.detail,"muted"));$("audit-list").append(item);}
 auditCursor=result.next;$("audit-more").hidden=result.next===null;$("audit-notice").textContent=!append&&!result.events.length?"尚无新版本操作记录":"";
 }catch(e){if(session===sessionEpoch&&seq===auditEpoch)$("audit-notice").textContent=e.message;}
}
$("audit-refresh").onclick=()=>loadAudit(false);$("audit-more").onclick=()=>loadAudit(true);
let actionResolve=null;
function settleAction(accepted){const resolve=actionResolve;actionResolve=null;if($("action-dialog").open)$("action-dialog").close();if(resolve)resolve(accepted);}
function cancelAction(){settleAction(false);}
function askAction(title,message){
 if(actionResolve)return Promise.resolve(false);
 if(typeof $("action-dialog").showModal!=="function")return Promise.resolve(window.confirm(title+"： "+message));
 $("action-title").textContent=title;$("action-message").textContent=message;
 return new Promise(resolve=>{actionResolve=resolve;try{$("action-dialog").showModal();$("action-cancel").focus();}catch{settleAction(false);}});
}
$("action-cancel").onclick=cancelAction;$("action-ok").onclick=()=>settleAction(true);
$("action-dialog").addEventListener("cancel",e=>{e.preventDefault();cancelAction();});
$("action-dialog").addEventListener("close",()=>{if(actionResolve&&!$("action-dialog").open)settleAction(false);});
function applyAppearance(value){
 const mode=["light","dark","system"].includes(value)?value:"system";
 if(mode==="system")delete document.documentElement.dataset.theme;else document.documentElement.dataset.theme=mode;
 $("appearance").value=mode;
}
try{applyAppearance(localStorage.getItem("repovault.appearance")||"system");}catch{applyAppearance("system");}
$("appearance").onchange=()=>{const mode=$("appearance").value;applyAppearance(mode);try{localStorage.setItem("repovault.appearance",mode);}catch{}};

const palettes=[["mono","黑白","#242524"],["mint","淡青","#a2c9bb"],["blue","淡蓝","#adc9e4"],["pink","淡粉","#e2b8c5"],["lavender","淡紫","#c7bde3"],["sand","米杏","#d9c5a7"],["sage","雾绿","#b8c8a3"],["custom","自定义","#9ec9c0"]];
let paletteName="mono",customColor="#9ec9c0";
function validColor(v){return typeof v==="string"&&/^#[0-9a-f]{6}$/i.test(v);}
function applyPalette(name,color=customColor){
 if(validColor(color))customColor=color.toLowerCase();
 paletteName=palettes.some(p=>p[0]===name)?name:"mono";
 const seed=paletteName==="custom"?customColor:palettes.find(p=>p[0]===paletteName)[2];
 document.documentElement.dataset.palette=paletteName;
 document.documentElement.style.setProperty("--palette-seed",seed);
 $("custom-color").value=customColor;$("custom-hex").value=customColor;
 for(const b of $("palette-options").querySelectorAll("button"))b.setAttribute("aria-pressed",String(b.dataset.palette===paletteName));
}
function savePalette(name,color){
 applyPalette(name,color);
 try{localStorage.setItem("repovault.palette",JSON.stringify({name:paletteName,color:customColor}));}catch{}
}
for(const [id,name,color] of palettes){
 const b=el("button",undefined,"palette-option"),dot=el("span",undefined,"palette-swatch");
 dot.style.backgroundColor=color;b.type="button";b.dataset.palette=id;b.append(dot,el("span",name));
 b.onclick=()=>savePalette(id,customColor);$("palette-options").append(b);
}
try{const p=JSON.parse(localStorage.getItem("repovault.palette")||"{}");applyPalette(p.name,p.color);}catch{applyPalette("mono");}
$("custom-color").oninput=()=>{savePalette("custom",$("custom-color").value);$("palette-notice").textContent="已应用自定义颜色";};
$("custom-apply").onclick=()=>{const value=$("custom-hex").value.trim();if(!validColor(value)){$("palette-notice").textContent="请输入 #RRGGBB 格式，例如 #A2C9BB";return;}savePalette("custom",value);$("palette-notice").textContent="已应用自定义颜色";};
let activeChoice=null;
const choiceControls=[];
function syncChoices(){
 for(const [select,button,value] of choiceControls){
  value.textContent=select.selectedOptions[0]?.textContent||"请选择";button.disabled=select.disabled;
 }
}
function closeChoice(){
 activeChoice=null;
 if($("choice-dialog").open)$("choice-dialog").close();
}
function openChoice(select,trigger){
 if(select.disabled||activeChoice||$("action-dialog").open)return;
 if(typeof $("choice-dialog").showModal!=="function"){select.hidden=false;trigger.hidden=true;select.focus();return;}
 activeChoice=select;
 $("choice-title").textContent=select.getAttribute("aria-label")||select.labels?.[0]?.textContent||"选择";
 const box=$("choice-options");box.replaceChildren();
 for(const option of select.options){
  const b=el("button",undefined,"choice-option");b.type="button";b.disabled=option.disabled;
  b.append(el("span",option.textContent),el("span",option.selected?"✓":"", "choice-check"));b.setAttribute("aria-pressed",String(option.selected));
  b.onclick=()=>{if(activeChoice!==select)return;select.value=option.value;closeChoice();syncChoices();select.dispatchEvent(new Event("input",{bubbles:true}));select.dispatchEvent(new Event("change",{bubbles:true}));trigger.focus({preventScroll:true});};box.append(b);
 }
 try{$("choice-dialog").showModal();}catch{activeChoice=null;select.hidden=false;trigger.hidden=true;select.focus();}
}
function installChoices(){
 for(const select of document.querySelectorAll("select")){
  if(select.multiple)continue;
  const button=el("button",undefined,"choice-trigger"),value=el("span");
  button.type="button";button.setAttribute("aria-haspopup","dialog");button.setAttribute("aria-label",select.getAttribute("aria-label")||select.labels?.[0]?.textContent||"选择");
  button.append(value,iconNode("chevron"));button.onclick=()=>openChoice(select,button);
  select.insertAdjacentElement("afterend",button);select.hidden=true;
  choiceControls.push([select,button,value]);select.addEventListener("change",syncChoices);
  for(const label of select.labels||[])label.addEventListener("click",e=>{if(select.hidden){e.preventDefault();button.click();}});
 }
 syncChoices();
}
$("choice-cancel").onclick=closeChoice;
$("choice-dialog").addEventListener("cancel",()=>{activeChoice=null;});
$("choice-dialog").addEventListener("close",()=>{if(!$("choice-dialog").open)activeChoice=null;});
for(const type of ["click","input","change"])document.addEventListener(type,()=>queueMicrotask(syncChoices),true);
installChoices();

$("home-add").onclick=()=>{showPage("resources");clearEdit();openResource("form");};
$("settings-data-shortcut").onclick=()=>openSettings("backup");$("settings-audit-shortcut").onclick=()=>{openSettings("audit");loadAudit(false);};
$("home-bulk").onclick=()=>{showPage("resources");openResource("bulk");};$("home-library").onclick=()=>{resourceView="menu";showPage("resources");};$("home-manage").onclick=()=>showPage("manage");
$("home-tasks").onclick=()=>{homeTasksExpanded=!homeTasksExpanded;renderHomeActivity();};
renderResource();renderMirrors();renderJobMenu();
restoreLogin();
window.addEventListener("pageshow",e=>{if(e.persisted)restoreLogin();});
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"&&authenticated)restoreLogin();});
if("serviceWorker" in navigator&&window.isSecureContext)navigator.serviceWorker.register("/sw.js").catch(()=>{});
`;
