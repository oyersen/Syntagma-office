# SYNTAGMA — Mimari

## Tarihsel v0.1 tasarımı

Aşağıdaki v0.1 bölümü ilk MVP'nin tasarım ve API kaydıdır; güncel beta uygulamasının envanteri değildir. Özellikle JSON store, 2.5D arayüz, tek operatör ve sabit üç aşama ifadeleri v2 için kullanılmaz. ADR-006–009 tarihsel bağlam; güncel kararlar için [DECISIONS.md](DECISIONS.md) geçerlidir.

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

## Önceki v2 AQE eki (korunan kayıt; teknik kabul bekliyor)
`workforce.mjs` kuyruk, canlı çağrı bütçesi, iptal ve kayıt sınırlarını korur. `task-contract.mjs` isteğe bağlı görev sözleşmesini doğrular; `autonomous.mjs` CEO planını ve sınırlı revizyonu yürütür; `quality-gates.mjs` üretim çıktısını çalıştırmadan biçim/şema/syntax açısından denetler. Sözleşme `job_contracts` tablosunda atomik, olaylar `events` tablosunda ve token/süre verisi `usage_log` tablosunda saklanır. V2 görev geçmişi Workflow Inspector ile bunları okur; mevcut ortak yerel workspace RBAC sınırı geçerlidir. SQL statik kontrol ve JS syntax işlevsel veya güvenlik kabulü değildir. AGENT_QUALITY_ENGINE.md ayrıntıyı ve kanıt sınırını açıklar.

## Güncel v2 yerel beta mimarisi — 2026-12-02, kaynak `0acc0c1`

Bu bölüm gerçek kaynak ağacının belgesel eşlemesidir; yeni ürün testi veya nihai kabul değildir. Başlangıç için `npm run start:beta` → `tools/start-beta.mjs` → `src/v2/server.mjs`; doğrudan geliştirme girişi `npm run start:v2`. Paket ESM'dir, uygulama HTTP sunucusu Node.js üzerinde `127.0.0.1:4180` varsayılanıyla çalışır. Beta Node kabul aralığı maintained 22.x (22.16+) veya 24.x; `package.json` içindeki genel `>=22.13.0` sınırı tek başına beta kabul aralığı değildir. Tarayıcıda `public/v2/` modülleri ve yerel `three@0.183.2` dosyaları kullanılır. React/Ant Design ve Claw3D çalışma zamanı mevcut v2 UI değildir.

```mermaid
flowchart LR
  U[Tarayıcı: public/v2<br/>Three.js 3D ofis ve paneller] -->|aynı köken HTTP /api| S[src/v2/server.mjs<br/>Node.js ESM, loopback]
  S --> B[İstek politikası ve auth<br/>origin/host, JSON, oturum, RBAC]
  B --> C[Company Builder / registry<br/>şirket, oda, ajan]
  B --> P[Projects ve Integration Hub<br/>proje, dosya, GitHub, MCP, execution]
  B --> W[Workforce<br/>kuyruk, bütçe, iptal, timeout]
  W --> A[AQE<br/>contract, autonomous, quality gates]
  W --> M[Agent Memory<br/>kapsam ve sürüm kontrolü]
  W --> R[Sağlayıcı adaptörleri<br/>demo varsayılan, canlı kapalı]
  C --> D[(Yerel SQLite WAL)]
  P --> D
  W --> D
  A --> D
  M --> D
  S --> H[Dashboard ve Workflow Inspector verisi]
  H --> D
  R -. yalnız açık izinli canlı kullanım .-> X[Harici/yerel model veya native worker]
```

| Katman | Güncel sorumluluk ve kaynak | Kapsam sınırı |
|---|---|---|
| HTTP ve güvenlik | `src/v2/server.mjs`, `request-policy.mjs`, `auth.mjs`, `registry.mjs`: statik allowlist, loopback/köken, oturum, ADMIN/OPERATOR/VIEWER, giriş limiti ve yönetim uçları | Ortak yerel workspace; tenant izolasyonu yok. Prompt güvenlik sınırı değildir. |
| Kalıcılık | `src/v2/db.mjs` (`node:sqlite`, WAL, foreign keys); `tools/backup.mjs` ayrı yedek/doğrulama/kurtarma | `openDb` yeniden açılışta yarım işleri `interrupted` yapar. Sentetik restore gerçek kullanıcı cutover kabulü değildir. |
| 3D istemci | `public/v2/scene.js`, `office-view.js`, `room-geometry.js`, `avatar-rig.js`, `avatar-motion.js`, `app.js` ve paneller; yerel Three.js | Tek ortak ofis geometrisi; çoklu ofis/oda instance izolasyonu yok. Görsel/performance kabulü ayrı. |
| Şirket ve proje | `company.mjs` şablon/preview/install; `projects.mjs` proje, görev bağımlılığı, run ve kabul; `public/v2/company-builder.js`, `project-panel.js` | Şablonlu beta akışı; tam Office/Workflow Studio değildir. |
| İşgücü ve AQE | `workforce.mjs`, `operations.mjs`, `task-contract.mjs`, `autonomous.mjs`, `response-normalizer.mjs`, `quality-gates.mjs`; `public/v2/job-history.js` | Sıralı CEO → uzman → denetçi akışı; tam DAG/paralel/hibrit ve isteğe bağlı CEO yok. SQL statik, JS syntax kontrolü sınırlıdır. |
| Hafıza ve entegrasyon | `memory.mjs` workspace/agent/company kapsamı ve sürüm; `integrations.mjs` TXT export; `github-research.mjs`, `mcp.mjs`, `execution.mjs`; ilgili `public/v2/` panelleri | Web Research/REST katalogda uygulanmadı. MCP yalnız desteklenen salt okunur şema; execution onaylı sabit kod ve Linux Docker koşuluna bağlı. Canlı erişim varsayılan kapalı. |
| Sağlayıcı | `src/providers.mjs`, `provider-extra.mjs`, `native-runtime.mjs`, `native-cli.mjs` ve `provider-health.mjs` | Demo varsayılan. Gerçek hesap/CLI/Ollama/Windows kabulü açık; otomatik ücretli fallback yok. |

### Veri akışı ve kalıcılık

```mermaid
flowchart TD
  UI[Company Builder / Project / Task UI] --> API[HTTP API + oturum/RBAC]
  API --> CP[company / projects / workforce]
  CP --> DB[(SQLite: companies, agents,<br/>projects, project_tasks, jobs)]
  CP --> CT[Task Contract doğrulaması]
  CT --> JC[(job_contracts)]
  CT --> RUN[CEO planı → uzmanlar → AQE → reviewer]
  RUN --> EV[(events: plan, çıktı sürümü,<br/>bağımlılık, gate, revizyon)]
  RUN --> US[(usage_log: çağrı, token, durum)]
  RUN --> OUT[(jobs / project_runs / artifacts)]
  DB --> VIEW[State / Dashboard / Workflow Inspector]
  JC --> VIEW
  EV --> VIEW
  US --> VIEW
  OUT --> VIEW
  DB --> BACK[Yerel backup → verify → ayrı hedefe restore]
  JC --> BACK
  EV --> BACK
  US --> BACK
```

`/api/project-tasks/:id/run` sözleşmeyi `projects.prepare` üzerinden workforce'a iletir; geçersiz sözleşme kuyruğa alınmadan reddedilir. `/api/jobs/:id` kayıtlı sözleşme, olay ve kullanım satırlarını döndürür; `job-history.js` Inspector olarak gösterir. Seçilen hafıza sürümü ve ekip erişimi model çağrısından önce yeniden doğrulanır. `events` görev yaşam döngüsü kanıtıdır; `audit` yönetim eylemlerini tutar. İndirilebilir artifact yalnız tamamlanmış görevden ve etkinleştirilmiş export politikasından üretilir. SQLite yedeği kaynak dosyanın üzerine restore edilmez.

### Görev yaşam döngüsü

```mermaid
stateDiagram-v2
  [*] --> queued: submit / sözleşme doğrulandı
  queued --> running: tek aktif iş kuyruğa alındı
  queued --> cancelled: kuyruk iptali
  running --> cancelled: iptal isteği / çağrı sonuçlandı
  running --> failed: sağlayıcı, timeout veya bütçe hatası
  running --> needs_review: AQE kapısı/revizyon çözülemedi
  running --> completed: manuel akış bitti veya otonom teslimat/reviewer kapıları geçti
  queued --> interrupted: yeniden başlatma
  running --> interrupted: yeniden başlatma
  cancelled --> [*]
  failed --> [*]
  needs_review --> [*]
  completed --> [*]
  interrupted --> [*]
```

Otonom akışta isteğe bağlı Task Contract `job_contracts` içine iş oluşturmayla aynı işlemde kaydedilir. CEO planı zorunlu uzmanları kapsar; uzman teslimatları sürüm, bağımlılık ve statik kalite kapılarından geçer. Üst çıktı revize olursa bağlı çıktı `stale` olur; bütçe içinde yenilenemeyen veya ikinci incelemesi bitmeyen görev `needs_review` kalır. Model reviewer başarısız zorunlu kapıyı aşamaz. `workforce.mjs` çağrı bütçesi, günlük canlı limit, iptal ve varsayılan 90 saniye runtime timeout sınırını uygular; geç timeout yanıtı görev/teslimat/usage kaydını canlandıramaz. Sağlayıcı abort'u yok sayarsa alt işi fiziksel olarak sürme riski vardır. Arayüz olay/kayıtlardan durumu okur; animasyon tek başına iş kanıtı değildir.

### Devir ve kabul sınırı

[DEVELOPER_PLAYBOOK.md](DEVELOPER_PLAYBOOK.md) başlangıç ve yetki; [FEATURE_MATRIX.md](FEATURE_MATRIX.md) F-001–023 kod envanteri; [TEST_MATRIX.md](TEST_MATRIX.md) SHA'lı kanıt; [KNOWN_ISSUES.md](KNOWN_ISSUES.md) açık boşluklar; [AGENT_QUALITY_ENGINE.md](AGENT_QUALITY_ENGINE.md) AQE sözleşmesi; [SECURITY_AUDIT.md](SECURITY_AUDIT.md) güvenlik ayrıntısı; [ROADMAP.md](ROADMAP.md) aşamalar için esas kayıtlardır. Kod varlığı bağımsız QA veya nihai ürün kabulü anlamına gelmez. Gerçek Windows, Ollama, kullanıcı verisi kurtarma, güvenlik/performance ve lisans kapıları açık kalır.

F-020 ayrı fazın ofis/instance hedef modeli ve uygulama sınırları [MULTI_OFFICE_ARCHITECTURE.md](MULTI_OFFICE_ARCHITECTURE.md) içindedir. MO-01/02 altyapısı ayrı geliştirme dalındadır; yukarıdaki v2 beta haritası tarihsel bazdır.

MO-01 tarihsel geçiş adımı: `src/v2/office-migration.mjs` sabit varsayılan ofis ve yedi ana tablo için `office_*` üyelik kayıtlarını sürümlü transaction ile ekler. Mevcut v0 dosya `tools/migrate-office.mjs` ile doğrulanmış yedek ve ayrı hedefe taşınmadan uygulama açılışında reddedilir. Hedef bileşik FK ve sunucu kapsamı MO-02'de ayrıca uygulandı; agent prototip/instance ayrımı MO-03/04'te bekler. ADR-015 onaylı sınırları kaydeder.

MO-02 adımı: `src/v2/office-scope-migration.mjs` v1 üyeliklerini 20 tablonun `office_id` sütunlarına, benzersiz bileşik anahtarlara ve çapraz tablo bileşik FK'lere dönüştürür. `src/v2/office-scope.mjs` ve `server.mjs` kimlik doğrulamasından sonra ofis bağlamını çözer; parametresiz legacy API `default` ofistir. `tools/migrate-office-scope.mjs` v1 dosyasını doğrulanmış backup ve ayrı hedef üzerinden v2'ye taşır; otomatik yerinde yükseltme yoktur. Ofis metadata yaşam döngüsü ADMIN/audit kapsamındadır. Diğer ofiste veri yolları henüz kapalıdır; 3D, company, projects, workforce, AQE, memory ve araç modülleri ikinci ofise açılmadı. Global bütçe/tek kuyruk korunur. Bu tenant izolasyonu değildir.
