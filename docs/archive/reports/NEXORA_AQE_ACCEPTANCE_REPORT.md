# NEXORA Digital — Agent Quality Engine (AQE) Kabul Test Raporu

- **Tarih:** 2026-12-02
- **Dal / PR / HEAD:** `feature/agent-quality-engine` (PR `#23`, `HEAD`: `d2e02468a7229a05355d1e3857962f7d8fd4a04d`)
- **Test Ortamı:** Ayrı Git worktree (`..\Syntagma-aqe-uat`), izole Node.js `v24.23.0`, izole sunucu (`http://127.0.0.1:4187`, `.local-runtime/uat-aqe/uat-aqe.sqlite`), yerel Ollama `v0.40.19` (`127.0.0.1:11434`)
- **Modeller:** `Atlas` & `Sirius` & `Iris` (`qwen2.5:7b`), `Orion` & `Nova` (`qwen2.5-coder:7b`), `Luna` & `Vega` (`qwen2.5:3b`)
- **Referanslar:** `docs/AGENT_QUALITY_ENGINE.md`, `NEXORA_UAT_REPORT.md`, `NEXORA_LIVE_UAT_REPORT.md`, `NEXORA_INTELLIGENCE_BENCHMARK.md`

---

## 1. Test Senaryoları Özeti

| Test ID | Senaryo | Statü | Gerçek Model / Sistem Kanıtı |
|---|---|---|---|
| **AQE-UAT-01** | Windows uyumluluğu & Çekirdek QA | **PARTIAL** | `check-sources` (`146/0`), `beta-smoke` (`qa-reports/run-peENnK`) ve tüm AQE/QA-023 testleri dahil `239/251` test geçti (`9` POSIX testi atlandı). Ancak `test/local-qa.test.mjs` içindeki **3 Windows 8.3 kısa yol hatası** (`Error: Git depo kökü gerekli.`, `tools/local-qa.mjs:19:81`) bu dalda da devam ediyor. |
| **AQE-UAT-02** | Gerçek şirket orkestrasyonu (7 ajan, Ollama) | **PASS** | 7/7 ajan (`Atlas`, `Sirius`, `Orion`, `Nova`, `Luna`, `Vega`, `Iris`) gerçek Ollama çağrılarıyla çalıştı (`4789d197-eb01-44db-b1eb-b944315d502c`, 125 sn). |
| **AQE-UAT-03** | Task Contract | **PASS** | Geçersiz sözleşme `422` (`Görev sözleşmesi metin listesi geçersiz.`) ile reddedildi. Geçerli `contract` (`job_contracts` tablosu + `contract.created` olayı) CEO planlaması, tüm uzman atamaları ve revizyon turlarında `acceptanceCriteria` değişmeden korundu. |
| **AQE-UAT-04** | Coverage Validator | **PASS** | Önceki UAT'ta `Nova`'yı atlayan `Atlas`, `requiredExperts` sözleşmesiyle **5/5 uzmanı** (`Orion`, `Sirius`, `Nova`, `Luna`, `Vega`) eksiksiz plana dahil etti (`%100` uzman kapsaması). |
| **AQE-UAT-05** | Quality Gates | **PARTIAL** | **Gerçek Model:** `Sirius` (`markdown`) ve `Nova` (`javascript`, `node --check` `syntax-only`) `ok: true` geçti. `Iris` (`qwen2.5:7b`) kararının `review.overridden` ile kalite kapısı tarafından aşılması gerçek modelde kanıtlandı. Ancak `qwen2.5-coder:7b` (`Orion`) ve `qwen2.5:3b` (`Vega`) JSON çıktısını ` ```json ... ``` ` markdown fence içine sardığı için AQE zarf parser'ı tarafından reddedildi (`Uzman teslimatı geçerli JSON zarfı değil.`), bu yüzden gerçek model üzerinden SQL FK gate'ine ulaşamadan zarf katmanında durdu. **Fixture Kanıtı:** `AQE-03/04`, `AQE-04/05`, `QA-023-01`, `QA-023-02` deterministik testleri (`node --test` içinde) geçersiz SQL FK, geçersiz JS/JSON ve model `approve` override senaryolarını geçti. |
| **AQE-UAT-06** | Bağımlı çıktı revizyonu (`stale`) | **PASS** | `1d1e0ed8-623b-4dda-a32f-e20e67015d55` ve `4789d197` görevlerinde `Orion` v2 üretilince bağımlı uzmanlar (`Nova`, `Sirius`, `Luna`, `Vega`) `output.stale` ile işaretlendi; `Nova` v2 güncel bağlamla yeniden üretildi (`dependency.revalidated`), doğrulama geçmeyince görev `completed` olmadan `task.needs_review` durumuna alındı. |
| **AQE-UAT-07** | Workflow Inspector | **PASS** | `GET /api/jobs/:id` (`200 OK`) ile `job`, `contract`, `events` (54 olay: `plan.created`, `validator.result`, `output.version`, `output.stale`, `review.overridden`, `dependency.revalidated`) ve `usage` (token & süre) kayıtları doğrulandı; UI'da `Task Contract (isteğe bağlı JSON)` alanı ve `İnceleme bekliyor` durumları gözlendi. |
| **AQE-UAT-08** | Karşılaştırmalı Benchmark | **PASS** | Aşağıdaki Bölüm 2'de `NEXORA_INTELLIGENCE_BENCHMARK.md` ile karşılaştırıldı. |

---

## 2. Karşılaştırmalı Benchmark (`NEXORA_INTELLIGENCE_BENCHMARK.md` vs. AQE)

| Ölçüt | Önceki Sürüm (`release/v1-beta-local-only`) | AQE (`feature/agent-quality-engine`) | Değerlendirme |
|---|---|---|---|
| **Uzman kapsama oranı** | `4 / 5` (%80 — ilk canlı UAT'ta `Nova` atlandı) | `5 / 5` (%100 — `requiredExperts` ile zorunlu) | **İyileşme:** Coverage Validator atlamayı engelledi. |
| **Hatalı teslimatların engellenmesi** | Yok (denetçi `Iris` eksik `urunlar` FK'lı SQL'i onayladı) | `review.overridden` + `validator.result (ok:false)` ile engellendi (`needs_review`) | **İyileşme:** Fail-closed kapı çalıştı. |
| **Çıktı doğruluğu & zarf uyumu** | Serbest metin/kod bloğunda Orion SQL (%100 `sqlValid`), Nova JS (%100 `syntaxValid`) | Nova JS (`ok: true`), Sirius Markdown (`ok: true`); **Orion (`qwen2.5-coder:7b`) ve Vega (`qwen2.5:3b`) ` ```json ` fence nedeniyle reddedildi** | **Gerileme / Yeni Risk:** Açık sözleşme JSON zarfı parser'ı kod modellerinin ` ```json ` sarmasını tolere etmiyor. |
| **Başarılı revizyon oranı** | 1 tur revizyon + 2. turda `needs_review` (talimat çakışması nedeniyle) | `review.overridden` sonrası `Orion` ve `Nova` yeniden üretildi (`v2`), ancak Orion ` ```json ` fence'i koruduğu için `needs_review` ile bitti | **Kısmi:** Orkestrasyon revizyon + `stale` yeniden üretim mekanizması çalıştı, model zarf uyumu başarısız oldu. |
| **Meta-vaat & JSON sızıntısı** | Soyut görevlerde meta-vaat + `Sirius`/`Vega`'da sahte `agentId` JSON'ı | `Sirius` ve `Nova` temiz teslimat üretti; `Luna` (`qwen2.5:3b`) eksik teslimat `id`'si nedeniyle reddedildi | **İyileşme:** Sahte `agentId` sızıntısı sözleşme zarfıyla yakalandı. |
| **Token tüketimi (Orion + Nova)** | `Orion`: `326` in / `259` out; `Nova`: `494` in / `1.241` out | `Orion`: `533` in / `143` out (v1); `Nova`: `537` in / `1.213` out (v1) | Sözleşme talimatları `Orion` girdi tokenını `~+200` artırdı. |
| **Yanıt süresi** | 6 ajan otonom: `50s`; Orion+Nova: `7.1s` + `21.1s` | 7 ajan otonom (revizyonlu): `125s`; Orion+Nova (revizyonlu): `80s` | Ek sözleşme, validator ve revizyon turları nedeniyle toplam süre uzuyor. |
| **3D Sahne (7 ajan FPS / CPU / RAM)** | Demo 7 ajan: `59.9 FPS`, `1.4 ms` ort. CPU, `16.6 MB` Heap | AQE 7 ajan: `56.9 FPS`, `5.3 ms` ort. CPU, `9.4 ms` tepe, `375` draw call, `43.432` üçgen, `15.92 MB` Heap | Benzer/stabil; GPU süresi doğrudan ölçülemedi. |

---

## 3. Gerçek Model vs. Fixture Ayrımı ve Kök Neden Bulguları

1. **[Platform — Yüksek] JSON Zarf Parser'ının Markdown Code Fence (` ```json `) Toleransı Yok:** `qwen2.5-coder:7b` (`Orion`) ve `qwen2.5:3b` (`Vega`) açıkça *"backtick veya ` ```json ` kullanma"* talimatına rağmen yanıtlarını ` ```json { "deliverables": [...] } ``` ` olarak sardı. İçerik geçerli JSON olmasına rağmen AQE validator `Uzman teslimatı geçerli JSON zarfı değil.` hatasıyla reddetti; bu yüzden gerçek model üzerinden SQL FK doğrulama katmanına geçilemedi (SQL FK kapısı `AQE-03/04`, `QA-023-01` fixture testlerinde doğrulandı).
2. **[Windows — Yüksek] `tools/local-qa.mjs` 8.3 Kısa Yol Hatası Devam Ediyor:** `feature/agent-quality-engine` dalında da `test/local-qa.test.mjs` (3 test) aynı nedenle başarısız.
3. **[Bilgi] 3B Modellerde Zarf Uyumu Zayıf:** `Luna` (`qwen2.5:3b`) ve `Vega` (`qwen2.5:3b`) yapılandırılmış `deliverables` zarfına uymakta `7B` modellere göre belirgin biçimde zorlandı.
