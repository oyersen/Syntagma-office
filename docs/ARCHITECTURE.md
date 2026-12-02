# SYNTAGMA — Mimari v0.1
## Sistem
Yerel tek operatör. Browser (HTML/CSS/JS, özgün 2.5D ofis) → Node HTTP API → Office orchestrator → Provider adapters → OpenClaw Gateway / Gemini API / Claude API. JSON store kalıcı görev kaydıdır. UI 1.5 saniye polling ile sunucu durumundan türetilir.
```mermaid
flowchart LR
  UI[Ofis UI] --> API[HTTP API]
  API --> O[Orchestrator]
  O --> S[Local JSON store]
  O --> P[Provider adapters]
  P --> G[OpenClaw Gateway]
  P --> A[Gemini / Anthropic API]
  G --> C[Codex / Claude / Gemini]
```
## Modüller
- src/server.mjs: loopback HTTP, statik allowlist, origin/host denetimi, JSON sınırı.
- src/office.mjs: sabit üç aşamalı iş akışı, tek aktif görev, onay, sağlayıcı yönlendirme.
- src/providers.mjs: demo ve gerçek adaptörler, 90 saniye istek süresi, yeniden deneme yok.
- src/store.mjs: atomik dosya değiştirme, yeniden başlatmada yarım işlerin interrupted durumu.
- public: tarayıcıya sır gönderilmez; model çıktısı textContent olarak gösterilir.
## İş akışı
Atlas (planner) → Nova (maker) → Iris (reviewer). Bir önceki adımların metin çıktıları sonraki role bağlam olarak iletilir. Her adım ayrı session etiketi alır. Denetim aşaması LLM önerisidir, doğruluk garantisi değildir. Gerçek çağrı başarısız olursa sonraki adımlar atlanır; otomatik ücretli tekrar/fallback yoktur.
## API
GET /health, GET /api/state, POST /api/tasks {task,providers:{planner,maker,reviewer},confirmLive}. 202 kabul; 400 geçersiz görev/sağlayıcı; 409 aktif görev veya dolu arşiv; 403 yabancı origin/host.
## Sınırlar
Çok kiracılı güvenlik, gerçek zamanlı WebSocket, serbest ajan-ajan görüşmesi, dosya üretimi/komut yürütme, Claw3D runtime protokolü ve gerçek 3D bu sürümde yoktur. OpenClaw'ın Gateway tokenı operatör yetkisidir: yalnızca özel, sandbox'lı yerel gateway kullanılır. Prompt talimatları güvenlik sınırı değildir. API sağlayıcılarına görev verisi aktarılır. Birden fazla Node süreci aynı depoyu açmamalıdır.

## 2026-12-02 — Sürüm notu
Bu belge tarihsel v0.1 temelini korur. Güncel yerel beta kapsamı için V2_IMPLEMENTATION.md, INTEGRATED_ACCEPTANCE.md, VISION.md, FEATURE_MATRIX.md, PROJECT_STATE.md ve DECISIONS.md (ADR-010/011) kullanılır. Mevcut kod varlığı nihai kabul değildir; önceki maliyet/CI veya gerçek hesap beklentileri ADR-010'a tabidir.

## AQE / v2 ek mimari (ürün sahibi onaylı, teknik kabul bekliyor)
`workforce.mjs` kuyruk, canlı çağrı bütçesi, iptal ve kayıt sınırlarını korur. `task-contract.mjs` isteğe bağlı görev sözleşmesini doğrular; `autonomous.mjs` CEO planını ve sınırlı revizyonu yürütür; `quality-gates.mjs` üretim çıktısını çalıştırmadan biçim/şema/syntax açısından denetler. Sözleşme `job_contracts` tablosunda atomik, olaylar `events` tablosunda ve token/süre verisi `usage_log` tablosunda saklanır. V2 görev geçmişi Workflow Inspector ile bunları okur; mevcut ortak yerel workspace RBAC sınırı geçerlidir. SQL statik kontrol ve JS syntax işlevsel veya güvenlik kabulü değildir. AGENT_QUALITY_ENGINE.md ayrıntıyı ve kanıt sınırını açıklar.
