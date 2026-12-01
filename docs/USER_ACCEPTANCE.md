# Local Beta — User Acceptance

Scope: local demo only, no additional paid services. Actions stays disabled; no real model or CLI run. No Claude subscription required. Do not enable native runtime.

## Automated acceptance
Run `npm.cmd run qa:local -- --core` from a clean checkout with the installed pinned Three.js dependency and Node 22.16+ (22/24 LTS recommended). Use the full `npm.cmd run qa:local` after installing the free browser test dependencies as documented in ZERO_COST_DEVELOPMENT.md. Stop application instances that occupy QA ports. The runner recreates the exact commit in a temporary directory, excludes existing local .env and workspace data, generates fixture configuration, and retains only local QA reports.

The extended startup smoke requires a fresh database with no SQLite sidecars and the actual child process's successful listen message, not merely a response from another process on port 4191. It attempts to override safety defaults with intentionally invalid live model, MCP and native configuration; the beta launcher must still remain demo-only. Seven gates: authentication and cross-origin denial; clean demo-only state; HTTP delivery of local scene and panel assets; completed demo task; export byte length and SHA-256; correct 7/30-day dashboard and zero live calls; logout and session invalidation. The smoke writes a single example job and artifact ONLY in the fresh QA workspace, not existing application data. Do not run the smoke directly against a real workspace. HTTP asset checks are not browser rendering tests.

## First manual acceptance (after automated acceptance)
1. Start the local demo using README.md in a new checkout. Verify the login page and BETA CANDIDATE label, then log in with the locally generated admin password. Do not send the password or .env to anyone.
2. Check 3D office rendering, camera presets and roster selection. Test narrow and wide viewport and reduced-motion preference.
3. Create or edit a demo agent; run a sample manual task. Confirm that status, timeline and simulation output match. Confirm all live providers remain disabled.
4. Install a demo company, run a project task, explicitly accept its simulation output, and check that dependencies unlock. Enable TXT export and download a sample result.
5. Verify dashboard figures against the tasks and artifact counts; check live call count remains zero. Test logout and denied access to admin routes with a viewer account.
6. Stop and restart the demo; confirm persistence. Perform a separate non-overwriting backup/recovery drill following BACKUP_RECOVERY.md. Record any failing step; no real user data required.

Keep `qa-reports/run-*/report.json` and non-sensitive screenshots. Do not share database files, tokens, .env or passwords. No release or merge until full local acceptance succeeds and outstanding security/performance checks are completed.

## Evidence
Five new automated harness tests passed on Node 22.16.0 Linux with a real loopback HTTP **fixture**, not the full application server. Tests cover success, unexpected live provider, missing asset, tampered artifact or inconsistent dashboard, and stalled job/non-loopback refusal. Previous targeted 43 tests were rerun together with the five new tests: 48/48 passed. Actual startup smoke syntax checked. Full repository checkout remains blocked by GitHub DNS in the execution environment; full app smoke, browser rendering and Windows acceptance remain pending. No hosted CI or external inference used.
