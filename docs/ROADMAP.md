# Roadmap

## Tarihsel v0.1–1.0 planı

Aşağıdaki işaretler ilk MVP planının o tarihteki görünümüdür. Güncel v2 kod, kabul veya maliyet yetkisi değildir; örneğin SQLite/3D/iptal artık kodda olsa da bu tarihsel kutular değiştirilmez. React/Ant Design, ödeme ve CI/CD bugünkü beta görevi değildir. Güncel durum bu belgenin sonraki bölümünde, kimlikler [FEATURE_MATRIX.md](FEATURE_MATRIX.md) içinde yer alır.

## 0.1 — Foundation
- [x] Claw3D ve OpenClaw LICENSE/README/package ve mimari incelemesi
- [x] Temel dokümanlar ve modüler iskelet
- [x] Üç aşamalı iş akışı, 2.5D ofis, kalıcı geçmiş
- [x] OpenClaw, Gemini API, Anthropic API adaptörleri
- [x] Otomatik regresyon testleri yazıldı
- [ ] Gerçek hesaplarla üç sağlayıcı kabul testi
## 0.2 — Runtime
- [ ] OpenClaw sabit sürüm ve ayrı kısıtlı ajanlar; canlı smoke test
- [ ] Claw3D custom runtime sözleşmesi: /health, /state, /registry, /v1/chat/completions; gerçek uyum testi
- [ ] SSE / WebSocket olayları, ajan zaman çizelgesi
- [ ] SQLite, görev iptali, arşiv dışa aktarımı, bütçe sınırı
## 0.3 — Workforce
- [ ] Dinamik ajan tanımları, görev DAG, insan onayı, sınırlı araç çalıştırma
- [ ] MCP ve MCP dışı API/CLI/worker entegrasyonu; izolasyon ve denetim kaydı
- [ ] React/Ant Design ve 3D ofis düzenleyici
## 1.0 — Commercial
- [ ] Tenant izolasyonu, kimlik ve RBAC, ödeme, lisans/SBOM/asset denetimi, gizlilik, penetrasyon testi, CI/CD.

## Güncel yerel beta ve sonraki hedefler — 2026-12-02, kaynak `0acc0c1`

Durumlar birbirine eşit değildir: **geliştirildi** kaynakta bulunur; **kısmi** hedefin yalnız alt kümesini karşılar; **kabul bekliyor** çalıştırılmamış veya bağımsız doğrulanmamış kapıdır; **gelecek hedef** ayrı faz kararı gerektirir. Esas kod envanteri [FEATURE_MATRIX.md](FEATURE_MATRIX.md), test SHA ve platformları [TEST_MATRIX.md](TEST_MATRIX.md), aktif görev [TASK_QUEUE.md](TASK_QUEUE.md) içindedir. Bu belgesel eşleme yeni test çalıştırmadı.

| Grup | Geliştirme durumu | Açık kabul/karar |
|---|---|---|
| F-001, F-003, F-008, F-010, F-011, F-014, F-015, F-017 | İlgili beta modülleri geliştirildi; kod varlığı tam ürün kapsamı değildir. | Bağımsız QA, görsel/hedef cihaz performansı, gerçek kullanıcı recovery ve yayın kapıları ilgili ID'ye göre açık. |
| F-002, F-004–007, F-009, F-012–013, F-016, F-018, F-023 | Kısmi: 3D tek ofis, Agent Studio alt kümesi, sıralı workforce, şirket/hafıza/araç/sağlayıcı ve AQE beta sınırları. | Gerçek Windows/ACL, Ollama/CLI, güvenlik ve bağımsız QA; kapsam boşlukları FEATURE_MATRIX ve KNOWN_ISSUES'ta. |
| F-019 / F-019.1–5, QA-023-03 | Bütünleşik fixture, timeout ve Linux exact-head tam QA kaydedildi; kaynak `a217111` Node 264/264, Chromium 8/8. | Gerçek Windows, Ollama, bağımsız QA, kullanıcı recovery ve ürün sahibi nihai kabulü açık. |

### Mevcut beta için kabul sırası

1. PR #21/#22/#23 bağımsız QA bulgularını güncel kaynakla karşılaştır; doğrulanan açık kusurları ilgili PR'da gider. I-009 mimari/belge eşlemesi ürün kodu değiştirmez.
2. AQE/F-019 için güncel exact-head yerel kanıtı koru; Antigravity Local erişince gerçek Windows 8.3 ve Ollama NEXORA kabulünü ayrı kaydet. Sintaks, statik SQL ve sentetik fixture gerçek teslimat kalitesi sayılmaz.
3. I-003–005, I-012 ve I-014: Windows core/full ve portable/ACL, hedef cihaz FPS/bellek, kullanıcı makinesi kurtarma; uygulama lisansı ve haklar için sahip kararı. Gerçek erişim yoksa kapıyı açık bırak.
4. Ancak tüm gerekli kapılar geçtiğinde ürün sahibi ayrı beta merge/yayın kararı verir. Bu yol haritası o kararı vermez; ADR-010 sıfır ek ücret ve Actions yasağı sürer.

### Ayrı faz gerektiren gelecek hedefler

F-020 çoklu ofis, oda instance izolasyonu ve ajan prototipleri; F-021 tam Workflow Studio, paralel/hibrit DAG ve isteğe bağlı yönetici; I-006 gerçek API/CLI/worker entegrasyon kabulü; F-022 ticari tenant/ölçek/lisans/dağıtım. Bunlar mevcut beta tamamlanmış işleri değildir. Aralarındaki kesin geliştirme sırası, maliyet veya lisans kararı bu belgeyle onaylanmaz; yeni fazın kapsamı ürün sahibi tarafından belirlenir. Ürün fikirleri havuzu bu yol haritasının kaynağı değildir.

### F-020 ayrı faz — Phase 1 tasarım başlangıcı (2026-12-02)

Ürün sahibi F-020 teknik tasarımına izin verdi. PR #23 `ccf1366` tabanlı ayrı `feature/multi-office-architecture` dalında [MULTI_OFFICE_ARCHITECTURE.md](MULTI_OFFICE_ARCHITECTURE.md) MO-01–04 ofis registry/kapsam ve prototip/instance modelini, MO-05–08 bağımlılık ve kabul taslağını içerir. **O tarihte yalnız belgelendirme:** şema, API, UI, migration veya ürün kabulü uygulanmamıştı. §9 kararları daha sonra ADR-015 ile onaylandı; MO-01–03 uygulama kayıtları aşağıdadır. F-021 ve F-022 kapsamı, PR #21/#22/#23 ile beta yayın kapıları değişmez.

ADR-015 ile D-MO-01–06 onaylandı. MO-01 sabit varsayılan ofis, geçiş üyelikleri ve `user_version=1` migration kodu geliştirildi; sentetik hedefli test ve tam izole Linux QA kanıtı TEST_MATRIX'de ayrı izlenir. MO-02–08, ofis seçimi, bileşik FK, prototip/instance ve gerçek çoklu ofis **uygulanmadı**. Bu kayıt önceki yalnız tasarım notunu tarihsel olarak korur; beta/AQE kabul kapıları değişmez.

MO-01 gerçek eski dosyada otomatik açılış migration'ı yapmaz; doğrulanmış backup → ayrı restore → migration aracı ve manuel cutover gerektirir. Kaynak dosya korunur. Bu operasyonel ön koşul, eski veriyi yedeksiz dönüştürmeme kararının sonucudur.

MO-02 (2026-12-03): v2 `office_id`/bileşik FK, merkezi resolver ve ofis metadata yaşam döngüsü geliştirildi. Kapsamlandırılmamış ikinci-ofis veri API'leri veritabanı ve sunucuda kapalıdır; tam ikinci-ofis 3D/şirket/ajan/proje/AQE/hafıza akışları MO-03–07'deki bağımlılıkları bekler. Mevcut v1 için doğrulanmış ayrı backup → ayrı v2 hedef → manuel cutover gerekir. Exact-head Linux QA ve bağımsız kabul ayrı kapıdır; beta release kapsamı değişmez.

MO-03 (2026-12-03): ADR-015 D-MO-03 uyarınca v3 immutable prototype registry, legacy ajan başına v1 eşleme, ADMIN yönetim API/audit ve doğrulanmış ayrı hedefli migration geliştirildi. Mevcut ajan etkin profili ve geçmişi değişmez; MO-04 instance oluşturma/uygulama, ikinci ofis ürün yolları, bağımsız QA ve gerçek veri cutover açıktır.

MO-04 (2026-12-03): v4 agent instance altyapısı, ADMIN oluştur/listele/profil düzenle/açık sürüm uygula, görev snapshot'ı ve ayrı hedefli migration geliştirildi. İzole iki-ofis ilişkileri doğrulandı; genel ikinci ofis API/DB kilidi sürer. MO-05 UI/şirket-3D, MO-06 hafıza/entegrasyon ve MO-07 tam workforce kapsamlandırması ile bağımsız/gerçek kabul açık.

### ADR-018 Ürün Mimarisi Fazları (2026-12-08)

Ürün Sahibi `ADR-018` kararını onayladı:
- **Faz 1 (`UX-ORG-01`):** Model A (*Şirket = Ana Çalışma Alanı / Ofis*) navigasyon ve kavram uyumu — Operasyon altında Aktif Şirket seçici, Şirket/Ofis/Oda dil birliği ve Şirket Kurulumu'nun yeni izole şirket oluşturması.
- **Faz 2 (`UX-PROJ-01`):** Hibrit Proje Teslimi (Şirket CEO / Oda-Departman / Tek Ajan hedef seçimi) ve Proje Takip Merkezi (durum, ilerleyiş, ilgili dokümanlar).
