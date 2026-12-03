# RC2 QA raporu — Phase 3 devamı

Kaynak dal `audit/security-phase-3`, PR #22. Kanıtlar Linux Node 24.22.3 üzerinde sentetik ve demo verilerle üretildi. Kodlama, test ve sürüm kabulü ayrı durumlardır.

| Kapı | Durum | Kanıt |
|---|---|---|
| QA-022-01 | Hedefli geçti; bağımsız QA bekliyor | Resmi npm `three@0.183.2` tarball SHA-512 değeri lock ile eşleşti. Dört dağıtım dosyasının SHA-256 değeri çıkarıldı. Kurulu modül ve portable manifest yeniden yazılsa bile değiştirilmiş modül reddedildi. |
| I-013 | Hedefli geçti; bağımsız QA bekliyor | Bilinmeyen ad denemeleri gerçek hesabı kilitlemiyor; hesap adının farklı harf biçimleri limiti aşmıyor; pencere süresi doluyor. |
| I-012 | Sentetik Linux tatbikatı geçti | Gerçek SQLite backup/verify/restore; kaynak hash'i ve kayıtları değişmedi, mevcut hedef sentinel'i korundu, restore yeni dizine yapıldı, oturumlar silindi, çalışan iş kesildi. |
| I-004 | Linux uygulanabilir kontroller ve birleştirme geçti | Kaynak `31d809e` Git snapshot'ından resmi Windows x64 Node ikilisi ve eşleşen LICENSE ile 69 dosyalı paket birleştirildi, manifest doğrulandı; .env/data/qa-reports dışlandı. PE x64 mimari ve Three.js hash doğrulaması geçti. Gerçek Windows başlatma ve ACL çalıştırılmadı. |
| I-014 | İnceleme tamamlandı; karar açık | `npm audit --omit=dev`: 0 bildirilen açık; Three.js MIT bildirimi ve Node imzalı checksum incelendi. Kök uygulama lisansı yok. |
| Tam yerel QA | Geçti; bağımsız QA/kabul bekliyor | Kaynak `31d809e7579961a518a9e94a389baacf9f319109` üzerinde izole `npm run qa:local`: syntax 142/0, Node 238/238, setup, beta smoke, 8/8 Chromium. `qa-reports/run-sXcDyE/report.json`. |

Önceki Phase 3 kaynak commit'i `dcb2277` tam yerel QA'da 235/235 Node ve 8/8 Chromium geçti; yeni kaynak için yukarıdaki ayrı koşu esas alınır. Windows, gerçek kullanıcı verisi ve canlı sağlayıcı testleri yapılmadı. QA raporu bağımsız QA kararının yerine geçmez.

## AQE dalı — ayrı kabul

Temel RC2 commit `30c6219`; AQE kaynak commit `9c56e85639b4dd520fb7bf48b5d3b0ace9902d5b`, inceleme PR #23. Sentetik NEXORA/Verde fixture ve ilgili altı dosyada hedefli 31/31 Node testi geçti. İlk tam izole QA `b97b75a` üzerinde 247/247 Node ve 7/8 Chromium oldu; company başlangıcında 5 sn avatar bekleme hatası kaydedildi (`qa-reports/run-a83T31/report.json`). Company senaryosu tek başına geçti, diğer WebGL testleriyle uyumlu 15 sn canvas bekleme adımı eklendi. Düzeltme kaynak commit'inde tam `npm run qa:local` geçti: syntax 146/0, Node 247/247, setup/beta smoke ve 8/8 Chromium (`qa-reports/run-pBki5F/report.json`). Inspector şirket tarayıcı testinde görüldü. Bu testler gerçek Ollama inference veya bağımsız QA değildir; ürün sahibinin aktardığı 12 UAT sonucu AGENT_QUALITY_ENGINE.md'de ayrı tutulur. RC2 Windows, lisans ve yayın kapıları değişmedi.

QA-023-01/02 düzeltme çalışması: FK hedefinde eksik, sırası bozuk veya benzersiz olmayan anahtar ve desteklenmeyen SQL negatif fixture'ları; değişen SQL ile eski JS'nin tamamlanamaması, bütçeli bağımlı yenileme ve Inspector `stale`/`current` regresyonları. `node --test test/agent-quality.test.mjs test/autonomous.test.mjs test/job-history.test.mjs`: **26/26 geçti**. Bağımsız QA ayrı kapıdır.

Kaynak `50de0dd` exact-head tam izole QA **geçti**: syntax 146/0, Node 251/251, setup/beta smoke, Chromium 8/8. Kanıt `qa-reports/run-Anf3IY/report.json`; Linux/Node v24.22.3, sentetik ve demo veriler. Bağımsız QA, gerçek Ollama ve ürün sahibi teknik kabulü bekliyor.

AQE-08/09 ve LOCAL-QA-001 hedefli Linux fixture: ilgili sekiz test dosyasında **58/58** geçti. Markdown JSON fence, sözleşme kapıları, normalizasyon kayıtları, Ollama JSON modu/profil ve kanonik snapshot sınırı test edildi. Antigravity'nin 8 gerçek Ollama senaryosunda 6 PASS/2 PARTIAL ve %100 zorunlu uzman kapsaması kullanıcı aktarımıdır; bu düzeltmenin gerçek model veya Windows kabulü değildir. Yeni exact-head tam QA sonucu aşağıdadır.

Kaynak `7b05b6cecb2048ce674dfb185429e21b9a3b76fd` temiz exact-head Linux QA **geçti**: syntax 147/0, Node 259/259, setup/beta smoke ve Chromium 8/8; `qa-reports/run-pP93Gy/report.json`. Gerçek Windows 8.3, Ollama yeniden kabulü ve bağımsız QA çalıştırılmadı.

F-019.1–5 çalışma ağacı hedefli Linux Node: yeni bütünleşik test **4/4**, ilgili sekiz test dosyası **24/24** geçti. İlk negatif regresyonda geçersiz proje sözleşmesi beklenen 422 yerine 202 döndü (**0/1**); aktarım düzeltildi. Sonraki sıkı kurtarma karşılaştırması SQLite satırlarının null prototipi ile HTTP JSON nesnesi prototipini farklı buldu (**3/4**); testte satır düz nesneye çevrildi, veri farkı yoktu. Son koşu 24/24. Kaynak `3f882de95267d27a8efc5eab2d1cb052d3d77b02` exact-head izole tam QA **geçti**: syntax **148/0**, Node **263/263**, setup, beta smoke ve Chromium **8/8**; `qa-reports/run-w5Ppd2/report.json`, Linux Node v24.22.3. Sentetik sağlayıcı kullanıldı; gerçek model, Windows, bağımsız kabul ve tenant izolasyonu doğrulanmadı.

QA-023-03 P2: Önceki 5 ms bekleyip hata atan fixture gerçek süre aşımını ölçmüyordu. Yeni sentetik sağlayıcı kısa test çağrı süresi sınırını aşarak geç yanıt ve token bildirimi yapar. Negatif regresyon önce **0/1** (iş 1 sn içinde bitmedi) idi. Workforce çağrısına varsayılan **90000 ms** sınır eklendi; geç timeout yanıtı/usage işlenmiyor. İlk yeşil koşudaki SQLite null-prototip test karşılaştırması düzeltildi (**8/9**); üç ilgili dosya **9/9** geçti. `a386386` exact-head tam QA'da Node kapısı **başarısız**: mevcut iptal testinin token toplamı 24 yerine 12 oldu; syntax, setup/beta smoke ve Chromium 8/8 geçti (`qa-reports/run-HGUmyA/report.json`). İptal edilen çağrının mevcut token kaydı davranışı korunarak düzeltildi; ilgili dört dosya **13/13** geçti. Timeout sonrası durum `failed`, usage `failed`, tek çağrı ve değişmeyen olay listesi SQLite'da doğrulandı. Düzeltme kaynak `a217111a88af4cfce2eb6df60f31fb57767c8be1` exact-head tam izole QA **geçti**: syntax, Node **264/264**, setup, beta smoke ve Chromium **8/8** (`qa-reports/run-WN28sI/report.json`, Linux Node v24.22.3). Bağımsız kabul, gerçek model ve Windows açık.

AQE-10: kaynak `63888b4c72442a1ffc3ba7e8e85b2b5cb4546ba5` için hedefli **25/25** ve exact-head tam yerel QA **geçti**; `qa-reports/run-uiDOpx/report.json`. İlk hedefli kırmızı koşu 23/24 idi (yeni SQL tipi henüz whitelist'te yoktu); tam QA'da başarısız koşu olmadı. SQL statik doğrulandı, çalıştırılmadı. Model çıktısı runtime validator ve geçersiz Task Contract HTTP 422 ayrı test edildi. Bağımsız QA/gerçek Ollama/Windows açık.

## AQE-11 — bütçe ve kota (2026-12-03)

Merkezi manuel/otonom bütçe, `review-2` rezervi, stale bağımlılar için toplu ön kontrol ve üç aşamalı canlı kota eklendi. Kuyruk aşımı iş kaydı/model çağrısı olmadan 429 döner; iptal, UTC günü, ADMIN limit ve yürütme başlangıcı denetlendi. İlk hedefli **34/38**, sonrası **40/40**; ilk tam QA eski test beklentileri nedeniyle Node **271/273**, sonrası düzeltme hedefli **13/13**.

Kaynak `57eb1454877a3236292133b0696cba29db7863da` exact-head Linux QA **PASS**: Node v24.22.3, syntax **150/0**, Node **273/273**, setup/beta smoke, Chromium **8/8**; `qa-reports/run-NownrR/report.json`. İlk kaynak `a549869` QA Node **271/273** ile **FAIL**; diğer kapılar ve Chromium 8/8 geçti; `qa-reports/run-1fnXhD/report.json` korunur. Gerçek model, Windows ve bağımsız QA açık.

## PW-01 — Project Workspace bütünleşmesi (2026-12-03)

`projects.prepare` hafıza ve TXT tercihini mevcut merkezi doğrulamaya geçiriyor; istemci proje ekibi hafızalarını, otonom sözleşme formunu ve yalnız açık TXT politikasını gösteriyor. Sunucu 403/400/422 sınırları, `needs_review` bağımlılık kilidi ve tamamlanan işin artifact indirmesi sentetik HTTP testinde geçti. İlk kırmızı birim test 5/6; ilk tarayıcı denemeleri görünüm yükleme/seçici zamanlaması nedeniyle başarısız ve `qa-reports/pw01-browser-*-fail.log` kayıtlarında korunur. Son hedefli Node 9/9, Chromium 2/2. Kaynak `4624d5abebe8e42fc500f43cb3d0a62989f1a744` üzerinde exact-head izole Linux `npm run qa:local` **PASS**: Node v24.22.3, syntax **150/0**, Node **275/275**, setup/ci-beta-smoke, Chromium **8/8** (proje senaryosu **2/2**); `qa-reports/run-EhNTwN/report.json`. Hedefli `node --test test/projects.test.mjs test/projects-api.test.mjs` **9/9**, proje Chromium **2/2**. Bağımsız QA ve gerçek Windows/Ollama kabulü açık.
