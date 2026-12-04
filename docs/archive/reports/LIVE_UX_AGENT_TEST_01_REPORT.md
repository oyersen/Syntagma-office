# SYNTAGMA — Live UX & Agent Test 01 Raporu

## 1. Ortam & Kaynak

- **Tarih:** 2026-12-03
- **Worktree / Dal / HEAD:** `..\Syntagma-final-uat` · `feature/agent-quality-engine` · `ccf13661db9b5199b914e4c8bf7bdc9a6a32b27f`
- **İzole Sunucu & Veritabanı:** `http://127.0.0.1:4189` · `.local-runtime\uat-ux-01\uat-ux-01.sqlite` (Node `v24.23.0`, mevcut `.env`, `data/` ve önceki raporlar/DB'ler korundu)
- **Modeller (`SYNTAGMA_MODEL_PROFILES`):** Yalnızca yerel Ollama `qwen2.5:7b` (`profile-qwen7b`) ve `qwen2.5-coder:7b` (`profile-coder7b`). Günlük limit (`20`) ve iş başı timeout (`90 sn`) değiştirilmedi.
- **Toplam Canlı Kullanım (`usage_log`):** `6` canlı çağrı · `4.346` girdi token · `1.486` çıktı token · `45.038 ms` toplam model süresi.

| Ajan | Profil / Model | Çağrı Sayısı | Girdi Token | Çıktı Token | Süre (ms) |
|---|---|---|---|---|---|
| CEO (`planner`) | `profile-qwen7b` (`qwen2.5:7b`) | 1 | `823` | `137` | `8.650` |
| Yazılım Mimarı (`maker`) | `profile-qwen7b` (`qwen2.5:7b`) | 2 (v1 + v2) | `495 + 557` | `422 + 486` | `7.653 + 8.714` |
| Geliştirme Uzmanı (`maker`) | `profile-coder7b` (`qwen2.5-coder:7b`) | 2 (v1 + v2) | `517 + 994` | `143 + 201` | `7.455 + 7.209` |
| Kalite Denetçisi (`reviewer`) | `profile-qwen7b` (`qwen2.5:7b`) | 1 | `960` | `97` | `5.357` |

---

## 2. Adım Sonuçları

| Adım | Konu | Statü | Gözlem / Kanıt |
|---|---|---|---|
| **Adım 1** | Şirket Kurulumu (`Company Builder`) | **PASS** | `Software Agency` şablonuyla `"Kuzey Lojistik Yazılım"` önizlendi ve kuruldu (`4 ajan · 1 oda`). |
| **Adım 2** | Model Atama (`Ajan yönetimi`) | **PASS** | 4 ajana UI üzerinden `profile-qwen7b` / `profile-coder7b` atandı (`qwen2.5:3b` kullanılmadı). |
| **Adım 3** | Proje & Bağımlı Görev Kurulumu | **PASS** | `File Workspace · TXT` açıldı; `"Sevkiyat Takip Modülü"` projesinde Görev 1 (`Hazır · 1`) ve Görev 2 (`Bağımlı · 1`) oluşturuldu. |
| **Adım 4** | Görev 1 AQE Sözleşmeli Çalıştırma | **PARTIAL** | `/api/project-tasks/:id/run` (`expectedJob: null`, `project_runs` seq `1`) ile `214bb283` çalıştırıldı; `v2` çıktıları kalite kapılarından geçti ancak 2. denetçi turu çağrı bütçesine (`ajan sayısı + 2 = 6`) sığmadığı için **`needs_review`** ile sonuçlandı. |
| **Adım 5** | Bağımlılık Kapısı & İnsan Kabulü | **BLOCKED** (Görev 2 için) | Kural gereği `needs_review` kilidi manuel aşılmadı; Görev 1 `İnceleme · 1` (`accepted_job: null`), Görev 2 `Bağımlı · 1` (`blocked`) olarak kaldı. `Agent Memory` adımına geçilmedi ve test durduruldu. |
| **Adım 6** | Görev 2 Bağımlılık Zinciri | **BLOCKED** | Görev 1 `completed` + kabul edilmediği için Görev 2 çalıştırılamadı. |

---

## 3. Teslimat Kalite Değerlendirmesi (Statik İnceleme, Kod Çalıştırılmadı)

- **`api-spec` JSON (Yazılım Mimarı — `4 / 5`):**
  - *v1:* `entities` (`Sevkiyat`, `Kalem`), `endpoints` ve `validationRules` alanlarını üretti fakat `content` alanını string yerine doğrudan nested JSON nesnesi olarak döndürdüğü için AQE validator (`Eksik, mükerrer veya beklenmeyen teslimat.`) tarafından reddedildi.
  - *v2:* Geçerli stringified JSON olarak düzeltildi; `sevk` ve `kalem` varlıkları, `/sevkler/{id}`, `/sevkler`, `/kalimler/{sevkId}` (küçük yazım hatası: `kalimler`) rotaları ve tiplenmiş doğrulama kuralları ile AQE `json-structure` kapısından geçti.
- **`validator-js` JavaScript (Geliştirme Uzmanı — `3 / 5`):**
  - *v1:* `node --check` syntax kapısından geçmesine rağmen içi boş stub fonksiyonlar (`// ... doğrulama`) ve var olmayan `require('validator-js')` içeriyordu — **syntax başarısı işlevsel doğruluk değildir** ilkesini doğrulayan tipik örnek.
  - *v2:* `output.stale` sonrası Mimari v2 bağlamıyla (`sevk`, `kalem`, `baslangicYeri`, `varisYeri`, `miktari`) tam uyumlu `Joi` doğrulama şemaları (`sevkSchema`, `kalemSchema`) üretti (`node --check` geçti; `joi` dış bağımlılığı gerektirir).
- **Reviewer Gerekçesi (`Kalite Denetçisi` — `4 / 5`):**
  - v1'deki boş `validator-js` döngülerini tespit edip `decision: "revise"` vermesi yerinde ve isabetliydi.

---

## 4. UX Sürtünmeleri & Ürün Boşlukları

1. **[P1 — Ürün/Entegrasyon Boşluğu] `Project Workspace` ↔ `Task Contract` / `Agent Memory` / `TXT Export` Kopukluğu:** `Project Workspace` ekranında görev başlatırken `Yeni yürütme modu` ve `Gerçek model onayı` var; ancak **`Task Contract` JSON girişi, `Agent Memory` seçimi ve `TXT dosyası olarak kaydet` seçenekleri UI'da bulunmuyor** (yalnızca `Görevler` sekmesinde var). API (`projects.prepare`) `contract` alanını desteklese de son kullanıcı arayüzden proje görevine AQE sözleşmesi giremiyor.
2. **[P1 — Bütçe/Orkestrasyon Sürtünmesi] `ajan + 2` Çağrı Bütçesinin 4 Ajanlı Revizyonda Yetmemesi:** 4 ajanlı (`CEO + 2 Maker + Reviewer`) akışta 1 revizyon + 1 bağımlı yeniden üretim toplam `6` çağrı tükettiği için (`4 + 2 = 6`), her iki `v2` teslimat da kalite kapısından geçtiği halde `Yenilenen teslimat ikinci denetçi turuna sığmadı.` mesajıyla `needs_review` oluyor ve hiçbir 4 ajanlı revizyonlu iş otomatik `completed` olamıyor.
3. **[P2 — UX/Erişilebilirlik] Gizli Sekme Panellerinin DOM'da Kalması:** Görünür olmayan sekmelerdeki ajan butonları DOM'da tutulduğu için otomatik/yardımcı araçlar görünürlük filtresi olmadan yanlış butonu hedefleyebiliyor.

---

## 5. Ürün Yetenekleri Karşılaştırması (Önceki `ccf1366` Raporuna Göre)

- **Aynı Kalan Güçlü Yetenekler:** `Company Builder` önizleme/kurulum akışı, `Project Workspace` Kanban bağımlılık kilidi (`Bağımlı · 1` / `İnceleme · 1`), `AQE` JSON/JS kalite kapıları, `output.stale` + `dependency.revalidated` bağımlı yeniden üretim ve `expectedJob` eşzamanlılık kilidi tutarlı biçimde çalıştı.
- **Yeni Ortaya Çıkan Gerçek Kullanıcı Sürtünmesi:** Proje görevi üzerinden doğrudan AQE `contract` ve `TXT Export`/`Memory` bağlama arayüzünün eksikliği ve 4 ajanlı ekipte revizyon sonrası 2. denetim için bütçe (`ajan + 2`) yetmemesi ilk kez uçtan uca `Project Workspace` akışında gözlemlendi.
- **İptal / Timeout Kanıtı (Tekrarlanmadı):** Önceki `ccf1366` koşusunda kullanıcı iptali (`67e4e4b1`, `cancelled` + token korumalı) ve gerçek timeout (`cb9d9371`, 1.2s `failed` + 12s geç yanıt karantinası) ayrı ayrı kanıtlanmıştır.
