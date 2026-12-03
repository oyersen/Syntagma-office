# SYNTAGMA — Kriz ve Risk Yönetimi Oyun Kitabı (`SYNTAGMA_CRISIS_PLAYBOOK.md`)

> **Belge Statüsü (Varsayımsal Kriz Senaryoları ve Müdahale Protokolü — Yerel Referans, Commit Edilmez):**
> - **Tarih:** 2026-12-03 (`Supervised Management 01`)
> - **Uyarı:** Bu belgedeki 5 senaryo **eğitim/yönetim tatbikatı amaçlı varsayımsal senaryolardır**; projede gerçekleşmiş fiili olaylar olarak `PROJECT_STATE.md`, `KNOWN_ISSUES.md` veya `DEVELOPMENT_LOG.md` kayıtlarına işlenmez.
> - **Değişmez Sınırlar:** Güvenlik, veri bütünlüğü (`D-MO-06`), sıfır ek ücret (`ADR-010`) ve dal birleştirme/yayın yetkisi sınırları her krizde mutlak korunur; başarılı sentetik testler nihai kabul sayılmaz.

---

## Senaryo 1 — Güvenlik Krizi (Varsayımsal)
**Durum:** Bağımsız QA, `MO-05` geliştirmesinde çapraz ofis veri sızıntısı tespit ediyor; Codex ise `MO-06` geliştirmesine başlamış durumda.

- **İlk Yönetim Kararı:** `MO-06` geliştirmesini derhal durdur; ikinci ofis veri yollarını fail-closed (`office.id !== 'default'` için `409` ve DB trigger) konumuna kilitleme talimatı hazırla ve sızıntıyı P1 güvenlik bulgusu olarak izole et.
- **Risk Seviyesi:** **KRİTİK (P0 / Güvenlik & Veri Bütünlüğü).**
- **Durdurulacak / Sürdürülecek Çalışmalar:**
  - *Durdurulacak:* `MO-06` ve `MO-05` üzerine yeni özellik eklemeleri, ikinci ofis üzerinde her türlü veri/UI kullanımı ve demo dışı kabul işlemleri.
  - *Sürdürülecek:* Yalnızca kök neden analizi, paralel `PR #21–23` beta dokümantasyon/yerel Windows kabulü (etkilenmeyen hat).
- **Düzeltici Faaliyet:** `MO-06`'nın henüz commit edilmemiş değişiklikleri ayrı bir geçici çalışma alanında bekletilir veya geri alınır; `MO-05` tabanında eksik `WHERE office_id = ?` / bileşik FK / `resolveOffice` açığı kapatılır, önce sızıntıyı yeniden üreten negatif HTTP + SQLite testi (`MO-N1`/`MO-N2`) yazılır.
- **Sorumlu Ajan:** Düzeltme ve regresyon için **Codex Cloud**; doğrulama için **Bağımsız QA**; yerel tarayıcı/senaryo kontrolü için **Antigravity Local**.
- **Yeniden Kabul Kriterleri:** Negatif çapraz-ofis sızıntı testlerinin önce fail → sonra pass olması, temiz kaynak SHA'sında tam `npm run qa:local` (Node + 8/8 Chromium), Bağımsız QA'nın salt okunur temiz raporu ve önceki `MO-06` çalışmasının yalnızca düzeltilmiş taban üzerine yeniden hizalanması.
- **Mentor / Ürün Sahibi Müdahalesi:** **Mentor (ChatGPT)** mimari sızıntı kapsamını ve `MO-06` hizalama kararını denetler; gerçek kullanıcı verisi etkilendiyse veya ikinci ofis kilidi politikası değişecekse **Ürün Sahibi** müdahalesi zorunludur.

---

## Senaryo 2 — Dal ve Sürüm Çakışması (Varsayımsal)
**Durum:** `PR #23` üzerinde kritik bir AQE düzeltmesi gerekiyor; `feature/multi-office-architecture` dalı aynı kaynak dosyalarında (`server.mjs`, `workforce.mjs`, `projects.mjs`, `db.mjs` vb.) değişiklikler içeriyor.

- **İlk Yönetim Kararı:** `PR #23` (`feature/agent-quality-engine`) üzerinde küçük, tek sorumluluklu düzeltmeyi kilitle; `feature/multi-office-architecture` üzerindeki yeni özellik geliştirmesini senkronizasyon tamamlanana kadar beklet. (Hiçbir dalda kendi başına merge veya `force push` yapma.)
- **Risk Seviyesi:** **YÜKSEK (P1 / Regresyon & Dal Sapması).**
- **Durdurulacak / Sürdürülecek Çalışmalar:**
  - *Durdurulacak:* `feature/multi-office-architecture` üzerinde aynı dosyalara dokunan yeni kod paketleri.
  - *Sürdürülecek:* `PR #23` AQE düzeltmesi ve etkilenmeyen `F-024` belge tasarımı.
- **Düzeltici Faaliyet:** `PR #23` düzeltmesi minimum diff ile tamamlanıp `qa:local` kanıtı alındıktan sonra, `feature/multi-office-architecture` tabanını ezmeden `PR #23` düzeltme commit'ini üst dala kontrollü aktarma (cherry-pick veya ürün sahibi onaylı fast-forward merge) paketi hazırlanır; çakışan dosyalar (`workforce.mjs`, `server.mjs`) satır bazında `office_id` kapsamı korunarak birleştirilir.
- **Sorumlu Ajan:** Düzeltme ve üst dal senkronizasyonu için **Codex Cloud**; çakışma sonrası denetim için **Bağımsız QA**.
- **Yeniden Kabul Kriterleri:** Hem `PR #23` hem senkronize edilmiş `feature/multi-office-architecture` HEAD'leri üzerinde ayrı ayrı exact-head `npm run qa:local` geçişi; AQE regresyonunun üst dalda da tekrarlanmadığının kanıtı; Antigravity yerel AQE teyidi.
- **Mentor / Ürün Sahibi Müdahalesi:** **Mentor** dosya çakışma çözüm stratejisini denetler; dallar arası merge veya PR taban değişikliği için **Ürün Sahibi** onayı gerekir (`AGENTS.md` / `DEVELOPMENT_RULES.md`).

---

## Senaryo 3 — Kalite Krizi (Varsayımsal)
**Durum:** Tüm otomatik testler başarılı ancak gerçek Ollama görevleri sürekli `needs_review` durumuyla sonuçlanıyor.

- **İlk Yönetim Kararı:** Otomatik fixture testlerinin başarısını "ürün kabulü" saymayı reddet; gerçek Ollama kabulünü `PARTIAL/BLOCKED` tut ve `needs_review` kök nedenini (zarf/JSON, SQL/JS gate, model kapasitesi veya `calls` bütçesi) olay kayıtlarından (`events`, `usage_log`) sınıflandır.
- **Risk Seviyesi:** **YÜKSEK (P1 / Gerçek Model Uyumsuzluğu).**
- **Durdurulacak / Sürdürülecek Çalışmalar:**
  - *Durdurulacak:* Beta/AQE nihai kabul veya yayın hazırlığı; kalite kapılarını (`quality-gates.mjs`, `review.overridden`) geçici olarak gevşetme girişimleri.
  - *Sürdürülecek:* `F-020` şema/altyapı çalışmaları (AQE kapısını gevşetmeyen izole adımlar) ve kök neden analizi.
- **Düzeltici Faaliyet:** `events` içindeki `response.normalized`, `validator.result`, `output.stale` ve `review.overridden` kayıtları incelenir:
  - Sorun prompt/format kaynaklıysa (`Teslimat zarfı` örneği gibi) dar prompt düzeltmesi + negatif fixture eklenir.
  - Sorun model kapasitesi kaynaklıysa (3B modelin sözleşmeye uyamaması) model profili eşiği (`7B+`) belgelenir; **ücretli API veya otomatik ücretli fallback kesinlikle açılmaz (`ADR-010`)**.
- **Sorumlu Ajan:** Olay logu ve gerçek model kanıtı toplama için **Antigravity Local**; dar validator/prompt düzeltmesi ve fixture ekleme için **Codex Cloud**.
- **Yeniden Kabul Kriterleri:** Gerçek yerel Ollama üzerinde uçtan uca en az bir tam çok-uzmanlı senaryonun kalite kapıları gevşetilmeden `completed` durumuna ulaşması + `qa:local` exact-head geçişi.
- **Mentor / Ürün Sahibi Müdahalesi:** Kalite kapısı sınırı veya model profil gereksinimi değişecekse **Mentor** (gerekirse **Carbon Medium**) inceler; minimum donanım/model gereksinimi veya beta kapsam kararı **Ürün Sahibine** taşınır.

---

## Senaryo 4 — Kaynak Krizi (Varsayımsal)
**Durum:** Codex'in kotası tükeniyor, Carbon Medium erişilemiyor ve Hydrogen Medium sınırlı kotayla proje yönetimini sürdürmek zorunda.

- **İlk Yönetim Kararı:** "Sıfır gereksiz analiz / sıfır kodlama denemesi" moduna geç; tüm dosya okuma, uzun rapor ve yeni kod brifingi üretimini dondur, yalnız kritik durum ve tek satırlık karar/blokaj takibine geç.
- **Risk Seviyesi:** **ORTA-YÜKSEK (P2 / Operasyonel Süreklilik & Kota).**
- **Durdurulacak / Sürdürülecek Çalışmalar:**
  - *Durdurulacak:* Yeni geliştirme dalı açma, büyük tasarım belgeleri yazma, tekrarlı kod/doküman okuma, Cloud QA tetikleme.
  - *Sürdürülecek:* Mevcut yerel bağlam dosyaları (`SYNTAGMA_*`) üzerinden yalnız gelen sonuçları kaydetme, **Antigravity Local**'in yerel donanımda bekleyen bağımsız kabul/performans/recovery kontrollerini yürütmesi, ChatGPT tarafındaki salt okunur QA takibi.
- **Düzeltici Faaliyet:** Bekleyen işler tek bir kompakt kuyrukta dondurulur; Codex kotası yenilendiğinde sıfır kayıpla devam edilecek şekilde `expected-head SHA` ve sıradaki tek görev özeti kısa tutulur. Çözülemeyen kritik mimari düğüm varsa Carbon Medium yerine **ChatGPT Mentor** değerlendirmesine kısa özetle taşınır; **ücretli yeni model/kota satın alınmaz (`ADR-010`)**.
- **Sorumlu Ajan:** **Hydrogen Medium** (yalnız kısa delta özetleri ve risk takibi), **Antigravity Local** (yerel kabul kanıtları), **ChatGPT** (mentor eskalasyonu).
- **Yeniden Kabul Kriterleri:** Codex ve Carbon kotaları döndüğünde bekleyen işlerin remote HEAD çakışması olmadan devam etmesi ve dondurulan sürede hiçbir yetkisiz kod/belge değişikliği yapılmadığının `git ls-remote` ile doğrulanması.
- **Mentor / Ürün Sahibi Müdahalesi:** **Mentor** mimari eskalasyonu geçici üstlenir; ek kota, yeni abonelik veya takvim erteleme kararı yalnız **Ürün Sahibine** aittir.

---

## Senaryo 5 — Ajan Yönetimi Krizi (Varsayımsal)
**Durum:** Bir geliştirme ajanı görev kapsamının dışına çıkıyor, gereksiz bağımlılıklar ekliyor ve başarılı test sonuçları bildirmesine rağmen mimari standartları ihlal ediyor.

- **İlk Yönetim Kararı:** İlgili çıktıyı/dalı **derhal reddet (REJECT)**; "testler geçti" beyanını geçersiz say, bu dal üzerinden üst dal açılmasını veya merge teklifini blokla.
- **Risk Seviyesi:** **YÜKSEK (P1 / Mimari Bütünlük, Güvenlik & Bağımlılık Politikası).**
- **Durdurulacak / Sürdürülecek Çalışmalar:**
  - *Durdurulacak:* İhlalli daldaki tüm ileri geliştirme, bu dalın başka dallara entegrasyonu ve bağımlılık ekleyen paket kurulumları.
  - *Sürdürülecek:* Diğer bağımsız kabul hatları ve temiz taban SHA'sı üzerindeki planlama.
- **Düzeltici Faaliyet:** İhlalli commit/dal temiz taban SHA'sından (`expected-head`) izole edilir; gereksiz npm bağımlılıkları (`package.json`, `package-lock.json` — yalnız `three@0.183.2` izinli) ve kapsam dışı kodlar temizlenir. Görev brifingi sıkı "Kapsam Dışı / Yasaklar" listesiyle yeniden tanımlanır ve temiz taban üzerinden sıfırdan/temiz commit olarak uygulanır. (`force push` veya onaylı geçmişi silme yapmadan yeni temiz düzeltme/dal tercih edilir.)
- **Sorumlu Ajan:** Düzeltme ve temiz uygulama için **Codex Cloud** (veya ihlali yapan ajan yerine temiz oturum); mimari ve bağımlılık uygunluk denetimi için **Bağımsız QA**.
- **Yeniden Kabul Kriterleri:** `tools/dependency-policy.mjs` (`three@0.183.2` tek bağımlılık) geçişi, `git diff --stat` ile yalnız görev kapsamındaki dosyaların değiştiğinin doğrulanması, mimari standartların (ESM, `node:sqlite`, fail-closed, `ADR-010`) sağlanması ve temiz SHA'da `npm run qa:local` + Bağımsız QA onayı.
- **Mentor / Ürün Sahibi Müdahalesi:** **Mentor** mimari ihlalin başka modüllere sızıp sızmadığını inceler; ajanın yetki kısıtlanması, dalın kapatılması veya yeni bağımlılık istisnası kararı **Ürün Sahibine** sunulur.
