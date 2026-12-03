# SYNTAGMA — Model Hub
**AI Resource Management**

Tarih: 2026-12-03. Durum: Ürün sahibinin belirlediği gelecek ürün hedefi; uygulama, teknik tasarım kabulü ve geliştirme başlangıcı bekliyor. F-024 / ADR-016. Bu belge F-020 MO-04 veya beta adayını değiştirmez. Referans kaynak: `580751a8c54e65f55bde79bd48b6c62306d94203`.

## 1. Ürün amacı ve bağlayıcı yön
Model Hub, kullanıcının kendi yapay zekâ kaynaklarını modelden/sağlayıcıdan bağımsız şekilde keşfettiği, bağladığı, değerlendirdiği, seçtiği ve yönettiği merkezi yönetim alanıdır. Ücretsiz modellerle sınırlı değildir. Yerel modeller, ücretsiz/kotalı harici modeller, kullanıcının mevcut aboneliğine bağlı desteklenen çalışma yolları ve kullanıcı tarafından açıkça yetkilendirilen ücretli API bağlantıları desteklenebilecek hedef kategorilerdir. Kullanıcı her ajanına uygun modeli kendisi seçebilmeli veya gerekçeli öneri alabilmelidir. Yeni modeller için her defasında ürün kodu düzenlemek gerekmemeli; mevcut adaptöre uygun katalog değişiklikleri veri olarak işlenmelidir. Yeni sağlayıcı/protokol için adaptör ve güvenlik incelemesi gerekebilir.

**Dinamik değerlendirme:** Puanlama sabit bir model sıralaması veya elle yazılmış pazarlama puanı değildir. O günün doğrulanabilen model sürümleri, güncel benchmark kanıtları, erişim/kota koşulları ve kullanıcının donanımı/iş gereksinimleri üzerinden yeniden hesaplanabilmelidir. Güncellik veya kanıt yoksa model puansız, yetersiz kanıtlı ya da eski ölçüm olarak görünür. Yeni model ve sürümlerin keşfi otomatik olabilir; erişim etkinleştirme, inference ve ücretli kullanım otomatik yetkilendirilmez.

## 2. Mevcut temel (kaynak incelemesi)
- `src/providers.mjs`: sağlayıcı kataloğu ve adapter yönlendirmesi, demo varsayılan, canlı opt-in.
- `src/provider-profiles.mjs`: ENABLE_LIVE açıkken .env üzerinden en fazla 8 ek Ollama/OpenRouter profili.
- `src/provider-extra.mjs`: loopback Ollama ve OpenRouter :free varyantı; fiyat sınırı, fallback yasağı ve yanıt kontrolü; genel ücretli yönlendirme yok.
- `src/provider-health.mjs`, `public/v2/provider-panel.js`: açık onaylı metadata bağlantı kontrolü; inference/kota/fiyat garantisi değil.
- `src/v2/registry.mjs`, `public/v2/app.js`: ajan başına provider/model profil seçimi; günlük canlı çağrı sınırı ve sağlayıcı token kullanım görünümü.
- F-020 MO-03: immutable prototip sürümleri; MO-04 instance ve görev snapshot'ı hedefi; F-023 AQE kalite kapıları.

Tam dinamik katalog, güvenli UI credential yönetimi, görev bazlı model benchmark ve router mevcut değildir. Adaptör varlığı gerçek hesap kabulü değildir.

## 3. Alt modüller ve gelecek iş paketleri
| ID | Modül | Hedef |
|---|---|---|
| MH-01 | Model Registry | Kanonik sağlayıcı/model/versiyon kimliği, alias, capability, kaynak, fiyat/kota türü, yerel gereksinim ve kullanılabilirlik metadata'sı. Sürümlü değişiklik geçmişi, kullanımdan kaldırma. |
| MH-02 | Connection Manager | ADMIN kontrollü bağlantı ekle/sil/test et, secret referansı, yerel runtime / API / yetkili native worker ayrımı, izin ve bağlantı durumu. |
| MH-03 | Model Discovery & Catalog Sync | Desteklenen resmi metadata kaynaklarını ve yerel envanteri yenile; yeni, değişen, kaldırılan modelleri fark olarak göster. Tarih, kaynak ve TTL; manuel yenile ve isteğe bağlı zamanlama. |
| MH-04 | Usage, Quota & Cost Policy | Sağlayıcı, model, bağlantı, ofis, ajan, görev bazlı kullanım; ölçülmüş/hesaplanmış/bilinmiyor ayrımı; harcama ve kota sınırları. |
| MH-05 | Model Intelligence Engine | Sürümlü görev benchmark'ları, AQE, uzmanlık puanları, güven/örnek sayısı, tarih, donanım ve karşılaştırılabilir koşullar. |
| MH-06 | Smart Model Router & Agent Studio | Manuel atama ve gerekçeli öneri; görev uygunluğu, bütçe, gizlilik, kota, donanım ve etkin sürüm. Açık yetkili yönlendirme ve sınırlı fallback. |
| MH-07 | Model Hub UI & Acceptance | Katalog, bağlantı, kullanım, benchmark, atama ve yönetim ekranı; negatif güvenlik/maliyet testleri, migration, bağımsız QA ve gerçek ortam kabulü. |

Bunlar önerilen uygulama paketleridir; sıralama, teknik seçimler ve geliştirme başlangıcı sonraki faz kararına tabidir. Önce veri/bağlantı güvenliği, sonra değerlendirme/yönlendirme; mevcut F-020 ve beta kabul rotası değişmez.

## 4. Bağlantı ve ücret politikası
Ürün vizyonu ile projenin geliştirme bütçesi ayrıdır. ADR-010 sıfır ek ücret geliştirme/test kuralı aynen sürer. Bu belge yeni abonelik, API ücreti, ücretli benchmark, canlı harici istek, mevcut abonelik hesabına erişim, CI, merge veya yayın yetkisi vermez.

| Erişim tipi | Ürün davranışı (gelecek) |
|---|---|
| Yerel inference | Donanım/VRAM/RAM/quantization uygunluğu, model kurulu mu; API bedeli ile elektrik/donanım maliyetini karıştırma. |
| Ücretsiz uzak API | Güncel sağlayıcı koşulları, kota, uygun model ve sıfır maliyet doğrulanır; belirsiz veya tükenmiş kota durumunda dur. Ücretliye sessiz geçiş yok. |
| Kullanıcının mevcut aboneliği | Aboneliğin resmi olarak desteklediği API, CLI veya OAuth/worker kullanım yolu varsa ve koşulları izin veriyorsa bağlantı. Abonelik otomatik API kredisi değildir. Örneğin Claude/ChatGPT aboneliği ile ayrı API faturalandırması birbirine eşit varsayılmaz. Oturum çerezi toplama, şifre isteme, resmi olmayan bypass yok. |
| Ücretli API | Gelecekte kullanıcıya ait bağlantı ve açık opt-in; fiyat, üst maliyet tahmini, para birimi, per-call/günlük/aylık hard-stop ve harcama onayı. Sağlayıcı faturası ile yerel tahmin ayrılır. Belirsiz fiyat/ölçüm, limit veya yetki yoksa fail-closed. |

Varsayılan demo/local-first; ücretli mod kapalı. Ücretsiz öncelikli ve yalnız yetkili kaynaklar seçenekleri; kullanıcının tercihine göre kalite/hız/mahremiyet dengesi. Kota bilinmiyorsa bilinmiyor göster. Global bütçe/çağrı limitleri, ofis kapsamı, iptal, timeout, AQE ve explicit live consent korunur. Her çağrı öncesi erişim, fiyat, izin ve limit yeniden doğrulanır; rezervasyon/gerçekleşen kullanım ve hatalar çift sayılmaz. Ücretli çağrı için tahmini üst limit de güvenle belirlenemiyorsa çağrı yapılmaz; harici sağlayıcının gecikmeli faturası nedeniyle yerel hard-stop mutlak sağlayıcı faturası garantisi olarak sunulmaz. Kullanıcı harici sağlayıcıda gönderilecek veri kapsamını bilmelidir.

## 5. Dinamik model değerlendirme ve puanlama
### 5.1 Kanıt modeli
Her benchmark gözlemi: sağlayıcı + model ID + kesin sürüm/digest (biliniyorsa), bağlantı/runtime, quantization, cihaz/CPU/GPU/RAM/VRAM, test suite/sürüm, görev kategorisi, prompt/sözleşme ve seed/ayar sürümü, test zamanı, örnek sayısı, doğruluk, gate sonuçları, revizyon, gecikme, token ve maliyet verisi. Ham sonuçlar değişmez; hesaplanan puan yöntem sürümüyle yeniden üretilebilir. Test verisinde sır veya gerçek kullanıcı içeriği yok.

### 5.2 Göreve göre 0–100 puan
Puanlar kodlama/SQL, analiz/muhakeme, planlama, metin, Türkçe, yapılandırılmış JSON/sözleşme, denetim gibi uzmanlık kategorilerinde ayrı gösterilir. Görsel/araç yetenekleri ancak adaptör ve test gerçekten desteklerse eklenir. Kalite/semantik doğruluk, AQE contract uyumu, tutarlılık, hız ve kaynak verimliliği ayrı alt ölçülerdir. Genel puan varsa seçili görev için ağırlıklı, açıklanabilir bir türevdir; evrensel zekâ iddiası değildir. İlk ağırlıklandırma ve minimum örnek sayısı ileride benchmark metodolojisiyle onaylanır; kullanıcı tarafından ayarlanabilen ağırlıklar ve formül sürümü gösterilir. Ölçülmemiş kategoriler sıfır sayılmaz, puan uydurulmaz. SQL/JS statik gate tek başına semantik doğruluk değildir; semantik doğrulama ve insan değerlendirmesi ayrılır.

### 5.3 O günün şartlarında güncellik
Katalog yenilemesi, model revizyonu/digest değişimi, fiyat/kota/erişim değişimi, yeni benchmark suite, donanım/runtime değişimi ve yeni doğrulanmış test sonucu puan/uygunluk durumunu yeniden değerlendirir. Katalog verisi ile kalite kanıtı ayrı TTL/güncellik politikalarına sahip olmalı. Eski benchmark silinmez; karşılaştırmalı geçmiş olarak saklanır. Başka donanım/quantization veya test setiyle ölçülen sonuç doğrudan eşdeğer sayılmaz. Harici benchmark kullanılacaksa kaynak, lisans, tarih, metodoloji ve karşılaştırılabilirlik açıklanır; yerel sonuçlardan ayrılır. Yeni kanıt yokken takvim ilerlemesi tek başına yeni skor üretmez. Test edilmemiş model: 'Henüz ölçülmedi'; eski ölçüm: 'Yeniden test gerekli'; düşük örnek: 'Düşük güven'. Yeniden benchmark yalnız açık izinli kaynak ve bütçe içinde; metadata yenileme kendi başına inference başlatmaz.

### 5.4 Kullanıcı deneyimi
Katalog kartında isim, sağlayıcı, sürüm, erişim tipi, uyumlu işler, uzmanlık puanları ve ölçüm tarihi, kanıt sayısı/güveni, tahmini kaynak ihtiyacı, doğrulanmış erişim/kota durumu gösterilir. Öneri nedeni ve sınırlar açık: örneğin 'SQL sözleşmesine daha iyi uydu; bu GPU'da ölçüldü'. Temsili demo puanı gerçek skor olarak yayınlanmaz. Model karşılaştırması aynı görev/test koşullarını filtreleyebilmeli.

## 6. Güvenlik ve entegrasyon mimarisi (öneri)
```mermaid
flowchart TD
  D[Resmi katalog / yerel envanter] --> R[Model Registry]
  C[Connection Manager] --> S[OS credential vault / güvenli yerel secret store]
  R --> B[Benchmark & Intelligence]
  B --> A[AQE / ölçüm kanıtı]
  R --> U[Model Hub UI]
  B --> U
  U --> T[Agent Studio / instance model seçimi]
  T --> P[Policy & Usage Gate]
  P --> X[Provider adapter / native worker]
  C --> P
  X --> L[Usage / audit]
```
Model ID, bağlantı ID ve agent instance ID ayrı kimliklerdir. Prototip ve instance etkin model profili/sürümü sabitlenir; katalog değişikliği geçmiş görevleri veya çalışan instance'ı sessizce değiştirmez (ADR-015). Global katalog/bağlantı metadata'sı ile ofis/ajan kullanım izinleri ayrılır; sırlar model prompt'una, tarayıcı API yanıtına, SQLite'ın normal kayıtlarına, loglara, artifact'a, audit içeriğine, GitHub'a veya varsayılan backup'a girmez. Credential store ve kurtarma tasarımı platforma göre ayrıca incelenir; anahtarın yalnız maskeli durumu gösterilir. ADMIN yetkisi ve secret rotate/revoke, redacted hata, URL allowlist/SSRF koruması, izinli OAuth/CLI, test fixture ve outbound veri sınırları zorunludur. Serbest endpoint ekleme bu tasarımla yetkilendirilmez. Salt okunur katalog verisi güvenilmeyen girdi; model talimatı veya yürütülebilir kod sayılmaz. Görevde kullanılan model/versiyon, seçim nedeni, bütçe ve izin snapshot'ı tutulur; geçmiş kayıt değişmez. Fallback yalnız önceden açıkça izinli uygun model, aynı veri politikası ve bütçe, kayıtlı neden ile; aksi halde dur/insan onayı. F-021 paralel görevler gelirse bütçe rezervasyonunun yarış koşulları ayrıca test edilir.

## 7. Kabul senaryoları (gelecek, çalıştırılmadı)
- MH-P1: Yeni desteklenen model metadata'dan keşfedilir, kaynak/tarih ve durum güncellenir; kod değişmez, inference yapılmaz.
- MH-P2: Aynı sağlayıcıda iki model farklı instance'lara atanır; mevcut görev snapshot'ı ve prototip sürümü korunur.
- MH-P3: Yeni benchmark kanıtı rol puanını yeniden üretilebilir biçimde değiştirir; önceki ölçüm/tarih görünür. Sürüm/donanım farkı eski veya karşılaştırılamaz işaretlenir.
- MH-P4: Yetkili bağlantı kullanımında token/latency/ücret/kota verisi ofis/ajan/görev kapsamında doğru görünür; bilinmeyen veri sıfır değildir.
- MH-N1: Ücretsiz kota bittiğinde ücretliye fallback olmaz; fiyat bilinmiyor veya izin yoksa çağrı reddedilir.
- MH-N2: Kullanıcının ücretli aboneliği otomatik API yetkisi/kredisi sayılmaz; yetkisiz bağlantı ve sır erişimi reddedilir.
- MH-N3: API anahtarı response/log/backup/prompt/QA raporunda görünmez; revoke sonraki çağrıyı engeller; çapraz ofis veri ve izin sızıntısı yoktur.
- MH-N4: Yeni model/sürüm/expired score eski instance'a sessiz uygulanmaz; kaldırılan modelin geçmişi korunur, yeni çağrı durur.
- MH-N5: Kota/bütçe yarışları, timeout/iptal/geç yanıt ve başarısız sağlayıcı durumunda harcama/usage tutarlılığı, AQE ve mevcut RBAC regresyonu korunur.
- MH-N6: Ölçülmemiş model puansızdır; hatalı zarf/SQL/JS kabul edilmez; güvenilmeyen kod yürütülmez.

Önce sentetik/fixture, sonra exact-head Linux/Windows, gerçek yerel model ve yalnız ayrıca yetkilendirilen harici bağlantı kabulü; bağımsız QA ayrı. Ürün sahibinin nihai kabulü gerekir.

## 8. Açık teknik kararlar
Katalog kaynak listesi ve yenileme sıklığı, schema/API ve migration, desteklenecek ilk sağlayıcılar, OS secret store platformları, kullanım ve ücret tahmini, benchmark suite/ağırlık/minimum örnek ve TTL, donanım profilleme, öneri/fallback politikası, kullanıcı deneyimi ve F-020/F-021 bağımlılıklarının kesin sırası sonraki tasarımda karara bağlanacak. Mevcut adaptörler ve ücretsiz modellerin güncel erişim koşulları geliştirme anında resmi kaynaktan doğrulanır. Bu belge mevcut abonelik/ücretli model desteğini uygulanmış saymaz.
