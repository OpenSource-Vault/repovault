# RepoVault iOS · v1.7.0-rc.3 (build 3)

Standalone SwiftUI + WKWebView application for iPhone/iPad, iOS/iPadOS 16+. The original server remains the source of truth; native app version and backend release versions are independent. No third-party SDKs or additional service fees are configured. Mac GitHub Actions may consume existing organization quota and can incur charges under account settings.

## Build

From repository root on a Mac with Xcode and the iOS SDK:

```sh
python3 ios/scripts/generate_icon.py
swift test --package-path ios
open ios/RepoVault.xcodeproj
```

Select RepoVault scheme and a simulator to run. For a real device choose your own team and signing profile in Xcode. The candidate workflow compiles simulator and unsigned arm64 device app, packages Payload/RepoVault.app, checks ZIP and SHA-256, and uploads a CI artifact. Publishing is a separate manual opt-in on main. Existing releases cannot be replaced. An unsigned IPA cannot ordinarily be installed directly on an iPhone; use a compatible user-authorized signing/install method. Do not supply certificates or passwords in chat or commit them. No Apple Developer subscription or App Store publication is initiated.

## Development after RC3

PR builds use the standard macos-15-intel runner following repeated macOS ARM64 capacity timeouts. Main and manual builds continue to use macos-15. All builds run the Swift tests, compile both Xcode targets and check the unsigned device binary for arm64. A CI build does not cover installation, device login, signing or real hardware.

The review branch keeps the RC3 version identifiers and does not issue a new IPA release. Check the exact source SHA before testing. Verify two concurrent iPad windows can share files independently, cancellation, empty/truncated exports, keyboard dismissal, offline launch and reconnection, Access/MFA and app logout. A successful compile or an anonymous redirect probe does not cover these checks.

## Trust and privacy

The native container permits exact HTTPS origins `repovault.abyssinian-pulsar.workers.dev` and configured Access authentication origin `rapid-rain-15a9.cloudflareaccess.com`. RC2 permits the verified `dash.cloudflare.com/oauth2/auth` and `/login` identity-provider navigation (plus scoped MFA paths) only during an active Access flow, and the `challenges.cloudflare.com/cdn-cgi/challenge-platform/` verification iframe during that flow. The real anonymous trace reached the official credential screen; authenticated MFA/callback still requires user verification. Cloudflare account-member restriction remains enabled. Unknown paths and third-party IdPs remain blocked; the dialog displays only the target hostname. No wildcard or TLS bypass, no arbitrary JS injection, no native GitHub/Cloudflare credentials, no raw password persistence. WKWebView manages normal cookies; login and logout remain on the original site. If an external identity provider requires its own browser, automatic cross-origin navigation is blocked. Safari fallback opens the original site, without transferring cookies or asserting app authentication. Access login and logout must be checked on a physical device. If your Access domain changes, review the allowlist before rebuilding.

The webpage retains its four-tab navigation; the native toolbar adds business-page-only history back (no login history replay), confirmed home GET, browser fallback and about. Returning to foreground does not reload or resubmit edits. App switcher privacy cover is best-effort, not screenshot prevention. No background app networking, API cache, automatic retry, analytics SDK or new native token system is added. Web server retains its normal records and existing privacy/security policies.

Native download uses WKDownload and only permits same-site Blob URLs with repovault-prefixed JSON/CSV/Markdown filenames, 4 MiB maximum verified on completion, temporary protected directory and system share sheet. No external or arbitrary downloads, no ZIP/IPA installation from WebView. MIME parameters are normalized; cancellation and a bounded download-start timeout recover stuck states without replay. Files are cleared on dismissal or next app launch; copies explicitly saved/shared by the user are outside that cleanup. WebKit download behavior, Obsidian/Files sharing and iPad sheet layout require device verification.

## Acceptance

CI unit tests cover navigation origins, non-HTTPS/credentials, malicious host suffixes, external links vs automatic redirects, frame isolation, Blob scope, file type/name/size. Simulator compilation is not a launched simulator test. Device compilation/package integrity is not signed installation. Real login, Access identity providers, logout, export/share, foreground/privacy, physical devices and keyboard are pending.

## RC3 maintenance

The original web session continues to be managed by WebKit and the existing site's session checks. A native network banner is informational only: it does not prove server reachability and does not automatically reload or retry. The About page includes up to 30 transient diagnostic status entries containing only a predefined event and, where relevant, the hostname. Copy is explicit, device-local, expiring after five minutes. No remote diagnostics upload. Ordinary external links must be explicit business-page GETs; authentication domains are not handed off as external links. Export callbacks must match the exact pending same-origin Blob URL. Full device acceptance is still pending.
