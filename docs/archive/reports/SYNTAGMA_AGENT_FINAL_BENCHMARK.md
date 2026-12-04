# SYNTAGMA — Agent Intelligence Final Benchmark

- **Tarih:** 2026-12-03
- **Dal / PR / HEAD:** `feature/agent-quality-engine` · PR `#23` · `ccf13661db9b5199b914e4c8bf7bdc9a6a32b27f`
- **Ortam:** İzole final UAT (`..\Syntagma-final-uat`, Node `v24.23.0`, port `4188`, `.local-runtime\uat-final-live\uat-final-live.sqlite`), yerel Ollama `v0.40.19`
- **Donanım:** Intel Core i7-13620H, 31.6 GiB RAM, NVIDIA GeForce RTX 5050 (`8151 MiB` VRAM)

---

## 1. Görev `129bb9a0-36a7-4599-8ca5-468ff59b7d0b` İncelemesi (`Sirius + Orion + Nova + Iris`)

*(Not: İstemde son 3 karakter `577` olarak anılan kaydın veritabanındaki tam UUID'si `129bb9a0-36a7-4599-8ca5-468ff59b7d0b`'dir.)*

- **Nihai Durum:** `needs_review` (`İnsan incelemesi gerekli; otomatik revizyon sınırına ulaşıldı.`)
- **Teslimatlar & Kalite Kapıları:**
  - `Sirius` (`qwen2.5:7b`, `reqs`): `markdown` — **PASS** (`453` in / `129` out, `2.46s`). `urunlar`, `sepet`, `siparisler`, `kategoriler` için PK/FK gereksinimleri üretti.
  - `Orion` (`qwen2.5-coder:7b`, `schema`): `sql` — **FAIL (v1 & v2)** (`Desteklenmeyen SQL sütun tanımı.`). Hem v1 (`579` in / `216` out, `6.97s`) hem v2 (`639` in / `244` out, `7.42s`) çıktılarında `siparis_tarihi DATETIME NOT NULL` gibi AQE'nin sınırlı DDL gramerinde desteklenmeyen sütun tanımı kullandığı için statik SQL kapısından geçemedi. Ayrıca v1'de `kategoriler` tablosunu tanımlamadan `FOREIGN KEY (kategori_id) REFERENCES kategoriler (kategori_id)` yazdı; v2'de `kategoriler` tablosunu sona ekledi.
  - `Nova` (`qwen2.5-coder:7b`, `api`): `javascript` — **PASS (v1 & v2)** (`585` in / `1.322` out, `22.64s`; v2: `610` in / `1.281` out, `22.26s`). `node --check` syntax kapısından geçti.
- **SQL/API Semantik Uyumu:** `Nova` v2 kodu (`sqlite3` + `express`), `Orion` v2 şemasındaki 4 tablo (`urunlar`, `sepet`, `siparisler`, `kategoriler`) ve tüm sütun adlarıyla (`urun_id`, `urun_adi`, `fiyati`, `kategori_id`, `sepet_id`, `kdar`, `kullanici_id`, `siparis_id`, `siparis_tarihi`, `kategori_adi`) **birebir uyumlu** CRUD endpoint'leri üretti.
- **Reviewer (`Iris`, `qwen2.5:7b`) Kararı:** `decision: "revise"` (`2.259` in / `132` out, `6.46s`). `Iris`, v1'deki eksik `kategoriler` tablosunu ve `Nova` v1'deki eksik HTTP 500 hata yönetimini **gerçekten yakaladı** (`Nova` v2'de `res.status(500).json(...)` eklendi). Ancak `Orion` v2 SQL kapısını geçemediği için `review.overridden` / `review.unresolved` ile `needs_review` verildi.

---

## 2. `Luna` (`qwen2.5:3b`) Başarısız Teslimat Analizi (`8ef70aa3-174d-4d4a-b8a8-0478713dfda9`)

- **Atanan Sözleşme & Prompt Beklentisi:**
  - `Yalnızca JSON teslimat zarfı döndür: {"deliverables":[{"id":"teslimat-id","content":"içerik"}]}. Sana ait teslimatlar: [{"id":"ux","format":"markdown","maxBytes":32768,...}]`
  - **Beklenen `deliverable ID`:** `"ux"`
- **Üretilen Çıktılar (`agent.output`):**
  - **Tur 1 (`seq 40`, `994` in / `38` out, `2.49s`):** `{"deliverables":[{"id":"teslimat-id","content":"UI/UX akışı için markdown tasarımı"}]}` → Prompt örneğindeki placeholder `"teslimat-id"` metnini birebir kopyaladı ve içerik olarak kısa vaat/özet yazdı.
  - **Tur 2 (`seq 81`, `2.161` in / `233` out, `3.73s`):** `{"deliverables":[{"id":"teslimat-id1",...}, ..., {"id":"teslimat-id5",...}]}` → 5 adet uydurma ID üretti.
- **Kalite Kapısı Sonucu (`seq 43`, `seq 84`):** `{"ok":false,"reason":"Eksik, mükerrer veya beklenmeyen teslimat."}` — AQE her iki turda da hatalı ID'yi doğru biçimde reddetti.

---

## 3. `Luna` Model Yükseltme Deneyi (`qwen2.5:3b` → `qwen2.5:7b`)

- **Ön Gözlem (Planlama Kararsızlığı):** `Luna = qwen2.5:7b` ile ilk iki denemede (`b6b62f63` 8s, `9f7d829c` 4s) `Atlas` (`qwen2.5:7b`) yalnızca 1 adımlı (`Sirius`) plan ürettiği için Coverage Validator `CEO planında zorunlu uzman veya teslimat eksik.` diyerek fail-closed `failed` verdi.
- **Tam 5 Uzmanlı Koşu (`b73b03e7-a1b8-49a5-a48f-638ee3e00e9f`, 109s):**
  - `Luna` (`qwen2.5:7b`, `seq 221`): `{"deliverables":[{"id":"ux","content":"# Luna UI/UX Ekran Akışı\n\n## Ana Sayfa..."}]}` üretti (`1.875` in / `267` out, `8.47s`). **Beklenen `id: "ux"` ve zengin Markdown ilk turda `ok: true` geçti.**
  - Aynı koşuda `Sirius` (`ok: true`) ve `Nova` (`ok: true`, v1 & v2) geçti; ancak `Orion` (`Desteklenmeyen SQL sütun kısıtı.`) ve `3B` olarak bırakılan `Vega` (`qwen2.5:3b`, `Eksik, mükerrer veya beklenmeyen teslimat.`) takıldığı için nihai durum `needs_review` oldu.

---

## 4. Karşılaştırmalı Benchmark (`8ef70aa3` vs. `b73b03e7`)

| Ölçüt | Baz Koşu (`8ef70aa3`, `Luna=qwen2.5:3b`) | Deney Koşusu (`b73b03e7`, `Luna=qwen2.5:7b`) |
|---|---|---|
| **Zorunlu uzman kapsaması** | `5 / 5` (%100) | `5 / 5` (%100; önceki 2 denemede `Atlas` 1/5 döndüğü için `failed`) |
| **JSON & teslimat sözleşmesi uyumu** | `3 / 5` ilk tur (`Sirius`, `Orion`, `Vega` geçti; `Nova` syntax, `Luna` ID hatası) | `3 / 5` ilk tur (`Sirius`, `Nova`, **`Luna` geçti**; `Orion` SQL kısıt, `Vega` 3B ID hatası) |
| **Luna teslimat kalitesi** | **FAIL** (`"id":"teslimat-id"`, 38 token) | **PASS** (`"id":"ux"`, 6 ekranlı Markdown akışı, 267 token) |
| **SQL & JS kalite kapıları** | `Orion` SQL PASS (3 FK); `Nova` v1 FAIL → v2 PASS | `Orion` SQL FAIL (v1 & v2 `sütun kısıtı`); `Nova` v1 & v2 PASS |
| **SQL/API semantik uyumu** | `Nova` v2 Express.js CRUD kodu `Orion` şemasıyla uyumlu | `Nova` v1 & v2 Express.js CRUD kodu üretildi |
| **Revizyon sayısı** | `1` (Nova v2 + Luna v2) | `1` (Orion v2 + Nova v2) |
| **Stale çıktı durumu** | `Luna` ve `Vega` `output.stale` işaretlendi; `Luna` yeniden üretildi (`fail`), `Vega` bütçe nedeniyle stale kaldı | `Nova`, `Luna` ve `Vega` `output.stale` işaretlendi; `Nova` yeniden üretildi (`ok:true`), `Luna`/`Vega` bütçe nedeniyle stale kaldı |
| **Reviewer (`Iris`) kararı** | `revise` → `review.overridden` → `review.unresolved` | `revise` → `review.overridden` → `review.unresolved` |
| **Nihai görev durumu** | `needs_review` | `needs_review` |
| **Toplam Token & Süre & VRAM** | `10.762` in / `2.756` out · `112s` · `5791 / 8151 MiB` VRAM | `14.441` in / `2.805` out · `109s` · aynı RTX 5050 (`qwen2.5:7b` ↔ `coder:7b` ↔ `3b`) |

---

## 5. Gerçek Timeout vs. Kullanıcı İptali Ayrımı

| Senaryo | Görev ID | Mekanizma ve Gözlenen Davranış | Token Muhasebesi (`usage_log`) |
|---|---|---|---|
| **Kullanıcı İptali** | `67e4e4b1-4203-41f6-9c5a-f0eb7ea8b3b0` | Canlı `Nova` görevi 2.5s sonra `POST /api/jobs/:id/cancel` (`200 {"status":"cancelling"}`) ile iptal edildi. Ollama 16.7s sonra `1.004` tokenlık yanıt dönse bile görev `cancelled` kaldı; `agent.output` yazılmadı. | **Korundu:** `status: completed`, `input_tokens: 116`, `output_tokens: 1004` kaydedildi. |
| **Gerçek Timeout** | `cb9d9371-30e9-4918-a65d-884f7cb87463` | İzole `createWorkforce(..., { callTimeout: 1200 })` ile gerçek Ollama `qwen2.5:7b` çağrısı 1.2s'de `Sağlayıcı zaman aşımı.` ile `failed` oldu. 12s beklendikten sonra geç yanıtın görev durumunu veya olayları (`eventsCount: 4`, teslimat yok) **değiştirmediği** doğrulandı. | `status: failed`, `input_tokens: null`, `output_tokens: null` (zaman aşımı sonrası `accepting=false` ile geç usage yazımı engellendi). |

---

## 6. Genel Sonuç

1. `qwen2.5:3b` (`Luna`, `Vega`) yapılandırılmış `deliverables` JSON ID eşleşmesinde güvenilir değildir; `Luna`'nın `qwen2.5:7b`'ye yükseltilmesi `id: "ux"` ve teslimat kalitesini doğrudan %0'dan %100'e çıkarmıştır.
2. `qwen2.5-coder:7b` (`Orion`) AQE'nin sınırlı DDL gramerinde desteklenmeyen sütun tipi/kısıtı (`DATETIME` vb.) ürettiğinde 2 turda da takılmaktadır; buna karşın `Nova` Express.js CRUD API kodları `Orion` tablo/sütunlarıyla yüksek semantik uyum göstermiştir.
3. AQE kalite kapıları, `stale` izleme, iptal token koruması ve timeout sonrası geç yanıt karantinası tüm testlerde deterministik ve güvenli çalışmıştır.
