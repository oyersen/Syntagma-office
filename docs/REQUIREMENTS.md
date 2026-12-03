# Gereksinimler — tarihsel v0.1 ve güncel v2

## Tarihsel MVP kaydı

Aşağıdaki F01–F10 kimlikleri ve ilk kabul koşulları v0.1 kararlarını korur; güncel v2 uygulama veya kabul durumu değildir. Özellikle bağımlılıksız açılış, JSON/2.5D ve üç sabit rol güncel beta için geçerli teknik envanter değildir. ADR-006–009 tarihsel, ADR-010–014 ve aşağıdaki güncel bölüm yürürlüktedir.

| ID | İhtiyaç | v0.1 |
|---|---|---|
| F01 | 3 rollü çalışma akışı | Uygulandı |
| F02 | Her role model seçimi | Uygulandı |
| F03 | Claude Pro, ChatGPT Plus, Gemini bağlantı seçenekleri | Adaptör hazır; gerçek hesap doğrulaması bekliyor |
| F04 | Görsel ofis, görev durumu, geçmiş | 2.5D olarak uygulandı |
| F05 | Görev çıktısı ve hata izleme | Uygulandı |
| F06 | Demo modunda ücret olmaması | Uygulandı |
| F07 | Açık kaynak lisans incelemesi | Temel depo dosyaları incelendi |
| F08 | Claw3D gerçek 3D sahne ve gateway uyumu | Sonraki faz |
| F09 | MCP + araç ve dosya iş akışı, kullanıcı onayı | Sonraki faz |
| F10 | Çoklu kullanıcı, ödeme ve tenant güvenliği | Sonraki faz |
## Kabul kriterleri
Node 22+; bağımlılıksız açılış. Demo görev üç aşamayı tamamlamalı ve geçmişe kaydedilmeli. Boş/uzun görev, yabancı origin, yapılandırılmamış sağlayıcı ve onaysız gerçek kullanım reddedilmeli. Hata sonrasında akış durmalı. Yeniden başlatmada tamamlanan kayıtlar korunmalı, yarım görevler yeniden ücretlenmemeli. Gerçek hesap kabulü ayrıca her sağlayıcıya kontrollü bir küçük görevle yapılır.

## 2026-12-02 — Sürüm notu
Bu belge tarihsel v0.1 temelini korur. Güncel yerel beta kapsamı için V2_IMPLEMENTATION.md, INTEGRATED_ACCEPTANCE.md, VISION.md, FEATURE_MATRIX.md, PROJECT_STATE.md ve DECISIONS.md (ADR-010/011) kullanılır. Mevcut kod varlığı nihai kabul değildir; önceki maliyet/CI veya gerçek hesap beklentileri ADR-010'a tabidir.

## AQE-01–07 / yeni onaylı gereksinim
Ürün sahibi Agent Intelligence & Quality Assurance fazını onayladı; teknik kabul ayrı. Yapılandırılmış ve değişmez Task Contract orijinal gereksinim, kabul kriteri, zorunlu uzman ve teslimat biçimini korumalı; mevcut görevler çalışmalı. CEO planı zorunlu kapsama/tekil/izinli atamalarla doğrulanmalı. Uzmanlar yalnız kendilerine ait sözleşmeyle teslimat üretmeli; plan bilgisi teslimata karışmamalı. Desteklenen text/Markdown/JSON/SQL/JavaScript çıktıları biçim, boyut ve zorunlu kapsam açısından değerlendirilmelidir. SQL FK/şema statik, JS syntax yalnız syntax düzeyinde kontrol edilmelidir; güvenilmeyen kod çalıştırılmamalıdır. Geçersiz zorunlu sonuç model denetçi onayıyla tamamlanamaz. Bir sınırlı revizyon ve ikinci turdan sonra needs_review, mevcut bütçe ve iptal geçerlidir. Workflow Inspector sözleşme, plan, atama, bağlam, çıktı sürüm/gate, review/revizyon ve token/süreyi göstermelidir. NEXORA sentetik regresyonu ve ayrı Antigravity Local gerçek Ollama kabulü gerekir. Kabul kriterleri/kanıt: AGENT_QUALITY_ENGINE.md ve TEST_MATRIX.md.

## Güncel v2 gereksinim eşlemesi — 2026-12-02, kaynak `0acc0c1`

Bu bölüm kimlikleri değiştirmeden mevcut beta kapsamını ve hedef boşluklarını ayırır. Uygulama/kısmi/hedef kod durumu [FEATURE_MATRIX.md](FEATURE_MATRIX.md), test kanıtı [TEST_MATRIX.md](TEST_MATRIX.md), kabul engelleri [KNOWN_ISSUES.md](KNOWN_ISSUES.md) içindedir; bu belge yeni test sonucu vermez. Tarihsel F01–F10 ile F-001–023 aynı kimlik kümesi değildir; aşağıdaki bağlantılar eşlemedir, yeniden numaralandırma değildir.

| Kimlik | Gereksinim ve mevcut beta sınırı | Tarihsel bağlantı |
|---|---|---|
| F-001 | Yerel görev, sağlayıcı seçimi, demo varsayılan, olay ve kalıcılık. Canlı çağrı açık izin ve bütçeye bağlı. | F01–F06 |
| F-002 | Three.js 3D ofis, oda/mobilya ve iş durumunun görsel temsili; tek ortak ofis. | F04, F08 |
| F-003 | Avatar hareketi ve göreve bağlı davranış; gerçek iş durumundan türemeli. | F04 |
| F-004 | Ajan rolü, masa/şirket bağlamı ve sağlayıcı düzenlemesi; tam prototip/instance Agent Studio henüz yok. | F02 |
| F-005 | CEO planı, uzman devri ve reviewer ile sıralı otonom akış; tam DAG ve isteğe bağlı CEO ayrı hedef. | F01 |
| F-006 | Şablon, preview ve install ile Company Builder; ortak workspace korunur. | F04 |
| F-007 | Sürüm/kapsam onaylı workspace, agent ve company hafızası; tenant sınırı sayılmaz. | — |
| F-008 | İzinli GitHub public kaynak okuma, yerel dosya teslimi ve Integration Hub görünümü; genel REST/Web Research uygulanmadı. | F09 |
| F-009 | Kısıtlı salt okunur MCP ve onaylı sabit execution preset; gerçek entegrasyon kabulü ayrı. | F09 |
| F-010 | Proje, görev bağımlılıkları, run, belge ve kabul kayıtları. | F05 |
| F-011 | Mevcut görsel kalite katmanları; gerçek cihaz ve insan görsel kabulü açık. | F04 |
| F-012 | Model/gateway adaptörleri ve sağlık kontrolü; gerçek hesap sağlayıcı kabulü açık. | F03, F08 |
| F-013 | Native CLI/worker yolu; gerçek CLI/worker kabulü açık. | F03 |
| F-014 | Command Center, geçmiş, gezinme ve Workflow Inspector görünümü. | F04, F05 |
| F-015 | Yerel başlatma, SQLite backup/verify/ayrı hedef restore; kullanıcı verisi cutover kabulü açık. | F05 |
| F-016 | Windows portable paket; Linux manifest/köken denetimi gerçek Windows/ACL kabulü değildir. | — |
| F-017 | Render ölçümü ve bütçesi; hedef donanım ölçümü açık. | F04 |
| F-018 | Loopback/origin sınırı, oturum, RBAC, veri erişimi, login limiter ve audit; ticari tenant izolasyonu yok. | F10'un yerel alt kapsamı |
| F-019 | Bütünleşik yerel QA ve beta yayın kapıları; F-019.1–5 ile QA-023-03 Linux kanıtı, Windows/Ollama/bağımsız QA açık. | F05, F06 |
| F-020 | Çoklu ofis, oda instance izolasyonu ve yeniden kullanılabilir ajan prototipleri: gelecek hedef. | F08'in genişletilmiş hedefi |
| F-021 | Tam Workflow Studio, paralel/hibrit DAG ve isteğe bağlı yönetici: gelecek hedef. | F01'in genişletilmiş hedefi |
| F-022 | Ticari tenant, ölçek, uygulama lisansı ve dağıtım: beta dışı hedef; ödeme/CI ADR-010'a tabidir. | F07, F10 |
| F-023 | AQE-01–09: Task Contract, zorunlu uzman/teslimat/gate, çıktı sürümü/bağımlılık/stale, sınırlı revizyon, normalizasyon ve Inspector. Gerçek model/bağımsız kabul açık. | F05'in kalite kapsamı |

### Birlikte çalışması gereken sözleşmeler

1. `src/v2/server.mjs` yalnız yerel HTTP ve rol denetiminden sonra `company`, `projects`, `workforce`, `memory` veya entegrasyon modüllerine yönlendirir. `src/v2/db.mjs` SQLite tabloları ortak yerel workspace verisidir; bir rol kontrolü tenant izolasyonu sağlamaz.
2. Proje görevi `run` çağrısındaki isteğe bağlı AQE sözleşmesi, `projects.prepare` → `workforce.submit` → `taskContract` yolunda doğrulanıp `jobs` ve `job_contracts` ile birlikte saklanmalıdır. CEO/uzman/reviewer çıktı geçmişi `events`, model çağrısı ve tokenlar `usage_log` içinde izlenmelidir. İşin `completed` olması için tüm zorunlu gate'ler ve reviewer geçmelidir; geçersiz veya eski teslimat tamamlanmış sayılamaz.
3. Şirket/ajan atamaları, hafıza sürüm ve kapsamı, Integration Hub izinleri ve model sağlayıcısı görev başında yeniden doğrulanmalıdır. Demo varsayılandır; gerçek model çağrısı bu belge çalışmasında yapılmaz. Kullanıcı metni, hafıza, MCP ve model yanıtı güvenilmeyen girdidir; SQL sınırlı statik denetim, JavaScript syntax denetimi işlevsel doğrulama veya güvenli yürütme değildir.
4. İptal, günlük çağrı bütçesi, 90 saniye varsayılan runtime timeout, hata ve yeniden başlatma görev yaşam döngüsünde tutarlı kayıt üretmelidir. Geç timeout yanıtı çıktı, yeni görev veya `completed` durumu oluşturamaz. Yedek doğrulanıp yalnız ayrı hedefe geri yüklenmelidir; gerçek kullanıcı verisiyle kabul ayrıca gerekir.

### Kabul ayrımı

Beta yerel olarak açılabilir ve Linux sentetik/Chromium testleri kaydedilmiştir; nihai kabul için [TEST_MATRIX.md](TEST_MATRIX.md) ve [QA_REPORT.md](QA_REPORT.md) içindeki *güncel kaynak SHA'sına* bağlı kanıtlar değerlendirilir. Gerçek Windows 8.3/portable/ACL, gerçek Ollama AQE teslimatı, bağımsız QA, hedef cihaz performansı, kullanıcı verisi recovery ve ürün sahibi lisans/yayın kararları açık kalır. Çoklu tenant, internet sunumu, tam çoklu ofis, paralel/hibrid DAG, gerçek genel API/CLI/worker entegrasyonları mevcut beta tamamlanmış gereksinimleri değildir. Maliyet ve canlı kullanım için ADR-010; kapsam ve yetki için [DEVELOPER_PLAYBOOK.md](DEVELOPER_PLAYBOOK.md) geçerlidir.

## F-024 — Model Hub (gelecek hedef, 2026-12-03)
F-001–023 ve tarihsel F01–F10 kimlikleri korunur. F-024, F-004/F-012/F-013/F-023 üzerine merkezi model kataloğu, arayüzden güvenli bağlantı ve model ekleme, katalog yenileme, güncel kanıta göre uzmanlık bazlı 0–100 puanlama, manuel ve gerekçeli önerili atama, kullanım/kota/harcama yönetimini hedefler. Yerel, ücretsiz, kullanıcıya ait resmi abonelik bağlantısı ve açık izinli ücretli API yolları ayrılır. Dinamik skor kanıt/sürüm/donanım/tarih temellidir; ölçülmemiş model puansızdır. ADR-010 geliştirme maliyeti yasağı, açık canlı izin, AQE ve ofis sınırları korunur. Kabul senaryoları [MODEL_HUB.md](MODEL_HUB.md) §7; uygulanmadı, test edilmedi.
