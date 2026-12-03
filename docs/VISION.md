# SYNTAGMA — Intelligence in Formation
## Ürün vizyonu
Kullanıcının kendi yapay zekâ organizasyonunu kurup yönetebileceği, yaşayan 3D dijital ofis içinde gerçek işler üretebileceği, modelden bağımsız AI Workforce OS. Yerel beta nihai ürün değildir.
## Hedef yetenekler
- Ofis ve çalışma odaları; avatar hareketi, konuşma, toplantı ve görev devri.
- Company Builder, Office Builder, Agent Studio, Workflow Studio, Command Center; özelleştirilebilir organizasyon ve çalışan rolleri.
- Yeniden kullanılabilir ajan prototipleri ve oda bağlamına özgü instance'lar; yönetici ajan isteğe bağlı, teknik orkestrasyon zorunlu.
- Ardışık, paralel ve hibrit görevler, denetimli otonomi, insan onayı ve teslimat.
- Kapsam kontrollü hafıza; dosya, GitHub, MCP, API, CLI ve worker entegrasyonları.
- Local-first, sağlayıcı bağımsız adaptörler, gizlilik ve denetim izi; sıfır ek ücret (ADR-010).
## Sınır ve doğrulama
Bu kayıt kullanıcının 2026-12-02 tarihinde onayladığı dokümantasyon yaklaşımı ve önceki sohbetin erişilebilir özetinden derlenmiştir; eski konuşmanın eksiksiz dökümü mevcut değildir. Yukarıdaki kapsam hedefleri uygulanmış özellik iddiası değildir. Özellikle oda izolasyonu, yönetici opsiyonelliği, paralel DAG ve çoklu ofis ayrı kabul ister. Kaynaklar: REQUIREMENTS.md, ARCHITECTURE.md, DECISIONS.md ve modül belgeleri. Beta kapsamı: özel loopback, ortak yerel workspace, demo; ticari/çok kiracılı veya internet dağıtımı yok. Açık kapsam ayrıntılarını FEATURE_MATRIX.md üzerinden doğrula; çelişkileri KNOWN_ISSUES.md'de kaydet.

## Model Hub — AI Resource Management (F-024)
Ürün sahibi 2026-12-03 tarihinde Model Hub'ın gelecek ürün planına alınmasını, güncel koşullara göre dinamik model değerlendirmesini ve yalnız ücretsiz modellere sınırlanmayan kullanıcıya ait abonelik/API bağlantı desteğini belirledi. Merkezi katalog, güvenli bağlantı, kullanım/kota, uzmanlık bazlı ölçüm ve manuel/önerili model atama hedefleri [MODEL_HUB.md](MODEL_HUB.md) ve ADR-016'da. Geliştirme ve test için ADR-010 sıfır ek ücret kuralı sürer; ücretli ürün yeteneği bugün ücretli işlem onayı değildir.
