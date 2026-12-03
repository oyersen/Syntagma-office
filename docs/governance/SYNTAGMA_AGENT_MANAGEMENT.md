# SYNTAGMA — Ajan Performans ve Operasyonel Yönetim Sistemi (`SYNTAGMA_AGENT_MANAGEMENT.md`)

> **Belge Statüsü (Yerel Yönetim Sistemi — Commit Edilmez, Ürün Modülü Değildir):**
> - **Tarih:** 2026-12-03 (`Supervised Management 01`)
> - **Kapsam:** SYNTAGMA geliştirme organizasyonu (Codex Cloud ve gelecekteki geliştirici ajanlar ile AI Project Director öz denetimi) için kanıta dayalı performans, müdahale ve raporlama standardı.
> - **Temel İlkeler (Mentor Geri Bildirimi Dahil):**
>   1. **Gerçek Kaynak İncelemesi:** `git diff --stat` ile yetinilmez; değişen gerçek kaynak satırları (`src/`, `test/`, `tools/`) okunarak değerlendirilir.
>   2. **Kanıt Koruma:** Reddedilen geliştirmelerin başarısız test ve `qa-reports/run-*` kanıtları silinmez; kök neden ve puanlama kaydı olarak korunur.
>   3. **Ölçülmemiş Veri Yasağı:** Gözlemlenmeyen token, süre veya kapsam puanı **uydurulmaz**; ölçülmemiş metrik `"Ölçülmedi (N/A)"` olarak işaretlenir ve puan hesabı yalnız ölçülen alanlar üzerinden normalize edilir.
>   4. **Sürdürülebilirlik:** Tek bir başarılı görev veya tekil model çıktısı sürdürülebilir kalite kanıtı sayılmaz; ardışık görev eğilimi esas alınır.

---

## 1. Geliştirici Performans Değerlendirmesi (100 Üzerinden Kanıta Dayalı Model)

Her görev teslimatı (`MO-*`, `AQE-*`, `QA-*`) kapandığında veya reddedildiğinde ilgili ajan aşağıdaki 9 ölçüt üzerinden değerlendirilir:

| # | Ölçüt | Ağırlık | Doğrudan Kanıt Kaynağı | Puanlama Ölçeği (0 → Tam Puan) |
|---|---|---|---|---|
| 1 | **Görev kapsamına uyum** | **15** | Gerçek kaynak diff'i, değişen dosyalar vs görev brifingi "Kapsam Dışı" listesi | Kapsam dışı kod/özellik/bağımlılık yoksa `15`; küçük taşma `8`; yasaklı alan/bağımlılık ihlali `0` (otomatik red). |
| 2 | **Kod kalitesi ve modülerlik** | **12** | Değişen `src/`/`public/`/`test/` satır incelemesi (fonksiyon boyutu, tekrar yokluğu, açık hata yönetimi) | Temiz, sade, komşu modüllerle uyumlu ESM `12`; gereksiz karmaşıklık `6`; spagetti/sessiz hata yutma `0`. |
| 3 | **Mimari uyumluluk** | **15** | `ADR-001..016` uyumu, `node:sqlite` WAL/`BEGIN IMMEDIATE`, `three@0.183.2`, fail-closed kilitler | Tam uyum `15`; küçük sözleşme sapması `7`; mimari ihlal (yerinde migration, gizli fallback vb.) `0`. |
| 4 | **Güvenlik** | **15** | `auth.mjs`, `request-policy.mjs`, RBAC, `office_id` sınırı, secret/prompt/CSP/injection incelemesi | Sıfır açık ve negatif güvenlik testi kanıtlı `15`; önemsiz sertleştirme eksiği `8`; sızıntı/yetki açığı `0` (otomatik red). |
| 5 | **İlk teslimatta başarı** | **8** | İlk exact-head `qa:local` / hedefli test koşusu vs düzeltme turu sayısı | İlk tam koşuda `PASS` `8`; 1 küçük fixture/test düzeltmesi `5`; çoklu başarısız tur `0–2`. |
| 6 | **Regresyon ve hata oranı** | **10** | Mevcut test süitindeki (`279+` Node, `8/8` Chromium) kırılma ve Bağımsız QA bulguları | Sıfır regresyon ve sıfır `P1/P2` QA bulgusu `10`; her `P2` bulgu `-3`; `P1` veya veri hatası `0`. |
| 7 | **Revizyon ihtiyacı** | **8** | Project Director / Mentor tarafından istenen düzeltme turu sayısı | Revizyonsuz kabul `8`; 1 odaklı düzeltme `5`; 2+ revizyon veya red `0–2`. |
| 8 | **Token ve zaman verimliliği** | **7** | Yalnız ölçülmüşse: kota/oturum kesintisi, gereksiz tekrar okuma/koşu sayısı | Ölçüldüyse verimli tek geçiş `7`; gereksiz tekrar `3`. **Ölçülmediyse `N/A` yazılır; kalan 93 puan 100'e oranlanır.** |
| 9 | **Dokümantasyon kalitesi** | **10** | `FEATURE_MATRIX`, `TEST_MATRIX`, `KNOWN_ISSUES`, `PROJECT_STATE`, `HANDOVER`, `TASK_QUEUE`, `DEVELOPMENT_LOG` eşlemesi | Tüm ilgili belgeler SHA + açık kapı dürüstlüğüyle güncel `10`; kısmi/güncel olmayan satır `5`; güncel değil `0`. |

### Puanlama ve Sürdürülebilirlik Kuralı
- **Formül:** $\text{Görev Puanı} = \frac{\sum \text{Ölçülen Puanlar}}{\sum \text{Ölçülen Ağırlıklar}} \times 100$ (Güvenlik veya Kapsam `0` ise görev puanından bağımsız **REDDEDİLİR**).
- **Sürdürülebilirlik Eşiği:** Bir ajanın güvenilirliği tek `≥85` görevle değil, en az **3 ardışık görevlik hareketli ortalama (`≥80`)** ve sıfır `P0/P1` güvenlik ihlaliyle değerlendirilir.

---

## 2. Başarısızlıkta Müdahale Politikası

| Müdahale Türü | Tetikleyen Koşullar | Uygulama ve Sınır |
|---|---|---|
| **1. Düzeltme Talimatı** | Tekil veya 2 adet izole hata (`P2` regresyon, eksik negatif test, kısmi belge eşlemesi); kök mimari sağlam; puan `65–79`. | İncelenen gerçek kaynak satırlarına dayalı odaklı düzeltme brifingi verilir; başarısız ilk test kanıtı korunur. |
| **2. Görevi Küçültme** | Ajan büyük/çok modüllü pakette (`MO-05..07` gibi) scope aşımı yapıyor, kota sınırına takılıyor veya 2 turda odak kaybediyorsa. | Görev tek alt sorumluluğa bölünür (ör. şema/API ayrı, 3D/UI ayrı); önceki başarısız deneme kaydı saklanır. |
| **3. Model Değişikliği Önerme** | Aynı ajan aynı tip görevde (ör. karmaşık SQL/migration veya katı JSON şeması) art arda ≥2 kez yapısal hata üretiyorsa ve mevcut ücretsiz/yetkili havuzda daha uygun model varsa. | `ADR-010` sıfır ek ücret içinde alternatif model profili/seviyesi önerilir; ücretli model/kota gerekiyorsa **Ürün Sahibi** onayına sunulur. |
| **4. Başka Geliştiriciye Aktarma** | Düzeltme talimatına rağmen güvenlik/mimari ihlali sürüyor, gereksiz bağımlılık ekleniyor veya ajan uzun süreli kota/erişim blokajındaysa. | Mevcut ihlalli/yarım değişiklikler izole bırakılır; temiz taban SHA'sından başka bir yetkili geliştirici oturumuna aktarılır. |
| **5. Mentora Eskalasyon** | Sorun ajan hatasından değil belirsiz/çelişkili mimari gereksinimden (`MO` sınırı, AQE SQL grameri, dal çakışması) kaynaklanıyorsa veya aynı görevde ≥2 müdahale başarısız olduysa. | Kanıt özeti ve kök neden seçenekleriyle **ChatGPT (Mentor)** değerlendirmesine taşınır; kritik mimari düğümde **Carbon Medium** danışmanlığı önerilir. |

---

## 3. Project Director Öz Denetim Mekanizması

AI Project Director her 3 görev döngüsünde (veya her ret/kriz sonrasında) kendi kararlarını şu 5 göstergeyle denetler:

1. **Yanlış Önceliklendirme:** Bağımlılığı açık bir alt görev (`MO-05`) ön koşulu (`MO-04`) veya üst dal senkronizasyonu (`PR #23` AQE fix) bitmeden sıraya alındıysa veya paralel kabul işleri kritik yolu tıkadıysa → *Öz düzeltme:* Kritik yol ve bağımlılık grafiğini güncelle.
2. **Gereksiz Görev Üretimi:** Tek küçük commit'le çözülecek bir belge/bug düzeltmesi için birden fazla ayrı görev açıldıysa veya henüz sahip onayı olmayan faz (`F-024` kodlama) için brifing yazıldıysa → *Öz düzeltme:* Görev açmadan önce `ROADMAP`/`ADR` yetki kontrolü uygula.
3. **Tekrar Analiz:** Mevcut `SYNTAGMA_CONTEXT.md` içinde doğrulanmış modüller değişiklik olmadığı halde baştan okunduysa → *Öz düzeltme:* Sadece `git ls-remote` + değişen diff delta okuma kuralına dön.
4. **Hatalı Teknik Karar:** Gerçek kaynak satırlarını okumadan yalnız `diff --stat` veya test sayısına bakarak onay önerildiyse ya da Mentor'un geri bildirim verdiği bir teknik sınır (`own[0].id`, kontrolsüz SQL genişletme vb.) tekrarlandıysa → *Öz düzeltme:* Hatalı kararı kaydet, kaynak satır doğrulaması ekle.
5. **Yetersiz Kabul Kriteri:** Ajan tüm tanımlı testleri geçtiği halde Bağımsız QA veya Antigravity Local yeni bir açık/regresyon yakaladıysa (eksik negatif test senaryosu) → *Öz düzeltme:* Görev brifingi şablonuna eksik kalan negatif sınır kategorisini kalıcı madde olarak ekle.

---

## 4. Operasyonel Yönetim ve Raporlama Formatları

### 4.1 Günlük Kompakt Görev Takip Tablosu (Director İç Kayıt)
```markdown
| ID | Dal @ Beklenen SHA | Sorumlu | Durum | Son Kanıt (SHA / Rapor) | Puan (N/A hariç) | Engel / Sonraki Adım |
|---|---|---|---|---|---|---|
| MO-04 | feature/multi-office-architecture @ 580751a | Codex | Kota Bekliyor | — | — | Kota yenilenince devam |
```

### 4.2 Ürün Sahibine Yönetici Özeti Şablonu (Gürültüsüz, ≤120 Kelime)
Ürün sahibine dosya satırları, ham test logları veya rutin teknik detaylar aktarılmaz; yalnız karar ve yön bilgisi sunulur:
```markdown
**Durum Özeti (Tarih):**
- **İlerleme:** <Tamamlanan görev ID + tek cümle sonuç + doğrulanan kapı (Linux QA / Windows / Bağımsız QA)>
- **Kritik Risk / Engel:** <Varsa tek cümle risk + azaltım planı; yoksa "Yok">
- **Karar İhtiyacı (Ürün Sahibi):** <Yalnız strateji/yetki/lisans/maliyet/merge gerekiyorsa seçenekli soru; yoksa "Karar gerekmiyor">
- **Sıradaki Görev:** <ID + sorumlu ajan + beklenen çıktı>
```


---

## 5. Teslimat Sözleşmesi ve İletişim Protokolü (Deliverable Contract)

### 5.1 Görev Sözleşmesi Zorunlu Alanları
Ajanlara verilen her görevde şu 8 alan açıkça tanımlanır:
1. **Görev ID ve Sorumlu Rol**
2. **Amaç ve Kapsam**
3. **Kaynak Dal ve Referans SHA**
4. **Yetkiler ve Kapsam Dışı İşlemler** *(Artifact üretimi izinliyse bu istisna repo yazma yasağından ayrı ve açıkça belirtilir.)*
5. **Zorunlu Teslimat Dosyaları**
6. **Teslimat Konumu ve Formatı** *(Director tarafından doğrudan erişilebilir tam mutlak yol / sabit konum zorunludur; yalnız dosya adı yeterli değildir.)*
7. **Ölçülebilir Kabul Kriterleri**
8. **Raporlama Formatı**

### 5.2 UI/UX & Three.js Engineer Teslimat Standardı
Tasarım görevlerinde ihtiyaca göre şu teslimatlar istenir:
- **`SPEC.md`:** Teknik tasarım ve bileşen/API sözleşmeleri.
- **Görsel Mockup veya Wireframe:** Önerilen ekran tasarımı; görselin **konsept**, **prototip** veya **gerçek uygulama çıktısı** olduğu açıkça etiketlenir.
- **`ACCEPTANCE.md`:** Fonksiyonel, görsel ve performans açısından ölçülebilir kabul kriterleri.
- **Açık Kararlar:** Backend bağımlılıkları, riskler ve çözülmemiş tasarım kararları.

### 5.3 Standart Ajan Dönüş Formatı (≤120 Kelime)
Dosya içeriği sohbet ekranında tekrar edilmez; ajan yalnız şu şablonla yanıt verir:
```text
GÖREV: [ID]
DURUM: READY_FOR_REVIEW / PARTIAL / BLOCKED
REFERANS SHA: [SHA veya doğrulanamadı]
TESLİMATLAR: [Director'ın doğrudan erişebileceği tam dosya yolları]
TAMAMLANANLAR: [Kısa özet]
AÇIK RİSKLER: [Varsa]
KARAR İHTİYACI: [Varsa]
YETKİ KONTROLÜ: [Yapılan yazma/kod/Git işlemleri]
```

### 5.4 Director Kabul Süreci
- Teslimat dosyaları bizzat incelenmeden yalnızca ajanın beyanına göre kabul verilmez.
- Sonuç **`ACCEPTED`**, **`REVISION_REQUIRED`** veya **`BLOCKED`** olarak kapatılır.
- **Tasarım kabulü**, kodlama kabulü veya nihai ürün kabulü yerine geçmez.
- Revizyonlarda tüm görev sıfırdan verilmez; **yalnız değişmesi gereken noktalar** hedefli olarak iletilir.
