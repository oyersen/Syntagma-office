# Integration Hub — controlled workspace export
First increment: a real deterministic tool, workspace.export, stores UTF-8 TXT deliverables as bounded immutable SQLite BLOBs, downloadable via authenticated HTTP. This is not a general host filesystem or arbitrary model-driven tool executor. No shell, network, external MCP or credentials. GitHub, Web Research, Terminal, MCP, REST API, Agent Memory are marked planned, not available.

- Default disabled; admin sets global policy, audited. Operator must opt in on each job. Check at submission and again before export, including queued jobs. Policy revocation prevents new exports; previous downloads remain accessible.
- Manual: last agent output, labeled not guaranteed reviewed. Autonomous: existing approved deliverable event; needs_review/failed/cancelled do not export. Demo files explicitly synthetic. No extra model inference or automatic retry.
- One artifact per completed job; no user/model controlled path, filename generated from server job UUID. File max 128 KiB, archive max 200 items/10 MiB content. No deletion UI yet; back up database before manual maintenance.
- Owner or admin can list/download; other users receive 404. Existing shared task transcript visibility unchanged; not tenant isolation. Attachment octet-stream, nosniff, no inline HTML rendering. TXT is data, never executed.
- Persist UTF-8 bytes, size, SHA-256 and audit entry. Failure to export emits artifact.failed without discarding completed workflow outputs. Export and policy writes transactional; crash before export can leave a completed job without a file, no automatic replay. Model output may be truncated by upstream existing limits.
- Next steps: safe read-only external connectors, scoped action approvals and isolated terminal execution, independent of this tool. Actual live accounts and full platform CI pending.

## Verification
Node 22.16.0: 27/27 local tests (7 workspace unit/workflow tests, 1 actual loopback HTTP and SQLite restart test, 19 previous company/autonomous/geometry tests). Download byte integrity, role access, policy revocation, incomplete/cancelled jobs, size guard, manual compatibility and no extra demo inference verified. Full Chromium and platform CI added but pending. No live models called; mock-provider cases are not live acceptance.
