# Backup & Recovery — RC2 follow-up

Independent hardening successor to integrated RC2 exact head d7c8bc9767b0655826e88f919162d7dd3878c1fe. Preserve PR #20 and previous CI runs. No live integration, credentials, deployment or merge.

## Usage (local, trusted directory)

Stop the application cleanly before administrative backup or recovery; use a dedicated private local directory, not a shared or synced folder. For a newly initialized beta database, the following PowerShell commands are examples. Choose a unique destination name. Parent directories must already exist, while the named backup/recovery directories must not exist.

```powershell
New-Item -ItemType Directory -Force backups, recoveries
node tools/backup.mjs create data/beta.sqlite backups/beta-20261201
node tools/backup.mjs verify backups/beta-20261201
node tools/backup.mjs restore backups/beta-20261201 recoveries/beta-20261201
```

For v2, explicitly select data/v2.sqlite instead. Backup creation requires Node.js 22.16+ in the 22/24 LTS lines (node:sqlite backup API introduced in 22.16); older supported app runtimes may verify/restore but cannot create a backup. Update to a maintained LTS patch. Tests are skipped where the backup API is unavailable; POSIX symlink/mode test is skipped on Windows. The Windows matrix remains an acceptance gate.

## Guarantees and boundaries

- Read-only source connection and SQLite's own snapshot API include committed WAL transactions, not uncommitted rows. Administrative procedure still requires a stopped application; this tool does not verify that the server is stopped.
- New exclusive directory with workspace.sqlite and manifest.json; SHA-256, byte length, SQLite integrity_check and foreign_key_check, minimal v2 schema check. Unexpected WAL/SHM/journal files and final-path symbolic links are rejected.
- No overwrite, original database and backup retained. Restore validates and copies into a new directory, then invalidates sessions and marks unfinished jobs, usage, MCP and execution records interrupted. No automatic resume. Restore does not replace the application's database; manual cutover only after a verified recovery drill, clean shutdown, and preserving all original database/WAL/SHM files. No removal of live data by this tool.
- Backup is sensitive unencrypted data (workspace content, password hashes, session digests, integration records). No .env file included. POSIX directory 0700/file 0600, Windows inherits folder ACLs. Keep trusted private storage, restrict access, encrypt at rest with OS/storage controls; do not upload or commit. Hash checks detect accidental changes, not malicious modification of both file and manifest. Do not restore untrusted SQLite files or use directories writable by other users; no adversarial concurrent filesystem protection. Retention and off-device backup are manual.
- Phase 3 verification and restore reject a bundle if its directory, manifest or database is group/other accessible on POSIX. Restrict permissions to owner before reuse; Windows ACLs still require a separate check. This does not encrypt the backup or secure its parent directory.
- Only v2/RC2 SQLite data; legacy 2.5D JSON and separate .env config are outside scope. No claim of full disaster recovery until a user-machine restore drill succeeds.

## Verified tests

2026-12-02 I-012 Linux/Node 24.22.3 sentetik gerçek tatbikat: `node tools/recovery-drill.mjs` geçici özel dizinde gerçek v2 SQLite veritabanı oluşturdu; create/verify/restore API'lerini çalıştırdı. Kaynağın SHA-256 değeri ve kayıtları değişmedi, mevcut hedef dizindeki sentinel korundu ve restore yalnız yeni dizine yapıldı. Yedek kaynaktaki çalışır işi/oturumu korudu; restore kopyasında oturum temizlendi, iş `interrupted` oldu, SQLite integrity_check `ok`. Betik geçici veriyi sildi. Gerçek kullanıcı verisi, hedef Windows ACL ve uygulama cutover'ı denenmedi.

Node 22.16.0 Linux, actual RC2 db.mjs blob efe10b26455813b3128b5a07a74873fe9f15a87d. Eight new tests passed, including committed WAL vs uncommitted transaction, restore with sessions cleared only on new copy, no overwrite, tamper rejection, invalid database cleanup, manifest path validation, POSIX modes/symlink rejection, and sidecar rejection. Combined targeted local suite 35/35 (27 prior + 8 new); no full checkout or complete CI, Windows ACL/behavior, actual user database, live model or recovery cutover tested. Existing beta and native gates unchanged. Reference: https://nodejs.org/download/release/v22.18.0/docs/api/sqlite.html#sqlitebackup-source-destination-options .
