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
