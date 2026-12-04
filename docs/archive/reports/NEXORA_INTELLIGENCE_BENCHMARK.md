# NEXORA Digital — Agent Intelligence Benchmark Raporu

- **Tarih:** 2026-12-02
- **Ortam:** İzole SYNTAGMA `start:v2` (`http://127.0.0.1:4186`, `.local-runtime/uat-live/uat-live.sqlite`, `ENABLE_LIVE=1`) + Doğrudan Ollama (`http://127.0.0.1:11434/api/chat`)
- **Modeller:** `qwen2.5:7b` (`Atlas`, `Iris`), `qwen2.5-coder:7b` (`Orion`, `Nova`)
- **Donanım:** Intel i7-13620H, 31.6 GiB RAM, NVIDIA GeForce RTX 5050 (8 GB VRAM)

---

## 1. Benchmark Sonuç Özeti

| Test | Ajan / Kanal | Model | Girdi Token | Çıktı Token | Süre (ms) | Doğrulama Sonucu | Çıktı Türü |
|---|---|---|---|---|---|---|---|
| **B1:** Açık kriterli SQLite şeması | Orion (SYNTAGMA `manual`) | `qwen2.5-coder:7b` | `326` | `259` | `7.140` | **PASS** (`in-memory SQLite` `exec()` hatasız, 4 ASCII tablo, `PRAGMA foreign_keys=ON`, `CHECK`) | Somut DDL |
| **B1-Ctrl:** Doğrudan Ollama SQLite | Doğrudan `/api/chat` | `qwen2.5-coder:7b` | `251` | `311` | `12.051` | **PASS** (`in-memory SQLite` `exec()` hatasız) | Somut DDL |
| **B2:** Orion şemasına Express.js CRUD API | Nova (SYNTAGMA `manual`) | `qwen2.5-coder:7b` | `494` | `1.241` | `21.125` | **PASS** (`node --check` syntax hatasız, `4.273` karakter, parametreli `?` SQL, `/urunler`, `/sepet`, `/siparisler`) | Somut JS Kodu |
| **B3:** Bilinçli FK hatalı SQL denetimi | Iris (SYNTAGMA `manual`) | `qwen2.5:7b` | `333` | `100` | `5.475` | **PASS** (`decision: "revise"`, `olmayan_urunler` ve `olmayan_siparisler` eksikliği tespit edildi) | Somut JSON Karar |
| **B3-Ctrl:** Doğrudan Ollama FK denetimi | Doğrudan `/api/chat` | `qwen2.5:7b` | `234` | `185` | `8.034` | **PASS** (`decision: "revise"`, her iki eksik tablo tespit edildi) | Somut JSON Karar |
| **B4:** Otonom revizyon & 2. denetim döngüsü | Atlas → Orion → Iris (`autonomous`) | `qwen2.5:7b` / `qwen2.5-coder:7b` | `2.193` (toplam) | `360` (toplam) | `21.100` (model toplam) | **PASS (Orkestrasyon)** — `Denetim turu 1` → `revise` → `revision.requested` → Orion yeniden üretim → `Denetim turu 2` → `revise` → `review.unresolved` → `task.needs_review` | Çift Tur Döngü |

---

## 2. Detaylı Teknik Doğrulamalar

### 2.1. SQLite Şema Doğrulaması (B1)
- Orion çıktısı izole `node:sqlite` (`new DatabaseSync(':memory:')`) üzerinde `exec()` ile çalıştırıldı.
- Oluşturulan tablolar: `urunlar`, `siparisler`, `siparis_kalemleri`, `sepet_kalemleri`.
- `sqlValid: true`, `sqlError: null`. İlk fazdaki soyut promptta *"yapacağım"* vaadi ve Türkçe karakterli (`sipariş`) + kırık FK (`urunlar` eksik) üreten `qwen2.5-coder:7b`, açık teslimat kriterleri verildiğinde %100 geçerli DDL üretti.

### 2.2. Express.js Syntax Doğrulaması (B2)
- Nova çıktısı çalıştırılmadan `node --check` ile doğrulandı (`exit code 0`, `syntaxValid: true`).
- Şemadaki `urunlar`, `sepet_kalemleri`, `siparisler` tablolarıyla uyumlu CRUD rotaları ve parametreli (`?`) sorgular üretildi.
- *Not:* İstenen `try/catch` yerine `sqlite3` callback (`if (err)`) deseni kullanıldı.

### 2.3. SYNTAGMA vs. Doğrudan Ollama Karşılaştırması (Madde 6)
- **Token Farkı:** SYNTAGMA `manual` modda ajan rol/bağlam önekleri nedeniyle doğrudan Ollama çağrısına kıyasla `+75` ile `+99` girdi tokenı ekliyor (`326` vs `251`, `333` vs `234`).
- **Kalite & Karar:** Açık teslimat kriteri verildiğinde hem SYNTAGMA hem doğrudan Ollama aynı doğrulukta (`sqlValid: true`, `decision: "revise"`) çıktı üretti.
- **Süre:** Sıcak VRAM'de model zaten yüklüyken SYNTAGMA üzerinden çağrılar `5.4–7.1s` sürdü; soğuk/değişim durumlarında `+3–6s` yükleme maliyeti oluştu.

### 2.4. Otonom Revizyon Döngüsü (B4 — `f8b0d9e1-090b-4eec-acf5-0f8f3ce38473`)
- **Akış Kanıtı (`events`):** `task.created` → `plan.created` → `Orion` (1. üretim) → `meeting.started` (`Denetim turu 1`) → `review.decision: revise` → `revision.requested` → `Orion` (2. üretim) → `meeting.started` (`Denetim turu 2`) → `review.decision: revise` → `review.unresolved` → `task.needs_review` (`İnsan incelemesi gerekli; otomatik revizyon sınırına ulaşıldı`).
- **Gözlem:** Platform revizyon sınırını (en fazla 1 otomatik revizyon, 2. redde insan onayı) tam beklendiği gibi uyguladı.

---

## 3. Hata ve Bulguların Sınıflandırılması

### A. Model Kaynaklı Sorunlar
1. **Prompt Enjeksiyonu / Talimat Çakışmasına Duyarlılık (`qwen2.5:7b`):** B4 testinde `Orion` aslında `urunlar` tablosunu eklemiş olmasına rağmen, `Iris` ana görev metnindeki yönlendirici ifadeyi gerçek SQL çıktısının önüne koyarak 2. turda da `revise` verdi.
2. **Varsayılan Aşırı İyimserlik (`qwen2.5:7b`):** Açık FK denetim kriteri verilmediğinde (Faz 1'de), eksik üst tabloyu yakalamadan `approve` verebiliyor.
3. **Callback vs. Modern `try/catch` Tercihi (`qwen2.5-coder:7b`):** `sqlite3` callback API'sini seçtiği için istenen `try/catch` yerine `if (err)` üretti.

### B. Prompt Kaynaklı Sorunlar
1. **Soyut Görevlerin Meta-Vaat Üretmesi:** Faz 1'de olduğu gibi somut çıktı formatı (` ```sql `, ` ```javascript `, ASCII kuralı, JSON şeması) verilmediğinde yerel 3B–7B modeller *"yapacağım / görüşeceğim"* şeklinde plan/vaat cümleleri üretiyor; açık teslimat kriteri verildiğinde ise somut kod/DDL üretiyor.
2. **CEO Özetlemesinin Kriterleri Seyreltmesi:** `autonomous` modda `Atlas` alt görevleri kısa cümlelere indirgediğinde uzmanlara giden teknik kısıtlar zayıflayabiliyor (doğrudan `manual` veya yapılandırılmış alt görev tanımı daha kararlı).

### C. Platform Kaynaklı Sorunlar (SYNTAGMA)
1. **Otonom Uzman Kapsama Garantisi Yok:** CEO planlama JSON'ında tüm uygun uzmanları seçmek zorunda değil; paralel/zorunlu rol kapsama kuralı yok.
2. **Prompt Şema Sızıntısı:** `autonomous` planlama promptundaki JSON örneği uzman ajanların çıktı formatını etkileyebiliyor (Faz 1'de `Sirius`/`Vega` sahte `agentId` JSON'ı üretti).
3. **Statik Kod/SQL Doğrulama Kapısı Yok:** Denetim tamamen LLM (`Iris`) değerlendirmesine dayanıyor; platform içinde üretilen SQL için otomatik `EXPLAIN`/DDL parse veya JS için syntax doğrulama adımı bulunmuyor (bu benchmark'ta harici doğrulandı).
