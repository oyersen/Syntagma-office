# Integrated Release Candidate — RC2 (2026-12-01)

Branch `release/v1-beta-integrated`, based on exact native runtime head `f7d0a9f816b77ef35dfd51ffcaad41a40a9fa2ad`. At consolidation, main was `b0d36a83d84463aa59ec1db17df0421d46866720`; native head was 71 commits ahead and zero behind main, and seven commits ahead/zero behind original beta candidate `2b1ae31759ccd63b7364e96de2a2603a40cb8426`. This candidate contains the complete native, visual, provider and earlier beta chain; it is not a released version. Package version stays 1.0.0-beta.1. Preserve all parent PRs and existing CI runs; no merge, closure, rebase, tag or deployment. If the cumulative candidate eventually passes all gates, reconcile parent PRs without applying their changes twice.

## Verified local evidence

Node 22.16.0, Linux, exact repository source blobs for the provider/native modules and actual SQLite database, operations, autonomous orchestration, auth and workforce modules. A targeted 27-test suite passed, including 23 previous provider/native tests and four new workforce acceptance scenarios:
- Codex-only actual loopback HTTP worker, fixture inference responses: CEO plan, specialist delivery, one reviewer revision and second approval; five worker requests, five recorded attempts and deliverable.
- Explicit live consent, no mixed demo/live team, zero quota blocks calls, failure counted, no retries, no upstream error leak.
- Active request abort reaches worker, queued cancellation, unauthorized cancellation denied, no subsequent agent call in cancelled job, usage history retained.
- Temporary on-disk SQLite restart preserves quota, marks unfinished job and usage interrupted, and never automatically resumes.

No full checkout, actual Codex/Claude executable, Docker daemon, model account, external inference, or paid calls used. Test responses and token values are fixtures; the tests do not establish CLI compatibility, model quality, provider billing, VM isolation or production readiness. Test code: `test/native-workforce-acceptance.test.mjs`. The full integrated suite and UI acceptance remain pending. CI for prior beta and native heads was queued at inspection. Windows and mobile manual acceptance, backup/recovery, and performance gates remain outstanding.

## Run the targeted suite in a checkout

```
node --test test/native-runtime.test.mjs test/native-dispatch.test.mjs test/native-workforce-acceptance.test.mjs test/profiles.test.mjs test/provider-extra.test.mjs
```

## Acceptance order

1. Exact RC2 head: complete Linux/Windows Node 22/24 matrix, actual beta startup smoke, all independent browser scenarios, no failures; inspect artifacts. Any new head invalidates earlier acceptance.
2. Windows local demo checkout: follow README. First run uses separate beta database, demo only, no Claude subscription, no model requests. Confirm office, dashboard, team/project, export and manual desktop/mobile behavior. Review local permissions, backup/recovery and performance before release.
3. Optional real Codex acceptance is separate from demo release. Dedicated non-root Linux worker or disposable VM with independently reviewed isolation, egress/resource limits, trusted binary/version, and vendor authentication set up by user. Do not enable native worker until these gates pass. Check metadata first; no automatic generation. Any actual model call requires user authorization and account/quota/billing review. Claude remains disabled unless explicitly opted in. Review docs/NATIVE_AGENT_RUNTIME.md.
4. Commercial readiness (multi-tenant isolation, deployment security, support/licensing) remains out of scope for this local beta.

Do not infer a full release acceptance from the targeted test count. Existing read-only hourly QA remains unchanged.
