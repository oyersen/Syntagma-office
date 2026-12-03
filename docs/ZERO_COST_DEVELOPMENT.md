# Zero additional paid services — local acceptance

User decision (2026-12-01): no additional paid service, model request, subscription, cloud runner or deployment. Do not increase budgets, add payment methods, install paid plugins or use fallback paid providers. Existing optional adapters remain disabled for first run; demo and offline development are preferred. Local hardware, electricity and normal internet access still have ordinary operating costs. A free-labelled remote model is not a verified unlimited/zero-charge guarantee. Actual live inference stays untested and off. Existing subscriptions are not changed.

## Source control and cost control

This candidate is based on the backup/recovery successor a820bba5dab9b66696302a36898082e3cb4b4bc1, including RC2. Active .github/workflows/ci.yml is removed; exact former workflow is retained as docs/archive/ci.yml.txt. No new PR, hosted CI trigger, merge or rerun. Other branches, main and earlier queued runs remain unchanged. Repository owner must disable Actions at Settings > Actions > General, separately cancel queued/in-progress runs, and verify a zero additional Actions budget with hard stop. Disabling a workflow does not cancel existing runs. Connector cannot administer these settings. Do not make repository public merely for cost savings.

## Local acceptance

Requires Node 22.16+ (maintained 22/24 LTS), Git, locally installed Three.js. No cloud service or model access needed. Install ordinary free npm dependencies explicitly once, not from the QA runner:

```powershell
npm.cmd ci --ignore-scripts --no-audit --no-fund
npm.cmd run qa:local -- --core
```

Core: syntax, Node tests, isolated setup and actual beta startup smoke. Full includes all eight existing browser suites; install the free test dependencies explicitly when needed:

```powershell
npm.cmd install --no-save --package-lock=false @playwright/test@1.58.0
npx.cmd playwright install chromium
npm.cmd run qa:local
```

macOS/Linux use npm/npx without .cmd. Downloads require normal network access. Core is not full acceptance. Stop local app instances using test ports. Use trusted clean Git checkout; source snapshot copies only tracked normal files into a fresh temporary directory outside the checkout; existing untracked .env/data are not copied. Tests inherit allowlisted basic OS environment, ENABLE_LIVE=0 and disabled MCP/Execution flags. No npm install, cloud runner or upload by runner. Uses locally installed node_modules via link/junction; this is an isolated test-data directory, not an OS security sandbox or network firewall. The tests themselves must remain fixture-only and reviewed; no untrusted code. Logs and browser artifacts remain local in ignored qa-reports/run-*/; report.json includes exact clean checkout HEAD, Node/OS, mode and gate statuses. Failed steps never count as success; later gates still run. Full local Windows and Linux acceptance, actual screenshot review, backup drill and security/performance gates remain required. A local Windows result does not establish Linux acceptance and vice versa.

## Evidence

Node 22.16.0 Linux: targeted 39/39 tests passed (27 native/workforce/provider tests, 8 backup/recovery tests, 4 new local QA helper tests). Actual Git snapshot fixture verified no copy of untracked .env or data and reject dirty tracked files; secret variables excluded, failure gate aggregation and eight browser configurations retained. Full checkout and all browser suites not run here. No new external inference or hosted CI invoked. No actual account bill/runner settings access. Verify exact source blobs before relying on this evidence.

## Exact-commit QA hardening

QA now reconstructs tracked normal files directly from the committed Git tree (`ls-tree` and `cat-file`), verifies each Git blob SHA-1, and never copies untracked working files. Dirty tracked files are rejected when Git reports them; even assume-unchanged local edits cannot enter the tested commit snapshot. Existing or in-repository snapshot destinations are rejected. Required installed Three.js 0.183.2 / Playwright 1.58.0 manifest versions are checked and recorded; this is a version check, not a package integrity attestation. All applicable loopback test ports must be free at preflight (not an exclusive reservation for the whole test run). Stop local app instances before QA. No dependencies are downloaded by the runner. Linux Node 22.16.0 targeted suite: 43/43 passed (35 previous provider/native/workforce/backup tests and 8 QA helper tests, 4 new). Full application checkout blocked by unavailable GitHub DNS in the execution environment; Three.js and Node Playwright dependencies absent. No full core/browser/Windows acceptance claimed. The existing local-only branch remains the development branch, with no new PR, cloud CI or live model calls. User reported disabling GitHub Actions at repository level; old queue cancellation is not independently verified.

## Product capability vs development budget (ADR-016, 2026-12-03)
Future F-024 Model Hub may support user-authorized paid API or officially supported subscription connections, in addition to local and free models. This is a product capability target, not a change to ADR-010 or authorization to spend during development/testing. Subscriptions do not automatically grant API credits. No paid test, inference, new subscription, billing change or automatic paid fallback is authorized. Future user-paid operations require separate explicit enablement, provider terms, verified price/budget/permissions and acceptance. See [MODEL_HUB.md](MODEL_HUB.md).
