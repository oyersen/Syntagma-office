# NEXORA Digital — Demo Modu Kullanıcı Kabul Test Raporu (UAT)

## 10. Yönetici Özeti

SYNTAGMA Office (`release/v1-beta-local-only`) uygulaması, **NEXORA Digital / Verde Coffee E-ticaret Platformu** ticari senaryosu üzerinden izole bir demo ortamında (`http://127.0.0.1:4185`, `.local-runtime/uat-demo/uat-demo.sqlite`, `ENABLE_LIVE=0`) test edildi. Çekirdek iş akışları (Company Builder, Office/Room geometrik doğrulama, Project Workspace, Agent Memory, Otonom CEO delegasyonu, 3D Yaşayan Ofis, Command Center, RBAC ve kalıcılık) **çalışır durumdadır**. Ancak rol modelinin `planner/maker/reviewer` ile sınırlı olması, şirket şablonlarının sabit 4 ajan kurması, ofis kapasite sınırları (12 ajan / 8 oda / 40 obje) ve bazı UX/UI pürüzleri tespit edilmiştir.

---

## 1. Test Ortamı ve Kapsam

- **Dal / Commit:** `release/v1-beta-local-only` (`HEAD`: `95a91738fb1a9f6b922862ff560f0ad77d8c26b1`)
- **Çalışma Zamanı:** İzole Node.js `v24.23.0` (Windows `win32`), Chromium (Playwright)
- **İzole Sunucu:** `http://127.0.0.1:4185` (`.local-runtime/start-uat-demo.mjs`), mevcut `.env` ve `data/beta.sqlite` korundu.
- **Mod:** Demo (`ENABLE_LIVE=0`, `0` canlı çağrı).

---

## 2. Test Senaryoları (UAT-01 — UAT-12)

| Test ID | Senaryo | Statü | Beklenen | Gerçekleşen |
|---|---|---|---|---|
| UAT-01 | Şirket kurulumu | PARTIAL | 7 ajanlı NEXORA Digital organizasyonu | `Software Agency` şablonu 4 ajan + 1 oda (`NEXORA Digital · Ürün stüdyosu`) kurdu; varsayılan 3 ajanla toplam 7 ajan oluştu. Ancak rol sistemi `planner/maker/reviewer` ile sınırlı; özel rol/unvan şablondan özelleştirilemiyor. |
| UAT-02 | Office Builder | PASS | Oda, masa, toplantı alanı, çarpışma/geçiş | Çarpışma ve kapı geçiş kontrolleri sunucu tarafından doğrulandı (`Kapı geçişi başka bir oda duvarıyla çakışıyor`, `Objeler çakışıyor`). 3D sahnede koridor ve oda yerleşimi çalıştı. |
| UAT-03 | Proje yönetimi | PASS | 6 iş paketi ve görev bağımlılıkları | `Verde Coffee — E-ticaret Platformu` kuruldu, 6 iş paketi + 1 bağımlı görev eklendi (`Bağımlı · 1`, `Hazır · 6`). İş paketi yürütülüp `İnceleme` aşamasına geçti. |
| UAT-04 | Kurumsal hafıza | PARTIAL | Sentetik kayıtlar ve kapsam kontrolü | `Ortak çalışma alanı` (`workspace`) kaydı UI'dan eklendi ve görev aktarımı doğrulandı. `Şirket ekibi` / `Tek ajan` kapsam hedefleri arayüzde ek adım gerektiriyor. |
| UAT-05 | Otonom iş akışı | PASS | CEO planlama, delegasyon, review | `CEO · Otonom delegasyon` moduyla `NEXORA Digital` ekibi görevi yürüttü (`completed`, `10 demo` çağrısı). Çıktılar sentetik demo simülasyonudur. |
| UAT-06 | Yaşayan ofis | PASS | 3D hareket, animasyon, senkronizasyon | Görev sırasında ajanlar masalarına geçip oturdu, `Operasyon özeti` (`Aktif görev: 1`) ve `Son görev olayındaki ajan` sahneyle eşzamanlı güncellendi. |
| UAT-07 | Command Center | PASS | Dashboard sayıları ile DB tutarlılığı | Dashboard (`Oluşturulan: 2`, `Tamamlanan: 2`, `Model çağrısı: 0 canlı · 10 demo`, `Kayıtlı ajan: 7`) SQLite kayıtlarıyla birebir eşleşti. |
| UAT-08 | Teslimat & entegrasyon | PARTIAL | TXT dışa aktarma, Hub, MCP | Integration Hub ve MCP Manager (`SYNTAGMA_MCP_ENDPOINTS=[]` kapalı) doğrulandı. `File Workspace · TXT` Hub'dan açıldı; `Görevler` sekmesinde sayfa yenilenmeden checkbox aktifleşmedi. |
| UAT-09 | Yetkilendirme | PASS | ADMIN / OPERATOR / VIEWER sınırları | `OPERATOR` ve `VIEWER` `/api/admin/usage` için `403`, `VIEWER` `/api/jobs` için `403` aldı. |
| UAT-10 | Kalıcılık | PASS | Restart sonrası veri korunumu | Sunucu kapatılıp açıldıktan sonra `/api/state` ile `1` şirket, `7` ajan, `1` oda, `10` obje, `2` görev, `1` hafıza kaydı doğrulandı. |
| UAT-11 | Performans | PARTIAL | 3, 7 ve 12 ajan FPS/CPU/GPU/RAM | 3 ajan (`61 FPS` / `10.62 MB` JS Heap) ve 7 ajan aktif görev (`59.9 FPS`, `1.4 ms` ort. CPU kare, `2.9 ms` tepe, `394` draw call, `44.300` üçgen, `16.6 MB` Heap) ölçüldü. 12 ajan ve GPU süreleri tarayıcıdan ölçülemedi (ofis alan/masa kapasitesi 10+ objede doluyor). |
| UAT-12 | Negatif testler | PASS | Geçersiz/mükerrer/çakışan reddi | Boş görev (`400`), bilinmeyen ajan (`400`), mükerrer şirket (`409`), dolu masa (`409`), çakışan nesne (`400`) sunucuda reddedildi. |

---

## 3. Başarılı ve Başarısız / Kısmi Özellikler

- **Başarılı:** Company Builder önizleme/fingerprint kilidi, 3D WebGL sahne ve kamera presetleri, oda/mobilya geometrik çarpışma engeli, RBAC (`ADMIN`/`OPERATOR`/`VIEWER`), SQLite WAL kalıcılığı, otonom delegasyon akışı.
- **Kısmi / Sınırlı:** Rol çeşitliliği (`planner/maker/reviewer` sabit), Company Builder sabit 4 ajan şablonu, 12 ajan/8 oda/40 obje sabit sınırı, 20×16 sabit ofis alanı nedeniyle çok departmanlı büyük şirketlerde oda/masa yerleşim alanı hızla doluyor.

---

## 4. Tespit Edilen Yazılım Hataları ve UX Sorunları

1. **[Orta — UX/State]** `Integration Hub`'da `File Workspace · TXT` etkinleştirildikten sonra `Görevler` sekmesine geçildiğinde TXT kaydetme kutucuğu sayfa/state yenilenmeden `disabled` kalabiliyor.
2. **[Orta — UX]** `Kullanıcılar` sekmesinde form `select` varsayılanı `VIEWER` veya ilk `select` ile çakışabildiği için rol seçimi dikkat gerektiriyor; oluşturma sonrası net bir rol teyit mesajı yok.
3. **[Düşük — Konsol]** Giriş öncesi `GET /api/me` (`401`) ve `GET /favicon.ico` (`404`) konsol hataları, Three.js `PCFSoftShadowMap` deprecation uyarısı.
4. **[Düşük — UX]** `Project Workspace` ekranında iki adet `select[multiple]` (Hafıza ve Bağımlılıklar) görsel olarak birbirine benziyor; bağımlılık seçimi kalabalık görev listelerinde zorlaşıyor.

---

## 5. Eksik Ürün Yetenekleri

- Özel uzmanlık rolleri (Mimar, Geliştirici, UI/UX, Pazarlama, İş Analisti vb. sistem düzeyinde rol tanımlama; şu an yalnızca metinsel `departman` ve şirket brief'i var).
- Şablondan 7+ ajanlı ve çok odalı şirket kurulumu.
- Dinamik ofis büyütme (20×16 sabit sınır ötesi).
- Gerçek zamanlı ajanlar arası sohbet balonları / toplantı masasında otomatik grup toplantısı animasyonu (mevcut sahnede masaya oturma ve çalışma animasyonu var, toplantı masasına otomatik toplanma gözlemlenmedi).

---

## 6. Performans Ölçümleri (Ölçülen)

| Senaryo | Ölçülen FPS | Hedef FPS | Ort. CPU Kare | Tepe CPU Kare | Draw Call | Üçgen | JS Heap |
|---|---|---|---|---|---|---|---|
| 3 ajan (boşta/aktif) | `61` (RAF) / `29.9` (Dengeli) | `30` | `1.6–1.7 ms` | `2.9–3.3 ms` | `65–164` | `6.240–18.372` | `10.62 MB` |
| 7 ajan (aktif görev) | `59.9` | `60` | `1.4 ms` | `2.9 ms` | `394` | `44.300` | `16.60 MB` |
| 12 ajan | Ölçülemedi | — | — | — | — | — | — |

*Not: GPU frame süresi tarayıcı Performans HUD'undan doğrudan ölçülmemektedir ("CPU süreleri GPU süreleri değildir").*

---

## 7. Kanıtlar ve Ekran Görüntüleri

- İzole Veritabanı: `.local-runtime/uat-demo/uat-demo.sqlite`
- Otonom Görev ve 7 Ajan 3D Sahne: `.playwright-mcp/page-2026-12-02T10-57-39-050Z.png`
- Şirket Kurulum Önizleme / Oluşturma: `.playwright-mcp/page-2026-12-02T10-52-17-175Z.png`

---

## 8. Önceliklendirilmiş Geliştirme Önerileri

1. **P1:** `Integration Hub` değişikliklerinin `Görevler` form state'ini anlık güncellemesi.
2. **P1:** Ofis alanı / kapasite sınırlarının çoklu oda ve 7–12 ajanlı şirketler için genişletilebilir hale getirilmesi.
3. **P2:** Özel rol/unvan desteği ve çoklu departmanlı şirket şablonları.
4. **P3:** `favicon.ico` eklenmesi ve `PCFSoftShadowMap` → `PCFShadowMap` geçişi.
