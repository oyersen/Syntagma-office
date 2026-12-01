# Platform Consolidation — v1.0.0-beta.1 candidate

## Status and integration
Cumulative branch `release/v1-beta-candidate` from PR #12 head `0776b48310d5964d2ff45019e136aa6d97abaee2`, including PR #2–12. All eleven parent PRs are open and mergeable, exact chain verified, CI queued at inspection. Open a single draft PR against main for the cumulative release candidate. Preserve all existing refs and PRs; no merge, release tag, publish, CI cancellation or rebase until verified. If cumulative PR eventually merges after all release gates, reconcile parent PRs without applying duplicate changes.

## Local installation (Windows)
From the candidate checkout, run the README commands or, if permitted by existing PowerShell policy, `./tools/setup-windows.ps1`. No policy bypass. Node 22.13+ and npm required. Dependencies installed only on explicit user command; no install scripts. Existing .env never overwritten. New local random admin password is stored in .env (POSIX mode 0600; Windows ACL inherits local folder policy). Keep private; open locally to read initial password, do not paste into chat. For an old .env without SYNTAGMA_ADMIN_PASSWORD, add a new 12–128-character password before initial startup. Existing databases retain previous admin password. No reset or automatic migration.

`npm run start:beta` uses separate data/beta.sqlite, loopback only, forces live/MCP/execution off and denies outgoing research/provider calls through injected transports. It is not an OS network sandbox. No credentials are sent. Use fresh database; v0.1 data/tasks.json and v2 data/v2.sqlite unchanged. Stop before backing up database (including WAL/SHM if present). Do not use production data. `npm run start:v2` remains experimental and may enable configured integrations; review their dedicated docs. Windows setup not executed here (no PowerShell); Docker execution remains Linux-only and disabled in beta.

## Release gates
- Recursive syntax gate all source, test, tools and browser configurations.
- All Node tests on Ubuntu and Windows, Node 22/24.
- Full Chromium tests for each prior module.
- Cumulative HTTP scenario: install company, scoped memory, demo workflow, TXT artifact, project dependency and acceptance, persistence.
- Actual Windows setup/start, manual desktop/mobile QA, permissions, performance and backup/recovery.
- Live model/GitHub/MCP/Docker acceptance is separate, not implied by demo beta. No costs or provider entitlement promises.

## Evidence
Five local Node 22.16.0 release helper tests passed (version, new .env, preserving old .env, disabling live integrations, recursive syntax checks including intentionally invalid fixture). Exact helper/test blobs compared. Full checkout unavailable because direct GitHub DNS fails in local runtime. Full cumulative tests and real browser/startup acceptance not yet executed. No merge or release tag; candidate only. Existing hour-based audit remains read-only.
