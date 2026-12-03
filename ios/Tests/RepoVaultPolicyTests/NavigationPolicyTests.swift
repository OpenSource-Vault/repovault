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
}
