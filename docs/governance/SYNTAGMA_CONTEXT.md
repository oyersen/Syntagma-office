# SYNTAGMA — Teknik ve Ürünsel Bağlam Referansı (`SYNTAGMA_CONTEXT.md`)

> **Belge Statüsü (Yönetişim Referans Özeti — Resmi Tekil Kaynak `docs/*.md` Yerine Geçmez):**
> - **Son Güncelleme:** 2026-12-03 (`docs/project-governance` konsolidasyonu)
> - **Kaynak Depo:** `https://github.com/oyersen/Syntagma-office.git`
> - **Taban ve Güncel Uzak Dal Özeti:** Taban `release/v1-beta-local-only` (`95a9173`); `main` (`b0d36a8`), `audit/security-phase-2` (`5bc44c8`, PR#21), `audit/security-phase-3` (`30c6219`, PR#22), `feature/agent-quality-engine` (`08ede92`, PR#23 — AQE-10/11 & PW-01 yerel QA kanıtı), `feature/multi-office-architecture` (`54a000c` — MO-01..04), `docs/model-hub-plan` (`6560e96` — F-024 / ADR-016).
> - **Tekil Kaynak Notu:** Bu dosya operasyonel özet ve çapraz dal haritasıdır; resmi karar, durum ve devir kayıtları için birincil kaynak `docs/DECISIONS.md`, `docs/PROJECT_STATE.md` ve `docs/HANDOVER.md` dosyalarıdır. Kişisel çalışma dizini yolları `<workspace-root>/` olarak anonimleştirilmiştir.

---

## 1. Ürün Kimliği, Çözdüğü Problem ve Vizyon

### 1.1 Ürün Vizyonu ("Intelligence in Formation")
SYNTAGMA, kullanıcının kendi yapay zekâ organizasyonunu kurup yönetebildiği, yaşayan 3D dijital ofis içinde gerçek ve doğrulanabilir işler üretebildiği, **local-first** ve **modelden/sağlayıcıdan bağımsız AI Workforce OS** platformudur (`docs/VISION.md`, `docs/DEVELOPER_PLAYBOOK.md`).

### 1.2 Çözdüğü Problem
- **Sohbet Kutusu ve Tek Model Sıkışması:** Klasik yapay zekâ araçları kullanıcıyı tekil sohbet pencerelerine, belirli bir model sağlayıcısına ve denetimsiz serbest metin çıktılarına mahkûm eder.
- **Şeffaf Olmayan Çoklu Ajan Akışları:** Arka planda çalışan otonom ajan çerçevelerinde hangi ajanın hangi bağlamla ne ürettiği, neden revizyon aldığı, hangi aracın çağrıldığı ve ne kadar kota tükettiği görünmezdir; dekoratif 3D demolar ise gerçek iş üretmez.
- **SYNTAGMA'nın Çözümü:** Organizasyon kurulumunu (*Company Builder*), mekansal ve görsel durum izlemeyi (*3D Living Office*), sözleşmeli kalite doğrulamasını (*Agent Quality Engine — AQE*), kapsamlı hafıza/araç izinlerini (*Agent Memory & Integration Hub*) ve sağlayıcı bağımsız model yönetimini (*Provider Adapters → Model Hub*) tek bir yerel, denetlenebilir işletim katmanında birleştirir.

### 1.3 Hedef Kullanıcı Deneyimi vs Mevcut Beta Farkı

| Boyut | Mevcut Yerel Beta (`v1.0.0-beta.1` RC2 + PR #21–23 + MO-01..03) | Nihai Ürün Hedefi (`VISION.md`, `F-020..024`) |
|---|---|---|
| **Çalışma Alanı & Ofis** | Özel loopback (`127.0.0.1:4180`), ortak yerel workspace; 3D sahnede tek aktif `default` ofis (`MO-02` ile şemada çoklu ofis alt yapısı hazır, ikinci ofis veri/UI yolu `409` ile kapalı). | Tam **Multi-Office** ve **Office Builder**: birden fazla bağımsız ofis, oda bazlı bağlam/izolasyon, sahne ve kapasitenin ofis bazında ayrılması (`F-020`). |
| **Ajan Mimarisi** | En fazla 12 ajan (`agents`), `planner`/`maker`/`reviewer` rolleri; `MO-03` ile değişmez `agent_prototypes` v1 eşlemesi eklendi ancak ajanlar henüz v1'e sabitli (`pinned`). | Tam **Agent Studio**: yeniden kullanılabilir sürümlü **Agent Prototype** kütüphanesi + farklı ofis/oda/şirket/masalarda çalışan bağımsız **Agent Instance**'lar ve açık yönetici onaylı sürüm yükseltme (`MO-04`). |
| **İş Akışı & Orkestrasyon** | Tek aktif görev + 10 bekleyen kuyruk; manuel sıralı akış (en fazla 1 akran danışması) veya sabit `CEO → 1..6 uzman → Reviewer` sıralı otonom akış + en fazla 1 revizyon turu. | Tam **Workflow Studio**: ardışık, **paralel ve hibrit DAG** iş akışları; yönetici (CEO) ajanın **isteğe bağlı**, teknik orkestrasyonun zorunlu olması; `needs_review` işleri UI'dan insan onayıyla sürdürme (`F-021`). |
| **Model ve Maliyet Yönetimi** | Demo varsayılan (`ENABLE_LIVE=0`); `.env` tabanlı OpenClaw, Gemini, Anthropic, OpenRouter (`:free`), yerel Ollama, en fazla 8 statik model profili ve ayrı Linux Native CLI worker. | **Model Hub (`F-024` / `ADR-016`)**: dinamik model keşfi ve kataloğu, OS secret store tabanlı güvenli bağlantı yöneticisi, kanıta dayalı dinamik `0–100` uzmanlık puanlaması, akıllı model önerisi ve yerel/ücretsiz/abonelik/ücretli API kota-bütçe kapıları. |
| **Güvenlik ve Dağıtım** | Tek makine, paylaşımlı yerel workspace üzerinde `ADMIN`/`OPERATOR`/`VIEWER` RBAC; internet dağıtımı ve kök `LICENSE` henüz yok. | Ticari **multi-tenant** izolasyon, ölçeklenebilir veritabanı, SBOM/lisans/penetrasyon doğrulaması ve kontrollü dağıtım (`F-022`). |

---

## 2. Resmi Proje Hafızası ve Belge × Dal Doğrulama Matrisi

GitHub resmi proje hafızasıdır; her belgenin hangi dalda bulunduğu ve güncel Git blob SHA özeti (2026-12-03 canlı GitHub ağacı doğrulaması) aşağıdadır (`---` ilgili dalda dosyanın henüz bulunmadığını gösterir):

| Resmi Belge | `main` (`b0d36a8`) | `release/v1-beta-local-only` (`95a9173`) | `audit/security-phase-2` (`5bc44c8` PR#21) | `audit/security-phase-3` (`30c6219` PR#22) | `feature/agent-quality-engine` (`ccf1366` PR#23) | `feature/multi-office-architecture` (`580751a`) | `docs/model-hub-plan` (`6560e96`) |
|---|---|---|---|---|---|---|---|
| `AGENTS.md` | `---` | `7f5bfc4` | `7f5bfc4` | `7f5bfc4` | `91795ce` | `91795ce` | `91795ce` |
| `docs/DEVELOPER_PLAYBOOK.md` | `---` | `---` | `---` | `---` | `913e402` | `913e402` | `20cd5e0` |
| `docs/VISION.md` | `---` | `177cca8` | `177cca8` | `177cca8` | `177cca8` | `177cca8` | `0db2bb1` |
| `docs/ARCHITECTURE.md` | `3441a10` | `0a0fab5` | `0a0fab5` | `0a0fab5` | `a62619b` | `db47639` | `db47639` |
| `docs/REQUIREMENTS.md` | `1739857` | `2198fa1` | `2198fa1` | `2198fa1` | `66f9618` | `66f9618` | `868bb3e` |
| `docs/DECISIONS.md` | `888e7c9` | `ce20232` | `ce20232` | `c204312` | `0f4b7ec` | `cee3c3a` | `16616bb` |
| `docs/ROADMAP.md` | `b30932b` | `e46673b` | `b4792ae` | `20e5ee3` | `af71638` | `0b993fb` | `5370664` |
| `docs/PROJECT_STATE.md` | `---` | `b8a94ab` | `737e037` | `1efa336` | `0d9a669` | `5d95dae` | `5d95dae` |
| `docs/TASK_QUEUE.md` | `---` | `---` | `---` | `844218e` | `1a3b423` | `ea20c10` | `ea20c10` |
| `docs/HANDOVER.md` | `---` | `eae307a` | `98ec542` | `74113d8` | `a814480` | `1b53973` | `5c1e297` |
| `docs/FEATURE_MATRIX.md` | `---` | `7fb99c9` | `71fb6b3` | `d05b033` | `edb11a2` | `e59882d` | `66ebfeb` |
| `docs/DEVELOPMENT_RULES.md` | `---` | `ae0c775` | `ae0c775` | `899ede7` | `899ede7` | `899ede7` | `899ede7` |
| `docs/DEVELOPMENT_LOG.md` | `---` | `3a89693` | `c19e007` | `1cfb351` | `778f9ce` | `fac9cc5` | `402bd36` |
| `docs/TEST_MATRIX.md` | `---` | `3ebad66` | `7952bfe` | `1974c98` | `a4a9091` | `a67bd2c` | `a67bd2c` |
| `docs/KNOWN_ISSUES.md` | `---` | `30bd687` | `b4003e6` | `2a1b0d0` | `23f5a1e` | `f3598a3` | `f3598a3` |
| `docs/ZERO_COST_DEVELOPMENT.md` | `---` | `1996dd0` | `1996dd0` | `188843c` | `188843c` | `188843c` | `38cce11` |
| `docs/SECURITY_AUDIT.md` | `---` | `7c9ac8b` | `13d69ea` | `5fc2e51` | `5fc2e51` | `5fc2e51` | `5fc2e51` |
| `docs/QA_REPORT.md` | `---` | `---` | `---` | `bf1b319` | `2a611dc` | `aa5152b` | `aa5152b` |
| `docs/MANAGEMENT_REPORT.md` | `---` | `---` | `---` | `bd56c36` | `bd56c36` | `bd56c36` | `bd56c36` |
| `docs/AGENT_QUALITY_ENGINE.md` | `---` | `---` | `---` | `---` | `46028d3` | `46028d3` | `46028d3` |
| `docs/MULTI_OFFICE_ARCHITECTURE.md` | `---` | `---` | `---` | `---` | `---` | `1dbb956` | `1dbb956` |
| `docs/MODEL_HUB.md` | `---` | `---` | `---` | `---` | `---` | `---` | `a6249ee` |

- **GitHub PR ve Issue İletişim Denetimi:** Depoda açık GitHub Issue sayısı `0`, PR #21/#22/#23 üzerindeki GitHub yorum/inceleme sayısı `0`'dır; PR #1 kapalı (merged), PR #2–#20 tarihsel yığın olarak korunmaktadır. Kalıcı koordinasyon PR açıklamaları ve `docs/` altındaki resmi belgeler üzerinden yürütülmektedir.
- **Yerel Git Worktree Durumu:**
  - `<workspace-root>/Syntagma-office` → `95a9173` (`release/v1-beta-local-only`)
  - `<workspace-root>/Syntagma-aqe-uat` → `d2e0246` (detached HEAD, AQE ara commit'i)
  - `<workspace-root>/Syntagma-final-uat` → `ccf1366` (detached HEAD, PR #23 güncel ucu)

---

## 3. Güncel Mimari ve Modül Haritası (Tarihsel v0.1 vs Güncel v2)

### 3.1 Tarihsel v0.1 ile Güncel v2 Ayrımı
- **Tarihsel v0.1 (`npm start` → `src/server.mjs` port `4173`):** `src/office.mjs`, `src/store.mjs` (`data/tasks.json`), `public/index.html` + `public/app.js` + `public/style.css`. Sabit 3 rol (`Atlas` → `Nova` → `Iris`), tek operatör, kimlik doğrulamasız loopback, CSS 2.5D görünüm. Yalnız geriye dönük regresyon (`test/office.test.mjs`, `e2e/office.browser.cjs`) için korunur; **güncel ürün envanteri değildir** (`I-009`).
- **Güncel v2 Yerel Beta (`npm run start:beta` → `tools/start-beta.mjs` → `src/v2/server.mjs` port `4180`):** Node.js yerleşik ESM (`node:http`, `node:sqlite`, `node:crypto`), tek çalışma zamanı bağımlılığı `three@0.183.2` (MIT, SHA-512/SHA-256 kilitli), WebGL2 3D sahne (`public/v2/`), oturum tabanlı RBAC (`ADMIN`/`OPERATOR`/`VIEWER`), Company Builder, Project Workspace, Agent Memory, Integration Hub, AQE (`PR #23`) ve kademeli Multi-Office + Agent Prototype altyapısı (`feature/multi-office-architecture`).

### 3.2 Katmanlı Mimari Özeti (v2 + AQE + MO-01..03)

```mermaid
flowchart TD
  subgraph Client["Tarayıcı İstemcisi (public/v2 · ESM + Three.js 0.183.2)"]
    App["app.js (Durum, 500ms Polling, Onay Sıfırlama)"]
    Scene["scene.js + avatar-rig/motion + room-geometry + navigation"]
    Panels["command-center, company-builder, project-panel,<br/>job-history (Workflow Inspector), dashboard-panel,<br/>integration-hub, memory/mcp/execution/provider-panel"]
  end

  subgraph Server["Node.js HTTP Sunucusu (src/v2/server.mjs · 127.0.0.1:4180)"]
    Boundary["request-policy.mjs (Host/Origin/Sec-Fetch-Site, JSON 64KiB, X-Syntagma-Request)"]
    Auth["auth.mjs (scrypt, SHA-256 cookie, 8s TTL, hesap bazlı rate limit, RBAC)"]
    Scope["office-scope.mjs (MO-02: resolveOffice, non-default 409 kilidi)"]
    Org["registry.mjs + company.mjs + agent-prototypes.mjs (MO-03)"]
    Proj["projects.mjs (Kanban, bağımlılık kapıları, sanal dokümanlar)"]
    WF["workforce.mjs (Tek aktif iş + 10 kuyruk, bütçe, iptal, 90sn timeout)"]
    AQE["task-contract.mjs + autonomous.mjs + response-normalizer.mjs + quality-gates.mjs"]
    Tools["integrations.mjs (TXT) + github-research.mjs + memory.mjs + mcp.mjs + execution.mjs"]
    Ops["operations.mjs + dashboard.mjs"]
  end

  subgraph Providers["Sağlayıcı Katmanı (src/*.mjs)"]
    Prov["providers.mjs + provider-extra.mjs + provider-profiles.mjs + provider-health.mjs"]
    Native["native-runtime.mjs + native-cli.mjs (syntagma-native/1 port 4195)"]
  end

  DB[("SQLite WAL (node:sqlite)<br/>data/v2.sqlite veya data/beta.sqlite")]

  App -->|Same-Origin HTTP| Boundary --> Auth --> Scope
  App --> Scene
  App --> Panels
  Scope --> Org & Proj & WF & Tools & Ops
  Proj -->|prepare + contract| WF
  WF --> AQE & Tools & Ops & Prov
  Prov --> Native
  Org & Proj & WF & AQE & Tools & Ops --> DB
```

---

## 4. Önemli Kaynak Dosyaları ve Sorumlulukları

> **Dal Etiketleri:** Etiketsiz dosyalar `release/v1-beta-local-only` (`95a9173`) üzerinde mevcuttur. `[PR #21]`, `[PR #22]`, `[PR #23 / AQE]` ve `[MO / 580751a]` ilgili dalda eklenen veya genişletilen modülleri belirtir.

### 4.1 Backend ve Sağlayıcı Modülleri (`src/v2/` ve `src/`)
- `src/v2/server.mjs`: Statik dosya allowlist'i (`staticFiles`), güvenlik başlıkları (`CSP`, `nosniff`, `no-store`), `64 KiB` JSON gövde sınırı, kimlik/RBAC denetimi, `resolveOffice` `[MO]` katmanı ve tüm `/api/*` + `/api/admin/*` yönlendirmeleri (`buildV2`). Aktif/kuyrukta görev varken yapısal admin mutasyonlarını `409` ile engeller.
- `src/v2/request-policy.mjs`: Loopback `Host`/`Origin` eşleşmesi, `Sec-Fetch-Site: cross-site` engeli ve `POST`/`PUT`/`DELETE` için `application/json` + `X-Syntagma-Request: 1` zorunluluğu.
- `src/v2/auth.mjs`: İlk açılışta `SYNTAGMA_ADMIN_PASSWORD` (12–128 karakter) ile `admin` hesabı kurma, `scryptSync` + `timingSafeEqual` + sahte özet (`dummy`), `syntagma_session` çerezinin SHA-256 özetiyle 8 saat saklanması, atomik oturum rotasyonu ve `[PR #22]` kullanıcı ID başına 60 sn'de 8 hatalı giriş limiti (`unknown` ayrı kovada).
- `src/v2/db.mjs`: `node:sqlite` `WAL` + `foreign_keys=ON`, başlangıç tohumlaması (`Atlas`/`Nova`/`Iris`, 3 masa, 1 toplantı masası, 1 bitki), açılışta yarım kalan işleri/araç koşularını `interrupted` yapma. `[MO]` Yeni DB'de `user_version` `0→1→2→3` kurar; eski sürüm mevcut SQLite dosyasını yerinde otomatik dönüştürmeyi reddeder.
- `src/v2/registry.mjs`: `objects` (en fazla 40; `20×16` zeminde merkezi `|z|<1` koridor koruması ve erişilebilirlik kontrolü), `rooms` (en fazla 8), `agents` (en fazla 12; `planner`/`maker`/`reviewer`, benzersiz `desk`) ve `users` CRUD. `[PR #21]` Kullanıcı adı, parola veya rol güncellendiğinde açık oturumları aynı SQLite işleminde iptal eder.
- `src/v2/company.mjs`: 6 sektör şablonu (`software`, `marketing`, `technical`, `content`, `commerce`, `consulting`); her kurulum 4 ajan (`CEO`, 2 `maker`, 1 `reviewer`), 4 masa, `4×4` oda ve 1 bitki ekler, toplantı masasını paylaşır. SHA-256 `fingerprint` ile bayat önizlemeyi `409` ile reddeder; tüm yeni ajanlar `demo` başlar.
- `src/v2/projects.mjs`: Ortak yerel proje alanı (`20` proje, proje başına `100` görev, `30` sanal `.md`/`.txt` doküman, görev başına `10` bağımlılık ve `20` deneme). Kanban durumunu (`blocked`, `ready`, `running`, `review`, `retry`, `done`) gerçek iş kayıtlarından türetir; `[PR #23]` `prepare()` AQE sözleşmesini `workforce.submit`'e aktarır.
- `src/v2/workforce.mjs`: Tek aktif iş + en fazla `10` kuyruk, iş başına `agents.length + 2` çağrı bütçesi, her model çağrısından önce araç/hafıza/kaynak yetkisi yeniden doğrulaması, manuel modda en fazla 1 `[[CONSULT:<id>]]` danışması. `[PR #23]` Varsayılan `90000 ms` `AbortSignal.timeout` + `Promise.race` ile çağrı süresini sınırlar ve geç gelen yanıt/token verisini karantinaya alır.
- `src/v2/task-contract.mjs`, `response-normalizer.mjs`, `quality-gates.mjs` `[PR #23 / AQE]`: İsteğe bağlı derin dondurulmuş Task Contract (`job_contracts`), yalnız ham JSON veya tek tam `json` Markdown fence normalizasyonu (SHA-256 özet kaydıyla) ve kodu çalıştırmadan deterministik kalite kapıları (metin meta-vaat engeli, JSON `requiredKeys`, sınırlı `CREATE TABLE` gramerinde bileşik PK/UNIQUE dahil SQL FK doğrulaması, `node --check` ile JS syntax kontrolü).
- `src/v2/autonomous.mjs`: CEO JSON planı → uzman teslimatları → kalite kapıları → denetçi (`approve`/`revise`) → en fazla 1 revizyon ve 2. denetim turu → çözülemezse `needs_review`. `[PR #23 / AQE]` Zorunlu uzman kapsamasını doğrular, başarısız deterministik kapıyı model denetçisi aşamaz (`review.overridden`), üst çıktı değiştiğinde bağımlı çıktıları `stale` işaretleyip bütçe içinde yeniden üretir.
- `src/v2/operations.mjs` & `dashboard.mjs`: Günlük UTC canlı çağrı sınırı (`meta.daily_live_limit`, varsayılan `20`, `0–10000`), `usage_log` (bilinmeyen token `null`) ve 7/30 günlük yönetici metrikleri.
- `src/v2/memory.mjs`, `integrations.mjs`, `github-research.mjs`, `mcp.mjs`, `execution.mjs`, `execution-runner.mjs`: Sürümlü `workspace`/`agent`/`company` hafızası (`200` kayıt, `8 KiB`, iş başına `3`); tamamlanan görevden SHA-256'lı `.txt` export (`128 KiB`); tam `40` karakter commit SHA + Git blob SHA-1 doğrulamalı public GitHub okuma; MCP `2026-07-28` salt okunur sabit argümanlı yerel JSON-RPC (`20`/gün); yalnız Linux Docker (`--network=none`, `--read-only`, `--cap-drop=ALL`, `cleanup_unverified` kilidi, `10`/gün) ile sabit JS yürütme.
- `src/v2/office-migration.mjs`, `office-scope.mjs`, `office-scope-migration.mjs`, `agent-prototypes.mjs`, `agent-prototype-migration.mjs` `[MO / 580751a]`: `MO-01` (`user_version=1`), `MO-02` (`user_version=2`, 20 tabloda `office_id` + bileşik FK + ikinci ofis veri kilidi + `/api/offices` metadata API) ve `MO-03` (`user_version=3`, değişmez sürüm geçmişli `agent_prototypes`, gizli bilgi filtresi ve `/api/admin/prototypes`).
- `src/providers.mjs`, `provider-extra.mjs`, `provider-profiles.mjs`, `provider-health.mjs`, `native-runtime.mjs`, `native-cli.mjs`: `demo`, OpenClaw (`codex`/`claude`/`geminiGateway`), doğrudan `gemini`/`anthropic`, `openrouter` (`:free`, `max_price:0`, `allow_fallbacks:false`), yerel `ollama` (`[PR #23]` yapılandırılmış AQE çağrısında `format:'json'`), 8 model profili, 30 sn cooldown'lu metadata probe ve izole Linux `syntagma-native/1` CLI worker.

### 4.2 Frontend (`public/v2/`) ve Araçlar (`tools/`)
- **3D ve Sunum (`public/v2/`):** `index.html`, `style.css`, `app.js` (500 ms polling + onay sıfırlama), `scene.js` (Three.js sahne + GPU temizliği), ortak geometri/yol bulma (`room-geometry.js`, `navigation.js`), prosedürel karakter (`avatar-rig.js`, `avatar-motion.js`), kamera/ışık/etiket/performans/context-loss (`office-view.js`, `label-layout.js`, `render-budget.js`, `graphics-quality.js`, `performance-monitor.js`, `render-resources.js`, `context-lifecycle.js`), 2D SVG editör (`layout.js`), Workflow Inspector'lı görev geçmişi (`job-history.js`) ve 10 modül paneli (`workspace-nav.js`, `command-center.js`, `company-builder.js`, `project-panel.js`, `dashboard-panel.js`, `integration-hub.js`, `memory-panel.js`, `mcp-panel.js`, `execution-panel.js`, `provider-panel.js`).
- **QA, Yedek, Taşınabilir Paket ve Migration (`tools/`):** `local-qa.mjs` (blob SHA-1 doğrulamalı izole exact-commit QA + `realpathSync.native`), `dependency-policy.mjs` (Three.js SHA-512/SHA-256 kilidi), `backup.mjs` + `recovery-drill.mjs` (üzerine yazmayan ayrı dizin yedek/restore), `portable.mjs` (PE x64/arm64 + manifest doğrulamalı paketleyici), `start-beta.mjs` + `beta-launch.mjs` + `release-config.mjs` + `ci-beta-smoke.mjs` + `beta-acceptance.mjs` (`denyNetwork` korumalı beta başlatıcı ve kabul testi), `migrate-office.mjs` + `migrate-office-scope.mjs` + `migrate-agent-prototypes.mjs` `[MO]`.

---

## 5. Veri Modeli, Şema Evrimi ve Sistem Akışları

- **Temel Tablolar (`db.mjs`):** `users`, `sessions`, `audit`, `meta`, `objects`, `rooms`, `agents`, `companies`, `company_members`, `jobs`, `job_contracts` `[PR #23]`, `events`, `usage_log`, `projects`, `project_tasks`, `project_runs`, `project_docs`, `memories`, `artifacts`, `research_grants`, `mcp_registry`, `mcp_presets`, `mcp_runs`, `execution_presets`, `execution_runs`.
- **Sürümlü Migration Zinciri (`feature/multi-office-architecture` `580751a`):**
  - `user_version = 0` (Beta/AQE) → `user_version = 1` (`MO-01`: `offices` + `office_*` üyelikleri) → `user_version = 2` (`MO-02`: 20 tabloda `office_id NOT NULL` + bileşik FK + `office_id <> 'default'` yazma engelleyici trigger'lar) → `user_version = 3` (`MO-03`: `agent_prototypes` + değişmez `agent_prototype_versions` + `agent_prototype_bindings` + ajan v1 sabitleme trigger'ları).
  - **Yerinde Dönüştürmeme Kuralı (`D-MO-06`):** Hiçbir mevcut SQLite dosyası uygulama açılışında otomatik yükseltilmez; her sürüm geçişi `backup → verify → ayrı hedefe restore → migration + satır hash doğrulaması → manuel cutover` ile yapılır.

---

## 6. Onaylanmış Mimari Kararlar (`ADR-001` – `ADR-016`)

- **Temel Mimari (`ADR-001..005`):** Local-first, değiştirilebilir sağlayıcı adaptörleri, demo varsayılan + açık canlı onay, abonelik tokenlarının toplanmaması, GitHub'ın tek gerçek kayıt merkezi olması. (`ADR-006..009` tarihsel v0.1 MVP kararlarıdır.)
- **Maliyet ve Yönetişim (`ADR-010..012`, `ADR-014`):** Sıfır ek ücret ve hosted CI/Actions yasağı (`ADR-010`), belge öncelikli izlenebilirlik (`ADR-011`), Codex Cloud + Bağımsız QA + PM koordinasyonu ve exact-head QA zorunluluğu (`ADR-012`), `DEVELOPER_PLAYBOOK.md` devir standardı ve özel fikir arşivlerinin kapsam dışı tutulması (`ADR-014`).
- **Ürün Faz Kararları (`ADR-013`, `ADR-015`, `ADR-016`):** Agent Quality Engine sözleşme/deterministik gate/tek revizyon mimarisi (`ADR-013`), F-020 çoklu ofis ve değişmez prototip sınırları `D-MO-01..06` (`ADR-015`), F-024 Model Hub dinamik kanıta dayalı değerlendirme ve kullanıcı yetkili kaynak hedefi (`ADR-016` — geliştirme/testte `ADR-010` yasağını değiştirmez).

---

## 7. Güvenlik, Maliyet ve Geliştirme Standartları Özeti

- **Güvenlik Sınırları:** Loopback `127.0.0.1`, sıkı `Host`/`Origin`/`Sec-Fetch-Site`/CSRF kontrolleri, `scrypt` + 8 saatlik `HttpOnly` oturumlar, hesap bazlı giriş limiti, `textContent` ile XSS koruması, Three.js kriptografik dosya hash kontrolü. Ortak yerel workspace'tir; ticari multi-tenant izolasyon veya yerel kötücül süreçlere karşı OS koruması sağlamaz.
- **Maliyet ve Kota Sınırları:** Geliştirmede ücretli API, bulut runner, yeni abonelik ve izinsiz canlı model çağrısı yasaktır. Çalışma zamanında günlük UTC canlı çağrı kotası (varsayılan `20`), iş başı `agents.length + 2` çağrı tavanı ve `90 sn` çağrı zaman aşımı bulunur.
- **Kodlama ve QA Disiplini:** Saf Node.js ESM + tarayıcı ESM + sabitlenmiş `three@0.183.2`; derleyici/framework yok; `BEGIN IMMEDIATE` transaction disiplini; önce negatif/hedefli test, sonra temiz commit üzerinde exact-head `npm run qa:local` (`--core` veya tam 8 Chromium süiti); aynı commit'te ilgili tüm durum/test/sorun/log belgelerinin güncellenmesi; başarısız ilk QA koşularının silinmemesi.

---

## 8. Aktif Çalışmalar, Açık Teknik Riskler ve Henüz Uygulanmamış Özellikler

- **Aktif Çalışma Hatları:**
  1. *Beta RC2 + AQE Kabul Hattı (`PR #21` → `PR #22` → `PR #23`, paralel kabul):* `PR #23` (`feature/agent-quality-engine`) üzerinde `AQE-10` (`63888b4`/`0462c7d`: çoklu teslimat ID promptu + güvenli SQL tip whitelist'i) ve `AQE-11` (`57eb145`/`d69cd1da`: merkezi `2N-1` rezervasyonlu bütçe + 3 aşamalı kota kontrolü, `150/0` syntax, `273/273` Node, `8/8` Chromium, `qa-reports/run-NownrR/report.json`) tamamlandı; `PW-01` yerel QA kanıtı (`08ede92`) eklendi ve değerlendirme bekliyor. Antigravity'nin önceki `ccf1366` yerel raporlarında Windows altyapı/Chromium/portable/ACL/backup **PASS**, gerçek Ollama AQE **PARTIAL** raporlanmıştır. **Resmi GitHub kayıtları henüz güncellenmediği ve Bağımsız QA/Windows/Ollama tekrar kabulü açık olduğu için nihai kabul verilmemiştir.**
  2. *Çoklu Ofis Hattı (`feature/multi-office-architecture` `54a000c`, kaynak `803ee4c`):* `MO-01..04` kodlandı ve Linux exact-head QA'dan (`803ee4c`: `163/163` syntax, `284/284` Node, `8/8` Chromium, `qa-reports/run-iZ8YuJ/report.json`) geçti. `v4` instance migration, `ADMIN` instance yaşam döngüsü (`/api/admin/instances*`), açık sürüm uygulama ve değişmez `job_agent_snapshots` eklendi; ikinci ofis API kilidi (`409`) korunuyor. Sırada `MO-05..08` var.
  3. *Model Hub Plan Dalı (`docs/model-hub-plan` `6560e96`):* ChatGPT tarafından oluşturulan +1 belge commit'i (`F-024` / `ADR-016`); henüz kodlama başlamadı, aktif `MO-04` çalışmasını bozmadan entegre edilmesi koordine edilecektir.
- **Başlıca Açık Teknik Riskler:** Abort sinyalini yok sayan sağlayıcılarda arka plan alt işinin fiziksel sürme olasılığı (`QA-023-03`), SQL statik gramerinin ve JS syntax kontrolünün semantik doğruluk kanıtı olmaması (`AQE-03/04`), oturum iptalinin çalışmakta olan eski işi durdurmaması (`I-013`), Windows 8.3 / portable / klasör ACL davranışlarının gerçek hedef Windows makinesinde henüz doğrulanmamış olması (`LOCAL-QA-001`, `I-004`, `I-012`), kök uygulama `LICENSE` eksikliği (`I-014`).
- **Henüz Uygulanmamış Özellikler:** `F-020` kalan adımları (`MO-04..08`, ikinci ofiste gerçek çalışma, Office Builder, Agent Studio), `F-021` (Workflow Studio, paralel/hibrit DAG, isteğe bağlı CEO, `needs_review` devam ettirme UI'ı), `F-008` altındaki genel `Web Research` ve `REST API`, `F-024` (`MH-01..07` Model Hub) ve `F-022` (ticari multi-tenant, ölçek ve dağıtım).
- **Tespit Edilen Küçük Belge Eşzamanlılık Farkları (`580751a` / `6560e96`):** `MO-03` kodlanıp `TEST_MATRIX.md`, `PROJECT_STATE.md`, `HANDOVER.md` ve `TASK_QUEUE.md` içine işlenmiş olmasına rağmen, `KNOWN_ISSUES.md` (`I-007`) ve `ARCHITECTURE.md` sonundaki `F-020` notu hâlâ `MO-03`'ü "bekliyor" olarak anmaktadır (gerçekte yalnız `MO-04..08` beklemektedir).
