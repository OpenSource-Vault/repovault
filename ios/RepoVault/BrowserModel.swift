import SwiftUI
import UIKit
import WebKit
import Network

// NavigationPolicy is shared with the standalone Swift test package.
struct ExportedFile: Identifiable {
    let id = UUID()
    let url: URL
}
struct BrowserNotice: Identifiable {
    let id = UUID()
    let title: String
    let message: String
}

@MainActor
final class BrowserModel: NSObject, ObservableObject, WKNavigationDelegate, WKUIDelegate, WKDownloadDelegate {
    @Published var loading = true
    @Published var progress = 0.0
    @Published var canGoBack = false
    @Published var notice: BrowserNotice?
    @Published var sharedFile: ExportedFile?
    @Published var onAccessPage = false
    @Published var downloadBusy = false
    @Published var offline = false
    @Published private(set) var diagnostics: [String] = []
    private let networkMonitor = NWPathMonitor()
    private let networkQueue = DispatchQueue(label: "RepoVault.network")
    private var expectedExportURL: URL?
    private var started = false
    private var authActive = false
    private var downloadGeneration = 0
    private var observations: [NSKeyValueObservation] = []
    private var pendingDownload: WKDownload?
    private var destination: URL?
    private var sharedDirectory: URL?
    private var expectedBytes: Int64 = -1
    // Initialize once per process. Opening a second iPad window must not
    // remove an export that the first window is still sharing.
    private static let exportRoot: URL = {
        let root = FileManager.default.temporaryDirectory.appendingPathComponent("RepoVaultExports", isDirectory: true)
        try? FileManager.default.removeItem(at: root)
        return root
    }()
    let webView: WKWebView

    override init() {
        let configuration = WKWebViewConfiguration()
        // WebKit owns HttpOnly cookies; there is no credential or JS message bridge.
        configuration.websiteDataStore = .default()
        configuration.defaultWebpagePreferences.allowsContentJavaScript = true
        configuration.preferences.javaScriptCanOpenWindowsAutomatically = false
        configuration.applicationNameForUserAgent = "RepoVaultIOS/1.7.0-rc.3"
        webView = WKWebView(frame: .zero, configuration: configuration)
        super.init()
        _ = Self.exportRoot
        webView.navigationDelegate = self
        webView.uiDelegate = self
        webView.allowsBackForwardNavigationGestures = false
        webView.isOpaque = false
        webView.backgroundColor = .systemBackground
        webView.scrollView.backgroundColor = .systemBackground
        // The native safe area is respected by the wrapper; the web app manages its own tabs.
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        webView.scrollView.keyboardDismissMode = .interactive
        networkMonitor.pathUpdateHandler = { [weak self] path in
            let isOffline = path.status != .satisfied
            Task { @MainActor in
                guard let self, self.offline != isOffline else { return }
                self.offline = isOffline
                self.refreshBack()
                self.record(isOffline ? "网络离线" : "网络恢复")
            }
        }
        networkMonitor.start(queue: networkQueue)
        observations = [
            webView.observe(\.estimatedProgress, options: [.new]) { [weak self] view, _ in
                let value = view.estimatedProgress
                Task { @MainActor in self?.progress = value }
            },
            webView.observe(\.canGoBack, options: [.new]) { [weak self] view, _ in
                Task { @MainActor in self?.refreshBack() }
            }
        ]
    }

    deinit { networkMonitor.cancel() }

    private func record(_ event: String, url: URL? = nil) {
        let entry = NavigationPolicy.diagnosticLine(event: event, url: url)
        if diagnostics.last != entry { diagnostics.append(entry) }
        if diagnostics.count > 30 { diagnostics.removeFirst(diagnostics.count - 30) }
    }

    func copyDiagnostics() {
        let version = Bundle.main.object(forInfoDictionaryKey: "CFBundleVersion") as? String ?? "3"
        let report = (["RepoVault 1.7.0 (build " + version + ")", offline ? "网络：离线" : "网络：可用（不保证服务可达）"] + diagnostics).joined(separator: "\n")
        UIPasteboard.general.setItems([["public.utf8-plain-text": report]],
                                    options: [.localOnly: true, .expirationDate: Date().addingTimeInterval(300)])
    }

    func start() {
        guard !started else { return }
        started = true
        record("启动")
        openHome()
    }
    func openHome() {
        guard !offline else { if webView.url == nil { loading = false }; warn("网络已断开", "请联网后手动重新打开首页。不会自动提交请求。"); return }
        authActive = false
        onAccessPage = false
        canGoBack = false
        progress = 0
        loading = true
        webView.load(URLRequest(url: NavigationPolicy.site, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 30))
    }
    // Always navigate with a new GET; do not reload a possible authentication POST.
    func reloadHome() { openHome() }
    private func refreshBack() {
        canGoBack = !loading && !offline && !authActive && webView.url.map(NavigationPolicy.isBusinessPage) == true &&
            webView.backForwardList.backItem.map { NavigationPolicy.isBusinessPage($0.url) } == true
    }
    func back() {
        refreshBack()
        if canGoBack { webView.goBack() }
    }
    func openInSafari() { UIApplication.shared.open(NavigationPolicy.site) }
    private func warn(_ title: String, _ message: String) {
        notice = BrowserNotice(title: title, message: message)
    }
    private func navigationProblem(_ url: URL?) {
        record("跳转拦截", url: url)
        let host = NavigationPolicy.diagnosticHost(url)
        warn("已阻止不受信任的跳转", "目标域名：\(host)。若选择的登录提供方不支持 App 内登录，可在 Safari 访问原站；Safari 不会自动共享会话。请将域名反馈给开发者，不要提供账号、密码或完整登录链接。")
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = action.request.url else { decisionHandler(.cancel); return }
        let target = action.targetFrame
        let main = target?.isMainFrame ?? action.sourceFrame.isMainFrame
        let source = action.sourceFrame.request.url ?? (action.sourceFrame.isMainFrame ? webView.url : nil)
        let userLink = action.navigationType == .linkActivated
        let policy = NavigationPolicy.decide(url: url, source: source, userLink: userLink,
                                             mainFrame: main, downloadRequested: action.shouldPerformDownload,
                                             authActive: authActive, sourceMainFrame: action.sourceFrame.isMainFrame, method: action.request.httpMethod ?? "GET")
        switch policy {
        case .inside:
            if main && NavigationPolicy.isAccess(url) {
                authActive = true
                onAccessPage = true
                refreshBack()
            }
            // Collapse a trusted user-initiated GET in a new window into the existing WebView.
            if target == nil {
                decisionHandler(.cancel)
                if (action.request.httpMethod ?? "GET").uppercased() == "GET" &&
                    (userLink || (authActive && NavigationPolicy.isAuthPage(url) &&
                    source.map(NavigationPolicy.isAuthPage) == true)) {
                    webView.load(action.request)
                } else if main { loading = false; navigationProblem(url) }
            } else { decisionHandler(.allow) }
        case .external:
            decisionHandler(.cancel)
            UIApplication.shared.open(url)
        case .download:
            if downloadBusy || sharedFile != nil || sharedDirectory != nil {
                decisionHandler(.cancel)
                warn("导出正在处理", "请先完成或取消当前文件分享。")
            } else {
                expectedExportURL = url
                record("导出开始")
                downloadBusy = true
                loading = false
                downloadGeneration += 1
                let generation = downloadGeneration
                decisionHandler(.download)
                Task { @MainActor [weak self] in
                    try? await Task.sleep(nanoseconds: 15_000_000_000)
                    guard let self, self.downloadGeneration == generation,
                          self.downloadBusy, self.pendingDownload == nil else { return }
                    self.clearDownload()
                    self.record("导出失败")
                    self.warn("导出未启动", "请手动重试导出。没有自动重新请求。")
                }
            }
        case .reject:
            decisionHandler(.cancel)
            if main { loading = false; navigationProblem(url) }
        }
    }
    func webView(_ webView: WKWebView, decidePolicyFor response: WKNavigationResponse,
                 decisionHandler: @escaping (WKNavigationResponsePolicy) -> Void) {
        guard let url = response.response.url,
              NavigationPolicy.isAllowedResponse(url, mainFrame: response.isForMainFrame, authActive: authActive),
              response.canShowMIMEType else {
            decisionHandler(.cancel)
            if response.isForMainFrame { loading = false; navigationProblem(response.response.url) }
            return
        }
        if response.isForMainFrame {
            if NavigationPolicy.isAccess(url) { authActive = true }
            onAccessPage = NavigationPolicy.isAuthPage(url)
            if onAccessPage { record("访问验证", url: url) }
        }
        decisionHandler(.allow)
    }
    func webView(_ webView: WKWebView, didStartProvisionalNavigation navigation: WKNavigation!) { loading = true; progress = 0; canGoBack = false }
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        loading = false
        onAccessPage = webView.url.map(NavigationPolicy.isAuthPage) ?? false
        if webView.url.map(NavigationPolicy.isBusinessPage) == true { authActive = false; record("原站页面", url: webView.url) }
        refreshBack()
    }
    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        handleFailure(error)
    }
    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) { handleFailure(error) }
    private func handleFailure(_ error: Error) {
        let e = error as NSError
        if e.domain == NSURLErrorDomain && e.code == NSURLErrorCancelled && webView.isLoading { return }
        loading = false
        refreshBack()
        if e.domain == NSURLErrorDomain && e.code == NSURLErrorCancelled { return }
        record("连接失败")
        // Do not show raw request URLs or error bodies; they may contain session parameters.
        warn("连接未完成", "请检查网络或访问验证。不会自动重复任何写操作。可返回当前网页或手动重新打开首页。")
    }
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        loading = false
        authActive = false
        onAccessPage = false
        canGoBack = false
        cancelDownload()
        record("网页进程停止")
        warn("网页进程已停止", "请手动重新打开首页并核对任务状态。不会自动重新提交。")
    }

    func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) {
        guard downloadBusy, pendingDownload == nil,
              NavigationPolicy.matchesPendingExport(expected: expectedExportURL, actual: navigationAction.request.url) else { download.cancel { _ in }; return }
        pendingDownload = download
        download.delegate = self
    }
    func download(_ download: WKDownload, decideDestinationUsing response: URLResponse,
                  suggestedFilename: String, completionHandler: @escaping (URL?) -> Void) {
        guard pendingDownload === download else { completionHandler(nil); return }
        guard let url = response.url,
              NavigationPolicy.matchesPendingExport(expected: expectedExportURL, actual: url),
              NavigationPolicy.canExport(url: url, filename: suggestedFilename,
                                         size: response.expectedContentLength, mime: response.mimeType) else {
            completionHandler(nil)
            clearDownload()
            warn("不支持此导出", "只允许本站生成的 JSON、CSV 和 Markdown，最大 4 MiB。")
            return
        }
        let folder = Self.exportRoot.appendingPathComponent(UUID().uuidString, isDirectory: true)
        do {
            try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true,
                                                    attributes: [.protectionKey: FileProtectionType.complete])
            var protectedFolder = folder
            var values = URLResourceValues()
            values.isExcludedFromBackup = true
            try protectedFolder.setResourceValues(values)
            destination = folder.appendingPathComponent(suggestedFilename)
            expectedBytes = response.expectedContentLength
            completionHandler(destination)
        } catch {
            completionHandler(nil)
            try? FileManager.default.removeItem(at: folder)
            clearDownload()
            warn("无法生成文件", "临时导出目录不可用。请重试。")
        }
    }
    func download(_ download: WKDownload, willPerformHTTPRedirection response: HTTPURLResponse,
                  newRequest request: URLRequest, decisionHandler: @escaping (WKDownload.RedirectPolicy) -> Void) {
        decisionHandler(.cancel)
    }
    func downloadDidFinish(_ download: WKDownload) {
        guard pendingDownload === download else { return }
        guard let file = destination else { clearDownload(); return }
        do {
            let attrs = try FileManager.default.attributesOfItem(atPath: file.path)
            guard let count = (attrs[.size] as? NSNumber)?.int64Value,
                  NavigationPolicy.validCompletedExport(bytes: count, expected: expectedBytes),
                  attrs[.type] as? FileAttributeType == .typeRegular else {
                clearDownload(); record("导出失败")
                warn("导出大小异常", "文件为空、未完整下载或超过 4 MiB。请重试或分批导出。"); return
            }
            try FileManager.default.setAttributes([.protectionKey: FileProtectionType.complete], ofItemAtPath: file.path)
            sharedDirectory = file.deletingLastPathComponent()
            destination = nil
            expectedExportURL = nil
            pendingDownload = nil
            downloadBusy = false
            record("导出完成")
            sharedFile = ExportedFile(url: file)
        } catch {
            clearDownload()
            warn("文件未通过检查", "导出未完成，请重试。")
        }
    }
    func download(_ download: WKDownload, didFailWithError error: Error, resumeData: Data?) {
        if pendingDownload === download {
            clearDownload()
            record("导出失败")
            warn("导出未完成", "未保存文件。请手动重试，不会自动续传。")
        }
    }
    func cancelDownload() {
        guard downloadBusy else { return }
        let old = pendingDownload
        let folder = destination?.deletingLastPathComponent()
        clearDownload()
        old?.cancel { _ in
            if let folder { try? FileManager.default.removeItem(at: folder) }
        }
        record("导出取消")
    }
    private func clearDownload() {
        downloadGeneration += 1
        expectedBytes = -1
        expectedExportURL = nil
        if let destination { try? FileManager.default.removeItem(at: destination.deletingLastPathComponent()) }
        destination = nil
        pendingDownload = nil
        downloadBusy = false
    }
    func finishSharing() {
        sharedFile = nil
        if let sharedDirectory { try? FileManager.default.removeItem(at: sharedDirectory) }
        sharedDirectory = nil
    }
}

@MainActor
struct WebContainer: UIViewRepresentable {
    @ObservedObject var browser: BrowserModel
    func makeUIView(context: Context) -> WKWebView { browser.start(); return browser.webView }
    func updateUIView(_ uiView: WKWebView, context: Context) {}
}

@MainActor
struct FileShareView: UIViewControllerRepresentable {
    let url: URL
    func makeUIViewController(context: Context) -> UIActivityViewController {
        UIActivityViewController(activityItems: [url], applicationActivities: nil)
    }
    func updateUIViewController(_ uiViewController: UIActivityViewController, context: Context) {}
}
