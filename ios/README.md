# RepoVault iOS · v1.7.0-rc.1

Standalone SwiftUI + WKWebView application for iPhone/iPad, iOS/iPadOS 16+. The original server remains the source of truth; native app version and backend release versions are independent. No third-party SDKs or additional service fees are configured. Mac GitHub Actions may consume existing organization quota and can incur charges under account settings.

## Build

From repository root on a Mac with Xcode and the iOS SDK:

```sh
python3 ios/scripts/generate_icon.py
swift test --package-path ios
open ios/RepoVault.xcodeproj
```

Select RepoVault scheme and a simulator to run. For a real device choose your own team and signing profile in Xcode. The candidate workflow compiles simulator and unsigned arm64 device app, packages Payload/RepoVault.app, checks ZIP and SHA-256, and attaches the unsigned IPA to the separate prerelease on main. An unsigned IPA cannot ordinarily be installed directly on an iPhone; use a compatible user-authorized signing/install method. Do not supply certificates or passwords in chat or commit them. No Apple Developer subscription or App Store publication is initiated.

## Trust and privacy

The native container permits only exact HTTPS origin `repovault.abyssinian-pulsar.workers.dev` and configured Access authentication origin `rapid-rain-15a9.cloudflareaccess.com` (read back from current account configuration). No wildcard or TLS bypass, no arbitrary JS injection, no native GitHub/Cloudflare credentials, no raw password persistence. WKWebView manages normal cookies; login and logout remain on the original site. If an external identity provider requires its own browser, automatic cross-origin navigation is blocked. Safari fallback opens the original site, without transferring cookies or asserting app authentication. Access login and logout must be checked on a physical device. If your Access domain changes, review the allowlist before rebuilding.

The webpage retains its four-tab navigation; the native toolbar adds history back, confirmed home GET, browser fallback and about. Returning to foreground does not reload or resubmit edits. App switcher privacy cover is best-effort, not screenshot prevention. No background app networking, API cache, automatic retry, analytics SDK or new native token system is added. Web server retains its normal records and existing privacy/security policies.

Native download uses WKDownload and only permits same-site Blob URLs with repovault-prefixed JSON/CSV/Markdown filenames, 4 MiB maximum verified on completion, temporary protected directory and system share sheet. No external or arbitrary downloads, no ZIP/IPA installation from WebView. Files are cleared on dismissal or next app launch; copies explicitly saved/shared by the user are outside that cleanup. WebKit download behavior, Obsidian/Files sharing and iPad sheet layout require device verification.

## Acceptance

CI unit tests cover navigation origins, non-HTTPS/credentials, malicious host suffixes, external links vs automatic redirects, frame isolation, Blob scope, file type/name/size. Simulator compilation is not a launched simulator test. Device compilation/package integrity is not signed installation. Real login, Access identity providers, logout, export/share, foreground/privacy, physical devices and keyboard are pending.
