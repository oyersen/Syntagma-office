# Agent Quality Engine (AQE) — Agent Intelligence & Quality Assurance

Ürün sahibi AQE fazını onayladı. Teknik kabul bekliyor. Temel commit: `30c6219f668f49339dea88ef17bb1af9554c2fca` (`audit/security-phase-3` / PR #22). AQE dalı `feature/agent-quality-engine`; RC2 PR #21/#22 değiştirilmiyor.
İnceleme PR #23, `release/v1-beta-local-only` hedefli ve henüz birleşmemiş RC2 commit'lerini de içeriyor; AQE farkı `b97b75a` commit'inden başlıyor.

## Sahipten aktarılan gerçek yerel UAT

Antigravity Local, NEXORA Digital / Verde Coffee senaryosunda 12 demo UAT için 8 PASS, 4 PARTIAL bildirdi. Yedi ajan yerel Ollama inference yaptı (Qwen 2.5 7B, Qwen 2.5 Coder 7B, Qwen 2.5 3B). Delegasyon, bağlam aktarımı, SQLite ile doğrulanmış SQL, syntax kontrolünden geçmiş Express.js, denetçinin bilinçli FK hatasını bulması, revizyon ve ikinci başarısız denetimde needs_review gözlemlendi. Tam raporlar bu çalışma alanında görülmedi; bu rakamlar sahibin bildirimidir, bu dalın bağımsız QA kanıtı değildir. Cloud'da gerçek model çağrısı yapılmadı.

Sonraki Antigravity gerçek Ollama kabulü için ürün sahibi 8 senaryoda 6 PASS, 2 PARTIAL; zorunlu uzman kapsamasında %80 → %100 bildirdi. Task Contract, review override ve stale/current yenileme doğrulandı. Ayrıntılı koşu raporu bu çalışma alanında bulunmadığından bu sonuçlar kullanıcı aktarımıdır; AQE-08/09 sonrası yeniden kabul Antigravity tarafından yapılacak.

## Uygulama

- **AQE-01:** İsteğe bağlı `contract` alanı amaç, gereksinimler, kabul kriterleri, zorunlu uzman ID'leri ve teslimat biçimlerini tanımlar. Girdi doğrulanıp derin dondurulur, `job_contracts` SQLite tablosuna iş ile atomik yazılır. Önceki otonom görevler başlıktan varsayılan sözleşme alır; manuel akış aynı kalır. CEO/denetçi tam sözleşmeyi, uzman yalnız ilgili kriter ve kendisine ait teslimat türlerini alır.
- **AQE-02:** Plan JSON'u seçili uzmanlar, mükerrer ID, görev metni, zorunlu uzman ve teslimat kapsaması açısından doğrulanır. Yalnız kullanıcı sözleşmesindeki zorunlu uzmanlar zorunludur; diğer seçili çalışanlar atlanabilir.
- **AQE-03/04 / QA-023-01:** Açık sözleşme için uzman `{"deliverables":[{"id":"...","content":"..."}]}` zarfı döndürür. Text/Markdown, JSON, SQL ve JavaScript biçimleri, boyut ve zorunlu kapsam denetlenir. JSON için yapı/gerekli alanlar; SQL için sınırlı `CREATE TABLE` gramerinde tablo, sütun ve FK hedefinin tam sıralı PRIMARY KEY/UNIQUE anahtarı (bileşik dahil); JavaScript için `node --check` syntax kontrolü kullanılır. Üretilen JavaScript/SQL çalıştırılmaz. Tek kısa meta-vaat reddedilir. Desteklenmeyen SQL grameri reddedilir; genel SQL semantiği, metin semantiği veya JavaScript güvenliği kanıtlanmaz.
- **AQE-05 / QA-023-02:** Validator sonucu çıktı sürümüyle olay kaydına girer. Model denetçisi approve dese bile zorunlu gate başarısızsa bir sınırlı revizyon istenir. Her gerçek uzman çıktısı önceki bağlam sürümlerini kaydeder. Üst çıktı değişince bağımlı sürüm `stale` olur; çağrı bütçesi elverdiğince güncel bağlamla yeniden üretilir ve doğrulanır. Eski sürüm veya ikinci denetim bütçe içinde çözülemezse `needs_review`; eski SQL'e bağlı JS ile `completed` yasaktır. Manuel `N + 2`, otonom `2N - 1` çağrı tavanı, canlı günlük limit ve iptal kontrolü korunur. Demo simülasyonunun hazır çıktıları bağlama bağımlı sayılmaz. Bu izleme çıktıların gerçek semantik doğruluğunu kanıtlamaz.
- **AQE-06:** Görev geçmişindeki Workflow Inspector, kayıtlı sözleşme, plan, atamalar, bağlam olayları, `current`/`stale` çıktı sürümleri ve bağımlılık sürümleri, validator, denetçi, revizyon ve kullanım kaydındaki token/süre bilgilerini gösterir. Ham sağlayıcı kimlik bilgileri bu endpoint'e eklenmez; DOM metin olarak doldurulur.
- **AQE-07:** NEXORA/Verde senaryosundan türetilen sentetik fixture'lar plan kapsamını, SQL FK hatasını, JSON/JS hatalarını, model onayını aşan kalite kapısını, kriterlerin revizyonda korunmasını ve needs_review durumunu tekrarlar. Gerçek Ollama kabulü Antigravity Local tarafından ayrıca yapılacak.
- **AQE-08:** CEO planı, reviewer kararı ve açık sözleşmeli uzman zarfı yalnız ham JSON veya yanıtın tamamını oluşturan tek `json` Markdown kod bloğu olarak ayrıştırılır. Birden fazla blok, ek metin/talimat ve bozuk JSON reddedilir; sonraki şema ve kalite kapıları aynen çalışır. Ham `agent.output` geçmişine ek olarak normalizasyon olayı yalnız çağrı türünü, kabulü, biçimi ve ham/normalize SHA-256 özetlerini kaydeder; ikinci bir çıktı kopyası oluşturmaz. Inspector bu doğrulama geçmişini gösterir.
- **AQE-09:** Ollama `/api/chat` için desteklenen `format:"json"` yalnız yapılandırılmış AQE çağrılarına uygulanır; profil adaptörü bayrağı iletir. JSON Schema modu seçilmedi: dinamik Task Contract ve yerel model uyumluluğu Antigravity'de doğrulanmalıdır. OpenRouter yapılandırılmış çıktı desteği model/yönlendirme bağımlıdır; diğer native/CLI adaptörleri için bu fazda güvenilir ortak biçim parametresi yoktur. Bu adaptörler ham JSON/tek fence normalizasyonunu kullanır. Çağrı bütçesi değişmez; geçersiz CEO/reviewer yanıtı güvenli durur, uzman doğrulama hatası en fazla mevcut tek revizyona girer. Otomatik retry/fallback yoktur.
- **LOCAL-QA-001:** Snapshot, depo ve Git kökünü `realpathSync.native` ile kanonikleştirir; hedefin var olan atalarını da kanonikleştirerek depo sınırını symlink/Windows yol takma adından önce denetler. Linux alias/junction karşılığı regresyonu vardır; gerçek Windows 8.3 ve üç kabul koşusu Antigravity'de bekler.

## API örneği

Otonom `/api/jobs` POST gövdesine isteğe bağlı `contract` eklenir. `requiredExperts` ve `agentId` mevcut seçili üretim ajanlarının ID'leridir. Örnek:

```json
{"title":"Verde şeması","agents":["atlas","nova","iris"],"mode":"autonomous","contract":{"purpose":"Müşteri ve sipariş şeması","requirements":["Siparişler müşteriye bağlı"],"acceptanceCriteria":["FK geçerli"],"requiredExperts":["nova"],"deliverables":[{"id":"schema","agentId":"nova","format":"sql","requiredTables":["customers","orders"]}]}}
```

Bu biçim yapı ve sınır sözleşmesidir. Gerçek sağlayıcı onayı (`confirmLive`) ve mevcut RBAC aynen geçerlidir. Sözleşmedeki kişi, ad ve içerikler kullanıcı verisidir; paylaşmadan önce gözden geçirilmelidir.

## Kabul ayrımı

Kod ve fixture testleri teknik ön kanıttır. Başarılı tam yerel QA ayrıca TEST_MATRIX.md'ye kaydedilir. Bağımsız QA, gerçek Antigravity Local Ollama UAT, gizlilik, Windows/RC2 yayın kapıları ve ürün sahibinin kabulü yapılmadan faz teknik olarak kabul edilmiş veya yayınlanabilir sayılmaz.

Yerel kanıt: kaynak `9c56e85639b4dd520fb7bf48b5d3b0ace9902d5b` üzerinde syntax 146/0, Node 247/247, beta smoke ve 8/8 Chromium geçti; `qa-reports/run-pBki5F/report.json`. İlk `b97b75a` koşusu 7/8 Chromium ile başarısızdı ve ayrıca korunur. Browser şirket senaryosu Workflow Inspector görünümünü doğruladı. Bu sonuçlar gerçek model kabulü değildir.

QA-023-01/02 kaynak `50de0ddecd97335a3fca9383e471616a2d6db4f3` üzerinde hedefli 26/26 ve temiz exact-head tam yerel QA (syntax 146/0, Node 251/251, Chromium 8/8) geçti; `qa-reports/run-Anf3IY/report.json`. Bağımsız QA ve gerçek Ollama kabulü bekliyor.

AQE-08/09 ve LOCAL-QA-001 kaynak `7b05b6cecb2048ce674dfb185429e21b9a3b76fd` üzerinde hedefli 58/58 ve temiz Linux exact-head tam QA geçti: syntax 147/0, Node 259/259, setup/beta smoke, Chromium 8/8; `qa-reports/run-pP93Gy/report.json`. Gerçek Ollama/Windows 8.3 kabulü yapılmadı.

## AQE-10 — teslimat zarfı kapsamı ve güvenli SQL tipleri (2026-12-03)

`workerPrompt`, her uzmanın `own.map(d => d.id)` listesindeki **tüm** zorunlu ID'leri birer kez içeren JSON zarfı örneği üretir. `validateDeliverables` eksik, mükerrer ve beklenmeyen ID'leri eskisi gibi reddeder; geçersiz model çıktısı `validator.result` (`ok:false`) ve sınırlı revizyon çözmezse `needs_review` olur. İş gönderiminde geçersiz Task Contract'ın HTTP 422 reddi ayrı kapıdır. `sqlCheck` statik whitelist'i `DATETIME`, `TIMESTAMP`, `DATE`, `BOOLEAN`, `VARCHAR` ve yalnız 1–65535 arası ondalık `VARCHAR(N)` için genişledi. Tırnak/yorum, CREATE TABLE dışı DDL, bozuk uzunluk/parantez, eksik tablo ve tam sıralı PRIMARY KEY/UNIQUE olmayan FK reddi değişmedi. SQL çalıştırılmadı; bu tiplerin SQLite davranışı veya SQL semantiği onaylanmış sayılmaz.

Kaynak `63888b4c72442a1ffc3ba7e8e85b2b5cb4546ba5` üzerinde exact-head izole Linux `npm run qa:local` **geçti**: Node v24.22.3, syntax **148/0**, Node **267/267**, setup/ci-beta-smoke ve Chromium **8/8** (`qa-reports/run-uiDOpx/report.json`); v2 WebGL 55,7 sn. Gerçek Ollama, Windows ve bağımsız QA kabulü yapılmadı; PR #21/#22 ve RC2 yayın kapıları değişmez.

## AQE-11 — merkezi bütçe ve kota (2026-12-03)

`workforce-budget.mjs` manuel `N + 2`, otonom `2N - 1` (4 ajan 7, 8 ajan 15) tavanını uygular. Tek revizyon ve retry yasağı sürer. Stale bağımlıların tümü ve zorunlu `review-2` için bir çağrı birlikte sığmazsa yeniden üretim başlamaz, iş `needs_review` olur. Canlı UTC kota `submit` minimum kuyruk rezervasyonu, `pump` yeniden kontrolü ve `operations.begin` gerçek çağrı kapılarından geçer. İptal rezervasyonu bırakır; UTC gün değişimi ve ADMIN limit değişikliği sonraki kontrolde yansır. Minimum rezervasyon revizyonlara kota garantisi vermez.

Kaynak `57eb1454877a3236292133b0696cba29db7863da` exact-head Linux QA **PASS**: Node v24.22.3, syntax **150/0**, Node **273/273**, setup/beta smoke, Chromium **8/8**; `qa-reports/run-NownrR/report.json`. İlk kaynak `a549869` QA Node **271/273** ile **FAIL**; diğer kapılar ve Chromium 8/8 geçti; `qa-reports/run-1fnXhD/report.json` korunur. Gerçek model ve bağımsız kabul açık.
