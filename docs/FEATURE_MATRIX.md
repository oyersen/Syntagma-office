# Özellik ve kabul matrisi
Başlangıç envanteri: 2026-12-02, kaynak dal HEAD 96455ebfacf422e6a4ee6ba65438f18d1db0d5f8. Kod durumu dosya ağacı ve modül belgeleri üzerinden; bu çalışma test çalıştırmadı. IDs kalıcıdır; F01–F10 eski REQUIREMENTS.md kimlikleri korunur. **K**: kod mevcut (tam kapsam değil); **P**: kısmi; **H**: hedef/doğrulanmadı. **T**: hedefli test belgesi/dosyası var (geçti anlamına gelmez); **—**: kanıt yok. Tüm nihai kabul bekliyor.

I-009 belge eşlemesi (PR #23, kaynak `0acc0c1`): [REQUIREMENTS.md](REQUIREMENTS.md) tarihsel F01–F10'u aşağıdaki F-001–023 kimliklerine bağlar; [ARCHITECTURE.md](ARCHITECTURE.md) gerçek v2 modüllerini gösterir. Bu eşleme tablo kod/test/kabul durumlarını değiştirmez; güncel sonuç TEST_MATRIX'dedir.
| ID | Özellik | Kod | Test | Kabul | Kaynak / kapsam |
|---|---|---|---|---|---|
| F-001 | Temel görev/sağlayıcı/kalıcılık (F01–F06) | K | T | Bekliyor | V2_IMPLEMENTATION.md; test/office.test.mjs |
| F-002 | 3D ofis, oda ve mobilya (F04,F08) | P | T | Bekliyor | LIVING_OFFICE.md; sabit tek kat, çoklu ofis yok |
| F-003 | Avatar davranışı | K | T | Bekliyor | AVATAR_BEHAVIOR.md; test/avatar-motion.test.mjs |
| F-004 | Ajan düzenleme ve rol/model seçimi (F02) | P | T | Bekliyor | V2_IMPLEMENTATION.md; tam Agent Studio/prototip ayrımı doğrulanmadı |
| F-005 | CEO delegasyonu, review ve orkestrasyon | P | T | Bekliyor | AUTONOMOUS_WORKFORCE.md; sıralı CEO/reviewer; isteğe bağlı yönetici ve paralel/hibrit DAG hedef |
| F-006 | Şirket kurucu | P | T | Bekliyor | COMPANY_BUILDER.md; UI-CORE-01 (4 adımlı Wizard, sürükle-bırak overrides + SHA-256 fingerprint, UUID'siz toast; kaynak `f420fbf` exact-head `qa:local` **12/12**, `qa-reports/run-FI9cMi/report.json`) |
| F-007 | Kapsam kontrollü hafıza | P | T | Bekliyor | AGENT_MEMORY.md; workspace/agent/company, tenant gizliliği değil |
| F-008 | GitHub araştırma, entegrasyon merkezi (F09) | K | T | Bekliyor | GITHUB_RESEARCH.md, INTEGRATION_HUB.md; canlı kapalı |
| F-009 | MCP ve güvenli araç yürütme (F09) | P | T | Bekliyor | MCP_MANAGER.md, SECURE_EXECUTION.md; gerçek çalıştırma ayrı |
| F-010 | Proje, bağımlılık ve teslimat | K | T | Bekliyor | PROJECT_WORKSPACE.md; PW-01 (Task Contract, hafıza, TXT seçimi) + `PLAT-INT-01` çoklu ofis uyumu (`6f5e014` `qa:local` **12/12**, `qa-reports/run-706z7g/report.json`); test/projects.test.mjs, test/platform-integration.test.mjs |
| F-011 | Görsel kalite I–III | K | T | Bekliyor | VISUAL_EXCELLENCE*.md; gerçek görsel kabul bekliyor |
| F-012 | Canlı model/gateway entegrasyonları (F03,F08) | P | T | Bekliyor | LIVE_INTEGRATION_READINESS.md, LIVE_INTEGRATION_PHASE_2.md; gerçek hesap yok |
| F-013 | Native CLI/worker | P | T | Bekliyor | NATIVE_AGENT_RUNTIME.md, INTEGRATED_ACCEPTANCE.md; fixture, gerçek CLI yok |
| F-014 | Command Center, geçmiş, gezinme | K | T | Bekliyor | COMMAND_CENTER.md, TASK_HISTORY_UX.md, WORKSPACE_NAV_UX.md; UI-CORE-01 (`toast.js`, `wizard.js`, §1.3 Türkçe dil bütünlüğü, `f420fbf` `12/12`) + `AD-UI-02` (`org-panel.js`, `agent-inspector.js`, `feature/ad-ui-02` @ `d96fd93`, `qa:local` **12/12**, `qa-reports/run-dZisg4/report.json`) |
| F-015 | Yerel başlatıcı ve yedek/kurtarma | K | T | Bekliyor | LOCAL_BETA_LAUNCH.md, BACKUP_RECOVERY.md; sentetik gerçek Linux drill geçti, Windows/gerçek kullanıcı cutover yok |
| F-016 | Windows portable | P | T | Bekliyor | PORTABLE_WINDOWS.md; Linux PE/manifest/paket köken hedefli, gerçek Windows başlangıç/ACL yok |
| F-017 | Render performansı | K | T | Bekliyor | RENDER_PERFORMANCE.md; ölçüm bekliyor |
| F-018 | Kimlik, RBAC, veri ve güvenlik | P | T | Bekliyor | SECURITY_AUDIT.md; hesap bazlı giriş limiti ve paket dosya hash'leri testli, bağımsız QA/Windows/lisans kabulü açık |
| F-019 | Tam yerel kabul ve beta yayın | P | T | Bekliyor | USER_ACCEPTANCE.md, ZERO_COST_DEVELOPMENT.md; F-019.1–5 hedefli 24/24 ve `3f882de` exact-head tam yerel QA 263/263 Node, 8/8 Chromium geçti; Windows/Ollama/bağımsız ve nihai kabul açık |
| F-020 | Çoklu ofis, bağımsız oda instance/izolasyonu | P | T | Bekliyor | VISION.md; MO-01–08 + `PLAT-INT-01` (`integration/platform-v1` kaynak `6f5e014` `12/12`) + `AD-UI-02` (salt-okunur aktif ofis şema metadata'sı `bounds`/`corridor`/`capacity` + Organization Management; `feature/ad-ui-02` @ `d96fd93`, `qa:local` **12/12**, `qa-reports/run-dZisg4/report.json`); Bağımsız QA, Ürün Sahibi kabulü, gerçek Ollama ve kullanıcı verisi cutover açık; tenant izolasyonu yok. MULTI_OFFICE_ARCHITECTURE.md |
| F-021 | Tam Workflow Studio, paralel/hibrit DAG, yönetici opsiyonelliği | P | T | Bekliyor | VISION.md; `feature/f021-dag` (`81d905a`) + `feature/ui-design-v2` (`1a50415`, `QA-F021-01..05`, `qa:local` **12/12**, `qa-reports/run-NEugRK/report.json`); bağımsız QA & Ürün Sahibi kabulü bekliyor |
| F-022 | Ticari tenant/ölçek, lisans ve dağıtım (F07,F10) | H | — | Bekliyor | ROADMAP.md; yerel beta dışı, ödeme/CI eski hedefi ADR-010'a tabi |
| F-023 | Agent Quality Engine (AQE-01–11) | P | T | Bekliyor | AGENT_QUALITY_ENGINE.md; AQE-10/11 + `PLAT-INT-01` kaynak `6f5e014` Windows `qa:local` **12/12** (`qa-reports/run-706z7g/report.json`); gerçek Ollama/Windows kullanıcı/bağımsız QA bekliyor |
| F-024 | Model Hub (MH-01/02/04/05/07) | P | T | Bekliyor | MODEL_HUB.md, ADR-016; `feature/model-hub` @ `a66d8ba` (`12/12`, `qa-reports/run-sPXG9b/report.json`) + `feature/model-hub-router` (`MH-03/06`, `FIX-MH-QA-01` @ `2081fa7`, `qa:local --core` **4/4**, `qa-reports/run-fRdEdi/report.json`; Independent QA `run-fociDW` **12/12**, Ollama `completed`) |
## İzleme
Yeni gereksinime yeni ID ver; mevcut ID'yi yeniden kullanma. K/P/H ve T yalnız envanter; TEST_MATRIX.md kesin kanıtları, KNOWN_ISSUES.md açık boşlukları taşır. Birleşik kabul olmadan hiçbir satır nihai kabul olarak işaretlenmez.


## FE-01..04 (React 18 + TypeScript + Vite `/app`, `feature/frontend-react-ts`)
- **FE-01:** React 18 + TS + Vite + Tailwind Dark Command kabuk, yerel auth (`X-Syntagma-Request: 1`), 4 grup / 20 görünüm navigasyon ve `server.mjs` `/app` SPA sunumu (`33abda7`).
- **FE-02:** Canlı Ofis (4 KPI, izole `/v2/scene.js` 3D sahne + `destroy()`, daraltılabilir Ajan Denetçisi çekmecesi, canlı olay şeridi) ve Görevler (split-screen, Kanban ↔ Tablo, AQE `JobDetailModal`) (`14740b4`).
- **FE-03:** CSP-güvenli `import(/* @vite-ignore */ '/v2/scene.js')`, İş Akışı Stüdyosu (paralel DAG), Ajan Yönetimi, Model Hub (kanıtlı skor + bulut onay kapısı) ve Organizasyonlarım + 4 adımlı Şirket Kurulumu (`7a350e8`).
- **FE-04:** Kalan yönetim panelleri (`Entegrasyon Merkezi`, `Proje/Dosya Çalışma Alanı`, `Ofis/Oda Tasarımı`, `Yönetici Paneli`, `Kullanım & Limitler`, `Kullanıcılar`, `Denetim Kayıtları`, `Model Sağlayıcıları`), `20/20` tam yönlendirme ve `ADR-017` (`4051145`).
