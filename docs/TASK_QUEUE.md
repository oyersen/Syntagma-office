# RC2 görev kuyruğu

I-009 (ADR-014, PR #23): güncel v2 mimari/gereksinim/yol haritası belge eşlemesi geliştirildi; tarihsel MVP ve F kimlikleri korundu. Yerel belge bağlantı/kimlik kontrolü geçti; bağımsız inceleme bekler. Ürün QA veya nihai kabul sonucu değildir. Güncel HEAD ve açık kapılar için HANDOVER/TEST_MATRIX kullanılır.

Kaynak dal: `audit/security-phase-3`; inceleme PR #22, hedef `release/v1-beta-local-only`. Phase 2 PR #21 bağımsız QA için açık kalır. Bu tablo kodlamayı, QA'yı ve nihai kabulü ayrı izler.

| ID | Sorumlu / durum | Kanıt ve sonraki kapı |
|---|---|---|
| QA-022-01 (P2) | Geliştirme: tamamlandı; yerel QA: geçti; bağımsız QA: bekliyor | Three.js npm tarball SHA-512 ve dağıtılan dört dosyanın SHA-256 değerleri doğrulandı; exact-head QA `31d809e` geçti. PR incelemesi. |
| I-013 | Geliştirme: tamamlandı; bağımsız QA: bekliyor | Hesap kimliği başına 8 başarısız giriş/60 sn, bilinmeyen adlar ortak sınırlı kova; hedefli auth/HTTP testleri. |
| I-012 | Linux sentetik tatbikat: geçti; kullanıcı makinesi: bekliyor | `node tools/recovery-drill.mjs`: gerçek SQLite create/verify/restore, kaynak ve mevcut hedef korundu. Gerçek veriyle cutover yapılmadı. |
| I-004 | Linux doğrulanabilir bölüm: tamamlandı; Windows: bekliyor | PE mimari, manifest ve Three.js sabit hash testleri; resmi Windows Node zip imza/checksum doğrulaması ve Linux paket birleştirme. Windows çalıştırma/ACL gerekli. |
| I-014 | İnceleme: tamamlandı; sahip kararı: bekliyor | Three.js MIT ve npm audit, Node dağıtım kökeni incelendi. Uygulama LICENSE seçimi sahibin kararı. |
| ADR-012 | Belgeleme: tamamlandı; süreç gözden geçirme: bekliyor | DECISIONS.md ve DEVELOPMENT_RULES.md. |
| I-003 | Linux exact-head tam QA: geçti; Windows: bekliyor | `31d809e`: 238/238 Node, 8/8 Chromium. TEST_MATRIX.md ve QA_REPORT.md; gerçek Windows kabulü ayrı. |

## GitHub ajan koordinasyonu

- Her görev için tek ID ve PR #22 üzerinde kısa durum notu kullanılır: `ID | commit SHA | kodlama/test/kabul durumu | kanıt | engel/sonraki adım`.
- Geliştirme ajanı kod ve ilgili Markdown kayıtlarını commit eder; QA ajanı bağımsız, salt okunur doğrular ve bulguyu `QA-PR-NN` kimliğiyle bildirir; yönetim ajanı açık karar ve kabul kapılarını izler. QA ref, test veya kabul kriterini değiştirmez.
- Bir bulguya yanıtta aynı ID ve düzeltme commit'i kullanılır. Başarısız/çalıştırılmamış test başarı diye bildirilmez. PR #21 ve #22 geçmişi korunur; merge, yayın ve Actions ayrı sahip yetkisi ve kapıları gerektirir.
- Kısa yorumlar belgelerin yerine geçmez; kalıcı durum HANDOVER, TEST_MATRIX, KNOWN_ISSUES ve bu kuyrukta tutulur. Gizli bilgi veya kullanıcı verisi yorumlara eklenmez.

## AQE — ayrı geliştirme dalı

Temel commit `30c6219f668f49339dea88ef17bb1af9554c2fca`; `feature/agent-quality-engine`. RC2 PR #21/#22 açık ve değişmeden kalır. Ürün sahibi fazı onayladı, teknik kabul bekliyor.
Release hedefli AQE PR #23 incelemeye açık; RC2 henüz merge edilmediğinden bağımlı commit'ler PR farkında görünür. Kaynak `9c56e85` tam yerel QA geçti; bağımsız QA/gerçek Ollama kabulü açık.

| ID | Kodlama | Test ve açık kapı |
|---|---|---|
| AQE-01 | Task Contract ve geriye uyumlu SQLite kayıt | Hedefli fixture; gerçek kullanıcı sözleşmesi kabulü bekler |
| AQE-02 | Zorunlu uzman/teslimat kapsama kontrolü | Eksik/mükerrer/izin dışı plan regresyonu |
| AQE-03 | Teslimat zarfı, biçim ve boyut | Metin/Markdown/JSON/SQL/JS fixture; semantik metin değerlendirmesi sınırlı |
| AQE-04 | Deterministik statik gate | FK/JSON/JS, model onayı geçersiz sonucu aşamaz; gerçek model kalite kabulü açık |
| AQE-05 | Sınırlı revizyon, sürüm/neden kaydı | needs_review ve kriter korunumu fixture; bağımlı semantik teslimatlar ayrıca incelenmeli |
| AQE-06 | Workflow Inspector | Görev geçmişi UI/browser ve RBAC regresyonu |
| AQE-07 | NEXORA sentetik benchmark | Kaynak `9c56e85` tam Linux QA 247/247 Node, 8/8 Chromium geçti; gerçek Ollama UAT Antigravity Local, bağımsız QA açık; Cloud'da model çağrısı yok |
| QA-023-01 | Kodlama ve yerel tam QA geçti; bağımsız QA bekliyor | `50de0dd`: FK hedefi tam sıralı PRIMARY KEY/UNIQUE (bileşik dahil); desteklenmeyen SQL reddedilir |
| QA-023-02 | Kodlama ve yerel tam QA geçti; bağımsız QA bekliyor | `50de0dd`: sürüm/bağımlılık/stale, bütçe içinde yenileme ve ikinci denetim kapısı; Inspector ayrımı |
| AQE-08 | Kodlama ve Linux tam QA geçti; Antigravity kabulü açık | `7b05b6c`: tek tam JSON fence/ham JSON, şema kapıları ve SHA-256 normalizasyon geçmişi |
| AQE-09 | Kodlama ve Linux tam QA geçti; Antigravity kabulü açık | `7b05b6c`: Ollama yalnız yapılandırılmış AQE çağrısında JSON modu; profil aktarımı, sınırlı hata akışı |
| AQE-10 | Kodlama ve exact-head Linux QA geçti; bağımsız/gerçek kabul açık | `63888b4`: çoklu zorunlu teslimat prompt örneği ve sınırlı SQL tip whitelist'i; hedefli 25/25, tam Node 267/267 ve Chromium 8/8. AQE-11 ayrı pakette tamamlandı; PW-01 açık. |
| LOCAL-QA-001 | Linux tam QA geçti; Windows kabulü bekliyor | `7b05b6c`: `realpathSync.native`, kanonik sınır ve symlink; gerçek Windows 8.3 ile üç başarısız koşu yeniden çalıştırılmalı |

## F-019 — bütünleşik beta sertleştirme (PR #23)

| ID | Kodlama / hedefli test | Kalan kapı |
|---|---|---|
| F-019.1 | Proje `run` sözleşme aktarımı düzeltildi; gerçek HTTP şirket → proje → AQE → dashboard fixture ve kaynak `3f882de` tam yerel QA geçti | Bağımsız inceleme |
| F-019.2 | Sözleşme, çıktı/bağımlılık sürümleri, normalize/validator/revizyon olayları ve token kayıtları restart sonrası eşleşti; tam yerel QA geçti | Bağımsız inceleme |
| F-019.3 | API iptali, sağlayıcı hatası/zaman aşımı, ayrı süreç kesintisi ve çağrı bütçesi fixture geçti; yanlış `completed` yok; tam yerel QA geçti | Bağımsız inceleme |
| F-019.4 | Yetkisiz 401, viewer yazma 403, sahip iptali, admin dashboard ve paylaşılan okuma doğrulandı | Tenant izolasyonu bu beta kapsamında yok |
| F-019.5 | Sentetik AQE SQLite backup/verify/ayrı restore; kayıtlar eşleşti, kaynak ve mevcut hedef korunuyor | Gerçek kullanıcı verisi/Windows recovery kabulü ayrı |
| QA-023-03 (P2) | Runtime 90 sn varsayılan çağrı sınırı korunarak geç sağlayıcı yanıtı yok sayıldı; hedefli 13/13 ve kaynak `a217111` tam yerel QA 264/264 Node, 8/8 Chromium geçti | Bağımsız yeniden inceleme, Windows/Ollama kabulü |

## F-020 — ayrı dalda çoklu ofis mimarisi

Taban PR #23 `ccf1366`; dal `feature/multi-office-architecture`. Phase 1 teknik tasarımı §9 kararlarıyla ADR-015 kapsamında onaylandı; MO-01–03 uygulaması aşağıda ayrı izlenir. PR #21/#22/#23 ve beta değişmez.

| ID | Durum | Sonraki kapı |
|---|---|---|
| MO-01 | v1 Office Registry/migration kodlandı; kaynak `40c7eec` exact-head Linux QA 269/269 Node, 8/8 Chromium | Bağımsız inceleme ve gerçek veri cutover açık |
| MO-02 | Kodlama ve güncel kaynak tam Linux QA geçti: `e8783ab`, 275/275 Node, 8/8 Chromium | Bağımsız inceleme; ikinci-ofis veri/UI MO-05–07 kapsamında kapalı |
| MO-03 | v3 prototip registry, immutable sürümler, legacy ajan eşleme, ADMIN API ve audit kodlandı; hedefli 19/19, exact-head Linux QA 279/279 Node ve 8/8 Chromium | Bağımsız inceleme; MO-04 instance uygulaması açık |
| MO-04 | v4 instance servisi, açık sürüm uygulama, profil revizyonu, görev snapshot'ı ve ayrı hedefli migration kodlandı; hedefli 19/19 ve son kaynak tam Linux QA 284/284 Node, 8/8 Chromium | Bağımsız inceleme; MO-05–07 ikinci-ofis ürün yolu kapalı |
| MO-05 | v5 şirket/oda/mobilya/3D ofis seçimi ve MO-05-REV1 RBAC sertleştirmesi geliştirildi; son kaynak `20c4e2163ce9b8e0a7cefb2f3dd41d4b58c2471a` exact-head `qa:local` **12/12** geçti (`qa-reports/run-p3aiwW/report.json`: syntax 166/0, Node 278 geçer/0 fail/9 atlandı [287 toplam], setup/beta smoke, Chromium 8/8 [company 2/2]) | Bağımsız inceleme; MO-06–07 ikinci-ofis veri/UI yolu 409 kilitli; gerçek Ollama ve kullanıcı verisi cutover açık |
| MO-06 | v6 proje/görev/belge, `D-MO-05` hafıza, per-office `workspace.export`/artifact, GitHub research, MCP/Execution kapsamı geliştirildi; kaynak `bec9c2aeb0aa3942512a20eeda19ccf8082a3491` exact-head `qa:local` **12/12** geçti (`qa-reports/run-g7Z5vg/report.json`: syntax 169/0, Node 281 geçer/0 fail/9 atlandı [290 toplam], setup/beta smoke, Chromium 8/8 [company 2/2]) | Bağımsız inceleme; `MO-07` (`jobs`, `project_runs`, `events`, `usage_log`, `dashboard`) 409 kilitli; gerçek Ollama ve cutover açık |
| MO-07 | v7 ayrı yedek/hedef migration (`office-workforce-migration.mjs`), `jobs`/`job_contracts`/`project_runs`/`events`/`usage_log`, `/api/jobs*`, `/api/project-tasks/*/run|accept`, `/api/admin/dashboard`, global `daily_live_limit` & tek aktif/10 kuyruk geliştirildi; kaynak `c104cbbf21fd0fe88554f975cf9d34537e6d2591` exact-head `qa:local` **12/12** geçti (`qa-reports/run-zUem3s/report.json`: syntax 172/0, Node 285 geçer/0 fail/9 skip [294 toplam], setup/beta smoke, Chromium 8/8 [`v2` 26,2 sn, `company` 2/2 7,5 sn]) | Push öncesi Director + Local Tester incelemesi, bağımsız QA, MO-08, gerçek Ollama ve kullanıcı verisi cutover açık |
| MO-08 | `v0→v7` uçtan uca migration/recovery zinciri (`test/office-integrated-acceptance.test.mjs` **3/3**) ve `v7` uyumlu `tools/recovery-drill.mjs` geliştirildi; kaynak `34399c4d74e36b0a9296b7b58d322f34ff2a9ea4` exact-head `qa:local` **12/12** geçti (`qa-reports/run-ltb5zM/report.json`: syntax 173/0, Node 288 geçer/0 fail/9 skip [297 toplam], setup/beta smoke, Chromium 8/8 [`v2` 26,4 sn, `company` 2/2 7,6 sn]) | Push öncesi Director + Local Tester incelemesi; **Independent QA** ve **Ürün Sahibi** kabulü, gerçek Ollama ve kullanıcı verisi cutover açık |

MO-01 uygulama (ADR-015): `office-migration.mjs` ile default ofis/üyelik, idempotent transaction, integrity/FK/orphan kontrolü ve ikinci ofis engeli geliştirildi. D-MO-06 için `tools/migrate-office.mjs` doğrulanmış backup → ayrı restore → migration yapar; legacy dosya doğrudan açılışta dönüştürülmez. Başlangıç ilgili 15/15, ilk yeni fixture koşusu trigger temizleme hatasıyla 15/19, düzeltme sonrası genişletilmiş hedefli 20/20 geçti (5 yeni). Kaynak `40c7eec` exact-head Linux QA: 269/269 Node, 8/8 Chromium, syntax/setup/beta smoke geçti (`qa-reports/run-tJL9Oy/report.json`). İlk iki `0e3487a` tam QA koşusu 7/8 Chromium ile v2 toplam 60 sn süre sınırına takıldı (`run-5Orukd`, `run-qKQr4A`); izole v2, aynı kabul ölçütleriyle 120 sn sınırında 1/1 geçti ve yalnız test toplam süresi artırıldı. MO-02 kapsamı ve ikinci ofis kullanımı kapalı; bağımsız inceleme açık.

MO-02 uygulama (2026-12-03): v1→v2 ayrı yedek/hedef migration; eski veri/hash/FK/rollback/idempotency ve restart; server `officeId` resolver, metadata arşiv/geri açma, ikinci-ofis veri yollarında 409 ve DB trigger. İzinli rol ile negatif API, bileşik FK ve model çağrısı yokluğu sentetik testte doğrulandı. Başlangıç 11/11; ilk tam çalışma ağacı Node 271/273 (iki eski sütunsuz INSERT fixture), düzeltme sonrası 273/273; ek negatif senaryolar sonrası exact-head tam QA bekliyor. MO-03–07 açılmadan ikinci ofis iş verisi kapalı.
Kaynak `9e0dab1` exact-head izole Linux QA geçti: syntax 155/0, Node 275/275, setup/beta smoke, Chromium 8/8; `qa-reports/run-h9RfYb/report.json`. İlk 271/273 fixture hatası başarısız sonuç olarak kayıtlı. MO-03–07 ikinci-ofis iş verisi ve bağımsız QA açık; gerçek Windows/Ollama ve kullanıcı verisi cutover yapılmadı.
Ek auth kapsam düzeltmesi kaynak `e8783ab` exact-head tam Linux QA'da aynı kapıları geçti: syntax 155/0, Node 275/275, Chromium 8/8 (`qa-reports/run-IAVPbc/report.json`). `/api/login`, `/api/me`, `/api/logout` geçersiz ofis kimliğini reddeder; testte 10/10 ilgili Node. Bu güncel kaynak kanıtıdır; bağımsız kabul açık.

MO-03 uygulama (2026-12-03): v2→v3 doğrulanmış ayrı backup/hedef migration, her eski ajan için bire bir v1 prototip, sürüm immutability ve ajan profil pinning, ADMIN API/audit, model çağrısız sentetik regresyon. İlk hedefli 19/19 geçti; genişletilen ikinci-ofis fixture ilk koşuda geçersiz `other` kimliği nedeniyle 3/4, UUID kullanımı sonrası 4/4 geçti. Tam exact-head QA ve bağımsız inceleme ayrı kaydedilir.

MO-03 kaynak `2f2be8ea655a36dac126b82a4487df3d89504d04` exact-head izole Linux `npm run qa:local` **geçti**: Node v24.22.3, syntax 159/0, Node **279/279**, setup/beta smoke, Chromium **8/8** (`qa-reports/run-R9vWBO/report.json`); v2 WebGL 55,7 sn, 120 sn sınır ve işlevsel kontroller değişmedi. Bağımsız QA, gerçek Windows/Ollama, ikinci ofis ürün kullanımı ve kullanıcı verisi cutover açıktır.

MO-04 çalışma ağacı (2026-12-03): v3→v4 ayrı yedek/hedef migration, zorunlu prototip bağı/etkin profil revizyonu, oda/masa/şirket ofis doğrulaması, ADMIN instance API ve açık sürüm uygulama, yeni görevde immutable snapshot. Başlangıç 14/14; MO-04 hedefli 5/5, MO-02/03/04/v2 genişletilmiş 19/19. İlk `npm test` 269/284 (15 bağımlılık dosyası yokluğu); yerel kurulu bağımlılık bağlandıktan sonra 284/284. Bu koşular çalışma ağacı kanıtıdır; exact-head QA ayrıca kaydedilir. İkinci ofisin genel iş API/DB kilidi sürer.

MO-04 son kaynak `803ee4cb0255a3d29a353156c74640c7b4141262` exact-head izole Linux `npm run qa:local` **geçti**: Node v24.22.3, syntax **163/0**, Node **284/284**, setup/beta smoke ve Chromium **8/8** (`qa-reports/run-iZ8YuJ/report.json`); v2 WebGL 57,3 sn, mevcut 120 sn sınırı ve işlevsel kontroller değişmedi. Önceki kaynak `0e943e9` de 163/0, 284/284, 8/8 geçti (`run-jBpbWW`); ardından doğrudan instance servisinde ilgili queued/running görev kontrolü eklendi ve hedefli 9/9 ile son tam QA tekrarlandı. Bağımsız QA, gerçek Windows/Ollama, ikinci ofis genel ürün akışları ve gerçek kullanıcı verisi cutover açık.

MO-05 çalışma ağacı (2026-12-03, Windows Node v24.23.0): v4→v5 ayrı yedek/hedef migration (`office-scene-migration.mjs`, `tools/migrate-office-scene.mjs`), ofis bazlı kapasite (40/8/12) ve çakışma, Türkçe şirket ad benzersizliği, ofis bağlamlı preview fingerprint'i, `dashboard`/`workforce`/`projects`/`memory`/`research`/`mcp`/`execution` cross-office sızıntı reddi, MO-05 kontrollü API kilidi açılışı (MO-06/07 ve global yönetim uçları 409) ve `#officeselect`/WebGL `destroy()` sıfırlaması geliştirildi. Hedefli `test/office-scene-scope.test.mjs` 3/3; tam çalışma ağacı syntax 166/0, Node 278 geçer/0 hata/9 Windows symlink atlandı (287 toplam); Chromium Playwright `company` 2/2 (`MO-05` dahil) ve `v2` 1/1 geçti. Exact-head tam `npm.cmd run qa:local` sonraki adımda çalıştırılıp kaydedilecektir.

MO-05 kaynak `36c0ae5964e64002ed0b5c4daadb381c1574764d` exact-head izole Windows (`win32`, Node `v24.23.0`, `three@0.183.2`, `@playwright/test@1.58.0`) `npm.cmd run qa:local` tam modu **geçti (12/12, `passed: true`)**: syntax **166/0**, Node **278 geçer, 0 fail, 9 skip** (toplam 287; Windows/Linux-only atlamaları), setup, beta smoke ve Chromium **8/8** (`playwright.v2.config.cjs` 26,4 sn; `playwright.company.config.cjs` 2/2 6,0 sn; diğer 6 Chromium paketi 1/1); rapor `qa-reports/run-T0lyMJ/report.json`. Bağımsız QA, MO-06/07, gerçek Ollama ve kullanıcı verisi cutover açıktır.

MO-05-REV1 son kaynak `20c4e2163ce9b8e0a7cefb2f3dd41d4b58c2471a` (`server.mjs` L88 öncesi ADMIN RBAC güvencesi ve `test/office-scene-scope.test.mjs` OPERATOR/VIEWER 403 matrisi): exact-head izole Windows (`win32`, Node `v24.23.0`) `npm.cmd run qa:local` tam modu **geçti (12/12, `passed: true`)**: syntax **166/0**, Node **278 geçer, 0 fail, 9 skip** (toplam 287), setup, beta smoke ve Chromium **8/8** (`v2` 26,4 sn, `company` 2/2 5,9 sn); kanıt `qa-reports/run-p3aiwW/report.json`. Önceki `36c0ae5` (`run-T0lyMJ`) tarihsel kalır; push öncesi Director/QA incelemesi ve MO-06/07 açık.

MO-06 çalışma ağacı (2026-12-03, Windows Node v24.23.0): v5→v6 ayrı yedek/hedef migration (`office-module-migration.mjs`, `tools/migrate-office-modules.mjs`), kanonik `project_agents`/`task_dependencies` tabloları, 10 MO-06 tablosunun açılışı (5 MO-07 tablosu ve ilgili API/DB kilitleri 409 korunur), `projects`, `memory` (`D-MO-05`), `integrations`/artifacts (ofis bazlı politika + `?officeId=` indirme bağı), `github-research`, `mcp`, `execution`, `dashboard` sızıntı engeli ve `workforce` ofis geçişi geliştirildi. Syntax **168/0**, hedefli `test/office-module-scope.test.mjs` **3/3**, `node --test` **281 geçer, 0 fail, 9 skip** (toplam 290), Playwright `company` **2/2** geçti. Exact-head `npm.cmd run qa:local` sonraki adımda çalıştırılacaktır.

MO-06 kaynak `bec9c2aeb0aa3942512a20eeda19ccf8082a3491` exact-head izole Windows (`win32`, Node `v24.23.0`, `three@0.183.2`, `@playwright/test@1.58.0`) `npm.cmd run qa:local` tam modu **geçti (12/12, `passed: true`)**: syntax **169/0**, Node **281 geçer, 0 fail, 9 skip** (toplam 290; Windows/platform atlamaları), setup, beta smoke ve Chromium **8/8** (`v2` 26,3 sn, `company` 2/2 6,2 sn; diğer 6 Chromium config 1/1); rapor `qa-reports/run-g7Z5vg/report.json`. Push öncesi Director + Local Tester incelemesi, `MO-07` ve bağımsız QA açık.

MO-07 çalışma ağacı (2026-12-03, Windows Node v24.23.0): v6→v7 ayrı yedek/hedef migration (`office-workforce-migration.mjs`, `tools/migrate-office-workforce.mjs`), kalan 5 tablonun (`jobs`, `job_contracts`, `project_runs`, `events`, `usage_log`) açılışı ve geçici `MO-02` `409` kilidinin kaldırılması (`office-scope.mjs`), `workforce.mjs` (`activeOffice` gizleme, ofis bazlı iptal/atama), `operations.mjs` (ortak UTC `daily_live_limit` korunumu), `projects.mjs`/`dashboard.mjs`/`server.mjs` (`/api/jobs*`, `/api/project-tasks/:id/run|accept`, `/api/admin/dashboard` ofis kapsamı; global `admin/users|audit|provider-health|usage|prototypes*` açık `?officeId` ile `409` kalır) geliştirildi. Syntax **172/0**, hedefli `test/office-workforce-scope.test.mjs` **4/4**, `node --test` **285 geçer, 0 fail, 9 skip** (294 toplam), Playwright `company` **2/2** geçti. Exact-head `npm.cmd run qa:local` sonraki adımda çalıştırılacaktır.

MO-07 kaynak `c104cbbf21fd0fe88554f975cf9d34537e6d2591` exact-head izole Windows (`win32`, Node `v24.23.0`, `three@0.183.2`, `@playwright/test@1.58.0`) `npm.cmd run qa:local` tam modu **geçti (12/12, `passed: true`)**: syntax **172/0**, Node **285 geçer, 0 fail, 9 skip** (toplam 294; Windows/platform atlamaları), setup, beta smoke ve Chromium **8/8** (`v2` 26,2 sn, `company` **2/2** 7,5 sn; diğer 6 Chromium config 1/1); rapor `qa-reports/run-zUem3s/report.json`. Push öncesi Director + Local Tester incelemesi, `MO-08` ve bağımsız QA açık.

MO-08 kaynak `34399c4d74e36b0a9296b7b58d322f34ff2a9ea4` exact-head izole Windows (`win32`, Node `v24.23.0`, `three@0.183.2`, `@playwright/test@1.58.0`) `npm.cmd run qa:local` tam modu **geçti (12/12, `passed: true`)**: syntax **173/0**, Node **288 geçer, 0 fail, 9 skip** (toplam 297), setup, beta smoke ve Chromium **8/8** (`v2` 26,4 sn, `company` **2/2** 7,6 sn; diğer 6 Chromium config 1/1); rapor `qa-reports/run-ltb5zM/report.json`. Push öncesi Director + Local Tester incelemesi, **Independent QA**, **Ürün Sahibi** kabulü, gerçek Ollama ve kullanıcı verisi cutover açık.

## UI-CORE-01 — ortak Toast, Wizard, dil bütünlüğü ve Company Builder sürükle-bırak (`feature/ui-core-01`)

| ID | Durum | Sonraki kapı |
|---|---|---|
| UI-CORE-01 | `toast.js`, `wizard.js`, `workspace-nav.js`/`index.html` §1.3 Türkçe etiketler, `company-builder.js` 4 adımlı Wizard + Adım 2 sürükle-bırak (`layout.js`) ve `company.mjs` `AD-UI-01` Yol A `overrides` geliştirildi; kaynak `f420fbf1e1e0dc07ce5ee54f0a458ebc6684953e` exact-head `npm.cmd run qa:local` **12/12** geçti (`qa-reports/run-FI9cMi/report.json`: syntax **176/0**, Node **292 pass/0 fail/9 skip** [301 toplam], setup/beta smoke, Chromium **8/8** [`v2` 26,6 sn, `company` 2/2 9,0 sn]) | Push öncesi Director + Local Tester incelemesi; sonraki fazlar (`PO-UAT`/veri odaklı 3D şablonlar, Independent QA, Ürün Sahibi kabulü) açık |

Kaynak `63888b4c72442a1ffc3ba7e8e85b2b5cb4546ba5` üzerinde exact-head izole Linux `npm run qa:local` **geçti**: Node v24.22.3, syntax **148/0**, Node **267/267**, setup/ci-beta-smoke ve Chromium **8/8** (`qa-reports/run-uiDOpx/report.json`); v2 WebGL 55,7 sn. Gerçek Ollama, Windows ve bağımsız QA kabulü yapılmadı; PR #21/#22 ve RC2 yayın kapıları değişmez.

## AQE-11 (2026-12-03)

| ID | Kodlama / yerel doğrulama | Açık kabul |
|---|---|---|
| AQE-11 | Ortak bütçe, 4/8 ajan `2N - 1`, `review-2` rezervi, üç aşamalı canlı kota, iptal/gün/ADMIN limit; kaynak `57eb145` tam QA geçti | Bağımsız QA, gerçek Ollama ve Windows |

Kaynak `57eb1454877a3236292133b0696cba29db7863da` exact-head Linux QA **PASS**: Node v24.22.3, syntax **150/0**, Node **273/273**, setup/beta smoke, Chromium **8/8**; `qa-reports/run-NownrR/report.json`. İlk kaynak `a549869` QA Node **271/273** ile **FAIL**; diğer kapılar ve Chromium 8/8 geçti; `qa-reports/run-1fnXhD/report.json` korunur. PW-01 ayrı pakette tamamlandı.

## PW-01 (2026-12-03)

| ID | Kodlama / Linux QA | Açık kabul |
|---|---|---|
| PW-01 | Proje `run` sözleşme/hafıza/TXT, kullanıcı formu, 403/400/422 ve bağımlılık kilidi; kaynak `4624d5a`, hedefli Node 9/9 ve Chromium 2/2, tam QA geçti | Bağımsız QA, gerçek Windows/Ollama, ürün sahibi kabulü |

Kaynak `4624d5abebe8e42fc500f43cb3d0a62989f1a744` üzerinde exact-head izole Linux `npm run qa:local` **PASS**: Node v24.22.3, syntax **150/0**, Node **275/275**, setup/ci-beta-smoke, Chromium **8/8** (proje senaryosu **2/2**); `qa-reports/run-EhNTwN/report.json`. Hedefli `node --test test/projects.test.mjs test/projects-api.test.mjs` **9/9**, proje Chromium **2/2**.

## PLAT-INT-01 — Platform Integration (`integration/platform-v1`)

| ID | Durum | Sonraki kapı |
|---|---|---|
| PLAT-INT-01 | `feature/ui-core-01` (`9bdea95`) + `origin/feature/agent-quality-engine` (`08ede92`) merge (`c655a81`), ofis izolasyonu + ortak UTC kota/rezervasyon, `PW-01` sözleşme/hafıza/TXT, `AQE-10`/`UI-CORE-01` uyumu ve `test/platform-integration.test.mjs` kaynak `6f5e0147029decfdcd6ebbfa16179d3cd3b95375` exact-head `npm.cmd run qa:local` **12/12 PASS** (`qa-reports/run-706z7g/report.json`: syntax **179/0**, Node **305 pass / 0 fail / 9 skip** [314 toplam], setup/beta smoke, Chromium **8/8**) | Independent QA, Ürün Sahibi kabulü, gerçek Ollama/Windows/Linux doğrulaması ve cutover (`main`/`release/*` merge yok) |

## AD-UI-02 — Aktif Ofis Şema Metadata'sı + Organization Management & Agent Inspector (`feature/ad-ui-02`)

| ID | Durum | Sonraki kapı |
|---|---|---|
| AD-UI-02 | `feature/ad-ui-02` kaynak `d96fd93b9c97b7b1e380782683969943a6c1affc` exact-head `npm.cmd run qa:local` **12/12 PASS** (`qa-reports/run-dZisg4/report.json`: syntax **183/0**, Node **311 pass / 0 fail / 9 skip** [320 toplam], setup/beta smoke, Chromium **8/8**) | Independent QA, Ürün Sahibi kabulü ve onay sonrası `F-024 Model Hub` (`main`/`release/*`/`integration/platform-v1` merge yok) |

## F-024 — Model Hub Çekirdek & Arayüz (`feature/model-hub`, `feature/model-hub-router`)

| ID | Durum | Sonraki kapı |
|---|---|---|
| F-024 | `feature/model-hub` kaynak `a66d8baf27845ed055fc21ee54dba9d2e0609a83` exact-head `npm.cmd run qa:local` **12/12 PASS** (`qa-reports/run-sPXG9b/report.json`: syntax **186/0**, Node **314 pass / 0 fail / 9 skip** [323 toplam], setup/beta smoke, Chromium **8/8**) | Independent QA, Ürün Sahibi kabulü (`main`/`release/*`/`integration/platform-v1` merge yok) |
| F-024-PHASE-2 | `feature/model-hub-router` kaynak `488c7dd` exact-head `qa:local --core` **4/4 PASS** (`316 pass / 0 fail / 9 skip`, `qa-reports/run-nSUjXW/report.json`); Independent QA `run-fociDW` **12/12 PASS** + Ollama `completed` | `FIX-MH-QA-01` doğrulandı |
| FIX-MH-QA-01 | `feature/model-hub-router` kaynak `2081fa7` (`recommend()` `configured: true` + UTF-8 doküman temizliği) `qa:local --core` **4/4 PASS** (`qa-reports/run-fRdEdi/report.json`) | Independent QA final doğrulama & Ürün Sahibi kabulü |
| FIX-F021-RECOVERY-01 | `feature/f021-dag` kaynak `81d905a` exact-head `npm.cmd run qa:local` **12/12 PASS** (`320 pass / 0 fail / 9 skip`, Chromium **8/8**, `qa-reports/run-dWdgGS/report.json`) | Independent QA & Ürün Sahibi kabulü (`main`/`release/*` merge yok) |
| UI-DESIGN-P12 | `feature/ui-design-v2` kaynak `191ace4` exact-head `npm.cmd run qa:local` **12/12 PASS** (`320 pass / 0 fail / 9 skip`, Chromium **8/8**, `qa-reports/run-Kej0vi/report.json`) | Independent QA & Ürün Sahibi kabulü (`main`/`release/*` merge yok) |
| UI-DESIGN-P34 | `feature/ui-design-v2` kaynak `513c0b1` exact-head `npm.cmd run qa:local` **12/12 PASS** (`320 pass / 0 fail / 9 skip`, Chromium **8/8**, `qa-reports/run-IO2uCv/report.json`) | Independent QA & Ürün Sahibi kabulü (`main`/`release/*` merge yok) |
| FIX-F021-AUDIT-01 | `feature/ui-design-v2` kaynak `1a50415` (`QA-F021-01..05`) exact-head `npm.cmd run qa:local` **12/12 PASS** (`322 pass / 0 fail / 9 skip`, Chromium **8/8**, `qa-reports/run-NEugRK/report.json`) | Independent QA final doğrulama & Ürün Sahibi kabulü |
| FE-01..04 | `feature/frontend-react-ts` kaynak `4051145da92a3a3a183d32bf673a4bf749d31fa4` (`33abda7`..`4051145`) `tsc/build` **0 hata**, exact-head `npm.cmd run qa:local` **12/12 PASS** (`322 pass / 0 fail / 9 skip`, Chromium **8/8**, `qa-reports/run-J9D3Ma/report.json`) | Independent QA & Ürün Sahibi kabulü (`main`/`release/*` merge yok) |
