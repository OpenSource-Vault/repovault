// swift-tools-version: 5.9
import PackageDescription
let package = Package(
    name: "RepoVaultPolicy",
    platforms: [.iOS(.v16), .macOS(.v13)],
    products: [.library(name: "RepoVaultPolicy", targets: ["RepoVaultPolicy"])],
    targets: [
        .target(name: "RepoVaultPolicy", path: "Sources/RepoVaultPolicy"),
        .testTarget(name: "RepoVaultPolicyTests", dependencies: ["RepoVaultPolicy"], path: "Tests/RepoVaultPolicyTests")
    ]
)
