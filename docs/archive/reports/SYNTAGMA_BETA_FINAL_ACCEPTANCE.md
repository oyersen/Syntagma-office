# SYNTAGMA Office — Windows & Ollama Final Acceptance Report

- **Tarih:** 2026-12-03
- **Repo / Dal / PR:** `https://github.com/oyersen/Syntagma-office.git` · `feature/agent-quality-engine` · PR `#23`
- **Test Edilen HEAD:** `ccf13661db9b5199b914e4c8bf7bdc9a6a32b27f`
- **İzole Worktree:** `..\Syntagma-final-uat` (mevcut `Syntagma-office`, `.env`, `data/` ve önceki raporlar korundu)
- **Ortam:** Windows 11 (`win32`), İzole Node.js `v24.23.0` (`npm 11.21.3`), Sistem Node `v26.12.1`, Git `2.56.0.windows.3`, Playwright `1.58.0` / Chromium `145.0.7632.6`, Ollama `v0.40.19` (`qwen2.5:7b`, `qwen2.5-coder:7b`, `qwen2.5:3b`)
- **Donanım:** Intel Core i7-13620H, 31.6 GiB RAM, NVIDIA GeForce RTX 5050 (`8151 MiB` VRAM)

---

## 1. Nihai Kabul Kararı: **CONDITIONAL / OPEN (Beta Kabulü Açık Bırakıldı)**

- **Windows Yerel Altyapı & Tarayıcı QA:** **PASS** — Önceki 3 Windows 8.3 kısa yol hatası giderilmiş; `qa:local -- --core`, tam `qa:local` (8/8 Chromium), `beta:prepare`, `beta:launch`, portable paket (`start-syntagma.cmd`), ACL ve backup/restore tamamen geçmiştir.
- **Gerçek Yerel Ollama Kabulü:** **PARTIAL** — AQE mekanizmaları (`contract`, `coverage`, JSON fence normalizasyonu, SQL FK kapısı, `review.overridden`, `stale` yeniden üretim, iptal sonrası geç yanıt karantinası) gerçek Ollama çağrılarıyla doğrulanmıştır; ancak 7 ajanlı ve 5 ajanlı uçtan uca Ollama koşularında küçük/orta yerel modeller (`qwen2.5:3b` `Luna` teslimat ID/zarf hatası, `qwen2.5-coder:7b` `Orion` desteklenmeyen SQL sütun tanımı) nedeniyle nihai `completed` durumu henüz gerçek modellerle elde edilememiştir (`needs_review` ile güvenli durmuştur).

---

## 2. Windows Kabulü Test Matrisi (HEAD `ccf1366`)

| Test / Kapı | Statü | Kanıt / Çıktı |
|---|---|---|
| `npm.cmd run qa:local -- --core` | **PASS** | `syntax`: `148/0`; `node --test`: `255 PASS / 0 FAIL / 9 SKIPPED` (POSIX izin/symlink); `beta-smoke`: PASS (`..\Syntagma-final-uat\qa-reports\run-uw5EH0\report.json`). Önceki 3 Windows 8.3 kısa yol hatası tamamen çözüldü. |
| `npm.cmd run qa:local` (Tam QA) | **PASS** | `@playwright/test@1.58.0` + Chromium `145.0.7632.6` kuruldu; `syntax`, `255` Node testi, `beta-smoke` ve **8/8 Playwright Chromium suite'i** geçti (`..\Syntagma-final-uat\qa-reports\run-EJGig3\report.json`). |
| `npm.cmd run beta:prepare` | **PASS** | `qa-reports\run-Ju9NU1`, `.env` ve `data/` hazırlandı (`exit code 0`). |
| `npm.cmd run beta:launch` | **PASS** | `127.0.0.1:4180` üzerinde dinlemeye geçti (`Listen`). |
| Windows Portable Paket (`portable.mjs build`) | **PASS** | `..\Syntagma-portable-test` (`72` dosya) üretildi; `start-syntagma.cmd` ile `HTTP 200` döndü. |
| Windows ACL (`icacls`) | **PASS** | `Syntagma-portable-test`, `.env` ve `data` üzerinde yalnızca `NT AUTHORITY\SYSTEM`, `BUILTIN\Administrators` ve mevcut kullanıcı (`BIM\okan.yersen`) tam yetkili; `Users`/`Everyone` yok. |
| Login / Görev / Workflow Inspector / Mobil / Logout | **PASS** | `admin` girişi, `CEO · Otonom delegasyon` demo görevi, Workflow Inspector (`contract.created`, `plan.created`, `handoff`, `message`), `390x844` mobil menü (`overflowX: false`) ve `Çıkış yap` sonrası `/api/me` `401` doğrulandı. |
| POSIX İzin & Symlink Testleri (9 test) | **SKIPPED** | Windows dosya sistemi nedeniyle `node --test` içinde `9` POSIX testi otomatik atlandı (`# SKIP`). |

---

## 3. Gerçek Ollama Kabulü vs. Sentetik Fixture Ayrımı (Port `4188`, `ENABLE_LIVE=1`)

### 3.1. Gerçek Model Test Sonuçları
| Doğrulama Alanı | Statü | Gerçek Model Kanıtı |
|---|---|---|
| Task Contract & Zorunlu Uzman Kapsaması | **PASS** | 7 ajanlı NEXORA koşusunda (`8ef70aa3-174d-4d4a-b8a8-0478713dfda9`, 112s) `Atlas` (`qwen2.5:7b`) 5/5 zorunlu uzmanı (`Sirius`, `Orion`, `Nova`, `Luna`, `Vega`) kapsadı. |
| JSON Fence Normalizasyonu & Yapılandırılmış Mod | **PASS** | `Orion` (`qwen2.5-coder:7b`) ve `Nova` `raw-json` / tek fence normalizasyonuyla geçerli zarf üretti (`rawSha256` = `normalizedSha256` olayları kaydedildi). |
| SQL Foreign Key Kalite Kapısı | **PARTIAL** | `8ef70aa3` koşusunda `Orion` `urunlar`, `sepet`, `siparisler`, `siparis_urunleri` tabloları ve `3` FK ile ilk turda **PASS** (`mode: static-only`). Ancak `129bb9a0` koşusunda `Orion` AQE'nin sınırlı gramerinde desteklenmeyen sütun tanımı ürettiği için `Desteklenmeyen SQL sütun tanımı.` ile reddedildi. |
| JavaScript Syntax & API Uyumu | **PASS** | `Nova` (`qwen2.5-coder:7b`) 1. turda syntax hatasından yakalandı (`review.overridden`), 2. turda geçerli Express.js koduyla `syntax-only` **PASS** aldı. *(Not: AQE statik JS doğrulaması yalnız syntax kontrolü yapar; API/SQL semantik uyumu model bağlamına bağlıdır.)* |
| Reviewer Onayı & Sınırlı Revizyon & Stale | **PASS** | `Nova` v2 sonrası bağımlı `Luna` ve `Vega` çıktıları `output.stale` oldu; `Luna` yeniden üretildi (`dependency.revalidated`), bütçe/hata nedeniyle `completed` engellenip `task.needs_review` verildi. |
| İptal Sonrası Geç Yanıt Karantinası | **PASS** | Canlı `Nova` görevi (`67e4e4b1-4203-41f6-9c5a-f0eb7ea8b3b0`) 2.5s sonra `/cancel` ile iptal edildi (`200 {"status":"cancelling"}`). Ollama 16.7s sonra `1.004` çıktı tokenı döndürmesine rağmen görev `cancelled` kaldı (`agent.output` yazılmadı) ve `usage_log` tokenları (`116` in / `1.004` out) korundu. |
| Nihai Gerçek Model `completed` Durumu | **FAIL / OPEN** | `8ef70aa3` (7 ajan) `Luna` (`qwen2.5:3b`) teslimat ID hatasından, `129bb9a0` (5 ajan) `Orion` SQL gramer kısıtından `needs_review` ile sonlandı; tam uçtan uca gerçek model `completed` henüz elde edilemedi. |

### 3.2. Sentetik Negatif Fixture Kanıtı (`node --test` içinde)
- `AQE-03/04`, `AQE-04/05`, `AQE-08`, `AQE-09`, `QA-023-01`, `QA-023-02`, `QA-023-03` deterministik fixture testlerinin tamamı geçti (`255/255` aktif test). Model `approve` kararını aşan bad-SQL engeli ve geç yanıt karantinası fixture'larda deterministik olarak doğrulandı.

---

## 4. Performans, Model Kullanımı ve Kurtarma

### 4.1. 3D Sahne Performansı (3, 7 ve 12 Ajan)
| Ajan Sayısı | Ölçülen FPS | Hedef FPS | Ort. CPU Kare | Tepe CPU Kare | Draw Call | Üçgen | JS Heap (RAM) | GPU / VRAM (RTX 5050) |
|---|---|---|---|---|---|---|---|---|
| **3 ajan** *(önceki ölçüm)* | `29.9` / `61` | `30` | `1.6–1.7 ms` | `2.9–3.3 ms` | `65–164` | `6.240–18.372` | `10.62 MB` | — |
| **7 ajan** (`4188`) | `30.1` | `30` | `4.8 ms` | `7.8 ms` | `375` | `43.432` | `19.17 MB` | `qwen2.5:7b` aktifken `5791 / 8151 MiB` VRAM |
| **12 ajan** (`4188`) | `29.9` | `30` | `5.6 ms` | `10.2 ms` | `605` | `73.552` | `12.69 MB` | — |

### 4.2. Önceki Windows ve Ollama Sonuçlarıyla Karşılaştırma
| Ölçüt | Önceki (`95a9173` / `d2e0246`) | Final (`ccf1366`) | Değişim |
|---|---|---|---|
| `qa:local -- --core` (Windows) | **FAIL** (3× 8.3 kısa yol hatası) | **PASS** (`255/255`, 9 POSIX skip) | **Çözüldü** |
| `qa:local` Tam Chromium (8 suite) | Çalıştırılmadı | **PASS** (`8/8` Chromium) | **Yeni Kanıt** |
| `beta:prepare` & `beta:launch` | `local-qa` hatasıyla duruyordu | **PASS** | **Çözüldü** |
| Portable Paket + `start-syntagma.cmd` | Test edilmemişti | **PASS** (`72` dosya, `HTTP 200`, private ACL) | **Yeni Kanıt** |
| Ollama JSON Fence Uyumu (`Orion`) | ` ```json ` nedeniyle reddediliyordu | İlk turda **PASS** (`tables: 4, FK: 3`) | **Çözüldü** |
| İptal / Geç Yanıt Karantinası | Test edilmemişti | **PASS** (`cancelled` korundu, `1004` out token kaydedildi) | **Yeni Kanıt** |

### 4.3. Sentetik SQLite Backup / Verify / Restore Drill (`tools/backup.mjs`)
- **Kaynak:** `.local-runtime\uat-final-live\uat-final-live.sqlite` (gerçek kullanıcı verisine dokunulmadı)
- **Create & Verify:** `364.544` byte, `sha256: e6a59d3665ee79550d04032c66c44233bb1d759b4cbfd74d6e378c259c07e6db` — **PASS**
- **Restore (ayrı hedef `.local-runtime\uat-restore-test`):** `sessionsCleared: true`, `unfinishedInterrupted: true`, `bytes: 364544` — **PASS**

---

## 5. Tespit Edilen Bulgular

| Bulgu ID | Öncelik | Alan | Açıklama ve Yeniden Üretim Adımları |
|---|---|---|---|
| **FND-001** | **Yüksek** | Ollama / AQE | **3B Model (`qwen2.5:3b`) Zarf Kimliği Hatası:** `8ef70aa3` koşusunda `Luna` (`qwen2.5:3b`) `deliverables` içindeki `id: "ux"` eşleşmesini üretemediği için (`Eksik, mükerrer veya beklenmeyen teslimat.`) görev `needs_review` oldu. **Repro:** `4188` üzerinde 7 ajanlı `contract` (`lunaId` -> `format: markdown, id: ux`) ile `autonomous` görev başlatın. |
| **FND-002** | **Orta** | SQL Gate | **Sınırlı SQL Grameri Reddi:** `129bb9a0` koşusunda `Orion` (`qwen2.5-coder:7b`) geçerli olabilecek SQLite sütun tanımı üretmesine rağmen `Desteklenmeyen SQL sütun tanımı.` nedeniyle 2 turda da reddedildi. **Repro:** `129bb9a0` (`4188` DB `events` seq `113`, `144`). |
| **FND-003** | **Orta** | Windows / Runtime | **Node 26 Reddi (`beta-launch.mjs`):** Sistemde kurulu Node `v26.12.1` ile `npm.cmd run beta:prepare` / `beta:launch` reddediliyor (`Node.js 22.16+ veya 24 LTS gerekli.`); izole Node `v24.23.0` gerektiriyor. |
| **FND-004** | **Düşük** | Frontend / Konsol | **İlk Açılış Konsol Hataları:** Giriş öncesi `GET /api/me` (`401`), eksik `GET /favicon.ico` (`404`) ve Three.js `PCFSoftShadowMap` deprecation uyarısı sürüyor. |
