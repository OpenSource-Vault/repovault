import Foundation

// Exact origins only. Never infer trust from a suffix or an arbitrary redirect.
public enum NavigationPolicy {
    public static let site = URL(string: "https://repovault.abyssinian-pulsar.workers.dev/")!
    public static let authHost = "rapid-rain-15a9.cloudflareaccess.com"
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

    public static func isSiteBlob(_ url: URL) -> Bool {
        guard url.scheme?.lowercased() == "blob",
              let underlying = URL(string: String(url.absoluteString.dropFirst(5))) else { return false }
        return isSite(underlying)
    }

    public enum Decision: Equatable {
        case inside, external, download, reject
    }

    public static func decide(url: URL, source: URL?, userLink: Bool, mainFrame: Bool,
                              downloadRequested: Bool) -> Decision {
        if downloadRequested {
            return mainFrame && source.map(isSite) == true && isSiteBlob(url) ? .download : .reject
        }
        if isTrustedPage(url) {
            return mainFrame ? .inside : .reject
        }
        if mainFrame && userLink && source.map(isSite) == true && isHTTPS(url) {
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

    public static func canExport(url: URL, filename: String, size: Int64, mime: String?) -> Bool {
        guard isSiteBlob(url), exportName(filename) != nil, size >= -1, size <= exportLimit else { return false }
        let allowed = ["application/json", "text/markdown", "text/plain", "text/csv", "application/octet-stream"]
        return mime == nil || allowed.contains(mime!.lowercased())
    }
}
