# SYNTAGMA — Product Owner Live UAT Feedback 01 (`SYNTAGMA_PO_UAT_01.md`)

> **Belge Statüsü (Yerel İzlenebilirlik Kaydı — Commit Edilmez, Aktif `MO-04` Çalışmasını Bozmez):**
> - **Tarih:** 2026-12-03 (`Supervised Management 01`)
> - **Kaynak:** Ürün Sahibi (`oyersen`) canlı uygulama UAT gözlemleri ve talepleri.
> - **Yönetim İlkesi:** Mevcut `F-020` ve `F-024` mimari hedefleri korunur; kontrolsüz yeni faz açılmaz. Sıfır ek ücret (`ADR-010`), veri güvenliği ve açık kullanıcı onayı değişmez.

## 1. Sınıflandırılmış UAT Bulguları ve Yol Haritası Eşlemesi

| UAT ID | Sınıf | Bulgu / Talep Özeti | Eşleşen Kapsam / Paket | Öncelik & Kabul Kriteri |
|---|---|---|---|---|
| **PO-UAT-01** | **Doğrulanmış UX/Kod Hatası** | `Company Builder` önizleme haritasında sürükle-bırak kullanılamadı (`company-builder.js` L22 `layoutEditor` `onMove=null` salt-okunur geçiyor) ve `layout.js` sürükle-bırak deneyimi yetersiz. | `F-002` / `F-006` / `UX-01` (`layout.js` + `company-builder.js`) | **P1 — Fonksiyona Özgü Test:** Gerçek pointer `drag→drop` ile koordinat güncelleme, çarpışma/koridor ihlalinde sunucu reddi + eski konuma geri dönüş (`rollback`), sayfa yenilemede kalıcılık (`8/8` Chromium). |
| **PO-UAT-02** | **Doğrulanmış UX Hatası** | Şirket oluşturma sonrasında kullanıcıya ham UUID içeren teknik mesaj gösteriliyor (`company-builder.js` L27: `'Şirket oluşturuldu. ' + r.id`). | `F-006` / `UX-01` | **P1 — Fonksiyona Özgü Test:** Bildirimde ham UUID bulunmaması, şirket adının gösterilmesi ve teknik ID'nin yalnızca audit/detay alanında kalması. |
| **PO-UAT-03** | **Mevcut Mimari Eksiklik** | Oluşturulan şirketin ajanları aynı ortak ofiste görünüyor; ayrı şirket/ofis organizasyon yönetimi ve bağlamsal (ajan, proje, hafıza, dosya, entegrasyon) izolasyon yok. | **`F-020`** (`MO-02` kilidi, `MO-04..07` + Organization Management görünümü) | **Kritik Yol (`MO-04` sonrası) — Fonksiyona Özgü Test:** Organizasyon/ofis seçiminde 3D sahne, ajan/proje/hafıza/dosya listesi ve önbelleğin tam sıfırlanması; çapraz ofis ID sızıntısının `404`/`409` ile engellenmesi (`MO-N1..N3`). |
| **PO-UAT-04** | **Yeni Ürün/UX Talebi** | Tüm builder ekranları için ortak, adımlı, doğrulamalı **Wizard Engine**; uygulama genelinde ortak **Toast Notification**; ortak UI bileşenleri ve dil bütünlüğü. | `F-011` / `F-014` (`UI-CORE-01` — saf ESM modül, yeni bağımlılık/framework yok) | **P2 (`MO-04` sonrası) — Fonksiyona Özgü Test:** **Wizard:** Adım bazlı doğrulama, eksik adımda ileri geçiş engeli, iptalde sıfır orphan kayıt; **Toast:** `aria-live`, otomatik kapanma/kapatma ve mobil taşma `0`. |
| **PO-UAT-05** | **Yeni Ürün Talebi (Gelecek Hedef)** | Ollama dışında OpenRouter (`:free`), DeepSeek ve diğer ücretsiz bulut API seçeneklerinin + yerel modellerin görev bazlı kalite karşılaştırması. | **`F-024 Model Hub`** (`MH-01`, `MH-03`, `MH-05` / `ADR-016` & `ADR-010`) | **Gelecek Faz (`MO-04` + Beta sonrası):** Yalnız ücretsiz/onaylı kaynaklar, açık kullanıcı onayı, veri aktarımı uyarısı ve ölçülmüş kanıta dayalı benchmark (ölçülmemiş puan yok). |

## 2. Sıralama ve Çakışma Önleme Kararı
1. **Aktif `MO-04` Koruması:** Codex Cloud'un `feature/multi-office-architecture` (`580751a`) üzerindeki `MO-04` oturumu bitene kadar paralel/çakışan görev açılmaz.
2. **Entegrasyon Sırası:**
   - *Öncelik 1:* `MO-04` tamamlanması ve kanıtlanması.
   - *Öncelik 2:* Beta/AQE kalitesi için `AQE-10`, `AQE-11`, `PW-01`.
   - *Öncelik 3:* `PO-UAT-01/02` (`layout.js` + bildirim düzeltmesi) ve modüler `UI-CORE-01` (Toast/Wizard) paketi — `MO-05` (3D/şirket/ofis görünümü) ile uyumlu şekilde.
   - *Öncelik 4:* `PO-UAT-03` (`MO-05..07` bağlamsal organizasyon/ofis yönetimi) ve ardından `PO-UAT-05` (`F-024 Model Hub` ücretsiz bulut/yerel benchmark tasarımı ve uygulaması).

## 3. Benimsenen Ürün Tasarım Yönü (`F-020` & `Visual Excellence` İlişkisi)
- **Statü:** Ürün sahibi ve mentor tarafından benimsenen tasarım yönü; **yeni bir geliştirme fazı başlatılmaz** ve mevcut geliştirme öncelikleri (`MO-04` → `AQE-10/11` & `PW-01` → `MO-05..`) değişmez.
- **İlişkilendirme (`F-020` `MO-05` + `F-011`/`F-017`):**
  1. Sektöre özgü **izometrik 3D ofis şablonları** ve şirket kurulumunda **ofis önizleme kartları**,
  2. Özelleştirilebilir mobilya/çalışma alanları, ajan rollerine uygun fiziksel düzen ve şablondan kurulan ofisin **sonradan düzenlenebilmesi**,
  3. Tutarlı, profesyonel ve stilize 3D görsel dil.
- **Performans & Bütçe Koruma Sınırı:** Görsel iyileştirmeler `graphics-quality.js`, `render-budget.js`, `render-resources.js` ve mevcut hedef donanım (RTX 5050 / `low`–`balanced`–`high`, GPU kaynak temizliği) hedeflerini bozamaz; harici ağır varlık veya yeni ücretli/bağımlılık eklenmez.
