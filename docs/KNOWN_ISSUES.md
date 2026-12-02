# Açık sorunlar ve teknik borç
| ID | Alan | Durum / sonraki işlem |
|---|---|---|
| I-001 | F-018 güvenlik | Açık: bütünleşik HTTP/RBAC, kullanıcı/oturum iptali, ortak workspace sınırı; global login limiter riskini incele |
| I-002 | F-018 güvenlik | Açık: demo/outbound, backup/portable bütünlüğü ve lisans/bağımlılık incelemesi |
| I-003 | F-019 QA | Açık: exact-head tüm core ve browser, Linux/Windows; geçmiş ortam checkout/DNS ve bağımlılık kısıtı |
| I-004 | F-016 Windows | Açık: gerçek paket ve kullanıcı kabulü |
| I-005 | F-017 performans | Açık: gerçek cihaz CPU/GPU/memory ölçümü, 3/7/12 ajan |
| I-006 | F-012,F-013 | Açık: gerçek sağlayıcı/CLI/worker kabulü yok; maliyet politikası ve açık izin zorunlu |
| I-007 | F-020,F-021 | Ürün hedefi boşluğu: çoklu ofis, oda izolasyonu, instance/prototip, paralel/hibrit, yönetici opsiyonelliği; mevcut beta bunları kanıtlamaz |
| I-008 | F-022 | Ticari tenant, lisans/SBOM, public güvenlik beta dışında; ödeme/CI eski hedefleri ADR-010'a tabi |
| I-009 | Doküman | ARCHITECTURE/REQUIREMENTS v0.1 tarihsel; güncel matrise bağlantı eklendi; tam yeniden modelleme sonraki ayrı iş |
| I-010 | Süreklilik | Önceki sohbetin tam dökümü erişilemedi; yeni kayıtlardaki hedefler kaynaklarla karşılaştırılmalı |
| I-011 | Maliyet | Actions kullanıcı tarafından kapatılmış; önceki kuyruk/bütçe bağımsız doğrulanmadı |
| I-012 | F-015 | Gerçek ayrı non-overwriting backup/recovery drill bekliyor |
Sorunu kapanmış saymadan önce exact-head kanıtını ve ilgili test ID'sini ekle; ertelenen kapsamı silme.
