import Foundation

// Exact origins only. Never infer trust from a suffix or an arbitrary redirect.
public enum NavigationPolicy {
    public static let site = URL(string: "https://repovault.abyssinian-pulsar.workers.dev/")!
    public static let authHost = "rapid-rain-15a9.cloudflareaccess.com"
    public static let identityHost = "dash.cloudflare.com"
    public static let challengeHost = "challenges.cloudflare.com"
    public static let exportLimit: Int64 = 4 * 1024 * 1024

    public static func isHTTPS(_ url: URL) -> Bool {
        guard let c = URLComponents(url: url, resolvingAgainstBaseURL: false) else { return false }
        return c.scheme?.lowercased() == "https" && c.host != nil &&
            c.user == nil && c.password == nil && (c.port == nil || c.port == 443)
    }

    public static func isSite(_ url: URL) -> Bool {
        isHTTPS(url) && url.host?.lowercased() == site.host
    }

    public static func isAccess(_ url: URL) -> Bool {
        isHTTPS(url) && url.host?.lowercased() == authHost
    }

    public static func isTrustedPage(_ url: URL) -> Bool {
        isSite(url) || isAccess(url)
    }

    // The anonymous real login trace reached /oauth2/auth, /login and a Turnstile iframe.
    // Never allow arbitrary dashboard pages or third-party OAuth providers.
    public static func isIdentity(_ url: URL) -> Bool {
        guard isHTTPS(url), url.host?.lowercased() == identityHost else { return false }
        guard let parts = URLComponents(url: url, resolvingAgainstBaseURL: false),
              !parts.percentEncodedPath.contains("%"),
              !parts.path.split(separator: "/").contains(where: { $0 == "." || $0 == ".." }) else { return false }
        let path = parts.path
        return path == "/login" || path.hasPrefix("/login/") ||
            path == "/oauth2/auth" || path.hasPrefix("/oauth2/auth/") ||
            path == "/two-factor" || path.hasPrefix("/two-factor/") ||
            path == "/mfa" || path.hasPrefix("/mfa/")
    }

    public static func isChallenge(_ url: URL) -> Bool {
        isHTTPS(url) && url.host?.lowercased() == challengeHost &&
            url.path.hasPrefix("/cdn-cgi/challenge-platform/")
    }

    public static func isAuthPage(_ url: URL) -> Bool { isAccess(url) || isIdentity(url) }

    public static func isAllowedResponse(_ url: URL, mainFrame: Bool, authActive: Bool) -> Bool {
        if mainFrame { return isTrustedPage(url) || (authActive && isIdentity(url)) }
        return authActive && (isChallenge(url) || url.absoluteString == "about:blank")
    }

    public static func isBusinessPage(_ url: URL) -> Bool {
        guard isSite(url), let parts = URLComponents(url: url, resolvingAgainstBaseURL: false) else { return false }
        // The SPA is served at the root. A same-origin asset or callback is
        // never a history destination or a source of export privileges.
        return parts.percentEncodedPath == "/" || parts.percentEncodedPath.isEmpty
    }

    public static func mayOpenExternal(_ url: URL, source: URL?, method: String, userLink: Bool, authActive: Bool) -> Bool {
        userLink && !authActive && method.uppercased() == "GET" &&
            source.map(isBusinessPage) == true && isHTTPS(url) &&
            !isAccess(url) && url.host?.lowercased() != identityHost &&
            url.host?.lowercased() != challengeHost
    }

    // WKDownload callbacks can arrive after the user cancelled or a start timed out.
    public static func matchesPendingExport(expected: URL?, actual: URL?) -> Bool {
        guard let expected, let actual else { return false }
        return isSiteBlob(expected) && isSiteBlob(actual) && expected == actual
    }

    public static func diagnosticLine(event: String, url: URL? = nil) -> String {
        let allowed = ["启动", "网络离线", "网络恢复", "访问验证", "原站页面", "连接失败", "跳转拦截", "导出开始", "导出完成", "导出取消", "导出失败", "网页进程停止"]
        let safe = allowed.contains(event) ? event : "状态变更"
        return url == nil ? safe : safe + " · " + diagnosticHost(url)
    }

    // Only a short origin hostname is suitable for a user-facing diagnostic.
    public static func diagnosticHost(_ url: URL?) -> String {
        guard let host = url?.host?.lowercased(), host.utf8.count <= 128,
              host.range(of: #"^[a-z0-9.-]+$"#, options: .regularExpression) != nil else { return "未知地址" }
        return host
    }

    public static func isSiteBlob(_ url: URL) -> Bool {
        guard url.scheme?.lowercased() == "blob",
              let underlying = URL(string: String(url.absoluteString.dropFirst(5))) else { return false }
        return isSite(underlying)
    }

    public enum Decision: Equatable {
        case inside, external, download, reject
    }

    public static func decide(url: URL, source: URL?, userLink: Bool, mainFrame: Bool,
                              downloadRequested: Bool, authActive: Bool = false, sourceMainFrame: Bool = true, method: String = "GET") -> Decision {
        if downloadRequested {
            return mainFrame && sourceMainFrame && !authActive && source.map(isBusinessPage) == true && isSiteBlob(url) && method.uppercased() == "GET" ? .download : .reject
        }
        if !mainFrame {
            // WebKit may create an empty frame before loading Turnstile.
            return authActive && (isChallenge(url) || url.absoluteString == "about:blank") ? .inside : .reject
        }
        guard sourceMainFrame else { return .reject }
        if isTrustedPage(url) { return .inside }
        if isIdentity(url) && authActive && source.map({ isTrustedPage($0) || isIdentity($0) }) == true {
            return .inside
        }
        if mayOpenExternal(url, source: source, method: method, userLink: userLink, authActive: authActive) {
            return .external
        }
        return .reject
    }

    public static func exportName(_ raw: String) -> String? {
        guard raw.utf8.count <= 150, raw.unicodeScalars.allSatisfy({ $0.value >= 32 && $0.value <= 126 }),
              raw.range(of: #"^repovault[0-9A-Za-z._-]*\.(json|csv|md)$"#, options: .regularExpression) != nil,
              !raw.contains(".."), !raw.hasSuffix(".") else { return nil }
        return raw
    }

    public static func validCompletedExport(bytes: Int64, expected: Int64) -> Bool {
        bytes > 0 && bytes <= exportLimit && (expected == -1 || expected == bytes)
    }

    public static func canExport(url: URL, filename: String, size: Int64, mime: String?) -> Bool {
        guard isSiteBlob(url), exportName(filename) != nil, size >= -1, size <= exportLimit else { return false }
        let allowed = ["application/json", "text/markdown", "text/plain", "text/csv", "application/octet-stream"]
        guard let mime else { return true }
        let base = mime.split(separator: ";", maxSplits: 1).first.map { $0.trimmingCharacters(in: .whitespacesAndNewlines).lowercased() } ?? ""
        return allowed.contains(base)
    }
}
