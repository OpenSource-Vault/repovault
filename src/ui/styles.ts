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
.dashboard-summary{margin:12px 0}.dashboard-recent,.home-activity{margin:12px 0}.dashboard-recent .compact{border:0;border-bottom:1px solid var(--line);border-radius:0;margin:0;padding:10px 0}
.library-browse,.library-subpage{min-width:0}.library-top{display:grid;gap:8px}.library-search{display:flex;align-items:center;gap:5px;background:var(--soft);padding:4px 6px;border-radius:13px}.library-search input{flex:1;min-width:0;background:transparent;border:0;font-size:16px;padding:8px 6px}.icon-action{display:inline-grid;place-items:center;min-height:44px;width:44px;padding:9px;background:transparent;border:0;flex:none}.icon-action[aria-pressed=true]{color:var(--brand);background:var(--soft)}.icon-action svg{width:20px;height:20px}.library-modebar,.library-toolrow,.list-actions,.active-filters{display:flex;gap:6px;align-items:center;flex-wrap:wrap}.library-toolrow>button{flex:1;padding:8px;min-width:0;font-size:13px}.mode-chip{border-radius:999px;min-height:40px;padding:6px 13px;background:transparent;border:1px solid var(--line);font-size:13px}.mode-chip[aria-pressed=true]{background:var(--accent);color:var(--on);border-color:transparent}.library-filter summary{color:var(--muted);font-size:13px;cursor:pointer;padding:6px 0}.library-filter:not([open]){display:none}.library-filter .panel{display:grid;gap:10px;margin:6px 0}.library-filter input,.library-filter select,.library-controls input,.library-controls select{width:100%;min-width:0}.section-head{display:flex;align-items:center;justify-content:space-between;gap:6px;margin:12px 0 6px}.section-head h3{font-size:16px}.text-action{border:0;background:transparent;color:var(--muted);font-size:13px;padding:6px 4px;min-height:44px}.library-overview{margin:6px 0 14px}.category-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.category-tile{display:grid;grid-template-columns:24px minmax(0,1fr);gap:4px 8px;text-align:left;padding:10px 12px;min-height:68px;align-items:center}.category-tile svg{grid-row:span 2;color:var(--brand)}.category-tile strong{font-size:14px;overflow-wrap:anywhere}.category-tile small{letter-spacing:0;font-size:11px}.library-chips{gap:5px;margin:4px 0}.library-chip{padding:4px 9px;font-size:12px;border-radius:999px;min-height:0}.library-chips button.library-chip,.active-filters button{min-height:36px}.library-row{display:flex;align-items:center;gap:4px;padding:6px 8px;margin:6px 0}.library-row.selecting{gap:8px}.library-row input[type=checkbox]{width:20px;height:20px;min-height:0;flex:none;margin:0 4px}.library-item{display:flex;flex:1;min-width:0;align-items:flex-start;gap:10px;text-align:left;border:0;background:transparent;padding:8px 4px;min-height:60px}.resource-mark{width:34px;height:34px;border-radius:10px;background:var(--soft);display:grid;place-items:center;flex:none;color:var(--brand)}.resource-mark svg{width:18px;height:18px}.library-item-body{flex:1;min-width:0;display:grid;gap:2px}.library-item-body strong{font-size:14px;display:flex;align-items:center;gap:4px;overflow-wrap:anywhere;min-width:0}.library-item-body strong svg{width:14px;height:14px;color:var(--brand)}.library-item-body small{font-size:12px;letter-spacing:0;overflow-wrap:anywhere}.library-row .icon-action{margin:0}.view-compact .library-item{min-height:44px}.view-compact .resource-mark,.view-compact .library-chips{display:none}.view-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.view-grid .library-row{margin:0;flex-wrap:wrap;align-items:start}.view-grid .library-item{flex-direction:column}.view-grid .library-item-body{width:100%}.view-grid .icon-action{width:32px}.selection-bar{display:flex;gap:6px;align-items:center;background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:8px;position:sticky;top:64px;z-index:3}.selection-bar>span{flex:1}.selection-bar button{font-size:13px;padding:8px}.empty-library{display:grid;justify-items:center;gap:8px;padding:30px 12px;color:var(--muted)}.sub-title{font-size:20px;margin:8px 0 12px}.library-subpage .panel{margin:8px 0}.library-subpage>.back{min-height:44px}.taxonomy-list{display:grid;gap:8px}.taxonomy-row{display:flex;gap:5px;align-items:center;border-bottom:1px solid var(--line);padding:7px 0}.taxonomy-name{flex:1;min-width:0;display:grid;grid-template-columns:22px minmax(0,1fr);align-items:center;gap:4px 8px}.taxonomy-name svg,.taxonomy-name .color-dot{grid-row:span 2}.taxonomy-name strong{font-size:14px;overflow-wrap:anywhere}.taxonomy-name small{grid-column:2;letter-spacing:0}.taxonomy-row button{font-size:12px;padding:5px 8px}.icon-picker{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px}.icon-picker .icon-action{width:100%;border:1px solid var(--line);background:var(--soft)}.icon-picker .icon-action[aria-pressed=true]{outline:2px solid var(--brand)}.color-picker{display:flex;gap:8px;flex-wrap:wrap}.color-option{width:44px;min-height:44px;border-radius:50%;padding:0;border:3px solid var(--panel)}.color-option[aria-pressed=true]{outline:2px solid var(--text)}.color-dot{width:14px;height:14px;border-radius:50%}.color-option.lib-gray,.color-dot.lib-gray{background:#9ca3af}.color-option.lib-teal,.color-dot.lib-teal{background:#52998c}.color-option.lib-blue,.color-dot.lib-blue{background:#629bd4}.color-option.lib-purple,.color-dot.lib-purple{background:#9875cc}.color-option.lib-pink,.color-dot.lib-pink{background:#ce79ab}.color-option.lib-amber,.color-dot.lib-amber{background:#c5984d}.color-option.lib-green,.color-dot.lib-green{background:#6ba472}
.help-step{border:0;background:var(--soft);padding:12px}.help-answer p{margin:0 0 8px}.help-step p{margin:0}.settings-row{min-height:56px;padding:10px 0}.settings-row strong{font-size:15px}.detail-card>a:first-child{font-size:16px;overflow-wrap:anywhere}.detail-card>button{font-size:14px}.tabs{gap:4px}.tabs button{min-width:max-content}.repo,.panel,button,select,textarea{max-width:100%}.panel input[type=text],.panel textarea{min-width:0}
@media(min-width:800px){body:has(#dashboard:not([hidden])){padding-left:176px;padding-bottom:0}body:has(#dashboard:not([hidden])) #bottom-nav{top:0;bottom:0;right:auto;width:176px;display:flex;flex-direction:column;align-items:stretch;gap:8px;padding:100px 12px 20px;border-top:0;border-right:1px solid var(--line)}#bottom-nav button{display:flex;align-items:center;justify-content:flex-start;gap:12px;padding:10px 14px;font-size:14px}.category-grid{grid-template-columns:repeat(4,minmax(0,1fr))}.home-actions{grid-template-columns:repeat(4,minmax(0,1fr))}.view-grid{grid-template-columns:repeat(3,minmax(0,1fr))}.library-toolrow{max-width:420px}main{padding:24px 28px}.view-grid .library-item{flex-direction:row}}
@media(max-width:370px){main{padding:12px}.category-tile{padding:8px}.mode-chip{padding:5px 9px}.view-grid{grid-template-columns:1fr}.library-toolrow>button{font-size:12px}}
@media(prefers-reduced-motion:reduce){*,*::before,*::after{scroll-behavior:auto!important;animation-duration:0s!important;transition-duration:0s!important}}


.detail-hero{display:flex;align-items:center;gap:12px;padding:4px 0 10px}.detail-hero .resource-mark{width:48px;height:48px}.detail-hero h2{margin:0;overflow-wrap:anywhere}.detail-hero p{margin:3px 0}.detail-section{border-top:1px solid var(--line);padding-top:12px}.detail-section h3{margin:8px 0 5px}.detail-section p{overflow-wrap:anywhere}.settings-group-heading{color:var(--muted);font-size:13px;margin:20px 0 8px}.settings-list{margin-bottom:12px}.library-subpage>.section-menu{margin:8px 0}.library-subpage>button:not(.back){display:flex;gap:10px;align-items:center;width:100%;text-align:left;margin:8px 0}.library-subpage>button small{margin-left:auto;letter-spacing:0}.library-subpage>button .menu-icon{flex:none}.library-subpage .library-controls p{margin:0}.library-list .repo{overflow:hidden}.library-chips{overflow-wrap:anywhere}.library-row .library-item-body strong{display:block}.library-row .library-item-body strong svg{vertical-align:middle;margin-left:3px}#resource-bulk textarea{min-height:160px}#resource-bulk details{margin:4px 0}#resource-bulk h2{margin:0}.help-heading h2{font-size:22px}.help-list,.help-answer{padding:14px}


.recovery-summary{margin:10px 0;padding:14px}.recovery-summary h3{margin:8px 0}.recovery-metrics{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:12px 0}.recovery-metrics>div{display:grid;gap:4px;background:var(--soft);padding:10px;border-radius:10px;min-width:0}.recovery-metrics strong{font-size:22px;font-variant-numeric:tabular-nums}.recovery-metrics span{font-size:12px}.recovery-summary pre{overflow-wrap:anywhere;white-space:pre-wrap}.recovery-summary details{margin:10px 0}

.discovery-form,.discovery-actions{display:grid;gap:10px;margin:10px 0}.discovery-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:10px}.discovery-fields label{min-width:0}.discovery-fields input,.discovery-form input,.discovery-form select,.discovery-actions input,.discovery-actions select{width:100%;min-width:0;box-sizing:border-box}.discovery-result-head{display:flex;gap:10px;align-items:center}.discovery-result-head input{width:auto;flex:none}.discovery-card{overflow-wrap:anywhere;margin:8px 0}.discovery-card details{margin-top:8px}.discovery-actions button{width:100%}@media(min-width:800px){.home-actions{grid-template-columns:repeat(5,minmax(0,1fr))}}

.discovery-shortcuts{margin:10px 0}.discovery-shortcuts h3{margin:0 0 6px}.discovery-tabs{display:flex;flex-wrap:wrap;gap:7px;margin:10px 0}.discovery-tabs button{width:auto;min-width:0;font-size:13px;padding:8px 12px}.discovery-card details button{display:block;margin-top:8px}

/* 1.3: grouped navigation and progressive disclosure */
.home-actions{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.home-extra{grid-column:1/-1}.home-extra summary,.library-organize summary,.discovery-shortcuts summary{cursor:pointer;color:var(--muted);font-size:13px;padding:10px 2px}.grouped-links{padding:4px 14px}.grouped-links>button,.grouped-menu>button{width:100%;min-height:58px;display:flex;align-items:center;justify-content:flex-start;text-align:left;gap:10px;border:0;border-bottom:1px solid var(--line);border-radius:0;background:transparent;margin:0;padding:10px 0}.grouped-links>button:last-child,.grouped-menu>button:last-child{border-bottom:0}.grouped-menu{display:flex;flex-direction:column;gap:0;background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:4px 14px}.grouped-menu button strong{font-size:15px;flex:1}.grouped-menu button small{font-size:12px;text-align:right;max-width:45%;overflow-wrap:anywhere}.grouped-menu .menu-icon{width:30px;height:30px;flex:none}.grouped-menu .menu-icon svg{width:18px;height:18px}.library-utility{margin-left:auto}.library-overview{margin:0 0 6px}.library-organize{border-bottom:1px solid var(--line);padding-bottom:4px}.library-toolrow{max-width:none}.discovery-navigation{display:flex;gap:4px;padding:4px;background:var(--soft);border-radius:12px;margin:0 0 12px}.discovery-navigation button{flex:1;min-width:0;background:transparent;border:0;border-radius:9px}.discovery-navigation button[aria-pressed=true]{background:var(--panel);font-weight:650;box-shadow:0 1px 3px #0001}.discovery-shortcuts{padding:10px 14px}.discovery-form,.discovery-actions{gap:8px}.discovery-actions[hidden]{display:none}.discovery-personal-row{padding:12px 0;border-bottom:1px solid var(--line);overflow-wrap:anywhere}.discovery-personal-row:last-child{border-bottom:0}.discovery-personal-row button{font-size:13px;margin:4px 4px 4px 0}.discovery-personal-row a{color:inherit}.discovery-card{padding:12px 14px}.discovery-card p{margin:5px 0}.settings-group-heading{margin-top:18px}.settings-list{padding:0 14px}.settings-row{min-height:60px}.settings-row small{line-height:1.35}.panel,.repo{box-shadow:none}.toolbar h2,.page-title{font-weight:650}.home-extra .grouped-links{background:var(--panel);border:1px solid var(--line);border-radius:12px}@media(min-width:800px){.home-actions{grid-template-columns:repeat(2,minmax(0,1fr));max-width:600px}}

/* Calm, compact workspace surfaces: prioritize content rather than large navigation cards. */
.home-heading h2,.toolbar h2,.page-title{font-size:24px;font-weight:650;letter-spacing:-.04em}.home-actions>button{min-height:46px}.home-extra summary{list-style:none}.home-extra summary::after,.library-organize summary::after,.discovery-shortcuts summary::after{content:'›';float:right;color:var(--muted)}.home-extra[open] summary::after,.library-organize[open] summary::after,.discovery-shortcuts details[open] summary::after{transform:rotate(90deg)}.library-search,.discovery-navigation{border:1px solid var(--line)}.library-toolrow{display:grid;grid-template-columns:1.1fr 1.1fr auto auto;gap:6px}.library-toolrow>button{padding:8px 9px;white-space:nowrap}.library-utility button{font-size:12px;padding:6px}.library-modebar{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}.library-modebar>button{flex-shrink:0}.library-list .repo{border-radius:12px}.discovery-shortcuts .discovery-tabs:first-child{display:grid;grid-template-columns:1fr 1fr;margin:0}.discovery-shortcuts .discovery-tabs:first-child button{min-height:44px}.discovery-form{padding:12px}.discovery-form>select{font-size:14px}.discovery-card{border-radius:12px}.discovery-result-head strong{font-size:15px}.discovery-card>p{font-size:14px}.settings-group-heading{font-weight:500;letter-spacing:.02em}.settings-list .settings-row strong{font-weight:600}.grouped-menu button small{line-height:1.35}.grouped-menu button strong{font-weight:600}.discovery-personal-row.panel{padding:14px}.discovery-personal-row button{min-height:44px}@media(max-width:360px){.library-toolrow{grid-template-columns:1fr 1fr auto}.library-utility{grid-column:1/-1}}

/* Single-entry mobile navigation */
.home-actions{display:block;max-width:none}.home-actions>#home-discovery{display:flex;align-items:center;justify-content:flex-start;text-align:left;width:100%;padding:14px 16px;gap:12px;border-radius:14px;min-height:70px}.home-actions>#home-discovery>span:nth-child(2){flex:1;min-width:0}.home-actions>#home-discovery strong{display:block;font-size:16px}.home-actions>#home-discovery small{display:block;letter-spacing:0;font-size:12px;color:inherit;opacity:.8;margin-top:3px}.home-actions>#home-discovery>span:last-child{font-size:25px;font-weight:400}.library-toolrow{display:grid;grid-template-columns:1fr 1fr;gap:8px}.library-toolrow>button{font-size:14px}.grouped-menu button{min-height:58px}.grouped-menu button small{max-width:46%;font-weight:400}.library-subpage .back{min-height:44px}#resource-back{min-height:44px}#page-manage .toolbar{margin-bottom:4px}#page-manage>.muted{margin:0 0 14px}#bottom-nav button[aria-current=page]{font-weight:700}.settings-list .settings-row{min-height:58px}@media(min-width:800px){.home-actions{max-width:none}}

/* RepoVault design system — shared geometry, type, disclosure and task surfaces */
:root{--rv-radius:14px;--rv-gap:12px;--rv-row:56px;--rv-pad:14px;--rv-title:24px;--rv-caption:12px}.page{min-width:0}.page-title,.toolbar h2,.home-heading h2{font-size:var(--rv-title);line-height:1.25;font-weight:650;letter-spacing:-.035em}.panel,.repo,.grouped-menu,.settings-list{border-radius:var(--rv-radius);box-shadow:none}.section-label{font-size:13px;font-weight:550;color:var(--muted);margin:20px 2px 8px;letter-spacing:0}.dashboard-metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:0;background:var(--panel);border:1px solid var(--line);border-radius:var(--rv-radius);padding:12px 0}.dashboard-metric{display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;min-width:0;gap:5px;padding:6px 4px;cursor:default}.dashboard-metric+.dashboard-metric{border-left:1px solid var(--line)}.dashboard-metric svg{width:20px;height:20px;color:var(--brand,var(--text))}.dashboard-metric strong{font-size:28px;font-weight:650;line-height:1.15;font-variant-numeric:tabular-nums}.dashboard-metric .muted{font-size:12px;line-height:1.3;white-space:nowrap}.app-disclosure{border:1px solid var(--line);border-radius:var(--rv-radius);background:var(--panel);padding:0 var(--rv-pad);margin:10px 0;min-width:0}.app-disclosure>summary,.form-disclosure>summary,.library-organize>summary,.discovery-shortcuts details>summary,.registration details>summary{list-style:none;display:flex;align-items:center;justify-content:space-between;gap:12px;cursor:pointer;min-height:var(--rv-row);font-size:15px;font-weight:550;padding:12px 0;text-align:left;color:var(--text)}.app-disclosure>summary::-webkit-details-marker,.form-disclosure>summary::-webkit-details-marker,.library-organize>summary::-webkit-details-marker,.discovery-shortcuts details>summary::-webkit-details-marker,.registration details>summary::-webkit-details-marker{display:none}.app-disclosure>summary::after,.form-disclosure>summary::after,.library-organize>summary::after,.discovery-shortcuts details>summary::after,.registration details>summary::after{content:'';display:block;flex:0 0 8px;width:8px;height:8px;border-top:1.7px solid var(--muted);border-right:1.7px solid var(--muted);transform:rotate(45deg);margin-right:4px;float:none}.app-disclosure[open]>summary::after,.form-disclosure[open]>summary::after,.library-organize[open]>summary::after,.discovery-shortcuts details[open]>summary::after,.registration details[open]>summary::after{transform:rotate(135deg)}summary:focus-visible{outline:2px solid var(--muted);outline-offset:3px;border-radius:8px}.app-disclosure[open]>summary{border-bottom:1px solid var(--line)}.app-disclosure>.grouped-menu{border:0;margin:0;padding:2px 0 6px;border-radius:0}.app-disclosure>.section-menu:not(.grouped-menu){display:flex;flex-direction:column;gap:0;margin:0;padding:2px 0 6px}.app-disclosure>.section-menu:not(.grouped-menu)>button{display:flex;align-items:center;min-height:var(--rv-row);border:0;border-bottom:1px solid var(--line);border-radius:0;text-align:left;gap:10px;padding:10px 0;background:transparent}.app-disclosure>.section-menu>button:last-child{border-bottom:0}.app-disclosure>.section-menu>button strong{font-size:15px;flex:1}.app-disclosure>.section-menu>button small{font-size:12px;text-align:right;max-width:45%;overflow-wrap:anywhere}.org-metrics{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0;margin:0;padding:6px 0 12px}.org-metrics>div{display:flex;flex-direction:column;align-items:center;text-align:center;padding:14px 4px;gap:4px;min-width:0}.org-metrics>div:nth-child(odd){border-right:1px solid var(--line)}.org-metrics>div:nth-child(-n+2){border-bottom:1px solid var(--line)}.org-metrics strong{font-size:24px;font-weight:650;font-variant-numeric:tabular-nums;line-height:1.2}.org-metrics span{font-size:12px}.home-org-browse>.toolbar{margin:12px 0 8px}.home-org-browse>.toolbar h2{font-size:16px}.home-org-browse #list>.repo{border-radius:10px;padding:12px;margin:8px 0}.home-org-browse .filters{gap:8px}.home-org-browse .pager{padding-bottom:8px}.home-org-browse .tags{gap:4px}.home-org-browse .tag{font-size:11px}.backup-overview{padding:var(--rv-pad);margin:8px 0 16px}.backup-overview h3{font-size:15px;margin:0 0 6px}.backup-overview p{margin:5px 0;overflow-wrap:anywhere}.backup-overview button{width:100%;margin-top:8px}.backup-home .grouped-menu{margin:8px 0 18px}.backup-menu button{min-height:64px}.backup-menu button small{font-size:12px;max-width:48%;white-space:normal}.backup-form{padding:var(--rv-pad);gap:10px}.backup-form h3{font-size:19px;margin:0}.backup-form p{margin:0 0 4px}.backup-form .form-disclosure{border-top:1px solid var(--line);border-bottom:1px solid var(--line);margin:4px 0}.form-disclosure>summary{min-height:48px;font-size:14px}.form-disclosure[open]>div{padding:4px 0 12px}.task-summary{display:grid;gap:4px;min-width:0;flex:1}.task-summary strong{font-size:14px;font-weight:600;overflow-wrap:anywhere}.task-summary small{font-size:12px;letter-spacing:0}.task-detail{padding:8px 0 14px;overflow-wrap:anywhere}.task-detail p{font-size:13px;margin:6px 0}.task-detail>button{margin:4px 5px 4px 0;font-size:13px;min-height:44px}.task-detail .library-controls{padding:10px 0;border:0;background:transparent}.empty-state{text-align:center;color:var(--muted);padding:24px 12px;font-size:13px}.backup-home .menu-icon{width:34px;height:34px}.grouped-menu>button,.settings-row{min-height:var(--rv-row)}.toolbar button{min-height:44px}.back{min-height:44px}.intro h1{font-weight:650}.home-heading{margin-top:4px}.home-actions>#home-discovery{min-height:64px;border-radius:var(--rv-radius)}.dashboard-recent,.home-activity{padding:var(--rv-pad)}.dashboard-recent .section-head h3,.home-activity .toolbar h2{font-size:16px;font-weight:600}.dashboard-recent .compact,.home-activity .compact{border:0;border-top:1px solid var(--line);border-radius:0;margin:0;padding:11px 0;width:100%}.dashboard-recent .compact .item-main,.home-activity .compact .item-main{text-align:left}.dashboard-recent .compact:first-of-type,.home-activity .compact:first-of-type{border-top:0}@media(min-width:800px){.org-metrics{grid-template-columns:repeat(4,minmax(0,1fr))}.org-metrics>div:nth-child(-n+2){border-bottom:0}.org-metrics>div:not(:last-child){border-right:1px solid var(--line)}.org-metrics>div:last-child{border-right:0}.backup-form{max-width:680px}}

.grouped-menu>button::after,.app-disclosure>.section-menu>button::after{content:'';flex:0 0 7px;width:7px;height:7px;border-top:1.5px solid var(--muted);border-right:1.5px solid var(--muted);transform:rotate(45deg);margin:0 4px 0 2px}.grouped-menu>button small,.app-disclosure>.section-menu>button small{max-width:40%;min-width:0;overflow-wrap:anywhere}.task-disclosure[open]>summary{border-bottom:1px solid var(--line)}.backup-menu>button strong{white-space:nowrap}.backup-overview .muted{line-height:1.5}.home-org-browse .filters{display:grid;grid-template-columns:1fr;gap:8px}.home-org-browse #list>.repo{display:grid;gap:4px}.home-org-browse #list>.repo p{margin:0}.home-org-browse #list>.repo .tags{margin:2px 0}.dashboard-summary{margin:0 0 12px}.home-heading+.dashboard-summary{margin-top:10px}.dashboard-recent,.home-activity{margin:12px 0}.home-org-browse>summary,.home-org-stats>summary{font-weight:550}@media(min-width:800px){.home-org-browse .filters{grid-template-columns:1fr 200px}}

/* Ensure closed disclosure descendants have no layout or hit area, including nested WebKit details. */
.app-disclosure:not([open])>:not(summary),.form-disclosure:not([open])>:not(summary),.library-organize:not([open])>:not(summary),.discovery-shortcuts details:not([open])>:not(summary),.registration details:not([open])>:not(summary){display:none!important}

/* Experience polish: consistent focus, compact feedback and safe-area geometry */
:root{--rv-touch:44px}.loading-state,.empty-state{padding:24px 14px;text-align:center;color:var(--muted);font-size:13px;line-height:1.6}.loading-state{min-height:68px}.library-list[aria-busy=true],.discovery-card[aria-busy=true]{min-height:48px}button:focus-visible,a:focus-visible,summary:focus-visible{outline:2px solid var(--brand,var(--text));outline-offset:3px}.library-search input,.discovery-form input,.backup-form input,.backup-form textarea,.backup-form select{font-size:16px}.toolbar button,.back,.grouped-menu>button,.settings-row{min-height:var(--rv-touch)}.library-list .library-item{min-height:var(--rv-touch)}#notice:empty,#registry-notice:empty{display:none}#resource-back{display:block;text-align:left}#resource-back[hidden]{display:none!important}#bottom-nav button{min-height:54px}#bottom-nav button:focus-visible{outline-offset:-3px}@media(max-width:799px){main{padding-left:max(16px,env(safe-area-inset-left));padding-right:max(16px,env(safe-area-inset-right))}#bottom-nav{padding-left:max(12px,env(safe-area-inset-left));padding-right:max(12px,env(safe-area-inset-right))}body:has(#dashboard:not([hidden])){padding-bottom:calc(84px + env(safe-area-inset-bottom))}}

.catalog-entry{grid-column:1/-1}.catalog-panel,.catalog-panel>*{min-width:0;overflow-wrap:anywhere}.catalog-panel .catalog-diff p{white-space:pre-wrap;padding:4px 0}.catalog-panel .app-disclosure{margin:0}.catalog-panel .library-toolrow{grid-template-columns:repeat(3,minmax(0,1fr))}.catalog-panel .library-toolrow>button{white-space:normal}

/* Mobile/PWA foundation: preserve the same navigation at all widths. */
.connection-banner{display:flex;align-items:center;gap:10px;margin:0 0 12px;min-width:0}.connection-banner p{flex:1;margin:0;font-size:13px;overflow-wrap:anywhere}.connection-banner button{flex:none;font-size:12px;min-height:44px;white-space:normal;max-width:42%}.connection-banner[hidden]{display:none!important}
input:not([type=checkbox]):not([type=radio]),textarea,select{font-size:16px;min-width:0}main,.page,.panel{min-width:0}dialog{max-width:calc(100vw - max(24px,env(safe-area-inset-left) + env(safe-area-inset-right)));max-height:calc(100dvh - max(32px,env(safe-area-inset-top) + env(safe-area-inset-bottom)));overflow:auto;overscroll-behavior:contain}
#global-search-page{padding-left:max(16px,env(safe-area-inset-left));padding-right:max(16px,env(safe-area-inset-right))}html{scroll-padding-top:calc(78px + env(safe-area-inset-top));scroll-padding-bottom:calc(90px + env(safe-area-inset-bottom))}header{padding-left:max(16px,env(safe-area-inset-left));padding-right:max(16px,env(safe-area-inset-right))}
@media(max-width:799px){.keyboard-open #bottom-nav{visibility:hidden;pointer-events:none}.keyboard-open body:has(#dashboard:not([hidden])){padding-bottom:16px}.keyboard-open{scroll-padding-bottom:20px}}
@media(min-width:800px){body:has(#dashboard:not([hidden])) #bottom-nav{padding-left:max(12px,env(safe-area-inset-left));padding-bottom:max(20px,env(safe-area-inset-bottom))}}
@media(prefers-reduced-motion:reduce){*,*::before,*::after{scroll-behavior:auto!important;animation-duration:.01ms!important;transition-duration:.01ms!important}}

.knowledge-panel,.knowledge-panel>*{min-width:0;overflow-wrap:anywhere}.knowledge-panel textarea{resize:vertical;min-height:100px;width:100%;font-size:16px}.knowledge-panel .knowledge-body{white-space:pre-wrap;overflow-wrap:anywhere;font:inherit;line-height:1.6;margin:8px 0}.knowledge-excerpt{white-space:pre-wrap;overflow-wrap:anywhere;font-size:13px;color:var(--muted)}.knowledge-panel .repo{padding:12px;display:grid;gap:6px}.knowledge-panel .repo p{margin:0}.knowledge-panel label{display:grid;gap:6px}.knowledge-panel details{min-width:0}.knowledge-panel details>summary{padding:12px 0}.knowledge-panel a{overflow-wrap:anywhere}
/* Grouped resource details and compact automation controls (mobile and desktop). */
.detail-card{gap:12px}.detail-group{min-width:0;border:1px solid var(--line);border-radius:var(--rv-radius);background:var(--panel);overflow:hidden}.detail-group-row{padding:12px 14px;min-width:0}.detail-group-row+.detail-group-row{border-top:1px solid var(--line)}.detail-group h3{font-size:15px;font-weight:650;margin:0 0 6px}.detail-group p{margin:4px 0;overflow-wrap:anywhere}.detail-note{white-space:pre-wrap}.detail-tags{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:6px}.detail-tags .tag{border:1px solid var(--line);border-radius:7px;padding:3px 8px;color:var(--text);font-size:12px}.detail-metadata-body{min-width:0;overflow-wrap:anywhere}.detail-group-action{padding:0}.detail-group-action button{display:block;width:100%;min-height:44px;margin:0;border:0;border-radius:0;padding:12px 14px;text-align:left;color:var(--text);background:transparent;font-size:14px}.detail-group-action button:focus-visible{outline-offset:-3px}
.automation-settings-group{min-width:0;border:1px solid var(--line);border-radius:var(--rv-radius);background:var(--panel);overflow:hidden;margin:0 0 8px}.automation-settings-panel{display:grid;gap:8px;min-width:0}.automation-settings-panel>button{margin:0;min-height:44px}.automation-settings-panel>p{margin:0 2px;font-size:12px}.automation-settings-group>.automation-option-row,.automation-settings-group>.automation-select-row,.library-controls>.automation-consent{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 12px;min-height:56px;min-width:0;color:var(--text);font-size:14px;text-align:left}.automation-settings-group>label+label{border-top:1px solid var(--line)}.library-controls>.automation-consent{border:1px solid var(--line);border-radius:var(--rv-radius);background:var(--panel)}.automation-option-copy{display:grid;gap:3px;flex:1;min-width:0}.automation-option-title{font-weight:550;line-height:1.4;overflow-wrap:anywhere}.automation-option-description{font-size:12px;line-height:1.4;color:var(--muted);letter-spacing:0}.automation-select-row select{flex:0 1 48%;max-width:48%;min-width:0;min-height:36px;padding:5px 8px;font-size:14px;border-radius:8px}.automation-option-row{cursor:pointer}.automation-option-row:has(input:disabled){opacity:.5;cursor:not-allowed}.automation-option-row input.automation-check,.automation-option-row input.automation-switch{flex:none;align-self:center;margin:0;padding:0;min-height:0;cursor:pointer;box-shadow:none}.automation-option-row input.automation-check{appearance:auto;width:19px;height:19px;accent-color:var(--accent);border-radius:4px}.automation-option-row input.automation-switch{appearance:none;-webkit-appearance:none;display:block;position:relative;width:42px;height:24px;border:1px solid var(--muted);border-radius:999px;background:var(--soft);transition:background .15s,border-color .15s}.automation-option-row input.automation-switch::before{content:"";position:absolute;top:3px;left:3px;width:16px;height:16px;border-radius:50%;background:var(--muted);transition:transform .15s,background .15s}.automation-option-row input.automation-switch:checked{background:var(--ok);border-color:var(--ok)}.automation-option-row input.automation-switch:checked::before{transform:translateX(18px);background:#fff}.automation-option-row input:disabled{cursor:not-allowed}.form-disclosure[open]>.automation-settings-group{padding:0}.form-disclosure[open]>.automation-settings-panel{padding:4px 0 10px}

/* Unified iOS-inspired frosted surfaces. Native select pickers retain platform behavior. */
:root{
 --rv-radius:22px;--rv-gap:14px;--rv-pad:16px;
 --glass-surface:var(--panel);--glass-control:var(--soft);--glass-edge:var(--line);
 --glass-shine:rgba(255,255,255,.32);--glass-shadow:rgba(32,35,42,.045);
 --glass-chevron-ink:var(--muted);
}
@media(prefers-color-scheme:dark){:root:not([data-theme=light]){--glass-shine:rgba(255,255,255,.055);--glass-shadow:rgba(0,0,0,.16);--glass-chevron-ink:var(--muted)}}
:root[data-theme=dark]{--glass-shine:rgba(255,255,255,.055);--glass-shadow:rgba(0,0,0,.16);--glass-chevron-ink:var(--muted)}
@supports(color:color-mix(in srgb, white, transparent)){
 :root{--glass-surface:color-mix(in srgb,var(--panel) 90%,transparent);--glass-control:color-mix(in srgb,var(--soft) 82%,var(--panel));--glass-edge:color-mix(in srgb,var(--line) 88%,transparent)}
 body{background:radial-gradient(ellipse at 10% 0%,color-mix(in srgb,var(--panel) 65%,var(--bg)) 0%,transparent 58%),radial-gradient(ellipse at 95% 88%,color-mix(in srgb,var(--soft) 54%,var(--bg)) 0%,transparent 56%),var(--bg);background-attachment:scroll}
}
.panel,.repo,.grouped-menu,.settings-list,.dashboard-metrics,.detail-group,.automation-settings-group,.library-controls>.automation-consent,.app-disclosure,.library-organize,.discovery-navigation,.organization-section{
 border-radius:var(--rv-radius);border-color:var(--glass-edge);background-color:var(--glass-surface);box-shadow:0 2px 12px var(--glass-shadow),inset 0 1px 0 var(--glass-shine)
}
header,#bottom-nav{background-color:var(--panel);border-color:var(--glass-edge)}
@supports((-webkit-backdrop-filter:blur(18px)) or (backdrop-filter:blur(18px))){
 header,#bottom-nav,#action-dialog{background-color:color-mix(in srgb,var(--panel) 78%,transparent);-webkit-backdrop-filter:blur(22px) saturate(145%);backdrop-filter:blur(22px) saturate(145%)}
 header,#bottom-nav{background-color:color-mix(in srgb,var(--panel) 96%,transparent)}
}
button,input:not([type=checkbox]):not([type=radio]),textarea,select{border-radius:15px}
input:not([type=checkbox]):not([type=radio]),textarea,select{background-color:var(--glass-control);border-color:var(--glass-edge)}
select{padding-inline:12px;color:var(--text);font-size:16px;min-height:44px}
.automation-select-row select{min-height:36px;font-size:14px;border-radius:12px}
button:not(.primary):not(.back):not(.icon-action):not(.text-action){border-color:var(--glass-edge)}
.primary{border-radius:16px}
.library-search{border-radius:18px;background:var(--glass-control);border:1px solid var(--glass-edge)}
.library-search input{background:transparent;border:0}
.tabs,.discovery-navigation{border-radius:19px;background-color:var(--glass-control);padding:4px}
.tabs button,.discovery-navigation button,#bottom-nav button{border-radius:15px}
.tabs button[aria-current=true],.discovery-navigation button[aria-pressed=true],#bottom-nav button[aria-current=page]{background-color:var(--glass-surface);box-shadow:0 2px 9px var(--glass-shadow),inset 0 1px 0 var(--glass-shine)}
#bottom-nav button[aria-current=page]{background-color:var(--glass-control)}
.library-modebar>button{border-radius:999px}
#action-dialog{border-radius:28px;border-color:var(--glass-edge);box-shadow:0 14px 48px var(--glass-shadow)}
#action-dialog::backdrop{background:#0005;-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px)}
/* Every details/summary, including dynamically inserted results, uses the same paired chevrons.
   Keep the semantic native disclosure, keyboard controls, and existing open/closed logic. */
body details>summary{list-style:none!important;display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:44px;cursor:pointer;text-align:left;min-width:0}
body details>summary::-webkit-details-marker{display:none!important}
body details>summary::marker{content:""}
body details>summary::after{content:""!important;display:block!important;float:none!important;flex:0 0 30px!important;width:30px!important;height:30px!important;margin:0 0 0 auto!important;border:0!important;border-radius:11px!important;transform:none!important;background-color:var(--glass-control);background-image:linear-gradient(135deg,transparent 39%,var(--glass-chevron-ink) 39% 61%,transparent 61%),linear-gradient(45deg,transparent 39%,var(--glass-chevron-ink) 39% 61%,transparent 61%),linear-gradient(45deg,transparent 39%,var(--glass-chevron-ink) 39% 61%,transparent 61%),linear-gradient(135deg,transparent 39%,var(--glass-chevron-ink) 39% 61%,transparent 61%);background-size:6px 6px;background-repeat:no-repeat;background-position:calc(50% - 2.5px) calc(50% - 4px),calc(50% + 2.5px) calc(50% - 4px),calc(50% - 2.5px) calc(50% + 4px),calc(50% + 2.5px) calc(50% + 4px)}
body details[open]>summary::after{transform:none!important;background-color:var(--soft);box-shadow:inset 0 0 0 1px var(--glass-edge)}
.discovery-form>details,.library-filter{border:1px solid var(--glass-edge);border-radius:17px;background-color:var(--glass-surface);padding:4px 11px}
.discovery-form>details[open]{padding-bottom:12px}
.library-filter>.panel{margin:6px 0 8px;box-shadow:none}
body details:not([open])>:not(summary){display:none!important}
body details>summary:focus-visible{outline-offset:2px;border-radius:12px}
/* Switches express on/off preferences; multi-selection and explicit confirmation remain compact checkboxes. */
body input[type=checkbox]:not(.automation-switch):not(.ui-switch){width:19px;height:19px;min-height:0;padding:0;flex:none;accent-color:var(--accent);appearance:auto;vertical-align:middle}
body input[type=checkbox]:not(.automation-switch):not(.ui-switch):disabled{opacity:.55}
.discovery-form>.ui-setting-row{display:flex;align-items:center;justify-content:space-between;gap:14px;min-height:56px;padding:4px 0 12px;color:var(--text);cursor:pointer}
.ui-setting-copy{display:grid;gap:4px;flex:1;min-width:0}
.ui-setting-copy strong{font-size:14px;font-weight:600;line-height:1.45}
.ui-setting-copy small{font-size:12px;letter-spacing:0;line-height:1.5;color:var(--muted)}
.discovery-record-settings>button{margin:0;min-height:44px}
body input[type=checkbox].ui-switch,body input[type=checkbox].automation-switch{
 -webkit-appearance:none;appearance:none;display:block;position:relative;flex:none;align-self:center;width:46px;height:26px;min-height:0;padding:0;margin:0;border:1px solid var(--line);border-radius:999px;background:var(--glass-control);box-shadow:inset 0 1px 2px var(--glass-shadow);cursor:pointer;transition:background .15s,border-color .15s
}
body input[type=checkbox].ui-switch::before,body input[type=checkbox].automation-switch::before{
 content:"";position:absolute;left:3px;top:3px;width:18px;height:18px;background:#fff;border-radius:50%;box-shadow:0 1px 4px #0003;transition:transform .15s
}
body input[type=checkbox].ui-switch:checked,body input[type=checkbox].automation-switch:checked{background:#25834c;border-color:#25834c}
body input[type=checkbox].ui-switch:checked::before,body input[type=checkbox].automation-switch:checked::before{transform:translateX(20px)}
body input[type=checkbox].ui-switch:disabled,body input[type=checkbox].automation-switch:disabled{opacity:.5;cursor:not-allowed}
body input[type=checkbox]:focus-visible{outline:2px solid var(--muted);outline-offset:3px}
@media(prefers-reduced-transparency:reduce){
 :root{--glass-surface:var(--panel);--glass-control:var(--soft);--glass-edge:var(--line)}
 header,#bottom-nav,#action-dialog{background:var(--panel);-webkit-backdrop-filter:none;backdrop-filter:none}
 body{background:var(--bg)}
}
@media(forced-colors:active){body details>summary::after{border:1px solid ButtonText!important;forced-color-adjust:none;--glass-chevron-ink:ButtonText;background-color:Canvas}body input[type=checkbox].ui-switch,body input[type=checkbox].automation-switch{appearance:auto;-webkit-appearance:auto}body input[type=checkbox].ui-switch::before,body input[type=checkbox].automation-switch::before{display:none}}


/* Compact in-place navigation and selector refinements. */
.library-overview{display:block;margin:8px 0;min-width:0}
.library-overview>.library-organize{width:100%;min-width:0;box-sizing:border-box;border:1px solid var(--glass-edge);padding:0 13px;border-radius:var(--rv-radius);margin:0}
.library-organize>summary{min-height:50px;padding:6px 0}
.library-organize-body{padding:10px 0 12px;display:grid;gap:8px;min-width:0}
.library-organize-body .section-head{margin:0;padding:0}
.library-organize-body .section-head h3{font-size:13px;color:var(--muted);margin:2px 0}
.library-organize-body .category-grid{grid-template-columns:repeat(auto-fit,minmax(min(135px,100%),1fr));gap:7px}
.library-organize-body .category-tile{min-height:54px;padding:8px 10px;border-radius:13px;background:var(--glass-control);border-color:var(--glass-edge);box-shadow:none}
.library-organize-body .category-tile svg{color:var(--muted);width:20px;height:20px}
.library-organize-body .library-chips{margin:0;gap:6px}
#resource-extra{padding:0 10px;border:1px solid var(--glass-edge);border-radius:15px;background:var(--glass-control);margin:0;min-width:0}
#resource-extra>summary{min-height:44px;padding:5px 0;font-size:14px;line-height:1.4}
#resource-extra[open]>.registration{margin:0;padding:10px 0 12px;border-top:1px solid var(--glass-edge)}
#resource-extra input,#resource-extra textarea,#resource-extra .choice-trigger{background:var(--glass-surface)}
.choice-trigger{background:var(--glass-control);border:1px solid var(--glass-edge);border-radius:15px;color:var(--text);min-width:0}
.choice-trigger[aria-expanded=true]{box-shadow:inset 0 0 0 1px var(--line)}
#choice-dialog[open]{position:static;inset:auto;display:block;box-sizing:border-box;width:100%;max-width:none;max-height:min(360px,55dvh);margin:0;flex:1 0 100%;padding:9px;border:1px solid var(--glass-edge);border-radius:18px;overflow:auto;background:var(--glass-surface);color:var(--text);box-shadow:0 4px 16px var(--glass-shadow),inset 0 1px 0 var(--glass-shine)}
#choice-dialog:not([open]){display:none}
@supports(backdrop-filter:blur(16px)){#choice-dialog[open]{backdrop-filter:blur(18px) saturate(130%);-webkit-backdrop-filter:blur(18px) saturate(130%)}}
.choice-head{padding:0 6px 4px;margin:0;border-bottom:1px solid var(--glass-edge)}
.choice-head h2{font-size:13px;color:var(--muted);font-weight:550}
#choice-cancel,#action-cancel{color:var(--text);background:var(--glass-control);border:1px solid var(--glass-edge);border-radius:12px;min-height:36px;padding:6px 12px;font-size:13px}
#choice-options{display:grid;gap:2px;padding-top:5px}
#choice-options .choice-option{min-height:44px;border:0;background:transparent;border-radius:11px;padding:9px 10px;color:var(--text)}
#choice-options .choice-option[aria-pressed=true]{background:var(--glass-control);font-weight:650}
#choice-options .choice-check{color:var(--text)}
.manage-automation{min-width:0;margin:12px 0 15px}
.manage-automation>.section-label{margin:0 0 8px}
.manage-automation .backup-overview{padding:10px 13px;margin:0 0 9px;border-radius:16px}
.manage-automation .backup-overview h3{font-size:14px;margin:0}.automation-overview-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px}.automation-overview-head button{font-size:12px;min-height:36px;padding:5px 10px;border-radius:12px}
.manage-automation .backup-overview p{margin:3px 0;font-size:12px}
.backup-home{display:grid;gap:8px;min-width:0}
.automation-inline-section{border:1px solid var(--glass-edge);padding:0 12px;margin:0;min-width:0;scroll-margin-top:90px}
.automation-inline-section>summary{min-height:56px;padding:7px 0;gap:10px}
.automation-inline-title{display:grid;gap:3px;flex:1;min-width:0}
.automation-inline-title strong{font-size:15px;font-weight:600}
.automation-inline-title small{font-size:12px;overflow-wrap:anywhere}
.automation-inline-section>.backup-form{margin:0;padding:12px 0;max-width:none;border:0;background:transparent;box-shadow:none;border-radius:0}
.automation-inline-section>div:not(.backup-form){padding:10px 0;min-width:0}
.automation-inline-section .task-disclosure{margin:6px 0}
.automation-inline-section .section-label{margin:0 0 8px}
@media(prefers-reduced-transparency:reduce){#choice-dialog[open]{background:var(--panel);backdrop-filter:none;-webkit-backdrop-filter:none}}


/* The management homepage is a set of compact disclosure groups. */
#manage-automation{min-width:0}
.manage-runtime-body{padding:10px 0 12px;border-top:1px solid var(--glass-edge);display:grid;gap:6px}
.manage-runtime-body p{margin:0;font-size:13px;line-height:1.55;overflow-wrap:anywhere}
.manage-runtime-body>button{justify-self:start;min-height:36px;padding:6px 12px;border-radius:12px;font-size:13px}
#automation-panel>.backup-overview{padding:12px 14px;margin:0 0 12px}
#automation-panel>.backup-form{max-width:none}
.library-primary-tools{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.library-primary-tools>.catalog-entry{grid-column:auto;min-width:0;min-height:44px;font-size:14px}
#automation-panel .queue-advice{margin:12px 0;padding:12px 14px;border-radius:14px;background:var(--panel);border:1px solid var(--line);border-inline-start:4px solid var(--brand,var(--text));overflow-wrap:anywhere;font-size:14px;line-height:1.6}
#automation-panel .task-detail>button{max-width:100%;white-space:normal}
#automation-panel .automation-overview-head button{width:auto;margin:0;min-height:44px;flex-shrink:0}
#automation-panel .automation-overview-head h3{margin:0}
#automation-panel .automation-overview-head{gap:12px;flex-wrap:wrap}
#automation-panel :is(input,textarea,select){scroll-margin-block:84px calc(110px + env(safe-area-inset-bottom))}
@media(max-width:600px){#automation-panel :is(input[type=url],textarea,select){font-size:16px}}

#automation-panel .queue-search{display:flex;gap:8px;align-items:center;margin-top:14px}
#automation-panel .queue-search input{flex:1;min-width:0;width:0;font-size:16px;min-height:46px;background:var(--panel);color:var(--text);border:1px solid var(--line);border-radius:14px;padding:9px 12px}
#automation-panel .queue-search button{min-height:46px;flex:none;padding-inline:13px}
#automation-panel .queue-results{overflow-wrap:anywhere;margin:10px 2px;line-height:1.55}
@media(min-width:760px){#automation-panel .queue-search{max-width:480px}}
.request-history{border:1px solid var(--line);border-radius:14px;padding:0 12px;min-width:0;margin:12px 0;background:var(--panel)}
.request-history>summary{font-weight:600;min-height:46px;cursor:pointer;line-height:46px}
.request-history[open]{padding-bottom:12px}
.request-history .attempt{padding:12px 0;border-top:1px solid var(--line)}
.request-history .attempt-title,.request-history .attempt-id{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.request-history .attempt-title span,.request-history .attempt-state{font-size:14px}
.request-history .attempt-state{margin:6px 0;display:flex;align-items:center;gap:7px}
.request-history .attempt-state::before{content:"";flex:none;width:8px;height:8px;border-radius:50%;background:var(--muted)}
.request-history [data-evidence=confirmed] .attempt-state::before{background:#36866b}
.request-history [data-evidence=review] .attempt-state::before{background:#cf8b36}
.request-history .attempt-title span{font-variant-numeric:tabular-nums}
.request-history .attempt-id{margin-top:8px;background:var(--soft);padding:6px 8px;border-radius:10px}
.request-history .attempt-id code{flex:1 1 130px;min-width:0;overflow-wrap:anywhere;user-select:all;-webkit-user-select:all;font-size:13px}
#automation-panel .request-history button{min-height:44px;margin:0}
#automation-panel .request-history .attempt-id button{width:auto;flex:none;padding:6px 10px;font-size:13px}
.request-history [role=status]:empty{display:none}
.queue-filters{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;padding:4px;background:var(--soft);border-radius:16px;margin-block:12px}
.queue-filters button{min-height:44px;min-width:0;padding:6px 3px;background:transparent;border:0;box-shadow:none;color:var(--muted);font-size:14px;font-variant-numeric:tabular-nums;border-radius:12px}
.queue-filters button[aria-pressed=true]{background:var(--panel);color:var(--text);font-weight:650;box-shadow:0 1px 4px #0001}
#automation-panel .queue-advice p{margin:0}
#automation-panel .queue-advice button{margin-top:8px;min-height:44px}
#automation-panel .task-detail .queue-remove{display:block;color:var(--muted);margin:8px 0 0;background:transparent}
#backup-panel input[type=file]{min-width:0;width:100%;font-size:16px}
.restore-conflicts{padding:14px;margin-block:14px;border:1px solid var(--line);border-radius:14px;background:var(--soft);overflow-wrap:anywhere}
.restore-conflicts p{margin:6px 0 0;line-height:1.55}
#backup-panel .recovery-summary{overflow-wrap:anywhere;min-width:0}
@media(min-width:760px){.queue-filters{max-width:480px}}
/* Compact status panels reuse the active palette and the system appearance. */
#page-home,#automation-panel,#coverage-list,#page-jobs,#library-panel,#backup-panel,#index-history-panel,#inventory-panel,#online-discovery-panel{
 --signal:color-mix(in srgb,var(--brand) 68%,var(--text));
 --caution:color-mix(in srgb,#e69738 62%,var(--text));
 --tint:color-mix(in srgb,var(--brand) 10%,var(--panel));
 --review-tint:color-mix(in srgb,#e69738 10%,var(--panel));
}
#page-home .dashboard-metrics,#automation-panel>.backup-overview{
 background:radial-gradient(ellipse at 0 0,var(--tint),transparent 78%),var(--panel)
}
#page-home .dashboard-metric svg{box-sizing:content-box;padding:7px;border-radius:12px;background:var(--tint);color:var(--signal)}
#page-home .dashboard-metric:nth-child(2) svg{background:color-mix(in srgb,#849be3 14%,var(--panel));color:color-mix(in srgb,#849be3 60%,var(--text))}
#page-home .dashboard-metric:last-child svg{background:var(--review-tint);color:var(--caution)}
#page-home #home-discovery{position:relative;isolation:isolate;overflow:hidden;background:linear-gradient(112deg,var(--accent) 18%,color-mix(in srgb,var(--accent) 68%,var(--brand)))}
#page-home #home-discovery::before{content:"";position:absolute;z-index:-1;width:180px;height:180px;right:2%;bottom:-120px;border-radius:50%;background:repeating-radial-gradient(closest-side,transparent 0 10px,currentColor 11px 12px);opacity:.14}
#page-home #home-discovery svg{width:30px;height:30px}
#page-home :is(.section-head h3,.home-activity h2){display:flex;align-items:center;gap:8px}
#page-home :is(.section-head h3,.home-activity h2)::before{content:"";width:4px;height:15px;border-radius:4px;background:var(--brand)}
#automation-panel .automation-overview-head h3{font-size:17px}
#automation-panel .automation-overview-head button,.queue-badges span,.task-state,.recovery-links a,.proof-result strong,.recovery-proof h3,.coverage-panel h3{display:flex;align-items:center;gap:6px}
#automation-panel .automation-overview-head button svg,.queue-badges svg,.task-icon svg,.queue-advice svg,#coverage-list :is(.coverage-panel,.recovery-proof) svg{width:19px;height:19px;flex:none}
#automation-panel .automation-overview-head button svg,.queue-badges svg{width:15px;height:15px}
.quota-visual{display:flex;align-items:center;gap:16px;margin-block:5px 12px;font-variant-numeric:tabular-nums}
.quota-visual>div+div{min-width:0}
.quota-visual strong{display:block;font-size:18px;line-height:1.3}
.quota-visual small{font-size:13px;letter-spacing:normal}
.quota-dial{position:relative;width:80px;height:80px;flex:none;display:grid;align-content:center;justify-items:center}
.quota-dial svg{position:absolute;inset:0;width:100%;height:100%;stroke:var(--line);color:var(--signal)}
.quota-dial circle:last-child{stroke:currentColor}
.quota-visual[data-low=true] svg{color:var(--caution)}
.quota-dial strong{font-size:24px;font-weight:650;line-height:1.1}
.quota-dial small{font-size:11px;color:var(--muted)}
.queue-badges{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}
.queue-badges span{font-size:12px;padding:3px 8px;background:var(--tint);border-radius:8px}
#automation-panel>.backup-overview>p{border-top:1px solid var(--line);margin:0;padding-top:9px;font-size:13px}
#automation-panel .queue-advice{display:grid;grid-template-columns:auto minmax(0,1fr);align-items:start;gap:8px;background:var(--tint);border-inline-start-width:1px}
#automation-panel .queue-advice svg{margin-top:2px;color:var(--signal)}
#automation-panel .queue-advice[data-review=true]{background:var(--review-tint);border-color:color-mix(in srgb,#e69738 34%,var(--line))}
#automation-panel .queue-advice[data-review=true] svg{color:var(--caution)}
#automation-panel .queue-advice button{grid-column:2;justify-self:start;margin:0}
.task-disclosure{--task-color:var(--signal);--task-bg:var(--tint)}
.task-disclosure[data-tone=review]{--task-color:var(--caution);--task-bg:var(--review-tint)}
.task-disclosure[data-tone=muted]{--task-color:var(--muted);--task-bg:var(--soft)}
.task-icon{width:38px;height:38px;border-radius:12px;color:var(--task-color);background:var(--task-bg);display:grid;place-items:center;flex:none}
#automation-panel .task-summary strong{font-size:15px}
.task-meta{display:flex;gap:4px 8px;align-items:center;flex-wrap:wrap}
.task-state{background:var(--task-bg);color:var(--text);padding:2px 7px;border-radius:8px;font-weight:500}
.task-state::before{content:"";width:6px;height:6px;border-radius:50%;background:var(--task-color)}
#automation-panel .queue-filters button[aria-pressed=true]{outline:1px solid var(--line)}
#automation-panel .queue-filters button{overflow-wrap:anywhere}
#automation-panel .queue-search,#automation-panel .queue-filters{max-width:none}
#automation-panel .queue-search button{margin:0}
.coverage-comparison,.recovery-links{display:grid;gap:12px;grid-template-columns:minmax(0,1fr);margin-block:12px}
#coverage-list .coverage-panel{margin:0;min-width:0;font-variant-numeric:tabular-nums}
#coverage-list .coverage-panel h3,.recovery-proof h3{margin:0 0 12px;font-size:17px;gap:9px}
#coverage-list :is(.coverage-panel,.recovery-proof) svg{color:var(--signal)}
#coverage-list .coverage-panel p{font-size:13px;line-height:1.5;margin:6px 0 12px}
#coverage-list .coverage-panel p:last-child{margin-bottom:0}
.coverage-panel h4{font-size:14px;margin:0 0 8px}
.coverage-bar{height:9px;display:flex;gap:3px;margin:8px 0;border-radius:12px;overflow:hidden}
.coverage-bar span{background:var(--signal);min-width:3px}
.coverage-bar [data-part="1"]{background:#dc933c}
.coverage-bar [data-part="2"]{background:repeating-linear-gradient(120deg,var(--line) 0 3px,var(--muted) 3px 5px)}
.release-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));padding-block:8px;border-radius:12px;background:var(--tint);text-align:center}
.release-stats>div+div{border-left:1px solid var(--line)}
.release-stats strong{display:block;font-size:18px}
.release-stats small{font-size:12px;letter-spacing:0}
#coverage-list .open-recovery{width:100%;min-height:46px;background:var(--tint);font-weight:600;margin:0}
.open-recovery+div{scroll-margin-top:68px}
.recovery-links{margin:0}
.recovery-links a{border:1px solid var(--line);border-radius:12px;min-height:46px;padding:9px 12px;gap:10px;font-size:14px}
#coverage-list .recovery-proof :is(select,input){width:100%;min-width:0;min-height:46px;font-size:16px;scroll-margin-block:84px calc(100px + env(safe-area-inset-bottom))}
#coverage-list .recovery-proof button.primary{text-align:center}
.recovery-proof .help-code{white-space:pre-wrap;overflow-wrap:anywhere}
.proof-result{border-radius:14px;background:var(--tint);padding:14px;overflow-wrap:anywhere}
.proof-result[data-state=review]{background:var(--review-tint)}
.proof-result:empty{display:none}
.proof-result p{font-size:13px;margin:6px 0}
.proof-result a{display:inline-flex;align-items:center;min-height:44px}
@media(min-width:760px){
 .coverage-comparison,.recovery-links{grid-template-columns:repeat(2,minmax(0,1fr))}
 #automation-panel>.backup-overview{display:grid;grid-template-columns:1fr 1fr;gap:8px 20px;align-items:center;padding:16px 20px}
 #automation-panel .automation-overview-head{grid-column:1/-1}
 #automation-panel>.backup-overview>p{border:0;border-inline-start:1px solid var(--line);padding:10px 0 10px 20px;font-size:14px}
 #automation-panel .quota-visual{margin:0}
 #automation-panel .queue-search input{width:auto}
}
#page-home :is(.dashboard-recent,.home-activity) .compact{box-shadow:none;background:transparent;gap:12px}
#page-home :is(.dashboard-recent,.home-activity) .compact>svg:first-child{width:40px;height:40px;padding:10px;border-radius:13px;background:var(--tint);color:var(--signal);flex:none}
#page-home .home-activity .compact>svg:first-child{background:var(--soft);color:var(--text)}
#page-resources:has(#automation-panel:not([hidden]))>.toolbar{margin-block:14px 0}
#page-resources:has(#automation-panel:not([hidden])) #resource-back{margin-bottom:6px!important}
.version-filters{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;padding:4px;background:var(--soft);border-radius:14px;margin-top:14px}
#coverage-list .version-filters button{margin:0;padding:5px 1px;min-height:44px;background:transparent;font-size:14px;border:0;box-shadow:none}
#coverage-list .version-filters button[aria-pressed=true]{background:var(--panel);font-weight:600;box-shadow:0 1px 4px #0001}
#coverage-list .release-coverage>label{display:flex;align-items:center;gap:8px;min-height:44px}
#coverage-list .release-coverage input[type=checkbox]{width:22px;min-height:22px;height:22px}
/* Workspace and overview */
:root{--rv-blue:#6287cd;--rv-indigo:#9b83c7;--rv-gold:#db994b;--rv-teal:#469a88}
:root:not([data-palette=mono]){--rv-teal:color-mix(in srgb,var(--palette-seed) 68%,#31655c)}
[data-tone=blue],[data-segment="1"]{--tone:var(--rv-blue)}
[data-tone=teal],[data-segment="0"]{--tone:var(--rv-teal)}
[data-tone=indigo],[data-segment="3"]{--tone:var(--rv-indigo)}
[data-tone=amber],[data-segment="2"]{--tone:var(--rv-gold)}
#page-home .dashboard-summary{border:1px solid var(--glass-edge);background:var(--panel);box-shadow:0 6px 24px var(--glass-shadow);border-radius:var(--rv-radius);overflow:hidden}
#page-home .dashboard-metrics{position:relative;isolation:isolate;background:linear-gradient(110deg,color-mix(in srgb,#173c36 88%,var(--brand)),color-mix(in srgb,#23544f 60%,var(--brand)));color:#fff;border:0;border-radius:0;padding:14px 0}
#page-home .dashboard-metrics::before{content:"";position:absolute;inset:0;z-index:-1;background:repeating-radial-gradient(ellipse 160px 135px at 98% 170%,transparent 0 11px,#ffffff17 12px 13px)}
#page-home .dashboard-metric{padding:0 4px;gap:4px}
#page-home .dashboard-metric+.dashboard-metric{border-color:#ffffff30}
#page-home .dashboard-metric .muted{color:#f3fcf8;font-size:13px}
#page-home .dashboard-metrics .dashboard-metric svg{color:#cef0e3;background:transparent;padding:0;width:19px;height:19px;border-radius:0}
#page-home .dashboard-metric strong{font-size:26px;font-weight:650;letter-spacing:-.03em}
.library-breakdown{padding:10px 15px 12px;min-width:0}
.breakdown-head,.breakdown-switch,.breakdown-pager{display:flex;align-items:center;gap:6px;justify-content:space-between}
.breakdown-head h3{font-size:16px;margin:0}
.breakdown-switch{gap:0}
.breakdown-switch button,.breakdown-pager button{padding:4px 9px;background:none;border:0;font-size:13px;min-height:44px;color:var(--muted);border-radius:12px;box-shadow:none}
.breakdown-switch [aria-pressed=true]{background:var(--tint);color:var(--signal);font-weight:650}
.breakdown-body{display:flex;gap:clamp(12px,4.5vw,28px);align-items:center;font-variant-numeric:tabular-nums;margin-top:4px}
.breakdown-ring{width:38%;max-width:146px;position:relative;display:grid;align-content:center;justify-items:center;aspect-ratio:1}
.breakdown-ring svg{width:100%;height:100%;position:absolute;inset:0}
.breakdown-ring circle{color:var(--tone)}
.breakdown-ring strong{font-size:clamp(20px,5vw,29px);letter-spacing:-.04em;line-height:1.15}
.breakdown-ring small{font-size:12px;color:var(--muted);letter-spacing:0}
.breakdown-rows{flex:1;min-width:0}
#page-home .breakdown-row{background:none;box-shadow:none;border:0;border-radius:0;display:grid;grid-template-columns:10px minmax(0,1fr) auto 14px;align-items:center;gap:8px;min-height:44px;padding:5px 0;width:100%;text-align:left;font-size:14px}
#page-home .breakdown-row+.breakdown-row{border-top:1px solid var(--line)}
#page-home .breakdown-row:active{background:var(--soft)}
.breakdown-row .segment-dot{grid-column:1;grid-row:1;width:10px;height:10px;background:var(--tone);border-radius:4px}
.breakdown-row .segment-name{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.breakdown-row>svg{width:14px;height:14px;color:var(--muted)}
#page-home [data-dimension=category] .breakdown-row{grid-template-columns:minmax(0,1fr) minmax(0,1.2fr) 38px 14px}
.segment-track{height:8px;border-radius:8px;background:var(--soft);overflow:hidden}
.segment-track>span{display:block;background:var(--tone);height:100%;border-radius:8px;min-width:2px}
.breakdown-row>strong{text-align:right;font-size:15px}
#page-home .dashboard-summary>p,#page-home .dashboard-summary>button{margin:12px}
#page-home #home-discovery{min-height:60px;padding:10px 16px}
#page-home .home-heading{margin:6px 0 12px}
.section-symbol,#library-panel .library-item .resource-mark{width:40px;height:40px;flex:none;border-radius:13px;background:color-mix(in srgb,var(--tone) 15%,var(--panel));color:color-mix(in srgb,var(--tone) 74%,var(--text))}
.section-symbol{display:grid;place-items:center}
.section-symbol svg,#library-panel .resource-mark svg{width:21px;height:21px}
#settings-main .settings-row>span:nth-child(2),.section-copy{min-width:0;flex:1}
#settings-main .settings-row{min-height:68px}
#page-manage .manage-disclosure>summary{display:flex;align-items:center;gap:12px;padding:10px 0;min-height:68px;text-align:left}
#page-manage .manage-disclosure{min-width:0;margin-block:10px;padding:0 14px}
#page-manage .manage-disclosure[open]{padding-bottom:12px}
#page-manage .manage-disclosure[open]>summary{border-bottom:1px solid var(--line);margin-bottom:8px}
.section-copy strong,.section-copy small{display:block;line-height:1.45;overflow-wrap:anywhere}
.section-copy strong{font-size:15px;font-weight:620}
.section-copy small{color:var(--muted);letter-spacing:0;font-size:12px;font-weight:400;margin-top:2px}
#page-manage .toolbar,#page-resources>.toolbar{margin-top:12px}
#library-panel .library-primary-tools button{min-height:46px;display:flex;justify-content:center;align-items:center;gap:7px;min-width:0;padding-inline:6px}
.library-primary-tools svg{width:17px;height:17px;color:var(--signal,var(--brand))}
#library-panel .library-modebar{padding:3px;border-radius:16px;background:var(--soft);gap:2px}
#library-panel .mode-chip{flex:1 0 auto;border:0;background:none;font-size:13px;color:var(--muted);padding:5px 8px;min-height:44px;border-radius:13px;box-shadow:none}
#library-panel .mode-chip[aria-pressed=true]{background:var(--panel);color:var(--text);box-shadow:0 1px 4px #0001;font-weight:650}
#library-panel .library-list .library-row{border-radius:18px;padding:8px 10px;margin-block:9px}
#library-panel .library-item{gap:12px;box-shadow:none}
#library-panel .library-item-body{min-width:0;max-width:100%}
#library-panel .library-item-body>strong{font-size:15px;line-height:1.4}
#library-panel .library-item-body>small{line-height:1.45;font-size:12px;letter-spacing:0;overflow-wrap:anywhere}
#library-panel .resource-paused{color:var(--warn);font-weight:600}
#library-panel .library-item .library-chip{min-width:0;max-width:100%;overflow-wrap:anywhere;font-size:12px;padding:2px 8px}
#library-panel .library-item .library-chips:empty{display:none}
.library-browse>.section-head{scroll-margin-block-start:calc(65px + env(safe-area-inset-top))}
#library-panel .library-controls :is(input,select),#library-panel input[type=search]{font-size:16px;scroll-margin-block:80px 100px}
#library-panel .active-filters button{max-width:100%;overflow-wrap:anywhere;min-height:44px;white-space:normal}
@media(max-width:365px){
 .library-breakdown{padding-inline:10px}
 .breakdown-switch button{padding-inline:5px}
 #page-home .breakdown-row{font-size:13px;gap:4px}
}
@media(min-width:760px){
 #page-home:not([hidden]){display:grid;grid-template-rows:auto auto 1fr auto auto;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;align-items:start}
 #page-home>.home-heading{grid-column:1/-1;margin:12px 0 0}
 #page-home>.dashboard-summary{grid-column:1;grid-row:2/4;margin:0;align-self:stretch}
 #page-home>.organization-section[open]{grid-column:1/-1}
 #page-manage .manage-disclosure[open] .grouped-menu{grid-template-columns:minmax(0,1fr)}
 #page-home>.home-actions{grid-column:2;grid-row:2;margin:0}
 #page-home>.dashboard-recent{grid-column:2;grid-row:3;margin:0;align-self:stretch}
 #page-home>.home-activity{grid-column:1/-1;margin:0}
 #page-home>.organization-section{margin:0}
 #page-home .breakdown-body{gap:14px}
 #page-manage:not([hidden]){display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;align-items:start}
 #page-manage>#manage-automation{display:contents}
 #page-manage>.toolbar,#page-manage>.muted{grid-column:1/-1;margin-bottom:0}
 #page-manage .manage-disclosure{margin:0}
 #settings-main:not([hidden]){display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:16px;align-items:start}
 #settings-main>.page-title,#settings-main>p{grid-column:1/-1}
 #settings-main .settings-group-heading:nth-of-type(2){grid-area:3/2}
 #settings-main .settings-list:nth-of-type(2){grid-area:4/2}
 #settings-main .settings-group-heading:last-of-type,#settings-main .settings-list:last-of-type{grid-column:1/-1}
 #library-panel .library-primary-tools{grid-template-columns:repeat(4,minmax(0,1fr))}
 #library-panel .library-list.view-grid{gap:12px;grid-template-columns:repeat(2,minmax(0,1fr))}
 #library-panel .library-list.view-grid .library-row{margin:0}
}
#library-panel .drill-tools{margin-block:6px;padding:0 14px;background:var(--panel);border:1px solid var(--line);border-radius:16px}
#library-panel .drill-tools[open]{padding-bottom:12px}
#library-panel .drill-tools>.library-modebar{margin-block:10px}
#library-panel .drill-tools>summary{min-height:46px;display:flex;align-items:center;justify-content:space-between}
#library-panel .library-browse>.back{margin-bottom:6px!important}
#library-panel .library-browse>.pager{scroll-margin-bottom:100px}
/* WebKit's intrinsic search field width must not expand the toolbar grid. */
#library-panel .library-top{grid-template-columns:minmax(0,1fr)}
#library-panel .library-top>*{min-width:0}
#library-panel .library-search input[type=search]{width:0;flex:1 1 0;min-width:0}
#page-resources:has(.library-browse>.back)>.toolbar{margin-bottom:0}
/* Filtered library, recent workflow results and restore plans. */
#library-panel .library-summary:not(:empty){
 display:flex;align-items:center;gap:6px;justify-content:space-between;margin:0 0 8px;
 padding:3px 5px 3px 13px;background:linear-gradient(110deg,var(--tint),var(--panel));border:1px solid var(--line);border-radius:16px
}
.library-summary,.library-meta,#job-tabs,.plan-row{font-variant-numeric:tabular-nums}
.library-summary button,.library-total,.library-meta,.library-meta>span{display:inline-flex;align-items:center;gap:5px;font-size:13px}
.library-total{margin-inline-end:auto;color:var(--muted)}
.library-total strong{color:var(--text);font-size:20px}
#library-panel .library-summary button{min-height:44px;background:transparent;padding:5px 9px;margin:0;border:0;box-shadow:none}
.library-summary svg,.library-meta svg{width:15px;height:15px;color:var(--signal)}
#library-panel .library-summary button[aria-pressed=true]{background:var(--soft);box-shadow:inset 0 0 0 1px var(--signal)}
.library-browse>p:empty,#backup-panel p:empty,#job-body p:empty{display:none}
.library-browse>p{font-size:12px;margin:8px 2px}
.library-meta{gap:10px;flex-wrap:wrap;color:var(--muted);min-width:0;margin-block:2px}
.library-meta>span{min-width:0;overflow-wrap:anywhere;font-size:12px}
.library-meta .language-label:before{content:"";height:7px;width:7px;background:var(--rv-blue);border-radius:50%;flex:none}
.library-meta svg{height:13px;width:13px}
#library-panel .resource-paused{font-size:12px}
#library-panel .library-row .icon-action[aria-pressed=true]{background:var(--tint);color:var(--signal)}
#library-panel .view-compact :is(.resource-mark,.library-chips,.library-meta>span){display:none}
#library-panel .view-compact .library-meta:not(:has(small)){display:none}
#library-panel .view-compact .library-row{margin-block:4px;padding-block:3px}
#library-panel .library-item .library-chips{gap:5px;margin-top:4px}
#library-panel .library-item .library-chip{border:0;background:color-mix(in srgb,var(--chip-ink,var(--brand)) 10%,var(--panel))}
#library-panel .library-chip.lib-blue{--chip-ink:var(--rv-blue)}
#library-panel .library-chip.lib-teal,#library-panel .library-chip.lib-green{--chip-ink:var(--rv-teal)}
#library-panel .library-chip.lib-purple,#library-panel .library-chip.lib-pink{--chip-ink:var(--rv-indigo)}
#library-panel .library-chip.lib-amber{--chip-ink:var(--rv-gold)}
#library-panel .selection-bar{top:calc(56px + env(safe-area-inset-top));box-shadow:0 4px 18px #0001}
#library-panel .selection-bar button{min-height:44px;margin:0}
#job-overview{border:1px solid var(--line);background:var(--panel);border-radius:20px;overflow:hidden;margin:6px 0 12px}
.job-search{display:flex;align-items:center;min-width:0;gap:8px;border-bottom:1px solid var(--line);padding:0 14px}
.job-search svg{width:19px;height:19px;color:var(--muted);flex:none}
#page-jobs .job-search input{min-height:48px;width:0;min-width:0;flex:1;background:transparent;border:0;border-radius:0;box-shadow:none;padding:4px 0;font-size:16px}
#job-tabs{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;padding:9px}
#job-tabs [data-state=active]{--ink:var(--caution)}
#job-tabs [data-state=success]{--ink:color-mix(in srgb,var(--rv-teal) 76%,var(--text))}
#job-tabs [data-state=partial]{--ink:color-mix(in srgb,var(--rv-indigo) 78%,var(--text))}
#job-tabs [data-state=failed],[data-tone=red]{--ink:var(--bad);--tone:var(--bad)}
#job-tabs button{display:grid;place-items:center;gap:4px;padding:7px 0;min-height:62px;border:0;border-radius:13px;margin:0;box-shadow:none;font-size:12px;line-height:1.3;min-width:0;color:var(--muted);background:transparent}
#job-tabs button strong{font-size:21px;color:var(--ink,var(--text));line-height:1.2}
#job-tabs button[aria-pressed=true]{background:color-mix(in srgb,var(--ink,var(--brand)) 11%,var(--panel));color:var(--text);font-weight:650}
.task-band,.plan-bar{display:flex;gap:3px;height:8px;border-radius:10px;overflow:hidden}
.task-band{grid-column:1/-1;margin:6px 5px 4px}
.task-band span{background:var(--ink);min-width:3px}
#job-body .task-row{padding:14px;margin:8px 0;gap:12px;align-items:center;scroll-margin-top:calc(64px + env(safe-area-inset-top));border-radius:18px}
.task-row .item-main{min-width:0;flex:1;display:grid;gap:4px;overflow-wrap:anywhere;text-align:start}
#job-body .task-row strong{font-size:15px;line-height:1.4;overflow-wrap:anywhere}
#job-body .task-row .state-label{margin:0;font-size:12px}
.task-row .task-advice,.task-row .row-subtitle,.task-caption,.archive-scope{font-size:12px;line-height:1.45;color:var(--muted);margin:0}
#job-body .task-caption{margin:6px 0}
#job-body .job-detail{overflow-wrap:anywhere;min-width:0}
#job-body .task-lead{background:var(--tint);padding:13px 15px;border-radius:14px}
#job-body .task-lead:has(.active,.failed,.partial){background:var(--review-tint)}
#job-body .task-lead p{font-size:14px;margin:5px 0}
#job-body .task-step{grid-template-columns:28px minmax(0,1fr);font-size:14px}
#job-body .task-step p{line-height:1.45;font-size:13px}
#job-body .task-step-dot.yes{background:color-mix(in srgb,var(--ok) 12%,var(--panel));border-color:transparent}
#job-body :is(.job-detail a,.job-detail button){min-height:44px;display:flex;align-items:center}
#job-feed{background:var(--review-tint);padding:10px 12px;border-radius:12px;font-size:14px;overflow-wrap:anywhere}
#backup-panel .backup-workspace{display:grid;grid-template-columns:minmax(0,1fr);gap:14px;align-items:start}
#backup-panel .backup-workspace>.panel{min-width:0;display:grid;grid-template-columns:minmax(0,1fr);gap:12px;margin:0}
#backup-panel .backup-export{background:linear-gradient(125deg,var(--tint),var(--panel))}
#backup-panel .backup-workspace>.panel>h3{display:flex;align-items:center;gap:10px;margin:0;font-size:18px}
#backup-panel .backup-workspace>.panel>p{font-size:14px;margin:0;line-height:1.6}
#backup-panel .backup-workspace>.panel>p.muted{font-size:13px}
#backup-panel .backup-workspace button{display:flex;align-items:center;justify-content:center;min-height:46px;gap:8px;margin:0}
#backup-download svg{width:18px;height:18px}
#backup-steps{display:flex;gap:6px;padding:0;margin:0;list-style:none;counter-reset:restore}
#backup-steps li{flex:1;display:flex;gap:5px;align-items:center;justify-content:center;counter-increment:restore;color:var(--muted);font-size:12px;white-space:nowrap}
#backup-steps li:before{content:counter(restore);display:grid;place-items:center;border-radius:50%;background:var(--soft);width:23px;height:23px;font-weight:650}
#backup-steps li[aria-current]{font-weight:650;color:var(--text)}
#backup-steps li[aria-current]:before{background:var(--accent);color:var(--on)}
#backup-steps li[data-done=true]:before{content:"✓";color:var(--ok);background:var(--tint)}
.backup-picker{display:flex;align-items:center;gap:10px;position:relative;border:1px dashed var(--line);padding:6px;border-radius:14px;background:var(--soft)}
.backup-picker>span:first-child{padding:12px;flex:none;font-weight:600;font-size:14px;border-radius:10px;background:var(--panel)}
#backup-filename{overflow-wrap:anywhere;min-width:0;font-size:14px}
#backup-panel .backup-picker input[type=file]{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer}
.backup-picker:focus-within{outline:2px solid var(--signal);outline-offset:3px}
.backup-picker:has(:disabled){opacity:.65}
#backup-panel .restore-conflicts{background:var(--review-tint)}
.restore-conflicts strong{color:var(--caution,var(--warn))}
#page-jobs .job-identity{padding:2px 4px;overflow-wrap:anywhere}
#page-jobs .job-identity strong{font-size:18px}
#page-jobs .job-identity p{margin:5px 0 0;font-size:13px;line-height:1.4}
#page-jobs .task-step{position:relative}
#page-jobs .task-step:not(:last-child):after{content:"";position:absolute;top:28px;bottom:-9px;left:13px;width:1px;background:var(--line)}
#page-jobs .task-row .state-label.partial{color:color-mix(in srgb,var(--rv-indigo) 61%,var(--text))}
#page-jobs .task-row .section-symbol svg{width:21px;height:21px}
#job-body:has(.job-detail) .archive-scope{display:none}
#coverage-panel.registration{max-width:none;width:100%;min-width:0;grid-template-columns:minmax(0,1fr);padding:0;margin:0}
#coverage-panel>p{margin:4px 0 8px;line-height:1.55;font-size:14px}
#coverage-list .budget-card{margin:0 0 12px}
#coverage-list .budget-card h3{font-size:17px;margin:0 0 4px}
.budget-head{display:flex;align-items:center;gap:12px;font-size:14px}
.budget-meter,.batch-bar{display:flex;gap:4px;margin-block:13px;height:9px}
.budget-meter span,.batch-bar span{flex:1;background:var(--line);border-radius:6px}
.budget-meter span[data-used=true],.batch-bar [data-batch=done]{background:var(--rv-teal)}
.budget-meter:not(:has([data-used=false])) span,.batch-bar [data-batch=skip]{background:var(--rv-gold)}
.budget-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:3px;background:var(--tint);border-radius:14px;padding:10px 2px}
.budget-stats div{display:grid;text-align:center;align-content:start;gap:4px;min-width:0}
.budget-stats strong{font-size:19px;font-variant-numeric:tabular-nums}
.budget-stats small{font-size:12px;color:var(--muted)}
#coverage-list .budget-card p,.batch-summary p{margin:8px 0;font-size:13px;line-height:1.5}
#coverage-list .budget-card details{margin:8px 0 0;padding:0 12px;border:0;box-shadow:none}
#coverage-list .budget-card summary{min-height:44px;display:flex;align-items:center;justify-content:space-between;font-size:14px}
@media(max-width:370px){.budget-stats{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}}
@media(min-width:760px){#page-jobs .task-step:after{display:none}}
#backup-summary:empty{display:none}
#backup-summary .recovery-summary{padding:0;margin:0;background:none;border:0;box-shadow:none}
.recovery-summary .recovery-metrics{grid-template-columns:minmax(0,1fr)}
.recovery-summary .recovery-metrics>.plan-row{padding:12px;gap:10px;background:var(--tint);border-radius:14px}
.plan-head,.plan-key{display:flex;gap:6px;justify-content:space-between;align-items:center;flex-wrap:wrap}
.plan-row .plan-head strong{font-size:14px}
.plan-key span{display:inline-flex;align-items:center;gap:6px}
.plan-key span:before{content:"";width:9px;height:9px;border-radius:3px}
.plan-key span:first-child:before,.plan-bar [data-kind=add]{background:var(--rv-teal)}
.plan-key span:last-child:before,.plan-bar [data-kind=skip]{background:var(--rv-blue)}
.plan-bar{background:var(--line)}.plan-bar span{min-width:3px}
@media(min-width:760px){
 #backup-panel .backup-workspace{grid-template-columns:minmax(0,4fr) minmax(0,6fr)}
 #job-body :is(#archive-list,#jobs-list):has(.task-row){display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
 #job-body .task-row{margin:0;min-width:0}
 #job-body .task-caption{grid-column:1/-1}
 #job-body .task-steps{grid-template-columns:repeat(2,minmax(0,1fr))}
 #index-history-panel .recovery-summary .recovery-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}
 #library-panel .view-grid .library-item{align-items:flex-start;flex-direction:row}
 #library-panel .view-grid .library-row{flex-wrap:nowrap;align-items:flex-start;padding:12px}
}
@media(max-width:370px){
 #library-panel .library-summary{gap:1px;padding-inline:7px 2px}
 #library-panel .library-summary button{padding-inline:5px;gap:4px}
 #job-tabs{gap:1px;padding:6px}
 #job-tabs button{font-size:11px}
 #job-body .task-row{gap:8px;padding:11px}
 #backup-steps li{gap:3px;font-size:11px}
}
/* Counts and filters refer to a single page of remote results. */
.page-breakdown{display:grid;grid-auto-columns:minmax(0,1fr);column-gap:5px;row-gap:12px}
.page-breakdown button{grid-row:1;display:grid;gap:2px;place-items:center;min-width:0;min-height:60px;margin:0;padding:6px 0;border:1px solid transparent;background:var(--soft);box-shadow:none;color:var(--text);border-radius:12px}
.page-breakdown button[aria-pressed=true]{background:color-mix(in srgb,var(--tone) 12%,var(--panel));border-color:var(--tone)}
.page-breakdown strong{font-size:21px;line-height:1.1;font-variant-numeric:tabular-nums}
.page-breakdown button span{font-size:12px;line-height:1.45}
.page-breakdown button:not(:first-child) strong{color:color-mix(in srgb,var(--tone) 60%,var(--text))}
.page-band{grid-row:2;grid-column:1/-1;display:flex;gap:2px;height:7px;border-radius:8px;overflow:hidden}
.page-band span{flex-basis:0;background:var(--tone)}
.inventory-summary,.discovery-insights{background:radial-gradient(ellipse at top left,var(--tint),transparent 72%),var(--panel)}
.inventory-summary{display:grid;gap:12px;position:relative;isolation:isolate;overflow:hidden}
.inventory-summary::before{content:"";position:absolute;z-index:-1;top:-60px;right:-10px;width:154px;height:154px;border-radius:50%;background:repeating-radial-gradient(closest-side,transparent 0 10px,var(--signal) 11px 12px);opacity:.08}
#inventory-list>.primary{margin-top:6px}
#inventory-notice{font-size:13px;margin:0 0 12px;line-height:1.55}
.inventory-records .inventory-record{height:100%}
.inventory-head{display:flex;align-items:center;gap:11px;overflow-wrap:anywhere}
.inventory-head>div{min-width:0}
.inventory-head :is(h3,p){margin:0}
.inventory-head h3{font-size:18px;letter-spacing:-.02em;margin-bottom:2px}
.inventory-head strong{display:block;font-size:17px}
.inventory-head small{display:block;font-size:13px;color:var(--muted);margin-top:3px}
.inventory-ref,.inventory-total{display:flex;align-items:center;flex-wrap:wrap;gap:7px;font-size:13px}
.inventory-ref{color:var(--signal);overflow-wrap:anywhere}
.inventory-ref code{margin-left:auto;font-size:12px;color:var(--muted)}
.inventory-ref svg{width:17px;height:17px}
.inventory-total strong{font-size:16px;font-variant-numeric:tabular-nums}
#inventory-list{display:grid;grid-template-columns:minmax(0,1fr);gap:10px}
#inventory-list>input{width:100%}
#inventory-list :is(.inventory-report,.inventory-receipt){margin:0;font-size:13px;overflow-wrap:anywhere}
.inventory-records,.discovery-results{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;align-items:start}
.inventory-records .repo,.discovery-results .repo{min-width:0;margin:0}
.inventory-tag{display:block;overflow-wrap:anywhere;font-size:12px;line-height:1.6;color:var(--muted);margin:10px 0}
.inventory-record :is(summary,a),.discovery-card :is(summary,a){display:flex;align-items:center;min-height:44px;color:var(--signal);font-size:14px;overflow-wrap:anywhere}
.inventory-record summary,.discovery-card summary{border-top:1px solid var(--line);cursor:pointer;justify-content:space-between;gap:8px}
.inventory-record pre{white-space:pre-wrap;overflow-wrap:anywhere}
.inventory-record p,.discovery-card p{font-size:14px;line-height:1.55}
.inventory-reason{margin:0;padding:10px;border-radius:10px;background:var(--review-tint)}
.inventory-receipt a{display:block;padding:12px 0;color:var(--signal)}
#online-discovery-panel .discovery-form:has(>input[type=search]){grid-template-columns:minmax(0,1fr) auto}
.discovery-form>details,.discovery-form>.text-action{grid-column:1/-1}
.discovery-form>details:not([open]){grid-column:1}
.discovery-form>details[open]+select{grid-column:1/-1}
.discovery-form>button,.discovery-form>select{min-height:44px;margin:0}
.discovery-form>button.primary{padding:6px 10px;font-size:14px}
.discovery-insights{margin:0 0 12px}
.discovery-insights>p{font-size:15px;margin:0 0 12px;color:var(--text);font-weight:600;overflow-wrap:anywhere}
.discovery-insights .discovery-jump{width:100%;background:var(--tint);color:var(--signal);margin:12px 0 0;min-height:44px}
.discovery-result-head{cursor:pointer;min-height:44px;color:var(--text);margin:0}
.discovery-result-head strong{flex:1;min-width:0;font-size:16px}
.discovery-result-head input[type=checkbox]{width:22px;height:22px;min-height:22px;accent-color:var(--brand);margin:0}
.discovery-card:has(input:checked){border-color:var(--signal);background:linear-gradient(125deg,var(--tint),var(--panel))}
.discovery-card>p{margin:10px 0}
.discovery-info{display:flex;align-items:center;flex-wrap:wrap;gap:6px 12px;color:var(--muted);font-size:13px;font-variant-numeric:tabular-nums}
.discovery-info span:first-child{background:color-mix(in srgb,var(--tone) 12%,var(--panel));color:color-mix(in srgb,var(--tone) 54%,var(--text));padding:4px 9px;border-radius:9px}
.discovery-info span:last-child{margin-left:auto}
#online-discovery-panel [role=status]{scroll-margin-top:calc(64px + env(safe-area-inset-top))}
.discovery-actions{scroll-margin-bottom:calc(95px + env(safe-area-inset-bottom))}
@media(min-width:760px){
 .inventory-records,.discovery-results{grid-template-columns:repeat(2,minmax(0,1fr))}
 .inventory-summary{grid-template-columns:repeat(2,minmax(0,1fr));align-items:center;column-gap:22px}
 .inventory-summary .page-breakdown{grid-area:1/2/3/3}
 .inventory-total{grid-column:1/-1;padding-top:10px;border-top:1px solid var(--line)}
 .discovery-insights{display:grid;grid-template-columns:1fr 1.25fr;align-items:center;gap:10px 20px}
 .discovery-insights>p,.discovery-insights .discovery-jump{margin:0}
 .discovery-insights>div{grid-area:1/2/3/3}
 .discovery-insights>p:has(~button[hidden]){grid-row:1/3}
 .discovery-results>.empty-state{grid-column:1/-1}
}
/* Resource details and Release selection */
.repo.resource-profile{border:0;background:transparent;display:grid;grid-template-columns:minmax(0,1fr);padding:0;background:none;box-shadow:none;min-width:0}
.resource-profile .detail-hero,.archive-project{position:relative;isolation:isolate;overflow:hidden;border-radius:18px;background:linear-gradient(116deg,color-mix(in srgb,#153932 85%,var(--brand)),color-mix(in srgb,#1b514b 70%,var(--brand)));color:white;padding:18px 15px}
.resource-profile .detail-hero::before,.archive-project::before{content:"";position:absolute;z-index:-1;right:-56px;bottom:-160px;width:292px;height:292px;background:repeating-radial-gradient(closest-side,transparent 0 13px,#ffffff1c 14px 15px);border-radius:50%}
.resource-profile .detail-hero .section-symbol,.archive-project .section-symbol{color:#f6fffa;background:#ffffff24}
.resource-profile .detail-hero>div{min-width:0}
.resource-profile .detail-hero h2{font-size:19px;line-height:1.3;color:#fff}
.resource-profile .detail-hero .muted,.archive-project small{color:#e7f8f0;font-size:13px}
.repo.resource-profile>a:first-of-type{display:flex;align-items:center;min-height:44px;font-size:14px;padding:0 14px;color:var(--text)}
.resource-profile>:is(button,.panel,.detail-group){margin:0;overflow-wrap:anywhere;min-width:0}
.profile-facts,.profile-legend{display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-size:13px;font-variant-numeric:tabular-nums}
.profile-facts{margin:10px 0}
.profile-facts span{display:flex;align-items:center;gap:5px;background:var(--soft);border-radius:10px;padding:5px 9px;overflow-wrap:anywhere}
.profile-facts span:first-child{background:color-mix(in srgb,var(--rv-gold) 15%,var(--panel))}
.profile-facts svg{width:15px;height:15px;flex:none}
.profile-identity h3{font-size:16px;margin:0 0 6px}
.profile-evidence:not(:empty){border-top:1px solid var(--line);margin:12px 0;padding-top:12px}
.profile-evidence strong{font-size:15px}
.profile-evidence p{font-size:14px;line-height:1.5}
.profile-chart,.file-meter{display:flex;gap:2px;height:8px;overflow:hidden;border-radius:8px;background:var(--soft)}
.profile-chart{margin:10px 0}
.profile-chart span,.file-meter span{background:var(--tone)}
.profile-legend{justify-content:space-between}
.profile-legend span::before{content:"";display:inline-block;width:9px;height:9px;border-radius:3px;margin-right:5px;background:var(--tone)}
#archive-step{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px;text-align:center;font-size:13px;margin:0 0 14px}
#archive-step span{color:var(--muted);padding:6px 0}
#archive-step span::after{content:"";display:block;margin-top:7px;border-radius:4px;height:5px;background:var(--line)}
#archive-step .visited::after{background:color-mix(in srgb,var(--rv-teal) 50%,var(--panel))}
#archive-step [aria-current=step]{color:var(--signal);font-weight:650}
#archive-step [aria-current=step]::after{background:var(--rv-teal)}
#archive-screen .archive-project{margin:0 0 12px}
#archive-screen :is(.version-selection,.file-summary){margin:0 0 12px;display:grid;grid-template-columns:minmax(0,1fr);gap:10px}
#archive-screen :is(.version-selection,.file-summary)>:is(p,button){margin:0}
.version-header{display:flex;align-items:center;justify-content:space-between;gap:8px}
.version-header strong{font-size:15px}
.version-header button{font-size:13px;width:auto;margin:0;min-height:44px}
.version-picked{display:flex;flex-wrap:wrap;max-height:152px;overflow:auto;gap:6px}
.version-picked button{width:auto;max-width:100%;min-height:44px;font-size:14px;overflow-wrap:anywhere;color:var(--signal);background:var(--tint);margin:0}
.version-selection :is(p,.version-picked):empty{display:none}
#archive-screen :is(details summary,.version-selection button){min-height:44px}
#archive-screen details summary{display:flex;align-items:center;gap:6px;color:var(--signal);font-size:14px;cursor:pointer}
#archive-screen .version-selection details{border-top:1px solid var(--line)}
.version-list,.file-list{display:grid;gap:10px;grid-template-columns:minmax(0,1fr)}
#archive-screen .release-select-row{min-width:0;gap:0;background:var(--panel);border:1px solid var(--line);border-radius:15px;padding:4px}
#archive-screen .release-select-row:has(input:checked){border-color:var(--rv-teal);background:var(--tint)}
.release-select-row label{width:44px;min-height:52px;margin:0;display:grid;flex:none;place-items:center;cursor:pointer}
#archive-screen .release-select-row input{margin:0;accent-color:var(--signal)}
#archive-screen .release-select-row button{flex:1;min-width:0;margin:0;box-shadow:none;border:none;background:none;padding:8px 9px 8px 4px;overflow-wrap:anywhere}
#archive-screen .file-record{display:grid;align-items:center;grid-template-columns:minmax(0,1fr) auto;gap:9px;margin:0;min-width:0}
.file-record>strong{font-size:15px;overflow-wrap:anywhere}
#archive-screen .file-record>button{width:auto;min-height:44px;padding:6px 12px;margin:0;color:var(--signal);background:var(--tint);font-size:14px}
#archive-screen .file-record>button:disabled{opacity:1;color:var(--caution);background:var(--review-tint)}
.file-record>:is(.file-amount,.file-meter,details){grid-column:1/-1;min-width:0}
.file-amount{display:flex;justify-content:space-between;font-size:13px;font-variant-numeric:tabular-nums;gap:6px;color:var(--muted)}
.file-amount strong{color:var(--text)}
.file-meter span{border-radius:8px}
.file-record pre{word-break:break-all;white-space:pre-wrap}
.file-summary .inventory-reason{font-size:14px;line-height:1.45}
#archive-screen .version-selection [role=status]:not(:empty){background:var(--review-tint);padding:10px;border-radius:10px;color:var(--text)}
.resource-profile .profile-identity button{min-height:44px}
.resource-profile>.detail-group:not(.project-metadata-group){align-self:stretch}
@media(min-width:760px){
 .version-list,.file-list{grid-template-columns:repeat(2,minmax(0,1fr));align-items:start}
 .repo.resource-profile{grid-template-columns:repeat(2,minmax(0,1fr));align-items:start}
 .resource-profile>*{grid-column:1/-1}
 .resource-profile>.detail-group{grid-column:1;grid-row:3}
 .resource-profile>.project-metadata-group{grid-column:2;grid-row:3/5}
 .resource-profile>.profile-edit{grid-column:1;grid-row:4}
 .resource-profile .detail-hero{padding:22px}
 #archive-screen .file-summary{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 24px;align-items:center}
 .file-summary .page-breakdown{grid-area:1/2/3/3}
 .file-summary .inventory-reason,.file-summary button.primary{grid-column:1/-1}
}
/* Private library and non-destructive import */
.knowledge-panel{gap:14px;grid-template-columns:minmax(0,1fr)}
.knowledge-panel .note-tools,.note-fields,.note-find{display:grid;gap:8px;grid-template-columns:repeat(2,minmax(0,1fr));align-items:end}
.note-tools button,.note-fields button,.note-find button,.note-card button{min-height:44px;margin:0;padding-inline:8px;font-size:14px}
.note-tools button{height:100%}
.note-find{grid-template-columns:minmax(0,1fr) auto}
.note-filters summary,.note-plan summary{display:flex;align-items:center;min-height:44px;font-weight:600;font-size:14px;cursor:pointer}
.note-filters summary::after,.note-plan summary::after{content:"＋";margin-left:auto;color:var(--muted)}
:is(.note-filters,.note-plan details)[open]>summary::after{content:"−"}
.note-filters summary::-webkit-details-marker,.note-plan summary::-webkit-details-marker{display:none}
.knowledge-panel :is(.note-filters,.note-plan details)>summary{padding:0}
.note-fields{margin:6px 0 12px}
.knowledge-panel :is(label,input,textarea,.choice-trigger,.note-tools button,.note-fields button){min-width:0}
.knowledge-panel .note-picker{position:relative;display:flex;align-items:center;gap:12px;min-height:48px;background:var(--soft);border-radius:12px;cursor:pointer;padding:6px 10px}
.note-picker:focus-within{outline:2px solid var(--rv-blue)}
.note-picker input[type=file]{position:absolute;inset:0;height:100%;opacity:0;cursor:pointer}
.note-picker strong{flex:none;padding:8px;background:var(--panel);color:var(--text);border-radius:9px}
.note-picker span{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.note-results,.note-grid,.note-card,.note-plan,.note-plan .plan-row{display:grid;gap:12px;min-width:0;grid-template-columns:minmax(0,1fr)}
.note-card,.note-plan{padding:14px;border-radius:16px;background:var(--panel);border:1px solid var(--line)}
.note-card{grid-template-rows:auto auto 1fr auto;gap:9px;background:linear-gradient(150deg,color-mix(in srgb,var(--tone) 8%,var(--panel)),var(--panel) 75%)}
.note-meta{display:flex;align-items:center;flex-wrap:wrap;gap:6px;justify-content:space-between;color:var(--muted)}
.note-meta span{font-size:12px;font-weight:650;padding:4px 9px;border-radius:12px;background:color-mix(in srgb,var(--tone) 13%,var(--panel));color:color-mix(in srgb,var(--tone) 50%,var(--text))}
.note-card .knowledge-excerpt{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;line-height:1.55;max-height:4.65em}
.note-plan{background:var(--tint);gap:8px}.note-plan .plan-key{font-size:13px}
.note-plan .help-code{white-space:pre-wrap;overflow-wrap:anywhere}
.knowledge-panel :is(.note-plan,.pager,[role=status]):empty{display:none}
.knowledge-panel textarea{max-width:100%;scroll-margin-block:80px 100px}
@media(min-width:760px){
 .note-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
 .note-fields{grid-template-columns:repeat(4,minmax(0,1fr))}
 .knowledge-panel{padding:20px}
}
body{min-height:100vh;min-height:100dvh}
`;
