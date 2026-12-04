# SYNTAGMA — Design Vision & UI/UX / Three.js Engineering Direction

**Belge Durumu:** Kalıcı Tasarım Yönlendirmesi (Chief AI Architect / Product Design Vision + PO-UAT-01 entegre)  
**Hedef Rol:** Senior UI/UX & Three.js Engineer (ve ilişkili frontend geliştirme görevleri)  
**Kapsam Kuralı:** Bu belge mimari ve tasarım pusulasıdır; tek başına kodlama yetkisi vermez, aktif Codex (`PW-01`, `AQE`, `MO-04..07`) önceliklerini değiştirmez ve onaylı `ADR-010` (sıfır ek maliyet) ile teknik sınırların yerine geçmez.

---

## 1. Ürün Tasarım Kimliği
SYNTAGMA sıradan bir AI Agent Dashboard değildir; kullanıcının kendi yapay zekâ organizasyonunu kurabileceği, ofisini tasarlayabileceği ve yaşayan 3D dijital ofis içinde gerçek işleri yönetebileceği bir **AI Workforce OS**'tur.

- **Kimlik Anahtarları:** `Premium`, `Immersive`, `Professional`, `Modular`, `Intelligent`.
- **Değişmez Prensipler:**
  1. Görsel kalite, **fonksiyonel doğruluk** ve **veri güvenliğinin** önüne geçmez.
  2. Gerçek sistem olayına dayanmayan ajan davranışı veya sahte telemetri operasyonel gerçeklik olarak gösterilmez.
  3. Ücretli asset, lisanssız görsel, harici CDN veya yeni npm bağımlılığı kendiliğinden eklenmez.
  4. Görsel referanslar **birebir kopyalanmaz**; ortak SYNTAGMA tasarım dili için ilham kaynağıdır ve lisans doğrulaması olmadan ürün asset'i olarak kullanılmaz.
  5. Kullanıcıya ham teknik kimlikler (`UUID` vb.) yerine anlaşılır, bağlamsal geri bildirimler gösterilir.

---

## 2. Görsel Referans Analizi (Mentor Seçkisi)

> Not: Aşağıdaki 4 referans tasarım yönünü tanımlar; hiçbir görsel doğrudan asset olarak kopyalanmayacaktır.

1. **Referans A — Organization Management ("My Organizations" Konsepti):**
   - Koyu SYNTAGMA arayüz kabuğu içinde üst KPI özet şeridi (`Şirketler`, `AI Ajanlar`, `Aktif Projeler`).
   - Her şirket için sektöre özgü izometrik 3D ofis önizleme görseli, şirket adı, sektör etiketi, aktif ajan sayısı, canlı durum göstergesi ve `Çalışma Alanını Aç →` aksiyonu.
   - Kart ızgarasının sonunda belirgin `+ Şirket Oluştur` kartı.
2. **Referans B — 2D Floor Plan & Sürükle-Bırak Editörü:**
   - Izgaralı (grid) 2D plan tuvali üzerinde oda seçici, zoom/sıfırla/kaydet kontrolleri.
   - Sağ panelde sürükle-bırak mobilya/yapı kütüphanesi ve yerleştirilecek ajan/masa sayacı (`yerleştirildi / kalan`).
   - `2D Plan ↔ 3D Önizleme` tutarlılığı.
3. **Referans C — Modüler İzometrik Mobilya Kütüphanesi:**
   - Birbirleriyle ölçek ve stil uyumlu, temiz, düşük poligonlu ve yeniden kullanılabilir mobilya/donanım seti (çalışma masası, yönetici/uzman koltuğu, toplantı masası, dolap/raf, resepsiyon, sunum panosu/ekran, bitki, aksesuarlar).
   - Ortak geometri ve materyal havuzuyla instancing'e uygun modüler yapı.
4. **Referans D — 3D Sahne Editörü & Özellik Denetçisi:**
   - 3D/2D görünüm geçişi, sahne elemanları listesi ve seçili nesne/ajan/oda nitelik paneli.
   - Kullanıcı dostu kademeli karmaşıklık: varsayılan akış sade; gelişmiş sahne/yerleşim ayarları isteğe bağlı.

---

## 3. Tasarım Hedef Alanları

### 3.1 Organization Management (`F-020` / `PO-UAT-03`)
- Görsel şirket kartları ve ofis önizlemeleri.
- Bağlamsal şirket ve ofis seçimi (aktif bağlam tüm ekranlarda belirgin olmalı).
- Organizasyon bazlı ajan, proje, hafıza, dosya ve operasyon yönetimi; şirketlerin birbirinden tam izolasyonu.

### 3.2 Living Office (`Visual Excellence` + Gerçek Olay Akışı)
- Profesyonel, stilize, izometrik 3D ofisler ve sektöre özgü fiziksel çalışma alanları.
- Gerçek `/api/state` ve çalışma zamanı olaylarına bağlı ajan state machine (boşta, çalışıyor, toplantı/devir, teslimat, revizyon, denetim).
- Sahne üzerinden ajan seçildiğinde açılan detaylı **Agent Inspector**.

### 3.3 Company Builder & Office Builder (`PO-UAT-01`, `PO-UAT-02`, `PO-UAT-04`)
- Ortak **Wizard Engine** (`UI-CORE-01`) ile adımlı, doğrulamalı şirket ve ofis kurulumu.
- Görsel sektör ve ofis şablonu kartları; şablondan kurulan ofisin sonradan düzenlenebilmesi.
- Ajan, rol, model (`Model Hub` / `F-024`), çalışma alanı ve yetki yapılandırması.
- Gerçek sürükle-bırak destekli 2D plan editörü ve modüler mobilya kütüphanesi.
- 2D plan ile 3D sahne önizlemesi arasında tam koordinat ve nesne tutarlılığı.

### 3.4 UI/UX Design System (`UI-CORE-01` + `PO-UAT-04/05`)
- Tekil CSS token sistemi (renk, tipografi, boşluk, yükseklik/gölge, durum renkleri).
- Ortak bileşenler: `Toast` bildirim sistemi, `Modal`, `Wizard Engine`, `Form`, `Kart`, `Tablo`.
- Türkçe ve İngilizce tam dil bütünlüğü (karma terimlerin temizlenmesi).
- Erişilebilirlik (klavye gezintisi, odak yönetimi, yeterli kontrast) ve responsive düzen.
- "Basit kurulum, isteğe bağlı gelişmiş ayarlar" ilkesi.

### 3.5 Three.js Engineering (`public/v2/` Bütçe ve Mimari Sınırları)
- **Veri odaklı scene composition:** Sabit 20×16 ve tekil hardcoded `box()` çağrıları yerine şablon/yerleşim JSON şemasından türetilen sahne kurulumu.
- **Yeniden kullanılabilir kaynaklar:** Paylaşımlı `BufferGeometry` ve `Material` havuzu, `InstancedMesh` ve gerektiğinde LOD.
- **Sürüm kontrollü şablonlar:** Bağımsız ofis şablon tanımları (ör. Yazılım Ajansı, Teknik Mühendislik Ofisi, Kreatif/Pazarlama Stüdyosu).
- **Güvenli yaşam döngüsü:** Ofis veya şirket değişiminde GPU/WebGL kaynaklarının (`geometry`, `material`, `texture`) eksiksiz `dispose()` edilmesi (`render-resources.js`, `context-lifecycle.js`).
- **Performans bütçesi:** Mevcut `render-budget.js` ve `graphics-quality.js` FPS/draw-call hedeflerinin korunması.
- **Teknik Kısıtlar (Değişmez):** Vanilla browser ESM + CSS + `three@0.183.2` (build tool/framework/yeni paket yok), DOM'da yalnızca `textContent`, `room-geometry.js` & `navigation.js` server-client ortak sözleşmesinin korunması, yeni `.js` dosyalarının `src/v2/server.mjs` `staticFiles` listesine kaydedilmesi.

---

## 4. Mevcut Fazlarla İlişki Matrisi

| Tasarım Alanı | Bağlı Faz / Özellik ID | Mevcut Durum / Bağımlılık |
|---|---|---|
| Organization Management & Bağlam Seçimi | `F-020` (`MO-04..07`), `PO-UAT-03` | Backend izolasyonu (`MO-05..07`) tamamlandıkça UI bağlanacak |
| Ortak Toast, Wizard Engine, Dil Bütünlüğü | `UI-CORE-01`, `PO-UAT-02`, `PO-UAT-04` | Tasarım spec'i hemen hazırlanabilir; uygulama izole UI dalında |
| 2D Sürükle-Bırak & Modüler Mobilya | `PO-UAT-01`, `Office Builder` | `layout.js` + `company-builder.js` etkileşim tasarımı hazır |
| İzometrik 3D Şablonlar & Living Office | `Visual Excellence`, `Three.js Engineering` | `render-budget.js` ve `room-geometry.js` sınırları içinde modülerleşme |
| Ajan Model Seçimi & Sağlayıcı Kartları | `Model Hub`, `F-024`, `PO-UAT-05` | Ölçülmüş yerel/ücretsiz model karşılaştırma planıyla uyumlu |

---

## 5. Engineer İçin Çalışma Kuralı
- İleride verilecek tüm UI/UX ve Three.js tasarım/uygulama görevlerinde **bu belge (`SYNTAGMA_DESIGN_VISION.md`) temel referans** alınır.
- Her tasarım önerisi: (1) kullanıcı akışı/wireframe, (2) veri/olay sözleşmesi, (3) WebGL/güvenlik/maliyet kontrolü ve (4) `PO-UAT` ölçülebilir kabul kriterlerini içermelidir.
