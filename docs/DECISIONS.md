# Mimari karar kaydı
## Kesinleşen
- ADR-001: Local-first; kişisel abonelikler üzerinden mümkün olan en düşük ek maliyet.
- ADR-002: Modelden bağımsız, sağlayıcı başına değiştirilebilir adaptör.
- ADR-003: Demo varsayılan; gerçek çağrı için ENABLE_LIVE=1 ve görev başına açık onay.
- ADR-004: Abonelik tokenlarını SYNTAGMA toplamaz; yerel resmi login/OpenClaw yönetir. Ticari çok kullanıcılı Claude için resmi API yolu; abonelik paylaşımı yok.
- ADR-005: GitHub merkezi; docs/ altında teknik kararlar ve doğrulama durumu.
## MVP için geliştirici kararı
- ADR-006: Ağ erişimi ve bağımlılık yükleme kısıtı nedeniyle Node yerleşik modülleri ve özgün CSS 2.5D UI. React/AntD ve Claw3D gerçek 3D entegrasyonu ertelendi.
- ADR-007: Tek operatör, tek süreç, atomik JSON; SQLite geçişi daha sonra.
- ADR-008: Sabit 3 aşama, sınırlı görev uzunluğu/depoda 200 kayıt; otomatik fallback yok. Kullanıcı ücret riskini görebilmeli.
- ADR-009: Gateway için ayrı sandbox ajanları ve loopback HTTP. Agent araçları bu MVP'de kullanılmamalı.
## Açık
3D runtime sözleşmesi ve upstream sürüm sabitleme, ayrı agent tool sandbox, çoklu kullanıcı, SQLite/Postgres, maliyet ölçümleme, kullanıcıya göre kota/abonelik, bağımlılık ve asset lisans envanteri.

## ADR-010 — Sıfır ek ücret / yerel kabul (2026-12-01)
Kullanıcı talimatı: ücretli servis, bulut runner, yeni abonelik, ücretli model/API ve harcama doğuran otomatik işlemler yasak. Bu karar önceki 'en düşük maliyet' kararının yerini alır. GitHub kaynak kodu için; testler mevcut yerel donanımda. Demo varsayılan, canlı adaptörler saklı ve kapalı. Ücretsiz olduğu kesinleşmeyen gerçek sağlayıcı çağrıları yapılmaz. Claude opsiyonel ve devre dışı. Actions workflow bu adayda arşivlenir; eski dallar ve kuyruklar depo sahibinin kontrolü gerektirir. Yerel tam kabul ve gerçek sistem güvenlik doğrulaması olmadan merge/yayın yapılmaz. Ayrıntılar: ZERO_COST_DEVELOPMENT.md.

## ADR-011 — Documentation-first / geliştirme sürekliliği (2026-12-02)
Kullanıcı onayı: GitHub kalıcı proje hafızası; AGENTS.md, VISION, FEATURE_MATRIX, PROJECT_STATE, DEVELOPMENT_LOG, DEVELOPMENT_RULES, TEST_MATRIX, KNOWN_ISSUES, HANDOVER ve mevcut dokümanlar üzerinden takip. Her değişiklikte etkilenen kayıtlar güncellenir; kod/test/nihai kabul ayrılır. QA otomasyonu salt okunur tutarlılık denetimi yapar; mevcut maliyet ve release kapıları korunur. Önceki sohbetin tam dökümü bulunmadığı için doğrulanmamış hedefler ayrı işaretlenir.

## ADR-012 — Codex Cloud geliştirme ve ajan koordinasyonu (2026-12-02)
Geliştirme, mevcut aboneliğe dahil Codex Cloud çalışma alanında ve her oturumda doğrulanan gerçek Git HEAD üzerinde yapılır. GitHub PR'ları, kısa görev ID'li durum/bulgu mesajlarının ortak merkezidir; kalıcı kapsam, karar, kanıt ve açık işler docs/ altında tutulur. Geliştirme ajanı küçük commit'lerle kod, test ve belgeleri eşler; bağımsız QA ajanı salt okunur test/inceleme yapar, kabul veya ref değiştirmez; yönetim ajanı görev sırası, maliyet ve karar kapılarını takip eder. TASK_QUEUE.md iletişim biçimini tanımlar.

Değişiklik odaklı hedefli testler önce gelir; tüm değişiklikler tamamlandığında exact-head tam yerel QA zorunludur. Test kapsamı token tasarrufu için daraltılmaz. Değişmemiş belgeler ve modüller gereksiz yeniden analiz edilmez; ancak AGENTS.md ve zorunlu proje hafızası, güvenlik sınırları ve başarısız test kök nedeni gerektiğinde okunur. Kısa güncellemeler görev ID, SHA, kanıt ve engel içerir. Kodlama, test ve nihai kabul ayrı kaydedilir. ADR-010 sıfır ücret ve Actions yasağı, izinsiz merge/yayın yasağı devam eder. Windows ortamının yokluğu diğer doğrulanabilir işleri durdurmaz; çalıştırılmayan kapılar açık kalır.

## ADR-013 — Agent Quality Engine (2026-12-02)
Ürün sahibi Agent Intelligence & Quality Assurance fazını onayladı; teknik kabul henüz verilmedi. Otonom görevler isteğe bağlı, SQLite'ta değişmeden saklanan yapılandırılmış sözleşme kullanır. CEO planı zorunlu uzman/teslimat kapsamasını kanıtlamalı; yalnız seçili tüm çalışanları kullanmak zorunda değildir. Uzman çıktısı biçim sözleşmesinden geçer; deterministik hata model denetçisinin onayıyla aşılamaz. SQL yalnız sınırlı statik şema/FK kontrolüyle, JavaScript yalnız syntax ile incelenir; güvenilmeyen kod çalıştırılmaz. Bir revizyon ve çağrı/iptal bütçeleri korunur; başarısız ikinci tur insan incelemesine gider. Ayrıntı: AGENT_QUALITY_ENGINE.md. Bu karar gerçek model kabulü veya yayın kararı değildir.

## ADR-014 — Geliştirici devir teslim rehberi (2026-12-02)
Ürün sahibi `docs/DEVELOPER_PLAYBOOK.md` dosyasının mevcut PR #23 üzerinde yalnız dokümantasyon değişikliği olarak entegrasyonunu onayladı. Rehber ADR-010/011/012/013, VISION, ROADMAP ve mevcut resmi kayıtları birleştiren zorunlu başlangıç noktasıdır; kaynak gerçekliği, aktif TASK_QUEUE ve güncel kabul kanıtları yeniden doğrulanır. Var olan roller, sıfır ek maliyet, local-first/model bağımsızlık, mevcut tasarımın korunması, küçük modüler değişiklikler ve kod/test/kabul ayrımı sürer. Öneri olarak işaretlenen gelecek faz sırası ve yeni tasarım/teknik standartlar ayrıca sahip onayı gerektirir. Ürün fikirleri arşivi depo ve geliştirme bağlamı dışında kalır; yalnız ayrı açık onayla resmi kayıtlar üzerinden kapsam değişebilir. Bu karar ürün kodu, gereksinim, lisans, nihai kabul, merge veya yayın onayı değildir. Ayrı mimari ve gereksinim dokümanı modernizasyonu bu commit'in kapsamı dışındadır.

## ADR-015 — F-020 ofis ve prototip sınırları (2026-12-02)

Ürün sahibi [MULTI_OFFICE_ARCHITECTURE.md](MULTI_OFFICE_ARCHITECTURE.md) §9'daki D-MO-01–06 kararlarını onayladı:

- D-MO-01: Ofis belirtilmeyen mevcut API yalnız sabit varsayılan ofise gider; “son kullanılan ofis” sunucu varsayımı yoktur.
- D-MO-02: Şirket ve çalışan instance tek ofise aittir; sessiz çapraz ofis taşıma yoktur.
- D-MO-03: Prototip sürümleri değişmez; mevcut instance sürümü sabitler. Güncelleme ancak açık yönetici işlemiyle ve çalışan iş yokken uygulanır; tarihsel görev snapshot'ı değişmez.
- D-MO-04: Ofis arşivlenerek salt okunur olur; etkin referansları olan ofis fiziksel silinmez. Geri açma yönetici/audit işlemidir.
- D-MO-05: `workspace` hafızası seçili ofisin ortak hafızasıdır; hafıza ve araç izinleri ofisler arasında kendiliğinden paylaşılmaz.
- D-MO-06: Migration öncesi doğrulanmış ayrı yedek, transaction/FK/bütünlük kontrolü ve manuel doğrulanmış cutover gerekir; otomatik kaynak üstüne restore veya in-place eski sürüme dönüş yoktur.

MO-01 bu kararların **varsayılan ofis registry ve sürümlü migration** bölümünü uygular. Mevcut tabloların ofis FK'leri, ofis seçen API ve ikinci ofis kullanımı MO-02 ve devamında kalır. Bu ADR tenant izolasyonu, gerçek veri cutover kabulü, F-021, merge veya yayın kararı değildir. ADR-010 maliyet ve mevcut AQE/RBAC güvenlik kuralları sürer.

MO-02 uygulama notu (2026-12-03): v2 gerçek `office_id` ve bileşik FK, merkezi istek resolver'ı ve ofis metadata create/archive/restore D-MO-01/04/06'yı altyapı düzeyinde uygular. İkinci ofis veri işlevleri MO-03–07'de kapsamlandırılana kadar fail-closed kalır; ADR-015'in tenant izolasyonu veya nihai ürün kabulü olmadığı sınırı değişmez.

MO-03 uygulama notu (2026-12-03): D-MO-03 prototip sürümü SQLite'ta değişmez, bağlı mevcut ajan sürüm 1 üzerinde sabittir; yeni sürüm etkin ajan profilini değiştirmez. Açık instance sürüm uygulaması MO-04'e aittir. D-MO-06 doğrulanmış yedek/ayrı hedef migration politikası v2→v3 için sürer.

MO-04 uygulama notu (2026-12-03): D-MO-02 instance tek ofis, oda/masa/şirket aynı ofis olarak doğrulanır; iki ofisli servis davranışı yalnız izole fixture'da kanıtlandı ve genel ikinci ofis erişimi açılmadı. D-MO-03 yeni sürüm etkin profili otomatik değiştirmez; explicit ADMIN apply, beklenen revizyon/sürüm, meşgul iş engeli ve audit kullanılır. Yeni görev etkin profil snapshot'ı kaydeder; tarihsel görevlerde bulunmayan bilgi tahmin edilmez. D-MO-06 v3→v4 ayrı yedek/hedef migration ile sürer.


## ADR-017: React 18 + TypeScript + Vite Frontend (`/app`)
- **Durum:** Kabul edildi (`feature/frontend-react-ts`)
- **Karar:** Mevcut `public/v2/` arayüzü ve `src/v2/*` sunucu iş mantığı korunarak paralel `/app` SPA kabuğu React 18, TypeScript, Vite, Tailwind CSS ve `lucide-react` ile geliştirildi (`public/app/` derleme çıktısı).
- **Kısıtlar:** `ADR-010` gereği sıfır ücretli bağımlılık/harici CDN; CSP/XSS uyumlu (`dangerouslySetInnerHTML`/`innerHTML`/`eval`/`new Function` yok, tüm mutasyonlarda `X-Syntagma-Request: 1`); `Three.js` sahnesi (`/v2/scene.js`) ofis değişimi ve unmount'ta `destroy()`/`dispose()` ile izole edilir.

## ADR-018: Model A Organizasyon Hiyerarşisi ve Hibrit Proje Teslimi (2026-12-08)
- **Durum:** Ürün Sahibi onayladı (yalnız karar kaydı; geliştirme `UX-ORG-01` ve `UX-PROJ-01` fazlarında uygulanacak)
- **Hiyerarşi (Model A — Şirket = Ana Çalışma Alanı):** En üst çalışma alanı birimi **Şirket**tir (mevcut backend `offices` izolasyonunu kullanır). Her şirketin kendi 3D **Ofisi**, kendi **Odaları** (departman/çalışma alanları), kendi **Ajanları** ve kendi **Projeleri** vardır. **Operasyon** menüsünde Aktif Şirket seçici bulunur; şirket değiştiğinde tüm görünümler o şirkete geçer. Şirket Kurulumu yeni izole şirket + hazır 3D ofis + ilk ekip kurulumunu hedefler.
- **Hibrit Proje Teslimi:** Bir proje veya proje görevi üç hedefe atanabilir: (1) **Şirket / CEO (Otonom)** — CEO planlar, uzmanlara dağıtır, Reviewer onaylar; (2) **Oda / Departman** — seçili odadaki ekip yürütür; (3) **Tek Ajan** — doğrudan seçilen ajan yürütür.
- **Proje Takip Merkezi:** `Projeler` altında her projenin **durumu**, **ilerleyişi** (alt görevler, aşama/yüzde, çalışan ajanlar) ve **ilgili dokümanları** (üretilen çıktılar/artifact'lar ve bağlı workspace dosyaları) tek ekrandan izlenir.
- **Kısıtlar:** Mevcut `ADR-010` (sıfır ek ücret), `ADR-015` (ofis veri izolasyonu / `D-MO-01..06`) ve `ADR-017` (CSP/XSS güvenli `/app` + legacy `/` korunumu) kuralları aynen sürer.
