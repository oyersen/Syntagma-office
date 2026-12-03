# SYNTAGMA — Developer Handover Package (`DEVELOPER_HANDOVER.md`)

> **Amaç:** Antigravity `lead-developer` rolü için tek giriş noktası. Mevcut resmi belgeleri tekrar etmez, referanslar ve **doğrulanmış gerçek durum** ile **doğrulanmamış geliştirici beyanlarını** ayırır.

---

## 1. Zorunlu Başlangıç Referansları (Tekil Kaynaklar)
Kodlama öncesi yalnızca ilgili görev modülü + aşağıdaki çekirdek belgeler esas alınır:
- **Kurallar & Süreç:** `AGENTS.md`, `docs/DEVELOPMENT_RULES.md`, `docs/ZERO_COST_DEVELOPMENT.md` (`ADR-010`), `docs/governance/SYNTAGMA_AI_GOVERNANCE_FRAMEWORK.md`, `docs/governance/SUBAGENT_REGISTRY.md`
- **Mimari & Kararlar:** `docs/ARCHITECTURE.md`, `docs/REQUIREMENTS.md`, `docs/DECISIONS.md` (`ADR-001..016`), `docs/ROADMAP.md`
- **Durum & Kanıt:** `docs/HANDOVER.md`, `docs/PROJECT_STATE.md`, `docs/TEST_MATRIX.md`, `docs/QA_REPORT.md`, `docs/DEVELOPMENT_LOG.md`
- **Aktif Modül Belgeleri:** `docs/MULTI_OFFICE_ARCHITECTURE.md` (`F-020`), `docs/AGENT_QUALITY_ENGINE.md` (`F-023`), `docs/MODEL_HUB.md` (`F-024`), `docs/design/SYNTAGMA_DESIGN_VISION.md`

---

## 2. Doğrulanmış Durum vs Geliştirici Beyanı (`LD-01`)

| Hat / Dal | Doğrulanmış Gerçek SHA (GitHub) | Doğrulanmış Durum | Doğrulanmamış Beyan / Fark |
|---|---|---|---|
| `release/v1-beta-local-only` | `95a9173` | Ana beta referansı | — |
| `feature/agent-quality-engine` (`PR #23`) | `08ede92` (kaynak: `4624d5a`) | `AQE-10`, `AQE-11`, `PW-01` push edildi; Windows `Node v24.23.0` tam QA (`12/12`) + yerel Ollama (`qwen2.5-coder:7b` `completed`) geçti (`WIN_AQE_PW01_ACCEPTANCE.md`). | Bağımsız QA ve PO merge kararı açık. |
| `feature/multi-office-architecture` | `54a000c` (kaynak: `803ee4c`) | `MO-01..04` push edildi ve Linux exact-head QA (`284/284`, `8/8`) geçti. | Codex'in `MO-05` (`84f6630`) yerel commit beyanı GitHub'a **push edilmedi** ve erişilebilir değil; `MO-05` doğrulanmış `54a000c` tabanından yürütülür. |
| `docs/model-hub-plan` | `6560e96` | `F-024` / `ADR-016` tasarım planı | Kodlama başlamadı. |
| `docs/project-governance` | `a478873`+ | Yönetişim, tasarım vizyonu, `SUBAGENT_REGISTRY.md` | — |

### Dal Bütünleştirme Notu
`origin/feature/agent-quality-engine` (`08ede92`) ve `origin/feature/multi-office-architecture` (`54a000c`) dallarının ortak tabanı `ccf1366`'dır. `AQE-10/11` + `PW-01` (`08ede92`) henüz `feature/multi-office-architecture` dalına aktarılmamıştır; mevcut geliştirme dallarının tarihçesi bozulmadan ileride kontrollü bütünleştirme planlanacaktır.

---

## 3. Değişmez Geliştirme Kuralları
- **Teknoloji:** Saf Node.js ESM (`node:sqlite`, `node:http`, `node:crypto`), tarayıcı ESM + vanilla CSS + sabit `three@0.183.2`. Yeni npm paketi, derleyici veya framework yasak.
- **Maliyet & Güvenlik:** `ADR-010` (sıfır ek ücret, AI credit overage yok, ücretli fallback yok, canlı model çağrısı yok); loopback `127.0.0.1`, RBAC, `BEGIN IMMEDIATE`, `textContent` XSS koruması.
- **Çalışma Alanı & Dal:** Yalnız izole Git worktree (`Syntagma-office` ana dizinine yazılmaz); tek dal tek yazıcı; `main`/`release` merge ve `force push` yasak.
- **QA Kapısı:** İzole `Node v24.23.0` (`.local-runtime\node-v24.23.0-win-x64`) üzerinde exact-head `npm.cmd run qa:local` + ayrı kanıt commit'i. İlk başarısız koşu silinmez; mevcut testler silinmez/gevşetilmez.
