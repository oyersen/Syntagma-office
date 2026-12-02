# Açık sorunlar ve teknik borç
| ID | Alan | Durum / sonraki işlem |
|---|---|---|
| I-001 | F-018 güvenlik | Phase 2 hedefli HTTP/RBAC ve oturum iptali kapsamı yerel inceleme dalında giderildi; kaynak commit'i a5f1a31 exact-head core QA geçti. Tam browser/Windows güvenlik kabulü I-003 kapsamında bekliyor. |
| I-002 | F-018 güvenlik | Phase 3 demo/outbound, backup/portable ve kilitli bağımlılık kontrolleri ayrı inceleme dalında; kaynak HEAD `dcb2277` tam yerel QA 235/235 Node, 8/8 Chromium geçti. PR incelemesi ve manuel Windows/provenance/lisans kararları I-004/I-014 açık. |
| I-003 | F-019 QA | Linux kaynak `31d809e` exact-head tam QA geçti (238/238 Node, 8/8 Chromium); gerçek Windows tam QA ve bağımsız kabul açık. |
| I-004 | F-016 Windows | Linux PE mimari/manifest/Three.js bütünlük ve resmi Node ZIP köken kontrolü yapıldı; Windows hedef makinede gerçek başlangıç, ACL ve kullanıcı kabulü açık. |
| I-005 | F-017 performans | Açık: gerçek cihaz CPU/GPU/memory ölçümü, 3/7/12 ajan |
| I-006 | F-012,F-013 | Açık: gerçek sağlayıcı/CLI/worker kabulü yok; maliyet politikası ve açık izin zorunlu |
| I-007 | F-020,F-021 | Ürün hedefi boşluğu: çoklu ofis, oda izolasyonu, instance/prototip, paralel/hibrit, yönetici opsiyonelliği; mevcut beta bunları kanıtlamaz |
| I-008 | F-022 | Ticari tenant, lisans/SBOM, public güvenlik beta dışında; ödeme/CI eski hedefleri ADR-010'a tabi |
| I-009 | Doküman | PR #23 üzerinde ARCHITECTURE/REQUIREMENTS v0.1 korunup güncel v2 kaynak haritası, F01–F10 ↔ F-001–023 eşlemesi ve ROADMAP durum ayrımı eklendi. Yerel bağlantı/kimlik kontrolü geçti; bağımsız inceleme açık. Bu işlem ürün kabulü değildir. |
| I-010 | Süreklilik | Önceki sohbetin tam dökümü erişilemedi; yeni kayıtlardaki hedefler kaynaklarla karşılaştırılmalı |
| I-011 | Maliyet | Actions kullanıcı tarafından kapatılmış; önceki kuyruk/bütçe bağımsız doğrulanmadı |
| I-012 | F-015 | Sentetik Linux gerçek create/verify/restore tatbikatı geçti; kaynak ve mevcut hedef değişmedi. Kullanıcı makinesi/Windows ACL ve gerçek veri cutover kabulü açık. |
| I-013 | F-018 güvenlik | Global limiter hesap başına sınıra dönüştürüldü; bilinmeyen ad akışı admini kilitlemiyor. Bilinen hesabın 60 sn kilitlenmesi ve yerel kötü niyetli süreç riski kalır; bağımsız QA bekliyor. Önceden kabul edilmiş çalışan iş oturum iptalinde durmaz. |
| I-014 | F-022 lisans | Three.js MIT/npm advisory ve resmi Node v24.22.3 x64 ZIP imza/checksum incelendi. Kök uygulama LICENSE yok; kamuya dağıtım için sahip seçimi, katkı/asset hakları ve gerçek Windows paket kaynağı kabulü açık. |
| QA-022-01 | PR #22 P2 | Resmi npm tarball SHA-512 doğrulamasından dört Three.js dosya SHA-256 değeri türetildi; kurulu ve portable içerik değiştirilmesi reddediliyor. Kaynak `31d809e` tam QA geçti; bağımsız QA bekliyor. |
| AQE-01–07 / QA-023-01/02 | F-023 | FK hedef anahtarı ve bağımlı sürüm eskimesi düzeltildi; kaynak `50de0dd` tam yerel QA 251/251 Node, 8/8 Chromium geçti; bağımsız QA bekliyor. SQL sınırlı statik gramer, JS yalnız syntax, çıktı semantiği garanti değil. Bütçe ikinci denetime yetmezse `needs_review`; gerçek Ollama UAT açık. |
| AQE-08/09 | F-023 | Kaynak `7b05b6c` Linux tam QA 259/259 Node, 8/8 Chromium geçti; gerçek Ollama model/format davranışı, semantik kalite ve Antigravity yeniden kabulü açık. Geçersiz CEO/reviewer yanıtı retry olmadan durur; mevcut uzman revizyon sınırı değişmez. |
| LOCAL-QA-001 | Windows QA | Kaynak `7b05b6c` Linux tam QA ve alias/symlink fixture geçti. Gerçek Windows 8.3 kısa/uzun yol ve önce başarısız üç Windows testi henüz yeniden çalıştırılmadı; Windows kabulü açık. |
| F-019.1–5 | Bütünleşik beta | Proje `run` sözleşmeyi yok sayıyordu (geçersiz sözleşme 202); workforce'a iletilerek 422 doğrulaması sağlandı. Hedefli 24/24 ve kaynak `3f882de` exact-head tam QA 263/263 Node, 8/8 Chromium geçti (`qa-reports/run-w5Ppd2/report.json`); bağımsız inceleme açık. Yerel workspace ortak; tenant izolasyonu yok. Gerçek Windows/Ollama ve kullanıcı verisi recovery kabulü açık. |
| QA-023-03 | PR #23 P2 | Önceki timeout fixture'ı gecikmiş hata fırlatıyordu; signal'ı yok sayan sağlayıcı iş akışını süresiz tutabiliyordu. Runtime çağrı sınırı ve geç yanıt karantinaya alındı; hedefli 13/13 geçti. İlk tam QA `a386386` iptalde önceki token kaydının değiştiğini buldu (`qa-reports/run-HGUmyA/report.json`); düzeltme kaynak `a217111` tam QA 264/264 Node, 8/8 Chromium geçti (`qa-reports/run-WN28sI/report.json`). Bağımsız inceleme ve gerçek Windows/Ollama açık. Sağlayıcı abort'u yok sayarsa alt süreç/ağ işi fiziksel olarak sonlanmayabilir; geç çıktı iş akışına yazılmaz. |
Sorunu kapanmış saymadan önce exact-head kanıtını ve ilgili test ID'sini ekle; ertelenen kapsamı silme.
