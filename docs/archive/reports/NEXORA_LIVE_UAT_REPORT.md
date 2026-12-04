# NEXORA Digital — Yerel Ollama Gerçek Model Kullanıcı Kabul Raporu (Live UAT)

## 1. Yönetici Özeti

NEXORA Digital / Verde Coffee E-ticaret Platformu senaryosu, demo simülasyonu yerine **tamamen yerel Ollama inference** (`ENABLE_LIVE=1`, `SYNTAGMA_MODEL_PROFILES`) kullanılarak izole bir `start:v2` ortamında (`http://127.0.0.1:4186`, `.local-runtime/uat-live/uat-live.sqlite`) uçtan uca test edildi.

- **7/7 ajan** (`Atlas`, `Orion`, `Nova`, `Luna`, `Vega`, `Sirius`, `Iris`) kendi model profilleriyle (`qwen2.5:7b`, `qwen2.5-coder:7b`, `qwen2.5:3b`) gerçek Ollama `/api/chat` çağrıları yaptı (`10 canlı · 0 demo` çağrı, `0` bulut/ücretli API).
- **Orkestrasyon, bağlam aktarımı ve token muhasebesi** çalıştı; ancak küçük/orta boyutlu yerel modellerde **meta-vaat (placeholder) yanıtlar**, **eksik uzman delegasyonu**, **sahte UUID halüsinasyonu** ve **denetçinin (`Iris`) hatalı/yüzeysel çıktıları bile onaylaması** gibi önemli kalite bulguları tespit edildi.

---

## 2. Donanım ve Ollama Hazırlık Kontrolü

| Bileşen | Ölçülen Değer | Yeterlilik / Karar |
|---|---|---|
| CPU | Intel Core i7-13620H | Yeterli |
| RAM | 31.6 GiB (`33.925.144.576` byte) | Yeterli |
| GPU / VRAM | NVIDIA GeForce RTX 5050 (`8151 MiB` toplam, `6723 MiB` boş) | `qwen2.5:7b` (`4.7 GB`) ve `qwen2.5-coder:7b` (`4.8 GB` VRAM, %100 GPU) için yeterli; modeller sırayla VRAM'e yükleniyor |
| Disk (C:) | `1577.22 GB` boş | Yeterli |
| Ollama | `v0.40.19` (`127.0.0.1:11434`) | `qwen2.5-coder:7b` mevcuttu; `qwen2.5:7b` ve `qwen2.5:3b` resmi kaynaktan indirildi |
| Güvenlik / İzolasyon | `OPENROUTER_API_KEY` yok, `SYNTAGMA_EXEC_ENABLED=0`, `SYNTAGMA_MCP_ENDPOINTS=[]` | Bulut/ücretli fallback, MCP, GitHub research ve native CLI tamamen kapalı |

---

## 3. Ajan Bazlı Gerçek Model Ölçümleri (`usage_log` + `events`)

### İş 1: Genel Otonom Planlama & Delegasyon (`1b825802-7346-4a84-aaf0-b0e97b1b67ce`, 50 sn, `completed`)
| Ajan | Profil / Model | Rol | Girdi Token | Çıktı Token | Süre (ms) | Durum | Çıktı Kalitesi ve Gözlem |
|---|---|---|---|---|---|---|---|
| Atlas | `profile-atlas` / `qwen2.5:7b` | `planner` | `447` | `216` | `8.092` | `completed` | Geçerli delegasyon JSON'ı üretti; ancak **5 uzmandan yalnızca 4'ünü seçti (`Nova` atlandı)** ve alt görevleri soyut tanımladı. |
| Orion | `profile-orion` / `qwen2.5-coder:7b` | `maker` | `201` | `79` | `6.319` | `completed` | Teknik mimari yerine *"uzmanları seçip plan oluşturacağım"* şeklinde **meta-vaat** üretti. |
| Luna | `profile-luna` / `qwen2.5:3b` | `maker` | `348` | `105` | `2.756` | `completed` | Ekran tasarımı yerine *"tasarımcılarla görüşeceğim"* şeklinde **meta-vaat** üretti. |
| Sirius | `profile-sirius` / `qwen2.5:7b` | `maker` | `520` | `218` | `15.970` | `completed` | 6 maddelik QA kontrol listesi ve uygulama adımları üretti; ancak prompttan etkilenip **sahte `agentId` UUID'si** içeren JSON döndürdü. |
| Vega | `profile-vega` / `qwen2.5:3b` | `maker` | `842` | `202` | `3.309` | `completed` | Segmentasyon/SEO/E-mail maddelerine değindi ama *"görüşeceğim"* tonunda kaldı ve **sahte `agentId` UUID'si** döndürdü. |
| Iris | `profile-iris` / `qwen2.5:7b` | `reviewer` | `1.188` | `102` | `2.234` | `completed` | Yüzeysel çıktılara rağmen `{"decision":"approve"}` verdi (**revizyon tetiklenmedi**). |

### İş 2: Hedefli SQL + Express.js Kodlama & Denetim (`21b6111b-8814-46d5-b79f-faf377bf8536`, 70 sn, `completed`)
| Ajan | Profil / Model | Rol | Girdi Token | Çıktı Token | Süre (ms) | Durum | Çıktı Kalitesi ve Gözlem |
|---|---|---|---|---|---|---|---|
| Atlas | `profile-atlas` / `qwen2.5:7b` | `planner` | `322` | `106` | `2.135` | `completed` | `Orion` ve `Nova`'ya net görev dağıttı. |
| Orion | `profile-orion` / `qwen2.5-coder:7b` | `maker` | `217` | `1.048` | `26.341` | `completed` | Gerçek SQLite `CREATE TABLE sepet` ve `sipariş` şeması yazdı; ancak **`urunlar` tablosunu tanımlamadan FK verdi** ve tablo adında Türkçe `ş` kullandı. |
| Nova | `profile-nova` / `qwen2.5-coder:7b` | `maker` | `1.556` | `910` | `16.325` | `completed` | **Bağlam aktarımı doğrulandı:** Orion'un SQL çıktısını bağlam olarak aldı (`input_tokens: 1.556`) ve üzerine çalışır Express.js sepet/sipariş API kodu yazdı. |
| Iris | `profile-iris` / `qwen2.5:7b` | `reviewer` | `2.771` | `114` | `6.828` | `completed` | Tüm çıktıyı (`2.771` token) okudu ancak eksik `urunlar` tablosunu yakalamadan `"approve"` verdi. |

---

## 4. Teknik Doğrulama Özeti

- **Gerçek Ollama Kanıtı:** `usage_log` içinde tüm kayıtlar `live: 1`, `provider: 'profile-*'`; `ollama ps` ile `qwen2.5-coder:7b` (`4.8 GB`, `%100 GPU`) aktif gözlendi. Dashboard'da `10 canlı · 0 demo` doğrulandı.
- **Bağlam Aktarımı ve Handoff:** `handoff.requested` → `message.sent` → `message.received` → `agent.output` → `meeting.started` ("Denetim turu 1") → `review.decision` → `deliverable.ready` zinciri eksiksiz çalıştı.
- **Limit Koruması:** Günlük canlı limit `20` korundu (`10 / 20` kullanıldı).

---

## 5. Tespit Edilen Teknik Hatalar, Eksik Yetenekler ve Değerlendirme

1. **[Model/Prompt — Yüksek] Kısa Görevlerde Meta-Vaat (Placeholder) Üretimi:** `Atlas` somut çıktı formatı vermediğinde `qwen2.5:3b` ve `qwen2.5-coder:7b` iş yapmak yerine *"yapacağım/görüşeceğim"* yanıtı veriyor.
2. **[Model/Prompt — Yüksek] Denetçi (`Iris`) Aşırı İyimserliği:** `qwen2.5:7b` denetçi rolünde hem boş vaatleri hem eksik `FOREIGN KEY` içeren SQL'i `approve` etti; `revise` mekanizması ancak daha güçlü denetim promptu veya daha büyük modelle güvenilir tetiklenebiliyor.
3. **[Ürün/Orkestrasyon — Orta] Uzman Atama Garantisi Yok:** CEO planlamada eldeki tüm uygun uzmanları (`Nova` ilk görevde atlandı) kullanmak zorunda değil.
4. **[Ürün — Orta] `agentId` Şema Sızıntısı:** `Sirius` ve `Vega` yanıtlarında uydurma `agentId` JSON'ı üretti; uzman promptlarında JSON yerine doğrudan teslim formatı zorlanmalı.
5. **[Bilgi] VRAM Geçiş Maliyeti:** RTX 5050 (`8 GB` VRAM) üzerinde `qwen2.5:7b` ↔ `qwen2.5-coder:7b` ↔ `qwen2.5:3b` geçişleri sorunsuz çalıştı; ancak her model değişiminde soğuk yükleme gecikmesi (~2–6 sn) eklendi.

---

## 6. Kanıtlar

- İzole Canlı Veritabanı: `.local-runtime/uat-live/uat-live.sqlite`
- Yönetici Paneli (`10 canlı · 0 demo` kanıtı): `.playwright-mcp/page-2026-12-02T11-04-53-493Z.png`
