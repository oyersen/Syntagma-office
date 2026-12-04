# SYNTAGMA — Custom Subagent Registry (`SUBAGENT_REGISTRY.md`)

> **Belge Statüsü:** Kalıcı Organizasyon Kaydı (`docs/project-governance` dalı)  
> **Dayanak:** `SYNTAGMA_AI_GOVERNANCE_FRAMEWORK.md`, `SYNTAGMA_AGENT_MANAGEMENT.md` §5, `SYNTAGMA_PROJECT_DIRECTOR_PLAYBOOK.md`  
> **Oturum Kuralı:** Antigravity `define_subagent` tanımları oturum-içidir. Yeni Director oturumlarında **tüm ajanlar gereksiz yere başlatılmaz**; yalnız o oturumda görev alacak roller bu registry esas alınarak yeniden tanımlanır ve çağrılır.

---

## 1. Kapsam Dışı / Bağımsız Roller (Director Alt Ajanı Değildir)
- **Governance Auditor & Independent QA:** Director'dan bağımsız salt okunur denetim mekanizmasıdır; asla subagent yapılmaz.
- **Codex Cloud (Emekli / Tarihsel):** Geliştirici rolü `LD-01..05` ile Antigravity `lead-developer` subagent'ına devredildi; Codex artık kullanılmaz ve eşzamanlı yazma yasaktır.
- **Chief AI Architect & Strategic Advisor (ChatGPT):** Stratejik/mimari danışman rolünü korur.
- **Tarihsel Bağımsız Sohbetler:** Mevcut bağımsız sohbetler (`432e51f9` UI/UX Engineer, `07b05064` Local Tester) ve artifact'ları silinmez, salt okunur referans olarak korunur.

---

## 2. Operasyonel Subagent Profilleri

### 2.1 `ui-ux-threejs-engineer`
- **Rol Kimliği:** `ui-ux-threejs-engineer` (Senior UI/UX & Three.js Engineer) — Operasyonel kullanıma alındı.
- **Uzmanlık ve Sorumluluklar:** Vanilla browser ESM + CSS + `three@0.183.2` arayüz ve 3D sahne mimarisi, wireframe/mockup, bileşen/API tasarım spec'leri, WebGL performans/disposal (`render-budget.js`, `render-resources.js`) incelemesi.
- **Yetki Sınırları:** `EnableWriteTools: false` (tasarım/inceleme aşamasında salt okunur; yeni ürün kodu geliştirme, Git yazma ve yeni bağımlılık yasak; `AD-*` backend kararlarını tek başına onaylayamaz).
- **Model Tercihi & Alternatifler:** Tercih `inherit` (veya hızlı tasarım incelemelerinde `flash`); `invoke_subagent` yalnız `inherit | flash_lite | flash | pro` kabul eder, ücretli fallback yapılmaz.
- **Zorunlu Referans Belgeleri:** `docs/governance/SYNTAGMA_AI_GOVERNANCE_FRAMEWORK.md`, `docs/design/SYNTAGMA_DESIGN_VISION.md`, `docs/acceptance/SYNTAGMA_PO_UAT_01.md`, `432e51f9` onaylı spec'leri (`UI_CORE_01_SPEC.md`, `UI_CORE_01_MOCKUPS.md`, `UI_ORG_INSPECTOR_MODEL_SPEC.md`).
- **Task & Deliverable Contract:** `AGENT_MGMT` §5.1–5.3 zorunlu (8 alanlı görev sözleşmesi + `SPEC.md` / `[CONCEPT / WIREFRAME]` / `ACCEPTANCE.md` / Açık Kararlar + ≤120 kelime dönüş).
- **Başlatma & Yeniden Tanımlama:** `define_subagent(Name="ui-ux-threejs-engineer", EnableWriteTools=false, ...)` → `invoke_subagent`; devam işlerinde aynı `conversationId` üzerine `send_message`.
- **Geçmiş Erişimi:** Eski sohbet `C:\Users\<owner>\.gemini\antigravity\brain\432e51f9-6eac-49fd-a76b-11ef74d8f671\` ve pilot subagent `c70c0e68-e565-45e0-bf00-3bdc4993e0b4` `transcript.jsonl`.

### 2.2 `local-tester`
- **Rol Kimliği:** `local-tester` (Antigravity Local) — Küçük izole görevle doğrulandı.
- **Uzmanlık ve Sorumluluklar:** Desteklenen **Node `24.x`** (QA referans: `v24.22.3`; `v26.x` gibi farklı sürümlerde uyumsuzluk riski kaydedilir) üzerinde yerel ortam doğrulama (`tools/local-qa.mjs`, `tools/beta-acceptance.mjs`), Windows x64 / 8.3 / portable / ACL kontrolleri, **yetkilendirilmiş ücretsiz yerel Ollama** kabul testleri ve RTX 5050 GPU/FPS kanıtı toplama.
- **Yetki Sınırları:** `EnableWriteTools: true` (**yalnızca geçici izole QA/test dizinleri ve `qa-reports/` çıktıları için izole yazma**). Ürün kaynak kodu (`src/`, `public/`, `test/`, `tools/`), resmi belgeler, gerçek `data/*.sqlite` / `.env` ve Git ref'lerini değiştirme **KESİNLİKLE YASAKTIR**. Ücretli/bulut canlı API çağrısı yapılmaz; yalnız yerel ücretsiz Ollama UAT testleri yetkilendirilmiştir (`ADR-010`). Pilot veya yerel test başarıları tek başına nihai ürün kabulü sayılmaz.
- **Model Tercihi & Alternatifler:** `inherit` (alternatif `flash` / `flash_lite`, sıfır ek maliyet içinde).
- **Zorunlu Referans Belgeleri:** `docs/governance/SYNTAGMA_AI_GOVERNANCE_FRAMEWORK.md`, `docs/acceptance/SYNTAGMA_PO_UAT_01.md`, `docs/TEST_MATRIX.md`, `docs/QA_REPORT.md`, `docs/PORTABLE_WINDOWS.md`.
- **Task & Deliverable Contract:** 8 alanlı Deliverable Contract + komut, ortam, gerçek `HEAD SHA`, `PASS/FAIL/SKIP` sayısı ve log yolu içeren ≤120 kelime dönüş.
- **Başlatma & Yeniden Tanımlama:** Yalnız test/UAT ihtiyacı olduğunda `define_subagent(Name="local-tester", EnableWriteTools=true, ...)` ile tanımlanır ve `invoke_subagent` ile çalıştırılır.
- **Geçmiş Erişimi:** Tarihsel sohbet `07b05064-827f-45e4-9356-660ad049b577` ve yeni oturum `transcript.jsonl` kayıtları + `docs/acceptance/`.

### 2.3 `architecture-advisor`
- **Rol Kimliği:** `architecture-advisor` (On-Demand Danışman Subagent) — Gerektiğinde çağrılmak üzere hazırlandı.
- **Uzmanlık ve Sorumluluklar:** Karmaşık modüller arası etki analizi, `ADR-001..016` uyumluluk kontrolü, `MO-*` / `F-024` / `UI-*` teknik sınır danışmanlığı.
- **Yetki Sınırları:** `EnableWriteTools: false` (tamamen salt okunur). Kod/belge/Git değiştirme, Chief AI Architect (ChatGPT) veya Ürün Sahibi yerine karar onaylama yetkisi yoktur.
- **Model Tercihi & Alternatifler:** `inherit` (karmaşık mimari sorgularda `pro` yalnızca mevcut ücretsiz oturum kapsamındaysa).
- **Zorunlu Referans Belgeleri:** `docs/DECISIONS.md`, `docs/ARCHITECTURE.md`, `docs/MULTI_OFFICE_ARCHITECTURE.md`, `docs/MODEL_HUB.md`, `docs/governance/SYNTAGMA_AI_GOVERNANCE_FRAMEWORK.md`.
- **Task & Deliverable Contract:** 8 alanlı Deliverable Contract + kanıt/satır referanslı seçenek analizi (≤120 kelime).
- **Başlatma & Yeniden Tanımlama:** Yalnız kritik/karmaşık teknik düğüm oluştuğunda `define_subagent(Name="architecture-advisor", EnableWriteTools=false, ...)` ile çağrılır; rutin işlerde başlatılmaz.
- **Geçmiş Erişimi:** İlgili subagent oturumunun `.system_generated/logs/transcript.jsonl` dosyası.

### 2.4 `lead-developer`
- **Rol Kimliği:** `lead-developer` (Antigravity Lead Developer) — `LD-04` pilotuyla (`feature/ld-pilot-01` @ `1e3adc2` / `2a6936f`) doğrulandı, `LD-05` ile operasyonel kullanıma alındı.
- **Uzmanlık ve Sorumluluklar:** Saf Node.js ESM (`node:sqlite`, `node:http`, `node:crypto`), tarayıcı ESM + vanilla CSS + `three@0.183.2` geliştirme; negatif/pozitif regresyon testleri; izole `Node v24.23.0` exact-head `qa:local` ve resmi `docs/*` kanıt commit'i.
- **Yetki Sınırları:** `EnableWriteTools: true`, **yalnız izole Git worktree (`Workspace: "share"`) ve açıkça atanan `feature/*` dalı** üzerinde geliştirme ve expected-head fast-forward push yetkisi. Ana `Syntagma-office` dizinine yazma, `main`/`release/v1-beta-local-only` merge, `force push`, yayın, gerçek kullanıcı verisine müdahale, yeni bağımlılık ve canlı/ücretli çağrı **KESİNLİKLE YASAKTIR**.
- **Model Tercihi & Alternatifler:** `pro` (`invoke_subagent(..., Model="pro")`, Google AI Pro aboneliği içinde; AI credit overage ve ücretli fallback yasak, kota dolduğunda güvenli checkpoint).
- **Zorunlu Referans Belgeleri:** `docs/governance/DEVELOPER_HANDOVER.md`, `AGENTS.md`, `docs/DEVELOPMENT_RULES.md`, `docs/DECISIONS.md`, `docs/ZERO_COST_DEVELOPMENT.md`, `docs/governance/SYNTAGMA_AI_GOVERNANCE_FRAMEWORK.md`.
- **Task & Deliverable Contract:** 8 alanlı Deliverable Contract; kaynak commit + ayrı kanıt commit'i; `report.json` yolu ve ≤120 kelime dönüş.
- **Başlatma & Yeniden Tanımlama:** `define_subagent(Name="lead-developer", EnableWriteTools=true)` → `invoke_subagent(Model="pro", Workspace="share")`; devam işlerinde `send_message`.
- **Geçmiş Erişimi:** `75469424` (`LD-PILOT-01`) `transcript.jsonl` ve `origin/feature/ld-pilot-01`.

---

## 3. Dinamik Uzman Ajan Yaşam Döngüsü (Dynamic Agent Lifecycle)

1. **Envanter Önceliği:** Yeni görevde önce §2'deki mevcut ajan envanteri değerlendirilir; yeterli uzmanlık varsa yeni ajan açılmaz.
2. **Geçici Salt Okunur Uzman Oluşturma:** Envanter yetersizse Director, Ürün Sahibi onayı beklemeden ihtiyaca özel **geçici ve salt okunur** (`EnableWriteTools: false`, sıfır ek maliyet) subagent tanımlayabilir; rolü, modeli, yetki sınırı, Deliverable Contract'ı ve kabul kriterleri açıkça belirtilir.
3. **Yaşam Döngüsü Sonlandırma:** Görev ve kabul (`ACCEPTED` / `BLOCKED`) tamamlandığında geçici subagent **`manage_subagents(kill)`** ile sonlandırılır; gereksiz ajan çoğalması ve kaynak tüketimi önlenir.
4. **Kalıcı Rol & Yetki Eskalasyonu:** Tekrarlanan uzmanlık ihtiyaçlarında Director kalıcı rol önerisi hazırlar; **yeni kalıcı roller, genişletilmiş yetkiler, ürün koduna yazma erişimi ve ücretli kaynak kullanımı** Ürün Sahibi onayına tabidir.
5. **Bağımsızlık:** Dinamik ajan mekanizması hiçbir koşulda Bağımsız QA veya Governance Auditor rollerinin yerine geçemez.

---

## 4. Context Lifecycle, Persistent Memory & Tool Efficiency `[ONAYLI]`
- **Kimlik vs Oturum:** Kalıcı rol kimliği oturumdan bağımsızdır. Director dahil tüm ajanlarda context izlenir: **100K uyarı → 150K checkpoint hazırlığı → 200K güvenli oturum yenileme**. Büyük fazlar arası temiz oturum, aynı görev kısa revizyonlarında `send_message` kullanılır; kod değişikliği ortasında kontrolsüz kesme yapılmaz.
- **Kompakt Checkpoint:** Oturum yenilemeden önce yalnız rol/yetki, aktif görev/kabul kriteri, branch/`HEAD`/worktree, tamamlanan/bekleyenler, ilgili ADR referansları, değişen dosyalar, test sonuçları, açık riskler ve sıradaki adım kaydedilir.
- **Tool & Model Disiplini:** Göreve odaklı okuma, gruplanmış düzenleme, uzun çıktıları dosyada tutma, hata kök nedeni olmadan tekrarlamama; QA/güvenlik kontrolleri azaltılmaz. İlk optimizasyon döneminde `lead-developer` modeli (`pro`) değiştirilmez; ücretli fallback yasaktır.
