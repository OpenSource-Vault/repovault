import XCTest
@testable import RepoVaultPolicy

final class NavigationPolicyTests: XCTestCase {
    let site = NavigationPolicy.site
    func url(_ s: String) -> URL { URL(string: s)! }
    func testOrigins() {
        XCTAssertTrue(NavigationPolicy.isSite(site))
        XCTAssertTrue(NavigationPolicy.isAccess(url("https://" + NavigationPolicy.authHost + "/cdn-cgi/access/login")))
        for bad in ["http://repovault.abyssinian-pulsar.workers.dev", "https://repovault.abyssinian-pulsar.workers.dev.evil.test", "https://repovault.abyssinian-pulsar.workers.dev:444", "https://user@repovault.abyssinian-pulsar.workers.dev", "https://evil.test", "file:///tmp/x", "javascript:alert(1)"] {
            XCTAssertFalse(NavigationPolicy.isTrustedPage(url(bad)), bad)
        }
    }
    func testExternalLinksAndRedirects() {
        let external = url("https://github.com/example/project")
        XCTAssertEqual(NavigationPolicy.decide(url: external, source: site, userLink: true, mainFrame: true, downloadRequested: false), .external)
        XCTAssertEqual(NavigationPolicy.decide(url: external, source: site, userLink: false, mainFrame: true, downloadRequested: false), .reject)
        XCTAssertEqual(NavigationPolicy.decide(url: external, source: nil, userLink: true, mainFrame: true, downloadRequested: false), .reject)
        XCTAssertEqual(NavigationPolicy.decide(url: site, source: site, userLink: true, mainFrame: false, downloadRequested: false), .reject)
        XCTAssertEqual(NavigationPolicy.decide(url: site, source: nil, userLink: false, mainFrame: true, downloadRequested: false), .inside)
    }
    func testBlobScopeAndSafeExport() {
        let blob = url("blob:" + site.absoluteString + "test-id")
        XCTAssertEqual(NavigationPolicy.decide(url: blob, source: site, userLink: false, mainFrame: true, downloadRequested: true), .download)
        XCTAssertEqual(NavigationPolicy.decide(url: blob, source: nil, userLink: false, mainFrame: true, downloadRequested: true), .reject)
        XCTAssertEqual(NavigationPolicy.decide(url: url("blob:https://evil.test/abc"), source: site, userLink: true, mainFrame: true, downloadRequested: true), .reject)
        XCTAssertTrue(NavigationPolicy.canExport(url: blob, filename: "repovault-note-123.md", size: 100, mime: "text/markdown"))
        XCTAssertFalse(NavigationPolicy.canExport(url: blob, filename: "../repovault.json", size: 1, mime: "application/json"))
        XCTAssertFalse(NavigationPolicy.canExport(url: blob, filename: "repovault.exe", size: 1, mime: nil))
        XCTAssertFalse(NavigationPolicy.canExport(url: blob, filename: "repovault.json", size: NavigationPolicy.exportLimit + 1, mime: nil))
        XCTAssertFalse(NavigationPolicy.canExport(url: blob, filename: "repovault.json", size: 1, mime: "text/html"))
    }

    func testObservedCloudflareLoginChain() {
        let access = url("https://" + NavigationPolicy.authHost + "/cdn-cgi/access/login/" + site.host!)
        let oauth = url("https://dash.cloudflare.com/oauth2/auth?state=fixture")
        let login = url("https://dash.cloudflare.com/login?redirect=fixture")
        let challenge = url("https://challenges.cloudflare.com/cdn-cgi/challenge-platform/test")
        XCTAssertEqual(NavigationPolicy.decide(url: access, source: site, userLink: false, mainFrame: true, downloadRequested: false), .inside)
        XCTAssertEqual(NavigationPolicy.decide(url: oauth, source: access, userLink: true, mainFrame: true, downloadRequested: false, authActive: true), .inside)
        XCTAssertEqual(NavigationPolicy.decide(url: login, source: oauth, userLink: false, mainFrame: true, downloadRequested: false, authActive: true), .inside)
        XCTAssertEqual(NavigationPolicy.decide(url: challenge, source: login, userLink: false, mainFrame: false, downloadRequested: false, authActive: true), .inside)
        XCTAssertTrue(NavigationPolicy.isAllowedResponse(login, mainFrame: true, authActive: true))
        XCTAssertTrue(NavigationPolicy.isAllowedResponse(challenge, mainFrame: false, authActive: true))
        let callback = url("https://" + NavigationPolicy.authHost + "/cdn-cgi/access/callback")
        XCTAssertEqual(NavigationPolicy.decide(url: callback, source: login, userLink: false, mainFrame: true, downloadRequested: false, authActive: true), .inside)
        XCTAssertEqual(NavigationPolicy.decide(url: site, source: callback, userLink: false, mainFrame: true, downloadRequested: false, authActive: true), .inside)
        XCTAssertFalse(NavigationPolicy.isBusinessPage(url(site.absoluteString + "cdn-cgi/access/logout")))
        XCTAssertTrue(NavigationPolicy.isBusinessPage(site))
    }
    func testIdentityCannotEscapeAuthenticationBoundary() {
        let access = url("https://" + NavigationPolicy.authHost + "/cdn-cgi/access/login")
        let oauth = url("https://dash.cloudflare.com/oauth2/auth")
        XCTAssertEqual(NavigationPolicy.decide(url: oauth, source: access, userLink: false, mainFrame: true, downloadRequested: false), .reject)
        XCTAssertFalse(NavigationPolicy.isAllowedResponse(oauth, mainFrame: true, authActive: false))
        for bad in ["https://dash.cloudflare.com/abc/account", "https://dash.cloudflare.com.evil.test/login", "https://dash.cloudflare.com:444/login", "https://user@dash.cloudflare.com/login", "http://dash.cloudflare.com/login", "https://accounts.google.com/login", "https://example.test/login"] {
            let target = url(bad)
            XCTAssertEqual(NavigationPolicy.decide(url: target, source: access, userLink: true, mainFrame: true, downloadRequested: false, authActive: true), .reject, bad)
            XCTAssertFalse(NavigationPolicy.isAllowedResponse(target, mainFrame: true, authActive: true), bad)
        }
        let challenge = url("https://challenges.cloudflare.com/cdn-cgi/challenge-platform/test")
        XCTAssertFalse(NavigationPolicy.isAllowedResponse(challenge, mainFrame: true, authActive: true))
        XCTAssertFalse(NavigationPolicy.isAllowedResponse(challenge, mainFrame: false, authActive: false))
        XCTAssertFalse(NavigationPolicy.isAllowedResponse(url("https://challenges.cloudflare.com.evil.test/cdn-cgi/challenge-platform/test"), mainFrame: false, authActive: true))
        XCTAssertEqual(NavigationPolicy.decide(url: site, source: challenge, userLink: false, mainFrame: true, downloadRequested: false, authActive: true, sourceMainFrame: false), .reject)
        XCTAssertEqual(NavigationPolicy.diagnosticHost(url("https://dash.cloudflare.com/login?token=private")), "dash.cloudflare.com")
    }
    func testExportMIMEAndFrameRestrictions() {
        let blob = url("blob:" + site.absoluteString + "test-id")
        XCTAssertTrue(NavigationPolicy.canExport(url: blob, filename: "repovault-note-123.md", size: -1, mime: "text/markdown;charset=utf-8"))
        XCTAssertTrue(NavigationPolicy.canExport(url: blob, filename: "repovault-catalog.csv", size: 128, mime: "text/csv; charset=UTF-8"))
        XCTAssertFalse(NavigationPolicy.canExport(url: blob, filename: "repovault.json\n", size: 128, mime: "application/json"))
        XCTAssertFalse(NavigationPolicy.canExport(url: blob, filename: "repovault-note-123.md", size: 128, mime: "text/html; charset=utf-8"))
        XCTAssertEqual(NavigationPolicy.decide(url: blob, source: site, userLink: true, mainFrame: true, downloadRequested: true, sourceMainFrame: false), .reject)
    }

    func testExternalOnlyExplicitBusinessGET() {
        let external = url("https://github.com/owner/project")
        let auth = url("https://dash.cloudflare.com/login")
        XCTAssertEqual(NavigationPolicy.decide(url: external, source: site, userLink: true, mainFrame: true, downloadRequested: false, method: "POST"), .reject)
        XCTAssertEqual(NavigationPolicy.decide(url: external, source: url(site.absoluteString+"api/session"), userLink: true, mainFrame: true, downloadRequested: false), .reject)
        XCTAssertEqual(NavigationPolicy.decide(url: auth, source: site, userLink: true, mainFrame: true, downloadRequested: false), .reject)
        XCTAssertFalse(NavigationPolicy.isBusinessPage(url(site.absoluteString+"cdn-cgi/access/callback")))
        XCTAssertFalse(NavigationPolicy.isBusinessPage(url(site.absoluteString+"app-info")))
    }
    func testLateExportCallbackAndAuthenticationIsolation() {
        let first = url("blob:"+site.absoluteString+"first")
        let second = url("blob:"+site.absoluteString+"second")
        XCTAssertTrue(NavigationPolicy.matchesPendingExport(expected: first, actual: first))
        XCTAssertFalse(NavigationPolicy.matchesPendingExport(expected: second, actual: first))
        XCTAssertFalse(NavigationPolicy.matchesPendingExport(expected: nil, actual: first))
        XCTAssertFalse(NavigationPolicy.matchesPendingExport(expected: site, actual: site))
        XCTAssertEqual(NavigationPolicy.decide(url: first, source: site, userLink: false, mainFrame: true, downloadRequested: true, authActive: true), .reject)
    }
    func testDiagnosticDoesNotDiscloseSensitiveURLParts() {
        let sensitive = url("https://user:pass@dash.cloudflare.com/login/private?token=secret#cookie")
        let line = NavigationPolicy.diagnosticLine(event: "跳转拦截", url: sensitive)
        XCTAssertEqual(line, "跳转拦截 · dash.cloudflare.com")
        for value in ["user","pass","private","token","secret","cookie"] {
            XCTAssertFalse(line.contains(value))
        }
        XCTAssertEqual(NavigationPolicy.diagnosticLine(event: "secret input"), "状态变更")
    }
    func testCompletedFileMustMatchKnownLength() {
        XCTAssertTrue(NavigationPolicy.validCompletedExport(bytes: 10, expected: -1))
        XCTAssertTrue(NavigationPolicy.validCompletedExport(bytes: 10, expected: 10))
        XCTAssertFalse(NavigationPolicy.validCompletedExport(bytes: 0, expected: -1))
        XCTAssertFalse(NavigationPolicy.validCompletedExport(bytes: 9, expected: 10))
        XCTAssertFalse(NavigationPolicy.validCompletedExport(bytes: NavigationPolicy.exportLimit + 1, expected: -1))
    }

    func testOnlyApplicationRootCanInitiateExports() {
        XCTAssertTrue(NavigationPolicy.isBusinessPage(url(site.absoluteString + "#library")))
        for path in ["api", "app.js", "icon.svg", "cdn-cgi", "api/session", "unknown"] {
            let source = url(site.absoluteString + path)
            XCTAssertFalse(NavigationPolicy.isBusinessPage(source))
            XCTAssertEqual(NavigationPolicy.decide(url: url("blob:" + site.absoluteString + "export"), source: source,
                userLink: true, mainFrame: true, downloadRequested: true), .reject)
        }
    }
}
