# Portable Windows — local candidate

Scope: private local demo only. No new paid service, Actions, cloud runner, external model or deployment. No third-party installer, ZIP service or new npm dependency. This is a build tool, not a built Windows release. Repository LICENSE file was not found at the time of development; confirm project rights, all third-party notices and distribution permissions before any public distribution. Bundled Node/Three.js licenses do not establish the application's license.

## Build on Windows (pending real acceptance)

Use a trusted clean Git checkout, installed pinned Three.js, official Windows Node 22.16+ (22.x) or 24 for the target architecture (x64 or ARM64), and the matching full LICENSE from that exact official Node distribution. Verify the runtime's official provenance separately. Create the output parent directory but not the package directory itself.

```powershell
npm.cmd ci --ignore-scripts --no-audit --no-fund
npm.cmd run beta:portable -- "C:\SYNTAGMA-Portable" "C:\OfficialNode\LICENSE"
```

Adjust paths to real local directories. The output must be a new directory outside the checkout. The builder takes a committed Git snapshot, requires core local QA success and an unchanged HEAD, copies the application source and the minimum Three.js runtime assets, bundles the currently running Windows Node executable and the supplied license text, and creates start-syntagma.cmd plus a SHA-256 manifest. It does not copy .git, untracked .env, data, backups, reports or unrelated node_modules. No automatic downloads inside the builder. The fixture tests use synthetic source and runtime files; actual binary authenticity is not verified by the builder.

## Target PC (intended behavior, pending verification)

Copy the fresh package directory to a writable private location on a matching Windows architecture. Double-click start-syntagma.cmd, then open the printed loopback address (default 127.0.0.1:4180). Admin password is in the locally generated .env; do not share it. The package is designed to work without installing Node/npm/Git on the target. Existing data and .env are kept; missing configuration with existing beta data blocks startup. No public network binding or live providers. A browser and compatible OS are still necessary. Back up the entire private workspace before moving it; never share an initialized package.

The manifest checks the immutable file set, sizes and hashes, excluding root .env and data. This detects accidental corruption or inconsistent files, not malicious replacement of the manifest or launcher; it is not code signing. The bootstrap runs the bundled Node executable before the verifier can inspect it, so only use trusted source/runtime and keep the folder private. No public release or installer until licensing and full local acceptance (including real portable start on clean Windows) are reviewed. Package generation and target Windows startup remain untested; do not claim it is already portable on real hardware.

Phase 3 also validates manifest Node version (22.16+ or 24), x64/ARM64 architecture and pinned Three.js version. Assembly verifies the committed npm lock integrity, installed Three.js metadata and MIT license before copying. The repository has no root application LICENSE; do not distribute publicly until ownership and licensing are resolved (I-014). Supplied Node binary/license authenticity and Windows ACLs still need manual verification.

## Evidence

Node 22.16.0 Linux: six portable assembly/verification tests passed with temporary file fixtures. Tested preservation of existing output, allowlisted packaging, hash mismatch, unexpected/missing file, missing license rollback, and symlink rejection. Also ran six performance-monitor tests including independent QA's stale sample regression; 12/12 in this targeted run. Exact blobs verified before branch update. Full Git checkout unavailable due to DNS; Windows x64/ARM64 binaries and full application dependencies are not present in this environment. No actual Windows package generated, no browser/Windows test or full regression run. No new PR, CI or merge.
