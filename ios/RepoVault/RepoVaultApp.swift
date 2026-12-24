import SwiftUI

@main
struct RepoVaultApp: App {
    var body: some Scene {
        WindowGroup { RootView() }
    }
}

@MainActor
struct RootView: View {
    @StateObject private var browser = BrowserModel()
    @Environment(\.scenePhase) private var phase
    @State private var reloadConfirmation = false
    @State private var about = false
    @State private var copied = false

    var body: some View {
        VStack(spacing: 0) {
            HStack(spacing: 10) {
                Button { browser.back() } label: {
                    Image(systemName: "chevron.left").frame(width: 44, height: 44)
                }
                .disabled(!browser.canGoBack)
                .accessibilityLabel("返回网页历史")
                Spacer()
                VStack(spacing: 2) {
                    Text("RepoVault").font(.headline)
                    Text(browser.offline ? "网络离线" : browser.onAccessPage ? "Cloudflare 安全验证" : "RepoVault 原站")
                        .font(.caption2).foregroundStyle(.secondary)
                }
                .accessibilityElement(children: .combine)
                Spacer()
                Menu {
                    Button { reloadConfirmation = true } label: { Label("重新打开首页", systemImage: "arrow.clockwise") }
                    Button { browser.openInSafari() } label: { Label("在 Safari 打开原站", systemImage: "safari") }
                    Button { about = true } label: { Label("关于 App", systemImage: "info.circle") }
                } label: {
                    Image(systemName: "ellipsis.circle").font(.title3).frame(width: 44, height: 44)
                }
                .accessibilityLabel("App 菜单")
            }
            .padding(.horizontal, 8)
            .background(.bar)
            if browser.loading {
                ProgressView(value: max(0.02, min(browser.progress, 1)))
                    .progressViewStyle(.linear)
                    .accessibilityLabel("正在连接")
            } else {
                Divider()
            }
            if browser.offline {
                HStack(spacing: 8) {
                    Image(systemName: "wifi.slash")
                    Text("当前离线，页面可能已过时。联网后可从菜单重新打开首页。").font(.caption)
                    Spacer()
                }
                .padding(.horizontal, 12).padding(.vertical, 8)
                .foregroundStyle(.secondary)
                .background(Color(uiColor: .secondarySystemBackground))
                .accessibilityElement(children: .combine)
            }
            WebContainer(browser: browser)
                .frame(maxWidth: .infinity, maxHeight: .infinity)
            if browser.downloadBusy {
                HStack {
                    ProgressView()
                    Text("正在准备私人导出文件…").font(.caption)
                    Spacer()
                    Button("取消") { browser.cancelDownload() }.font(.caption)
                }
                .padding(10).background(.bar)
            }
        }
        .background(Color(uiColor: .systemBackground))
        .tint(Color(red: 0.20, green: 0.48, blue: 0.42))
        .overlay {
            if phase != .active {
                VStack(spacing: 12) {
                    Image(systemName: "lock.shield").font(.largeTitle)
                    Text("RepoVault").font(.headline)
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity)
                .background(Color(uiColor: .systemBackground))
                .ignoresSafeArea()
                .accessibilityHidden(true)
            }
        }
        .alert(item: $browser.notice) { n in
            Alert(title: Text(n.title), message: Text(n.message), dismissButton: .default(Text("好")))
        }
        .confirmationDialog("重新打开首页", isPresented: $reloadConfirmation, titleVisibility: .visible) {
            Button("重新打开", role: .destructive) { browser.reloadHome() }
            Button("取消", role: .cancel) {}
        } message: {
            Text("未保存的网页编辑可能丢失。仅重新打开本站首页，不自动重发任何写请求。")
        }
        .sheet(item: $browser.sharedFile, onDismiss: browser.finishSharing) { file in
            FileShareView(url: file.url)
        }
        .sheet(isPresented: $about, onDismiss: { copied = false }) {
            NavigationStack {
                List {
                    Section("原生容器") {
                        LabeledContent("App", value: "RepoVault")
                        LabeledContent("版本", value: Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? "1.7.0")
                        LabeledContent("构建", value: Bundle.main.object(forInfoDictionaryKey: "CFBundleVersion") as? String ?? "3")
                        LabeledContent("接口协议", value: "r1 · 同源网页会话")
                    }
                    Section("安全与隐私") {
                        Text("使用原站登录，不将访问密钥写入 App 配置、Keychain 或日志。WebKit 管理正常会话 Cookie。")
                        Text("私人文件只在明确导出时暂存，分享后清理。后台服务器备份由现有服务运行。")
                        Text("已支持 Cloudflare 官方 OAuth 登录和安全验证页面。外部身份提供方可能要求系统浏览器；Safari 与 App 的 Cookie 不自动互通。")
                    }
                    Section("本机诊断") {
                        Text("仅记录本次启动后的状态和域名，不包含账号、密码、Cookie、完整链接或业务数据；不自动上传。")
                            .font(.caption).foregroundStyle(.secondary)
                        ForEach(Array(browser.diagnostics.enumerated()), id: \.offset) { _, entry in
                            Text(entry).font(.caption)
                        }
                        Button {
                            browser.copyDiagnostics()
                            copied = true
                        } label: { Label(copied ? "已复制（5分钟有效）" : "复制诊断信息", systemImage: "doc.on.doc") }
                        .disabled(browser.diagnostics.isEmpty)
                    }
                    Section("原站") {
                        Button("在 Safari 打开原站") { browser.openInSafari() }
                    }
                }
                .navigationTitle("关于 RepoVault")
                .toolbar { ToolbarItem(placement: .confirmationAction) { Button("完成") { about = false } } }
            }
        }
    }
}
