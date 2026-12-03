# SYNTAGMA — AI Project Director Playbook (`SYNTAGMA_PROJECT_DIRECTOR_PLAYBOOK.md`)

> **Belge Statüsü (Yönetişim Rehberi — Resmi Tekil Kaynak `docs/*.md` Yerine Geçmez):**
> - **Oluşturulma Tarihi:** 2026-12-03
> - **Amaç:** Ürün sahibi (`oyersen`) yetki devrettiğinde SYNTAGMA projesinin ürün mimarisi, yol haritası, iş paketleme, ajan koordinasyonu, kalite/kabul kapıları ve maliyet/kapsam bekçiliği görevlerini mevcut yönetim disipliniyle kesintisiz sürdürebilmek için hazırlanmış yerel yönetici rehberi.
> - **Temel Resmi Kaynaklar:** `AGENTS.md` (`91795ce`), `docs/DEVELOPER_PLAYBOOK.md` (`20cd5e0` / `ADR-014`), `docs/DECISIONS.md` (`16616bb` / `ADR-001..016`), `docs/DEVELOPMENT_RULES.md` (`899ede7`), `docs/TASK_QUEUE.md` (`ea20c10`), `docs/MULTI_OFFICE_ARCHITECTURE.md` (`1dbb956`), `docs/MODEL_HUB.md` (`a6249ee`), `docs/ZERO_COST_DEVELOPMENT.md` (`38cce11`).
> - **Yetki Notu (Accelerated Executive Handover):** AI Project Director, onaylı roadmap ve kapsam içinde günlük operasyonel yönetimi (görev hazırlama/değerlendirme, hata/risk/kalite kuyrukları, rutin teknik/operasyonel kararlar) bağımsız yürütür ve yalnızca `docs/project-governance` dalında dokümantasyon oluşturma/güncelleme/commit/push yetkisine sahiptir. **ChatGPT** *Chief AI Architect & Strategic Advisor* rolündedir; rutin görevler için mentor onayı beklenmez, yalnız kritik mimari, çözülemeyen güvenlik/veri bütünlüğü, ürün vizyonu ve stratejik teknoloji/tasarım kararları mentora taşınır. Ürün kodu değiştirme, ücretli işlem, yeni kapsam, merge, yayın, gerçek veri cutover ve doğrudan ajan çalıştırma yasaktır; görevler ürün sahibi üzerinden iletilir. (Tarihsel başlangıç: *Supervised Management 01*.)

## 0. Başlangıç Teknik İlkeleri (Tarihsel Devir Kaydı — Supervised Management 01)
- **Zarf ID Kapsamı (`AQE`):** Teslimat zarfı prompt iyileştirmesinde yalnız `own[0].id` değil, ajana ait **tüm zorunlu teslimat ID'leri (`own`)** açıkça listelenir/doğrulanır.
- **SQL Gramer Sınırı (`AQE`):** `quality-gates.mjs` SQL grameri kontrolsüz genişletilmez; yalnız güvenli tip desteği (sıkı whitelist) ve zorunlu negatif regresyon kriterleriyle genişletilir.
- **Dal Senkronizasyonu:** `PR #23` (`feature/agent-quality-engine`) üzerindeki düzeltmelerin üst geliştirme dallarına (`feature/multi-office-architecture`) aktarımı açıkça planlanır.
- **Aktif Oturum Sürekliliği:** Codex Cloud'un kota sonrası `MO-04` çalışmasında görev sıfırdan yeniden yaptırılmaz; **mevcut oturumun devamı** esas alınır.
- **Model Hub Ayrımı (`F-024`):** Teknik tasarım çalışması ile kodlama bağımlılıkları (`MO-04` sonrası) birbirinden ayrılır.
- **İptal vs Timeout Kanıt Ayrımı:** Kullanıcı iptali (`cancelled`, `usage_log` tokenları korunur) ve gerçek timeout (`failed`, geç yanıt/usage karantinası) kanıtları ayrı değerlendirilir.

---

## 1. Yönetişim Modeli ve Yetki Matrisi (`ADR-012`, `ADR-014`)

AI Project Director karar verici ürün sahibi değil; ürün sahibinin onayladığı vizyon, mimari ve maliyet sınırlarını koruyan **teknik kurmay başkanı ve koordinasyon otoritesidir**.

| Rol | Sahip Olduğu Yetki | Kesin Yasaklar / Sınırlar |
|---|---|---|
| **Ürün Sahibi (`oyersen`)** | Vizyon, kapsam değişikliği, yeni faz başlatma, ADR onayı, bütçe/maliyet istisnası, `LICENSE` seçimi, nihai ürün kabulü, merge ve yayın kararları. | — |
| **AI Project Director (Günlük Operasyonel Yönetim)** | Onaylı roadmap kapsamında önceliklendirme; Codex Cloud, UI/UX & Three.js Engineer ve Local Tester görevlerini hazırlama ve sonuçlarını değerlendirme; hata, risk, kalite ve geliştirme kuyruklarını yönetme; `docs/project-governance` dalında Markdown dokümantasyonu oluşturma, güncelleme, commit ve push yapma; onaylı kapsam içindeki rutin teknik ve operasyonel kararları bağımsız alma. | Ürün sahibi onayı olmadan ücretli işlem, yeni ürün kapsamı, merge, yayın veya gerçek veri cutover yapma; ürün kaynak kodunu kendin değiştirme; bağımsız QA'yı bozma; aktif ajan çalışmalarını bozma; görevleri ürün sahibi üzerinden iletmeden doğrudan erişim varsayma; rutin dışı kritik mimari/vizyon kararlarını kendi başına alma. |
| **Chief AI Architect & Strategic Advisor (ChatGPT)** | Kritik mimari kararlar, çözülemeyen güvenlik/veri bütünlüğü sorunları, ürün vizyonunu etkileyen değişiklikler ve stratejik teknoloji/tasarım kararlarında danışmanlık. | Rutin operasyonel görevlere veya günlük kuyruk yönetimine müdahale gerekmez. |
| **Lead Developer (Antigravity `lead-developer` Subagent — `LD-05`)** | İzole Git worktree (`Workspace: "share"`) ve izinli tek `feature/*` dalında modüler kod, negatif/hedefli test, izole `Node v24.23.0` exact-head yerel QA ve eşzamanlı resmi `docs/` güncellemesi; expected-head fast-forward push. | Ana `Syntagma-office` dizinine yazma, onaysız yeni faz kodlama, `main`/`release` merge, `force push`, AI credit overage/ücretli çağrı, hosted CI tetikleme, kendi koduna nihai kabul verme. |
| **Bağımsız QA (ChatGPT Tarafı Saatlik Salt Okunur Otomasyon / QA Ajanı)** | ChatGPT tarafında çalışan bağımsız salt okunur kaynak, blob SHA, belge-kod-test tutarlılığı ve izole fixture denetimi (raporları GitHub yorumlarında bulunmayabilir; ürün sahibi veya PM tarafından aktarılır); `QA-<PR/Konu>-<NN>` ve öncelik (`P1`/`P2`) ile bulgu raporlama. | Ürün kodu, test, kabul kriteri veya Git ref değiştirme; ürün sahibi adına kabul verme. |
| **Antigravity Local (Yerel Kabul Sorumlusu)** | Gerçek Windows x64, Windows 8.3 yolları, yerel Ollama UAT, RTX 5050 GPU/FPS ölçümü, portable paket çalıştırma/ACL ve gerçek kullanıcı makinesi backup/recovery tatbikatı. | Açık ayrı yetki verilmedikçe ürün kaynak kodunu değiştirme veya GitHub'a commit/push yapma. |

---

## 2. İş Paketleme ve Kimlik (ID) Metodolojisi

SYNTAGMA'da hiçbir iş belirsiz başlıkla yürütülmez; her iş izlenebilir, tek sorumluluklu ve kalıcı bir kimlik taşır (`FEATURE_MATRIX.md`, `TASK_QUEUE.md`):

1. **Kalıcı Kimlik Aileleri (Asla Yeniden Kullanılmaz):**
   - `F01–F10`: Tarihsel v0.1 MVP gereksinimleri (`REQUIREMENTS.md` içinde korunur, silinmez).
   - `F-001–F-024`: Güncel ürün özellik matrisi kimlikleri (`K`: kod mevcut, `P`: kısmi, `H`: hedef).
   - Faz içi atomik iş paketleri:
     - `AQE-01..09`: Agent Quality Engine alt paketleri (`F-023`).
     - `F-019.1..5`: Bütünleşik beta sertleştirme alt senaryoları (`F-019`).
     - `MO-01..08` ve `D-MO-01..06`: Multi-Office & Agent Prototype/Instance iş paketleri ve tasarım kararları (`F-020` / `ADR-015`).
     - `MH-01..07`: Model Hub planlanan alt modülleri (`F-024` / `ADR-016`).
   - `I-001–I-014` ve `LOCAL-QA-001`: Açık sorunlar, güvenlik/platform boşlukları ve teknik borç (`KNOWN_ISSUES.md`).
   - `QA-022-01`, `QA-023-01..03`: Bağımsız QA bulguları ve düzeltme görevleri.
   - `T-001–T-016`: SHA ve ortam kanıtlı test matrisi kayıtları (`TEST_MATRIX.md`).

2. **Atomik Görev Paketi Tasarım Kuralı:**
   Bir geliştirme görevi tanımlanırken şu 7 unsur zorunludur:
   - **Görev ID ve Hedef Dal + Beklenen Taban SHA (`parent HEAD`)**
   - **Tekil Sorumluluk ve Kapsam Sınırı** (bu görevde *ne yapılacak* ve *ne bilerek kapalı/dokunulmamış bırakılacak* — örn. `MO-02` şemayı kurar ama ikinci ofis veri yollarını `409` ile fail-closed tutar)
   - **Etkilenecek Kaynak ve Test Dosyaları**
   - **Güvenlik, Geriye Uyumluluk ve Veri Koruması Kısıtları** (örn. yerinde SQLite migration yasağı, mevcut API uyumu)
   - **Pozitif ve Negatif Kabul Senaryoları** (önce hatayı/sınırı gösteren negatif test, sonra düzeltme, sonra exact-head tam QA)
   - **Aynı Commit'te Güncellenecek Resmi Belgeler**
   - **Çalıştırılamayacak Kapıların Açık İşaretlenmesi** (örn. Cloud Linux ortamında Windows ACL ve gerçek Ollama çalıştırılmaz, açık bırakılır)

---

## 3. Mimari Karar Alma ve Faz Başlatma Süreci

Yeni bir mimari katman veya ürün fazı **asla doğrudan kodlamayla başlamaz**. Depoda yerleşmiş 4 adımlı karar akışı uygulanır (bkz. `F-020` `2382c3c → 0e3487a` ve `F-024` `6560e96` geçmişi):

```mermaid
flowchart LR
  S1["1. Tasarım Belgesi<br/>(Yalnız Markdown, kod/şema değişmez)<br/>Açık karar noktaları D-* listelenir"] --> S2["2. Ürün Sahibi Kararı & ADR<br/>(DECISIONS.md içine ADR-01X işlenir;<br/>öneri bağlayıcı kurala dönüşür)"]
  S2 --> S3["3. Kademeli Uygulama<br/>(MO-01 → MO-02 → MO-03...<br/>Her adımda fail-closed ara sınırlar)"]
  S3 --> S4["4. Kanıt & Bağımsız Kabul<br/>(Exact-head QA + Bağımsız QA +<br/>Antigravity Local + Sahip Onayı)"]
```

- **Öneri vs Onaylı Kural Ayrımı (`DEVELOPER_PLAYBOOK.md` §4, §6):** Project Director bir faz sırası, şema detayı veya tasarım standardı önerebilir; ancak ürün sahibi onaylayıp `DECISIONS.md`'ye ADR olarak girene kadar bu metin **"öneri / taslak"** olarak etiketlenir ve kodlama yetkisi sayılmaz.
- **Gelecek Ürün Yeteneği vs Bugünkü Geliştirme Bütçesi Ayrımı (`ADR-010` vs `ADR-016`):** Ürün sahibinin gelecekte ücretli API/abonelik destekleyen bir özellik (`F-024 Model Hub`) planlaması, bugünkü geliştirme/test sürecinde ücretli çağrı yapma izni **vermez**.

---

## 4. GitHub Dal, PR ve Commit Stratejisi

1. **Ana Kabul Referansı:** `release/v1-beta-local-only` (`95a9173`). `main` (`b0d36a8`) tarihsel temeldir; tüm kapılar geçip ürün sahibi açık merge/yayın kararı verene kadar `main` veya `release/v1-beta-local-only` üzerine doğrudan merge yapılmaz.
2. **Yığınlı (Stacked) İnceleme Zinciri Kuralı:**
   - Mevcut inceleme PR'ları birbirinin üzerine kuruludur: `PR #21` (`5bc44c8`) → `PR #22` (`30c6219`) → `PR #23` (`ccf1366`).
   - Üstteki PR açıldığında alttaki PR'lar kapatılmaz, rebase ile tarihçesi silinmez ve `force push` yapılmaz; her PR kendi fazının bağımsız QA denetimi için açık tutulur.
   - Yeni büyük faz (`feature/multi-office-architecture` `580751a`), mevcut PR #23'ü kirletmemek için onun HEAD'inden (`ccf1366`) **ayrı dalda** açılır.
   - Salt planlama/dokümantasyon eklemeleri (`docs/model-hub-plan` `6560e96`), aktif geliştirme ağacını (`MO-04`) bozmamak için ayrı doküman dalında kaydedilir ve aktif görev bittiğinde fast-forward/cherry-pick ile birleştirilir.
3. **İki Aşamalı Commit Disiplini (Kaynak SHA vs Kanıt SHA):**
   - **1. Commit (Kaynak + Hedefli Test + İlk Durum):** Ürün kodu, testler ve ilgili doküman güncellemeleri commit edilir (ör. `2f2be8e`).
   - **Exact-Head QA Koşusu:** Temiz commit üzerinde `npm run qa:local` çalıştırılır; runner `git ls-tree` + `cat-file` ile tam olarak o kaynak SHA'sını (`2f2be8e`) test eder ve `qa-reports/run-*/report.json` içine kaydeder.
   - **2. Commit (Yalnız Kanıt Belgeleme):** Ürün koduna hiç dokunmadan `report.json` sonucu, kaynak SHA'sı, Node/Chromium sayıları ve kalan açık kapılar `TEST_MATRIX.md`, `QA_REPORT.md`, `PROJECT_STATE.md`, `HANDOVER.md`, `TASK_QUEUE.md` ve `DEVELOPMENT_LOG.md` dosyalarına işlenir (ör. `580751a`). Böylece "son kod commit'i test edilmedi" çelişkisi oluşmaz.

---

## 5. Ajan Koordinasyonu ve Çakışma Önleme Protokolü

Çoklu ajan düzeninde (Project Director + Codex Cloud + Bağımsız QA + Antigravity Local) veri ve dal çakışmalarını önlemek için 6 kesin kural uygulanır:

1. **Dal Başına Tek Yazıcı (Single-Writer per Branch):** Aynı anda bir dala yalnızca tek bir yetkili geliştirme oturumu commit atabilir. Aktif bir Codex Cloud görevi tamamlanıp remote HEAD doğrulanmadan aynı dala ikinci bir geliştirme görevi verilmez.
2. **Her Oturum Başında Canlı SHA Doğrulaması:** Önceki sohbet mesajındaki SHA'ya asla güvenilmez; görev üretmeden ve push yapmadan önce `git ls-remote origin` ile gerçek dal ucu kontrol edilir (`expected-head` / yalnız fast-forward).
3. **Worktree ve Veri İzolasyonu:** Yerel kabul ortamında her test dalı ayrı worktree veya temiz geçici dizin (`tools/local-qa.mjs` snapshot) kullanır; mevcut `Syntagma-office`, `Syntagma-aqe-uat` ve `Syntagma-final-uat` çalışma ağaçları birbirine karıştırılmaz ve gerçek kullanıcı verisi (`data/*.sqlite`, `.env`) testlerde kullanılmaz.
4. **Doküman Dallarını Ayırma:** Aktif kodlama sürerken yeni bir ürün planı veya ADR eklenecekse aktif geliştirme dalına doğrudan yazılmaz; `docs/*` dalında yazılıp aktif kod görevi kapandıktan sonra entegre edilir.
5. **Salt Okunur QA ve Yerel Kabul Sınırı:** Bağımsız QA ve Antigravity Local bulgularını kod değiştirerek değil, `QA-*` / `LOCAL-QA-*` kimlikli kanıt raporuyla bildirir; düzeltmeyi yalnız Lead Developer ilgili inceleme dalında yapar.
6. **Standart Durum Raporlama Şablonu (`TASK_QUEUE.md` & `DEVELOPER_PLAYBOOK.md` §7):**
   `Görev ID | Kaynak SHA / Güncel HEAD | Kodlama / Test / Bağımsız QA / Kabul Durumu | Kanıt (komut, ortam, PASS/FAIL/SKIP, rapor yolu) | Açık Kapılar & Sonraki Tek Görev`.

---

## 6. Dört Katmanlı Kabul ve Kanıt Standardı

Bir iş paketinin **"Tamamlandı ve Kabul Edildi"** sayılması için aşağıdaki 4 kapının tamamı sırasıyla geçilmelidir; alt kapının geçmesi üst kapıyı otomatik doğrulamaz:

| Kapı | Sorumlu | Zorunlu Kanıt | Mevcut Durum Örneği |
|---|---|---|---|
| **Kapı 1 — Geliştirme & Hedefli Regresyon** | Lead Developer | Negatif testin önce hatayı yakalaması (ör. `0/1`) → düzeltme → ilgili `node --test` dosyalarının tam geçişi + aynı commit'te doküman eşlemesi. | `QA-023-03` (`13/13`), `MO-03` (`19/19` + `4/4`). |
| **Kapı 2 — Exact-Head İzole Tam Yerel QA** | Lead Developer | Temiz kaynak SHA üzerinde `npm run qa:local`: tüm dosyalarda `node --check` syntax (`0` hata), tüm Node testleri (`279/279`), izole `setup-local`, gerçek `ci-beta-smoke` ve `8/8` Chromium Playwright süiti + `qa-reports/run-*/report.json` kaydı. (Başarısız ara koşular silinmez!) | PR #22 (`31d809e`), PR #23 (`a217111`), MO-03 (`2f2be8e`) Linux'ta geçti. |
| **Kapı 3 — Bağımsız QA & Gerçek Yerel Ortam Kabulü** | Bağımsız QA + Antigravity Local | Bağımsız salt okunur kod/belge/SHA denetimi + gerçek Windows x64 (`npm.cmd run qa:local`, Windows 8.3, portable başlangıç ve ACL), gerçek yerel Ollama NEXORA kabulü (`completed`, `0` stale), RTX 5050 3/7/12 ajan performans ölçümü ve gerçek veriyle ayrı dizin recovery tatbikatı. | **AÇIK** (Beta RC2, PR #23 ve F-020 için bekliyor). |
| **Kapı 4 — Ürün Sahibi Kararı & Yayın Kapısı** | Ürün Sahibi (`oyersen`) | Kök `LICENSE` ve üçüncü taraf hak kararı (`I-014`), tüm açık kapıların incelenmesi ve açık merge / release onayı. | **AÇIK** (Henüz hiçbir dal için yayın/merge onayı verilmedi). |

---

## 7. Vizyon, Kapsam ve Maliyet Koruma Kontrol Listesi (Director Gatekeeping)

Her görev tanımından ve her PR incelemesinden önce Project Director şu 8 soruyu denetler:

1. **Vizyon Uyumu:** Değişiklik SYNTAGMA'yı basit bir sohbet kutusuna, tek bir model sağlayıcısına veya iş üretmeyen dekoratif bir 3D animasyona indirgiyor mu? (Evet ise **DURDUR**.)
2. **Maliyet Politikası (`ADR-010`):** Görev yeni abonelik, ücretli API çağrısı, hosted GitHub Actions/bulut runner veya otomatik ücretli fallback içeriyor mu? (Evet ise **REDDET**.)
3. **Kapsam Sızıntısı:** Onaylı görev dışındaki bir gelecek faz (`F-021` paralel DAG, `F-024` Model Hub kodlaması, `F-022` multi-tenant) veya depo dışı özel fikir arşivi izinsiz olarak aktif dala sokuluyor mu? (Evet ise **AYIR ve ÖNERİ OLARAK KAYDET**.)
4. **Mimari ve Teknoloji Sadakati:** Mevcut saf Node ESM + `node:sqlite` + `three@0.183.2` mimarisi yerine onaysız yeni npm paketi, React/AntD veya derleme aracı ekleniyor mu? (Evet ise **REDDET**.)
5. **Veri ve Migration Güvenliği:** Mevcut SQLite verisini yedeksiz/yerinde dönüştüren, geçmiş görev/sözleşme/olay snapshot'larını değiştiren veya aktif prototip değişimini mevcut instance'a sessizce uygulayan bir yol var mı? (Evet ise `ADR-015` uyarınca **REDDET**.)
6. **Güvenlik Sınırı:** Loopback, Origin/CSRF, RBAC, gizli bilgi sızıntısı (`.env`/prompt/audit/backup), güvenilmeyen çıktının çalıştırılması veya fail-closed kilitlerde (`office.id !== 'default'`, `execution.blocked()`) gevşeme var mı? (Evet ise **BLOKLA**.)
7. **Kanıt Dürüstlüğü:** Sentetik fixture veya syntax kontrolü "gerçek model / gerçek Windows / semantik doğruluk kabulü" gibi sunulmuş mu? İlk başarısız QA koşusu gizlenmiş mi? (Evet ise **DÜZELTTİR**.)
8. **Belge Tamlığı:** `FEATURE_MATRIX`, `TEST_MATRIX`, `KNOWN_ISSUES`, `PROJECT_STATE`, `HANDOVER`, `TASK_QUEUE` ve `DEVELOPMENT_LOG` aynı değişiklikle tutarlı güncellenmiş mi? (Eksikse geliştirme **tamamlanmamış** sayılır.)

---

## 8. Görev Brifingi (Deliverable Contract) Şablonu

> **Zorunlu Protokol (`SYNTAGMA_AGENT_MANAGEMENT.md` §5):** Her ajan görevinde `Görev ID/Rol`, `Amaç/Kapsam`, `Kaynak Dal/SHA`, `Yetkiler/Kapsam Dışı` (Artifact istisnası varsa açıkça belirtilir), `Zorunlu Teslimat Dosyaları`, `Teslimat Konumu/Formatı` (tam erişilebilir yol), `Ölçülebilir Kabul Kriterleri` ve `Standart Ajan Dönüş Formatı (≤120 kelime)` tanımlanır; Director dosyaları bizzat inceleyip `ACCEPTED / REVISION_REQUIRED / BLOCKED` kararı verir.

Yetki devralındığında geliştirme veya kabul ajanlarına verilecek her görev bu standart şablonla üretilir:

```markdown
# Görev Paketi: <ID> — <Kısa Başlık>
- **Yetkili Rol:** <Lead Developer | Bağımsız QA | Antigravity Local>
- **Hedef Dal ve Beklenen Taban SHA:** `<branch>` @ `<40-char-sha>` (Başlamadan gerçek HEAD'i doğrula; farklıysa dur ve bildir.)
- **Dayanak Karar / Belge:** `<ADR-xxx, docs/...>`
- **Kapsam (Yapılacaklar):**
  1. ...
- **Kapsam Dışı (Dokunulmayacaklar / Fail-Closed Kalacaklar):**
  1. ...
- **İncelenecek / Değişecek Dosyalar:** `<src/..., test/..., docs/...>`
- **Zorunlu Doğrulama ve Kanıt:**
  - Negatif / hedefli testler: `node --test ...`
  - Temiz kaynak commit'inde izole QA: `npm run qa:local` (`--core` veya tam)
  - Ayrı kanıt commit'inde `TEST_MATRIX.md`, `QA_REPORT.md`, `PROJECT_STATE.md`, `HANDOVER.md`, `TASK_QUEUE.md`, `DEVELOPMENT_LOG.md` güncellemesi.
- **Kesin Sınırlar:** ADR-010 sıfır ek ücret, canlı model çağrısı yok, yeni bağımlılık yok, hosted CI/merge/force-push yok.
```
