# SYNTAGMA — Token Efficiency Baseline & Director Checkpoint (2026-12-04)

> **Amaç:** `Token Efficiency & Context Lifecycle Protocol` kapsamında başlangıç transcript ölçümlerini saklamak ve Director oturumunu (`511K` context) güvenle yenilemek için tekil checkpoint kaydı.

---

## 1. Başlangıç Referans Ölçümü (2026-12-04 `transcript.jsonl`)
> Not: Cache read tüketimi doğrudan kota veya ücret karşılığı değildir; farklı karmaşıklıktaki görevler doğrudan eşdeğer kabul edilmez. Tam model string'i ve ayrı `reasoning_tokens` sayacı JSONL'de bulunmamaktadır.

| Oturum | Adım | Araç | `input_tokens` | `output_tokens` | `cache_read_tokens` | Maks Bağlam |
|---|---:|---:|---:|---:|---:|---:|
| `lead-developer` (`75469424`) | 442 | 895 | 2.604.954 | 600.518 | 109.324.713 | 510.221 |
| `director` (`73e67e1a`) | 240 | 373 | 4.981.177 | 269.455 | 46.684.793 | 511.013 |
| `local-tester` (`6ce2603d`) | 80 | 54 | 340.870 | 27.482 | 3.860.692 | 92.197 |
| `ui_old` (`432e51f9`) | 15 | 21 | 239.728 | 26.634 | 792.583 | 93.215 |
| `ui_pilot` (`c70c0e68`) | 5 | 5 | 34.746 | 5.304 | 91.842 | 30.647 |

- **Sonraki 3 Karşılaştırılabilir Görev İçin İzlenecekler:** `input`, `output`, `cache_read`, maks context, planner adımı, araç çağrısı, hata/revizyon sayısı, görev süresi, kalite/QA sonucu.

---

## 2. Director Güvenli Checkpoint (Oturum Yenileme Devir Kaydı)

- **Kalıcı Rol & Yetkiler:** AI Project Director (rutin operasyon, görev sözleşmeleri, `docs/project-governance` commit/push; kod yazma/merge/yayın/ücretli işlem yasak).
- **Aktif Dal & SHA Durumu:**
  - `release/v1-beta-local-only`: `95a9173`
  - `feature/agent-quality-engine` (`PR #23`): `08ede92` (Windows `full` QA + Ollama `qwen2.5-coder:7b` `completed` kanıtlı; Independent QA & PO merge açık)
  - `feature/ld-pilot-01`: `2a6936f` (Independent QA açık)
  - `feature/multi-office-architecture`: `c5ebf03` (`MO-01..08` push edildi; Independent QA, Linux QA, cutover, PO kabul açık)
  - `feature/ui-core-01` (**İzole Worktree'de Aktif — Push Edilmedi**): `f420fbf` kaynak + `9bdea95` kanıt (`run-FI9cMi/report.json` `12/12` PASS; worktree: `subagent-Lead-Developer-Competence-Pilot-lead-developer-db6deee9`)
- **Tamamlananlar & Bekleyenler:** `MO-01..08` tamamlandı; `UI-CORE-01` `lead-developer` tarafından bitirildi. **Bekleyen sıradaki işlem:** `UI-CORE-01` (`f420fbf` / `9bdea95`) Director diff incelemesi + `local-tester` bağımsız doğrulaması → `origin/feature/ui-core-01` fast-forward push; ardından `lead-developer` için yeni temiz oturumda (`MO-08` sonrası/`AD-UI-02`/`Model Hub`) devam.
- **İlgili Kararlar:** `ADR-001..016`, `SYNTAGMA_AI_GOVERNANCE_FRAMEWORK.md`, `SUBAGENT_REGISTRY.md`, `DEVELOPER_HANDOVER.md`.
- **Açık Riskler:** Director (`511K`) ve `lead-developer` (`510K`) yüksek context nedeniyle bu checkpoint sonrası taze oturuma geçirilmelidir.


---

## 3. Güncel Ölçüm & Checkpoint (2026-12-04 — Platform Integration & Bağımsız GUI Sohbet Modeli)

### Token Efficiency Ölçümü (`lead-developer` @ `77057785` — `PUSH-UI-CORE-01` + `PLAT-INT-01`)
| Oturum | Adım | Araç | `input_tokens` | `output_tokens` | `cache_read_tokens` | Maks Bağlam | QA Sonucu |
|---|---:|---:|---:|---:|---:|---:|---|
| `lead-developer` (`77057785`) | 103 | 164 | 1.261.057 | 121.179 | 21.448.080 | 442.711 | `12/12 PASS` (`run-706z7g`) |

- `maxCtx` (`442.711`) > `200K` eşiği aşıldığı için `PLAT-INT-01` sonrası oturum güvenli şekilde kapatılmıştır.

### CLI Event Bridge Ar-Ge Kaydı (Operasyonel Kullanıma Alınmadı)
- **Fizibilite & Pilot:** `agy.exe` (`1.5.24`) kuruldu; `event-bridge-pilot.mjs` (`brain/9628cbfb-.../scratch/`) ile `ConvA` (`77578559...`) ↔ `ConvB` (`9d908e81...`) arasında `--dry-run` (`0` çağrı) ve `--live` (`2` çağrı, `DUPLICATE_IGNORED` + `LOOP_BLOCKED`, Gemini 5-Saatlik kota `73% → 72%`) **PASS** verdi.
- **Karar:** `Antigravity.exe` (`~/.gemini/antigravity/`) ile `agy` CLI (`~/.gemini/antigravity-cli/`) ayrı depolar kullanmaktadır; ayrıca `agy -p` her soğuk turn'de `~14,5K` sabit sistem/araç/MCP taban yükü taşıdığından kaynak verimliliği yetersiz bulunmuştur. Operasyonel kullanıma alınmayacak, yalnız Ar-Ge kaydı olarak korunacaktır.

### Aktif Dal & Çalışma Modeli Durumu
- **Çalışma Modeli:** Bağımsız GUI sohbet tabanlı modele dönüldü (Director, Lead Developer, Local Tester, UI/UX Engineer bağımsız GUI sohbetlerinde çalışır; rutin operasyonlarda subagent kullanılmaz).
- **Güncel SHA'lar:**
  - `origin/feature/ui-core-01`: `9bdea95` (kaynak `f420fbf`; `run-FI9cMi` & `local-tester` `run-XknJWC` `12/12 PASS`)
  - `origin/integration/platform-v1`: `263e789` (merge `c655a81`, kaynak `6f5e014`; `run-706z7g` & `local-tester` `run-KFTJeF` `12/12 PASS` + yerel Ollama `qwen2.5-coder:7b` `completed`)
- **Açık Kapılar & Sıradaki Adım:** `integration/platform-v1` (`263e789`) Independent QA ve Ürün Sahibi kabulü tamamlandıktan sonra yeni bağımsız GUI `lead-developer` sohbetinde `AD-UI-02` (`1e3adc2` referans alınarak), ardından `F-024 Model Hub` geliştirilecektir.
