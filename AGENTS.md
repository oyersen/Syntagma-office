# SYNTAGMA — Agent instructions
Before changing anything, read [status](docs/STATUS.md) and [rules](docs/DEVELOPMENT_RULES.md). Consult relevant module docs and actual source as needed.
Primary branch: `release/v1-beta-local-only`. Read actual HEAD first; do not assume last conversation HEAD. Use small coherent commits, expected-head/fast-forward updates; never overwrite concurrent changes.
No hosted CI, paid API, new subscription, live provider, release, merge, deployment or secret handling without explicit owner authorization.
For daily development commits, only **code + targeted unit tests** are required. Update `FEATURE_MATRIX.md`, `TEST_MATRIX.md`, `QA_REPORT.md`, and `STATUS.md` only at **phase/milestone or PR completion**.
Run targeted tests (`node --test <file>`) during development; reserve full `npm run qa:local` for pre-PR / release verification.
