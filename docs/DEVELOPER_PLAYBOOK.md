# SYNTAGMA — Developer Playbook

**Intelligence in Formation** | Geliştirme sürekliliği ve devir teslim rehberi

- Hazırlanma: 2026-12-02
- Durum: Ürün sahibi tarafından 2026-12-02 tarihinde depoya entegrasyonu onaylanan geliştirme ve devir rehberi (ADR-014). Yeni özellik, kapsam, lisans veya yayın onayı değildir.
- Kaynak: `oyersen/Syntagma-office`, PR #23 HEAD `7ff5fa2773e748e8c557639d0682024f1039cfd3` üzerindeki resmi belgeler ve kullanıcı tarafından belirlenen çalışma kuralları.
- Depo konumu: `docs/DEVELOPER_PLAYBOOK.md`. Canlı durum için her zaman GitHub üzerindeki gerçek HEAD ve resmi kayıtları yeniden kontrol et.

## 1. Ürün kimliği — değişmez yön

SYNTAGMA, kullanıcının kendi yapay zekâ organizasyonunu kurup yönetebildiği, yaşayan 3D dijital ofiste gerçek işler üretebildiği, modelden bağımsız AI Workforce OS'tur. Bir sohbet arayüzü, tek modele bağlı ajan ürünü veya yalnızca dekoratif 3D simülasyon olarak tasarlanmamalıdır. Dijital ofis, gerçek görev durumlarını ve iş ilişkilerini anlamlı biçimde temsil eder. Model, rol, şirket ve çalışma alanı birbirinden ayrılabilmelidir.

Vizyon kapsamı: Company Builder, Office Builder, Agent Studio, Workflow Studio, Command Center; yeniden kullanılabilir ajan prototipleri ve oda bağlamına özgü instance'lar; yönetici ajan isteğe bağlı, teknik orkestrasyon zorunlu; ardışık/paralel/hibrit iş akışları; kapsam kontrollü hafıza; dosya ve GitHub/MCP/API/CLI/worker entegrasyonları; insan onayı, teslimat ve denetim izi. Local-first ve sağlayıcı bağımsızlık korunur. Bunlar hedef yeteneklerdir, mevcut uygulamanın tamamlanmış kapsamı değildir.

**Beta sınırı:** Özel loopback, ortak yerel workspace, demo varsayılan. Tenant izolasyonu, internet dağıtımı, tam çoklu ofis ve paralel/hibrit DAG mevcut beta kabulü değildir. Tarihsel MVP hedefleri veya eski CI planları güncel kuralların yerine geçmez.

## 2. Yetki, kapsam ve maliyet

| Rol | Yetki ve görev |
|---|---|
| Ürün sahibi | Vizyon, kapsam, maliyet, lisans, nihai kabul ve yayın kararları. |
| Proje yönetimi / mimari (ChatGPT) | Yol haritasını, bağımlılıkları, karar ve kabul kapılarını koordine eder. Bu çalışma düzeninde salt okunur; yayınlanmamış Codex oturumunu okuyamaz veya doğrudan görev gönderemez. |
| Lead Developer (Codex Cloud veya sahibin yetkilendirdiği halef) | Onaylı görevde kod, test ve dokümantasyon; küçük commit ve mevcut inceleme dalı. |
| Bağımsız QA | Salt okunur kaynak/kanıt denetimi, izole fixture, bulgu ID ve öncelik; geliştirme, ref değişikliği veya ürün sahibi adına nihai onay yok. |
| Antigravity Local / yerel kabul sorumlusu | Gerçek Windows, Ollama, GPU/UX, portable ve recovery kabulü; uygulama kaynak kodunu değiştirmez, commit/push yapmaz. |

ADR-010: sıfır **ek** ücret. Yeni abonelik, ücretli model/API, hosted CI, ücretli runner, ödeme/kota artışı, otomatik ücretli fallback yok. GitHub Actions kapalı (sahip bildirimi); eski kuyruk ve fatura bağımsız doğrulanmış değildir. Mevcut abonelik sınırlarına uy. Ücretsiz etiketi tek başına maliyet garantisi değildir. Normal donanım/elektrik/internet maliyeti ayrıdır. Demo varsayılan ve canlı adaptörler kapalı. Sahip tarafından özel olarak izin verilen izole yerel Ollama UAT, yalnız yerel kabul sorumlusuna aittir; Cloud geliştirmede gerçek inference yok. Native CLI/harici entegrasyon kabulü açık izin ister. Sırları, gerçek kullanıcı verisini ve abonelik tokenlarını toplama ya da depoya kaydetme.

Merge, release, public deployment, lisans seçimi, kapsam değişikliği ve ücret doğuran işlemler açık ürün sahibi onayı ve ilgili kabul kapıları olmadan yapılmaz. Kullanıcıya ait özel fikir arşivleri resmi proje bağlamına dahil edilmez; ajanlar bunları okuyup gereksinime veya backlog'a dönüştürmez. Bu playbook'a da arşivdeki fikirlerin içeriği alınmaz.

## 3. Tek gerçek kaynak ve belge haritası

GitHub resmi proje hafızasıdır; sohbet yalnız yardımcı bağlamdır. Bir çatışma varsa onaylı vizyon, güncel ADR ve ürün sahibi kararları bağlayıcıdır; güncel gerçek Git ağacı uygulamanın kanıtıdır. Kodun mevcut olması gereksinimin kabul edildiği anlamına gelmez. Çelişkileri sessizce gidermeye çalışma; açık kayıt ve karar gereksinimi oluştur. Sonraki ADR, kapsadığı konuda önceki tarihsel kararı geçersiz kılabilir.

| Dosya | Ne için kullanılır |
|---|---|
| `AGENTS.md` | Her yeni geliştirme oturumunun zorunlu giriş noktası. |
| `docs/VISION.md` | Ürün kimliği ve nihai hedefler. |
| `docs/DECISIONS.md` | ADR-010 maliyet, ADR-011 dokümantasyon, ADR-012 roller, ADR-013 AQE dahil onaylı kararlar. |
| `docs/ROADMAP.md` | Fazlar, bağımlılıklar ve yürütme sırası. |
| `docs/TASK_QUEUE.md` | Aktif görevler, kimlikler, açık kapılar. |
| `docs/PROJECT_STATE.md`, `docs/HANDOVER.md` | Güncel durum ve bir sonraki oturumun somut başlangıcı. |
| `docs/FEATURE_MATRIX.md` | F-001–023 envanteri, kod/test/kabul ayrımı; tarihsel F01–F10 korunur. |
| `docs/ARCHITECTURE.md`, `docs/REQUIREMENTS.md` | Tarihsel v0.1 korunur; I-009 güncel v2 kaynak haritası ve F-001–023 eşlemesi içerir. Gerçek HEAD ve modül kaynaklarıyla birlikte okunur. |
| `docs/DEVELOPMENT_RULES.md`, `docs/ZERO_COST_DEVELOPMENT.md` | İş yapma standardı ve maliyet/sürüm sınırları. |
| `docs/TEST_MATRIX.md`, `docs/QA_REPORT.md` | Kaynak SHA, ortam, test ve doğrulanmamış kapılar. |
| `docs/KNOWN_ISSUES.md` | Açık bulgular ve teknik borç. |
| `docs/DEVELOPMENT_LOG.md`, `docs/MANAGEMENT_REPORT.md` | Kronolojik değişiklikler ve yönetim takibi. |
| `docs/AGENT_QUALITY_ENGINE.md` | AQE sözleşmeleri, kalite kapıları, revizyon ve kanıt sınırları. |

Tekrarlı durum tablolarını elle çoğaltmak yerine ilgili resmi kaydı güncelle. Eski dokümanları silme; tarihsel olarak işaretle. Güncel mimari ve gereksinim bölümlerinde kaynak ve doğrulama tarihini göster.

## 4. Teknik ve tasarımsal süreklilik

Mevcut v2, Node.js HTTP/ESM, SQLite ve Three.js tabanlı tarayıcı arayüzü kullanır. Tarihsel v1 JSON/2.5D sürümü ile v2'yi karıştırma. Güncel uygulama kaynaklarını ve modül belgelerini esas al. Node beta kabul aralığı: maintained 22.x (22.16+) veya 24.x. Ücretsiz, sürümü sabitlenmiş bağımlılıklar; yeni bağımlılık, framework göçü veya büyük refactoring gerekçesiz yapılmaz. React/Ant Design tarihsel hedefi mevcut kod gerçeği olarak sunulmaz.

Önemli modüller: `src/v2/workforce.mjs` (kuyruk, çağrı sınırı, iptal ve kayıt), `task-contract.mjs` (sözleşme), `autonomous.mjs` (planlama, revizyon), `quality-gates.mjs` (statik doğrulama), `projects.mjs` (proje akışı), `public/v2/job-history.js` (Inspector). `job_contracts`, `events`, `usage_log` kalıcılığı; geriye uyumlu veritabanı değişiklikleri ve mevcut veri koruması. İlgili modül belgelerinden gerçek dosya, fonksiyon ve API sözleşmelerini doğrula.

AQE ilkeleri: orijinal sözleşme ve kriterler korunur; yalnız zorunlu uzmanlar kapsanır; ham JSON veya tek tam JSON fence normalize edilir ama şema gevşetilmez; model denetçisi başarısız zorunlu gate'i aşamaz. SQL statik/izinli gramer ve FK kontrolü, JS yalnız syntax. Güvenilmeyen çıktıyı çalıştırma. Bağımlı teslimatlar üst sürüm değişince stale; gerekli yeniden üretim ve ikinci denetim tamamlanmazsa `needs_review`. Çağrı bütçesi ve tek revizyon sınırı, iptal ve timeout korunur. Geç yanıt görevi canlandıramaz. Sağlayıcı fiziksel olarak abort'u yok sayabilir; bunu tam süreç sonlandırma garantisi diye sunma.

**Önerilen tasarım ve kod disiplini (sahip onayıyla bağlayıcı hale gelir):** mevcut görsel dil, navigasyon ve kullanıcı deneyimini koru; yeni bileşenler aynı tasarım sistemini ve erişilebilirliği takip etsin. 3D sahnede ajan davranışları gerçek olaylarla eşleşsin; demo ve canlı görünür biçimde ayrışsın. Mobil taşma, kaynak temizliği, WebGL/GPU yükü ve okunabilirliği gözet. Modüler ESM, küçük sorumluluk alanları, sade çözümler, açık hata davranışı, mevcut API ve veri uyumluluğu. Kod tarzı için komşu modülleri örnek al. Yeni global tasarım veya teknoloji tercihini kendiliğinden dayatma.

## 5. Devir kontrol noktası (2026-12-02)

Bu tablo tarihli bir fotoğraftır, güncel HEAD garantisi değildir. Başlamadan yeniden doğrula.

- Ana kabul referansı: `release/v1-beta-local-only`; PR #23 base `95a91738fb1a9f6b922862ff560f0ad77d8c26b1`.
- Aktif inceleme dalı: `feature/agent-quality-engine`, [PR #23](https://github.com/oyersen/Syntagma-office/pull/23), HEAD `7ff5fa2773e748e8c557639d0682024f1039cfd3`, açık.
- PR #21 ve #22 korunacak; #23 bunların üzerine kurulmuştur. #2–20 tarihsel ve kapsam dışı.
- QA-023-03: timeout ve geç yanıt karantinası geliştirici kaydında tamamlandı. Kaynak `a217111`; hedefli 13/13; Linux exact-head tam QA Node 264/264, Chromium 8/8. İlk `a386386` koşusundaki iptal/token regresyonu ayrı kanıt olarak korunuyor. Kanıt `qa-reports/run-WN28sI/report.json`; dosya bu devirde doğrudan çalıştırılmadı. Bağımsız kabul açık.
- AQE-01–09, QA-023-01/02, F-019.1–5 ve LOCAL-QA-001 kodlama ve ilgili Linux testleri belgelenmiş. Nihai teknik kabul verilmedi.
- Önceki gerçek Ollama kabulü (kullanıcı aktarımı): 6 PASS / 2 PARTIAL; zorunlu uzman kapsaması %80→%100; gerçek SQL doğrulama ve başarılı birleşik completed teslimat henüz kanıtlanmadı. Yeni düzeltmelerin kabulü değildir.
- Yerel donanım: Windows, i7-13620H, 32 GB RAM, RTX 5050 8 GB VRAM; izole Node 24.23.0 ve yerel Ollama. Önceki 3 Windows 8.3 hatasının yeni kaynakta gerçek cihaz testi açık. Antigravity geçici olarak erişilemiyor. Ortam/veri yollarını yerel kabul sorumlusu yeniden doğrular.
- Açık I-003–005, I-012, I-014: Windows tam QA, portable/ACL, hedef cihaz performansı, kullanıcı makinesi recovery, kök uygulama lisansı ve hak incelemesi. Gerçek sağlayıcı/CLI (I-006), F-020/F-021 ve F-022 hedef kapsamı ayrıca izlenir.

## 6. İlerleme rotası — yeni kapsam icat etme

| Sıra | Aşama | Çıkış kriteri |
|---|---|---|
| 1 | Mevcut beta sertleştirme | Güncel bağımsız QA bulgularının kanıtla değerlendirilmesi; doğrulanabilir açık hataların giderilmesi. |
| 2 | AQE ve F-019 kabulü | Güncel exact-head Linux kanıtı, bağımsız QA, Antigravity Windows ve gerçek Ollama yeniden kabulü. NEXORA 5/5 zorunlu uzman, geçerli çıktılar, stale yok, reviewer onayı ve gerçek `completed`; syntax başarısı işlevsel başarı değildir. |
| 3 | RC2 yerel kabul | Windows core/full QA, 8.3 regresyonu, portable/ACL, performans ve güvenli recovery. Gereken gerçek ortam erişilemiyorsa BLOCKED, sahte başarı yok. |
| 4 | Beta sürüm kararı | I-014 dahil açık kapılar; ürün sahibi lisans, kabul ve ayrı merge/yayın kararı. |
| 5 | Nihai vizyon boşlukları | F-020 çoklu ofis/instance izolasyonu; F-021 Workflow Studio/paralel-hibrit DAG/yönetici opsiyonelliği; gerçek entegrasyonlar (I-006). Ayrı faz kapsamı ve kabul kriterleri sahibi tarafından belirlenir. |
| 6 | Ticari kapsam (F-022) | Tenant güvenliği, lisans/ölçek/dağıtım ancak ayrı karar ve güvenlik kabulüyle. Ücretli hizmet/CI aktif hedef değildir. |

İlk dört satır mevcut belgelerden çıkarılan kabul rotasıdır; sonraki hedeflerin birbirine göre kesin geliştirme sırası henüz onaylanmamıştır. Yerel ortam yokken Cloud, mevcut beta kapsamındaki somut ve doğrulanabilir açık hatalara odaklanabilir; sırf çalışmaya devam etmek için kapsam genişletmez veya aynı testleri tekrar tekrar çalıştırmaz. Gelecek fazı ayrı sahip onayı olmadan beta dalına ekleme.

## 7. Her geliştirme oturumunun çalışma protokolü

1. Yetkili rolü ve aktif görevi belirle. `AGENTS.md` ve `HANDOVER.md` ile başla. Gerçek release HEAD ve ilgili açık PR head/base SHA değerlerini kontrol et. Eski SHA'ya dönme.
2. İlgili resmi belgeleri ve en son bağımsız QA bulgularını oku. Değişiklik yoksa tekrar analiz yapma. Aktif göreve bağlı kaynak ve testleri incele; bağlamı sınırsız büyütme.
3. İşin kapsamını, kabul kriterini, değişecek dosyaları ve riskleri belirle. Yeni gereksinim veya belirsiz karar varsa öneri olarak ayır; mevcut onaylı işte gereksiz bekleme yaratma.
4. Tek sorumluluğa sahip, küçük ve geri alınabilir kod değişikliği yap. Önce hatayı yeniden üret, hedefli regresyon ekle; güvenlik, API, DB ve bütçe sınırlarını koru.
5. Testleri izole sentetik/demo ortamında çalıştır. Gerekli tam QA'yı temiz kaynak commit'inde yap; Windows/Linux ve fixture/gerçek model ayrımını kaydet. `npm run qa:local -- --core` veya `npm run qa:local` (Windows: `npm.cmd`); QA runner OS sandbox değildir. Güncel resmi kurulum kılavuzunu kullan.
6. Aynı küçük değişiklikte etkilenen ID, test kanıtı, sorun, durum ve devir kayıtlarını güncelle; ardından gerekirse yalnız kanıt içeren ayrı belge commit'i. Kaynak commit ve belge HEAD'i ayır. Başarısız ilk koşuları silme.
7. Push öncesi gerçek remote HEAD'i yeniden doğrula. Fast-forward/expected-head yaklaşımı; concurrent değişikliği ezme. İzinli PR dışına yazma, force push, merge, yayın veya CI yok. GitHub Actions kapalı kalır.
8. Bağımsız QA ve yerel kabul görevlerini ayrı bırak. Kodlama tamamlandı ≠ test geçti ≠ bağımsız doğrulandı ≠ ürün kabul edildi.

**Oturum sonu kısa rapor formatı:**

```text
Görev ID / PR:
Kaynak SHA / güncel HEAD:
Değişen dosyalar ve giderilen sorun:
Hedefli / tam QA: ortam, komut, PASS/FAIL/SKIP, kanıt:
Bağımsız QA ve çalıştırılmayan kapılar:
Sonraki tek somut görev:
Ürün sahibi kararı (yalnız gerekiyorsa):
Maliyet / yetki sınırı:
```

## 8. Yeni geliştiricinin başlangıç talimatı

> AGENTS.md ve docs/HANDOVER.md ile başla. DEVELOPER_PLAYBOOK.md dosyasını da oku; VISION, DECISIONS, ROADMAP, TASK_QUEUE, PROJECT_STATE, FEATURE_MATRIX, TEST_MATRIX, KNOWN_ISSUES ve DEVELOPMENT_RULES belgelerindeki güncel karar ve görevleri doğrula. Gerçek Git HEAD ve açık PR'ları kontrol et. Mevcut onaylı görevi, vizyonu, local-first/model bağımsız mimariyi, maliyet ve yetki sınırlarını koruyarak tamamla. Kod, test ve nihai kabulü ayrı raporla. Güncel kaynak ve test kanıtlarını ilgili belgelerde tut. Belge dışı yeni fikirleri gereksinime dönüştürme. Gereksiz tekrar veya kapsam genişlemesi yapma. Açık sahip kararı gereken konuyu belirt; izinsiz merge, yayın, ücretli işlem ve canlı servis yok.

## 9. Dokümantasyon iyileştirme işi (ayrı öneri, ürün kodu değişmez)

Bu bölüm ADR-014 entegrasyonu sırasındaki tarihsel öneri kaydıdır. Ürün sahibi sonradan I-009 mimari/belge uyumunu ayrıca yetkilendirdi; ARCHITECTURE, REQUIREMENTS ve ROADMAP güncel v2 kaynaklarına yalnız belgesel olarak eşlendi. Aşağıdaki ilk kontrol listesi kaydı silinmez:
- `AGENTS.md` içindeki playbook bağlantısını ve rol sınırlarını koru; mevcut zorunlu giriş noktalarını silme.
- `ARCHITECTURE.md` ve `REQUIREMENTS.md` için güncel v2 haritası oluştur; tarihsel MVP bölümlerini işaretle, silme. Uygulama kaynaklarıyla doğrulanmayan özellikleri hedef olarak ayır.
- ROADMAP/TASK_QUEUE/PROJECT_STATE/HANDOVER kayıtlarında güncel kaynak ve kabul kapılarının uyumunu sağla. Yeni görev, mimari karar, lisans veya kapsam uydurma.
- Görsel/kod disiplini ve rol ayrımını mevcut DEVELOPMENT_RULES ile tutarlı hale getir; önerileri onaysız bağlayıcı kurala dönüştürme. Ürün fikirleri arşivi depo dışında kalır.
- Markdown bağlantıları, ID ve SHA tutarlılığını kontrol et. Ürün kodu, paket, veri, CI ve release ayarları değişmesin. Yeni tam QA çalıştırmadıysan belirt; önceki kanıtı yeni ürün testi olarak sunma.

**Devir teslim ölçütü:** Yeni bir geliştirici bu belgeler ve depo erişimiyle sohbet geçmişini okumadan ürünün ne olduğunu, ne olmadığını, neyin kabul edildiğini, nelerin beklediğini ve sıradaki görevi açıklayabilmelidir. Bu yeterlilik ayrıca doğrulanmalıdır.

## 10. Model Hub gelecek fazı (ADR-016)
F-024 Model Hub / AI Resource Management [MODEL_HUB.md](MODEL_HUB.md) belgesinde resmi gelecek hedef olarak kayıtlıdır. Dinamik puan ve kullanıcıya ait ücretli kaynak desteği ürün vizyonudur; geliştirme ve testte sıfır ek ücret, varsayılan kapalı canlı/ücretli bağlantı, açık onay ve güvenlik sınırları değişmez. Bu plan aktif F-020 görevini genişletmez; teknik tasarım ve başlatma sırası ayrıca belirlenir. Devir teslimde F-024 ve kanıta dayalı puanlama/secret/kota sınırları korunmalıdır.
