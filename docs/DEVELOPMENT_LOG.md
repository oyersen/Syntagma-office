# Geliştirme günlüğü
Yeni kayıtlar tarih, HEAD/parent, özellik ID, değişiklik, kanıt, engel ve sonraki görev içermelidir. Aşağıdaki geçmiş özetidir; Git geçmişi ve modül belgeleri ayrıntılı kaynaktır.
| Tarih | Referans | Çalışma / kanıt |
|---|---|---|
| 2026-12-01 | INTEGRATED_ACCEPTANCE.md | RC2 bütünleşik aday; 27 hedefli test, loopback fixture; tam kabul yok |
| 2026-12-01 | ZERO_COST_DEVELOPMENT.md | ADR-010; Actions arşivlendi, yerel QA, 39/43 hedefli test raporları |
| 2026-12-01 | USER_ACCEPTANCE.md | 48 hedefli test raporu; gerçek uygulama ve browser/Windows bekliyor |
| 2026-12-01 | 96455eb (parent 543c472) | F-018 Security Phase 1; 7 hedefli test; tam HTTP kabulü yok |
| 2026-12-02 | Bu dokümantasyon commit'i; parent 96455eb | Kullanıcı onaylı Governance & Continuity: vizyon, özellik, durum, kurallar, test, sorun, devir, yol haritası ve ajan talimatları; ürün kodu değişmedi, test çalıştırılmadı. Sonraki F-018 Phase 2. |
| 2026-12-02 | `audit/security-phase-2`, parent 95a9173 | F-018/I-001/T-004: gerçek HTTP rol/ortak workspace ve kullanıcı yaşam döngüsü testleri; ad değişimi eski oturumları açık bırakıyordu, atomik iptal düzeltildi. Node 24.22.3 Linux başlangıç `npm test` 229/229; düzeltme sonrası hedefli 14/14 ve tam çalışma ağacı regresyonu 232/232. Yeni testin ilk tam koşudaki 409 zamanlama hatası iş bitişi beklenerek düzeltildi. Exact-head QA bekliyor; I-013 açık, sıradaki I-002. Hosted CI, gerçek model ve ücretli servis yok. |
| 2026-12-02 | a5f1a31; belgeleme parent'i | Temiz kaynak commit'inde `npm run qa:local -- --core`: syntax 140/0, Node 232/232, setup ve beta smoke geçti. Kanıt `qa-reports/run-BYMqDN/report.json`. Ürün kaynakları değişmeden test kanıtı kaydedildi; browser/Windows/full kabul açık, sıradaki I-002. |
| 2026-12-02 | `audit/security-phase-3`, parent 5bc44c8 | I-002/T-010/F-015/016/018: demo ortamı sırları ayıklandı; yedek POSIX izin doğrulaması, portable manifest ve Node sürüm kontrolü, Three.js npm lock + MIT denetimi eklendi. Node 24.22.3 Linux kilitli `npm ci`, hedefli 36/36, tam çalışma ağacı `npm test` 235/235. Exact-head core QA/PR bekliyor. I-014 uygulama lisansı açık; sonraki I-003. Hosted CI/model/merge yok. |
| 2026-12-02 | Phase 3 tarayıcı düzeltmesi | İlk tam QA'da 6/8 tarayıcı yapılandırması geçti; V2 avatar etiketleri `h` değişken gölgelemesi nedeniyle görünmüyordu. Konum hesabı düzeltildi ve görünürlük regresyonu eklendi. Memory tarayıcı testinde gizli preview ile çakışan seçici daraltıldı; sonraki tam QA geçti. |
| 2026-12-02 | `dcb2277`; Phase 3 kaynak HEAD | İzole `npm run qa:local` tam koşusu geçti: syntax 141/0, Node 235/235, setup, beta smoke ve 8/8 Chromium Playwright; `qa-reports/run-JzGImZ/report.json`. Windows/gerçek backup drill/lisans kararı açık; I-003 sıradaki. PR #21 bağımsız QA için açık. |
Eski sohbetin tam dökümü mevcut olmadığı için geçmişe ilişkin eksik ayrıntılar tahmin edilmemiştir.
