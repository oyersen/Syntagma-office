# Local beta launcher

User decision: zero additional paid services. This increment does not enable hosted CI, external models, native CLI, paid subscriptions or deployment. Existing optional adapters and previous branches remain unchanged. No Claude account is required.

## First Windows launch

Install Node 22.16+ (22.x) or 24 LTS, Git and npm using official distributions. Use a clean new Git checkout. Missing Three.js is installed with locked `npm ci --ignore-scripts --no-audit --no-fund`:

```powershell
git clone --branch release/v1-beta-local-only https://github.com/oyersen/Syntagma-office.git
cd Syntagma-office
npm.cmd run beta:launch
```

On Linux/macOS replace npm.cmd with npm. Stop existing servers occupying QA ports. When the command finishes its acceptance checks and starts the beta process, open http://127.0.0.1:4180 (or the configured local port). User admin, first password in local .env. Never send this file or password. Ctrl+C ends the foreground application; Windows signal handling has not been tested here. Use npm.cmd run beta:prepare if only preparation is wanted. With an installed correct Three.js version no dependency download is triggered. If missing, the explicit launcher command installs the project's ordinary free npm dependency with lifecycle scripts, audit and funding requests disabled; requires normal registry access. Existing incorrect or incomplete Three.js installation blocks launch rather than silently changing it. No browser dependencies are auto-installed.

## Safety and acceptance

Node 22.16+ (22.x) or 24 required for launcher. Checks existing config and beta SQLite paths, missing .env with existing beta data fails instead of generating an incompatible password, existing .env is not overwritten. Checks configured application port before and after isolated core acceptance. Calls the current exact-commit local QA runner in core mode, then creates fresh config only on success. Launch passes only allowlisted OS environment, the explicitly parsed local admin password and port, and beta safety flags. It does not forward provider secrets or load the whole .env into the launched server. Actual start uses the normal persistent beta database and can update it as part of application operation; backup first if it contains important data. Preparation does not start or write the user's database. No change to existing password hashes. No full OS sandbox or adversarial filesystem protection; use a trusted private checkout and standard npm configuration. The launcher does not silently change port, skip failed QA, reset data or remove previous reports.

Direct `npm run start:beta` now filters the application environment to the same basic OS variables, admin password and port. Even when the caller has live provider secrets or flags, beta dispatch remains demo only. This is an application guard and does not prevent other software on the host from using the network.

## Evidence

Node 22.16.0 Linux: seven new launcher tests passed with temporary directory and injected command fixtures. They cover sequencing, existing config and data retention, QA failure, lost/invalid config, explicit dependency-install arguments, incorrect package/occupied-port rejection and secret/symlink handling. Re-ran targeted native/provider/workforce, backup, QA helper and beta acceptance harness suites: 55/55 passed, no skipped tests. The real npm install, Windows process behavior, real core acceptance and browser rendering were not executed: direct GitHub clone is blocked by DNS in the execution environment and actual Three.js and Node Playwright are absent. No new PR, hosted CI, real model requests or merge. Full user acceptance remains open; no production-ready claim.
