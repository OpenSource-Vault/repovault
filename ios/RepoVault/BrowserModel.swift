import SwiftUI
import UIKit
import WebKit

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
    private var authActive = false
    private var downloadGeneration = 0
    private var observations: [NSKeyValueObservation] = []
    private var pendingDownload: WKDownload?
    private var destination: URL?
    private var sharedDirectory: URL?
    private let exportRoot = FileManager.default.temporaryDirectory.appendingPathComponent("RepoVaultExports", isDirectory: true)
    let webView: WKWebView

    override init() {
        let configuration = WKWebViewConfiguration()
        // WebKit owns HttpOnly cookies; there is no credential or JS message bridge.
        configuration.websiteDataStore = .default()
        configuration.defaultWebpagePreferences.allowsContentJavaScript = true
        configuration.preferences.javaScriptCanOpenWindowsAutomatically = false
        configuration.applicationNameForUserAgent = "RepoVaultIOS/1.7.0-rc.2"
        webView = WKWebView(frame: .zero, configuration: configuration)
        super.init()
        try? FileManager.default.removeItem(at: exportRoot)
        webView.navigationDelegate = self
        webView.uiDelegate = self
        webView.allowsBackForwardNavigationGestures = false
        webView.isOpaque = false
        webView.backgroundColor = .systemBackground
        webView.scrollView.backgroundColor = .systemBackground
        // The native safe area is respected by the wrapper; the web app manages its own tabs.
        webView.scrollView.contentInsetAdjustmentBehavior = .never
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

    func start() {
        guard webView.url == nil else { return }
        openHome()
    }
    func openHome() {
        authActive = false
        onAccessPage = false
        canGoBack = false
        loading = true
        webView.load(URLRequest(url: NavigationPolicy.site, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 30))
    }
    // Always navigate with a new GET; do not reload a possible authentication POST.
    func reloadHome() { openHome() }
    private func refreshBack() {
        canGoBack = !authActive && webView.url.map(NavigationPolicy.isBusinessPage) == true &&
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
                                             authActive: authActive, sourceMainFrame: action.sourceFrame.isMainFrame)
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
        }
        decisionHandler(.allow)
    }
    func webView(_ webView: WKWebView, didStartProvisionalNavigation navigation: WKNavigation!) { loading = true }
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        loading = false
        onAccessPage = webView.url.map(NavigationPolicy.isAuthPage) ?? false
        if webView.url.map(NavigationPolicy.isBusinessPage) == true { authActive = false }
        refreshBack()
    }
    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        handleFailure(error)
    }
    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) { handleFailure(error) }
    private func handleFailure(_ error: Error) {
        loading = false
        let e = error as NSError
        if e.domain == NSURLErrorDomain && e.code == NSURLErrorCancelled { return }
        // Do not show raw request URLs or error bodies; they may contain session parameters.
        warn("连接未完成", "请检查网络或访问验证。不会自动重复任何写操作。可返回当前网页或手动重新打开首页。")
    }
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        loading = false
        warn("网页进程已停止", "请手动重新打开首页并核对任务状态。不会自动重新提交。")
    }

    func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) {
        guard downloadBusy, pendingDownload == nil else { download.cancel { _ in }; return }
        pendingDownload = download
        download.delegate = self
    }
    func download(_ download: WKDownload, decideDestinationUsing response: URLResponse,
                  suggestedFilename: String, completionHandler: @escaping (URL?) -> Void) {
        guard pendingDownload === download else { completionHandler(nil); return }
        guard let url = response.url,
              NavigationPolicy.canExport(url: url, filename: suggestedFilename,
                                         size: response.expectedContentLength, mime: response.mimeType) else {
            completionHandler(nil)
            clearDownload()
            warn("不支持此导出", "只允许本站生成的 JSON、CSV 和 Markdown，最大 4 MiB。")
            return
        }
        let folder = exportRoot.appendingPathComponent(UUID().uuidString, isDirectory: true)
        do {
            try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true,
                                                    attributes: [.protectionKey: FileProtectionType.complete])
            var protectedFolder = folder
            var values = URLResourceValues()
            values.isExcludedFromBackup = true
            try protectedFolder.setResourceValues(values)
            destination = folder.appendingPathComponent(suggestedFilename)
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
                  count >= 0, count <= NavigationPolicy.exportLimit,
                  attrs[.type] as? FileAttributeType == .typeRegular else {
                clearDownload(); warn("文件超出限制", "请按项目或笔记分批导出。"); return
            }
            try FileManager.default.setAttributes([.protectionKey: FileProtectionType.complete], ofItemAtPath: file.path)
            sharedDirectory = file.deletingLastPathComponent()
            destination = nil
            pendingDownload = nil
            downloadBusy = false
            sharedFile = ExportedFile(url: file)
        } catch {
            clearDownload()
            warn("文件未通过检查", "导出未完成，请重试。")
        }
    }
    func download(_ download: WKDownload, didFailWithError error: Error, resumeData: Data?) {
        if pendingDownload === download {
            clearDownload()
            warn("导出未完成", "未保存文件。请手动重试，不会自动续传。")
        }
    }
    func cancelDownload() {
        guard downloadBusy else { return }
        let old = pendingDownload
        clearDownload()
        old?.cancel { _ in }
    }
    private func clearDownload() {
        downloadGeneration += 1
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
