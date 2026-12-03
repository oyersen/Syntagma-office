# SYNTAGMA — Stratejik Yol Haritası ve Yönetim Stratejisi (`SYNTAGMA_DIRECTOR_STRATEGY.md`)

> **Belge Statüsü (Yerel Strateji ve Öneri Belgesi — Commit Edilmez, Resmi Yol Haritasını Değiştirmez):**
> - **Tarih:** 2026-12-03 (`Supervised Management 01`)
> - **Dayanak:** `SYNTAGMA_CONTEXT.md`, `SYNTAGMA_PROJECT_DIRECTOR_PLAYBOOK.md`, `SYNTAGMA_HANDOVER_ASSESSMENT.md`.
> - **Ayrım İlkesi:** Bu belgedeki **Onaylı Durum** satırları mevcut resmi GitHub kayıtlarına (`ADR-001..016`, `ROADMAP.md`, `FEATURE_MATRIX.md`) dayanır. **Stratejik Öneri** olarak işaretlenen sıralama, kaynak yönlendirme ve verimlilik protokolleri ürün sahibi / mentor onayı olmadan bağlayıcı karar değildir.

---

## 1. Stratejik Yol Haritası: Bağımlılıklar, Kritik Yol ve Paralel Paketler

### 1.1 Onaylı Temel vs Önerilen Yürütme Yapısı
- **Onaylı Durum (`ROADMAP.md`, `ADR-015`, `ADR-016`):** Yerel beta (`release/v1-beta-local-only` ← `PR #21–23`) ile `F-020` (`MO-01..08`) aktiftir. `F-021` (Workflow Studio / DAG), `F-024` (Model Hub) ve `F-022` (Ticari tenant/dağıtım) gelecek fazlardır; aralarındaki kesin geliştirme sırası henüz ürün sahibi tarafından bağlayıcı karara bağlanmamıştır.
- **Stratejik Öneri (Kritik Yol & Paralel Hatlar):**

```mermaid
flowchart LR
  subgraph BetaHat["Paralel Hat 1: Beta Kabul & Konsolidasyon"]
    B1["PR #21–23 Bağımsız QA<br/>& Resmi Kanıt İşleme"] --> B2["F-023 AQE-10<br/>(Zarf ID + Güvenli SQL Tipi)"]
    B2 --> B3["Antigravity Ollama UAT<br/>(Gerçek completed)"]
    B3 --> B4["Platform Consolidation &<br/>I-014 LICENSE / RC2 Kararı"]
  end

  subgraph CoreHat["Kritik Yol: F-020 → F-021 / F-024"]
    M4["MO-04: Agent Instance<br/>& Görev Snapshot (Aktif)"] --> M5["MO-05: 3D Ofis / Şirket<br/>/ Oda Kapsamı"]
    M5 --> M6["MO-06: Proje / Hafıza<br/>/ Entegrasyon Kapsamı"]
    M6 --> M7["MO-07: AQE / Inspector<br/>/ Dashboard Kapsamı"]
    M7 --> M8["MO-08: Bütünleşik Migration<br/>& Çoklu Ofis Kabulü"]
  end

  M4 -.->|"Ön Koşul Tamamlanınca<br/>(Tasarım ayrı, kodlama sonra)"| MH["F-024 Model Hub<br/>(MH-01..07)"]
  M7 -.->|"Ofis/Instance İzolasyonu<br/>Hazır Olunca"| WF["F-021 Workflow Studio<br/>(Paralel/Hibrit DAG, Opsiyonel CEO)"]
  B2 -.->|"AQE Düzeltmesini<br/>Üst Dala Aktarma"| M5
```

### 1.2 Çalışma Alanlarının Rolü ve Bağımlılıkları
1. **Beta Kabul ve Güvenlik Kapıları (`PR #21–23`, `F-018`, `F-019`):** Ürün geliştirmeyi durdurmaz, paralel kapanır. `ccf1366` Windows/portable/ACL/Chromium kanıtları resmi `TEST_MATRIX.md`'ye işlenmeli; ChatGPT bağımsız QA bulguları ve `I-014` (`LICENSE`) kapatılmadan `release/v1-beta-local-only` merge/yayını açılmaz.
2. **Agent Quality Engine (`F-023`):** Beta kabulü için `AQE-10` (tüm zorunlu `own` teslimat ID'leri + sıkı whitelist SQL tip genişletmesi + negatif regresyon) gereklidir. Düzeltme `feature/agent-quality-engine` üzerinde yapıldıktan sonra üst geliştirme dalına (`feature/multi-office-architecture`) kontrollü aktarılmalıdır; aksi halde `MO-07` eski AQE hatasını devralır.
3. **Multi-Office Architecture (`F-020`, Kritik Yol Omurgası):** `MO-04` (Instance + Snapshot) kritik yolun merkezidir. `MO-05` (3D sahne/şirket/oda), `MO-06` (proje/hafıza/araç), `MO-07` (AQE/Inspector/dashboard) ve `MO-08` (migration/kabul) sırayla `office.id !== 'default'` kilidini kontrollü kaldırır.
4. **Platform Consolidation:** Tarihsel PR #2–#20 yığını kapalı tutulur; asıl konsolidasyon `PR #21 → #22 → #23 → release/v1-beta-local-only` zincirinin `expected-head` sırasıyla birleştirilip ardından `F-020` dalının senkronize edilmesidir (çift uygulama/rebase kaosu önlenir).
5. **Model Hub (`F-024`):** *Teknik tasarım* (`MH-01..07` şema, OS secret store, benchmark metodolojisi) `MO-04..06` sürerken paralel **yalnız doküman** olarak olgunlaştırılabilir; *kodlama* ise en erken `MO-04` (instance ve görev anı model snapshot'ı) bitmeden başlatılmamalıdır (`ADR-015`).
6. **Workflow Studio (`F-021`):** Paralel/hibrit DAG ve isteğe bağlı yönetici (CEO), çoklu ofis veri kapsamı (`MO-06/07`) oturmadan açılırsa hem bütçe rezervasyonunda yarış durumu hem çapraz ofis bağlam karmaşası doğar; `MO-07` sonrası hedeflenmelidir.
7. **Kullanıcı Deneyimi ve Görsel Bütünlük (`F-011`, `F-014`, `F-017`):** Ayrı bir "görsel devrim" fazı açmak yerine `MO-05` (ofis seçici ve sahne/cache sıfırlama) ile `F-021`/`F-024` panellerine mevcut tasarım sistemi (`public/v2/style.css`, erişilebilir etiketler, `prefers-reduced-motion`, GPU kaynak temizliği) içinde gömülür; yerel UAT'ta görülen düşük öncelikli UX pürüzleri (`Integration Hub` checkbox state yenileme vb.) küçük bakım paketleriyle eritilir.

---

## 2. Kaynak Yönetimi ve Kota Kesintisi Planı

| Kaynak | Güçlü Yön / Kapasite | Kota & Maliyet Sınırı | Yetki Sınırı |
|---|---|---|---|
| **Codex Cloud** *(Ana Geliştirici)* | Çok dosyalı kodlama, `node:sqlite` migration, hedefli + exact-head Linux `qa:local`. | 5 saatlik kullanım kotası; `ADR-010` sıfır ek ücret. | Onaylı görev paketinde kod+test+doc; merge/yayın/force-push yok. |
| **Hydrogen Medium** *(AI Project Director)* | Bağlam sentezi, görev brifingi, SHA/kanıt denetimi, risk/öncelik yönetimi. | Düşük token ayak izi (mevcut bağlam belgeleriyle çalışır). | Operasyonel yönetim önerisi; GitHub yazma, kodlama, doğrudan ajan tetikleme yok. |
| **Carbon Medium** *(Kritik Mimari Danışmanlık)* | Karmaşık şema/concurrency/güvenlik/DAG mimari düğümlerini çözme. | Yalnız çözülemeyen kritik mimari problemlerde eskalasyon. | Salt danışmanlık; günlük rutin işlerde tüketilmez. |
| **ChatGPT** *(Mentor & Üst Mimari Denetim)* | Stratejik tutarlılık, ADR çerçevesi ve Project Director denetimi. | — | Nihai sahip kararının yerine geçmez. |
| **Bağımsız QA Otomasyonu** *(ChatGPT Tarafı)* | Salt okunur saatlik tutarlılık ve izole fixture denetimi. | Otomatik/periyodik. | Kod, ref, test veya kabul kriteri değiştirmez. |
| **Antigravity Local** *(Yerel Kabul)* | Gerçek Windows 11, RTX 5050, Ollama, portable/ACL, backup drill. | Donanım yerel; `ADR-010` ücretli API yok. | Ürün koduna yazmaz; kanıt raporu üretir. |

### Kota / Erişim Kesintisinde Kesintisiz İş Sürekliliği Planı (Öneri)
- **Codex Cloud kotası dolduğunda (Bugünkü durum):**
  1. Aktif geliştirme dalına (`feature/multi-office-architecture`) kesinlikle dışarıdan dokunulmaz; mevcut oturum korunur.
  2. **Hydrogen Medium** paralel olarak: (a) mevcut yerel raporları (`SYNTAGMA_BETA_FINAL_ACCEPTANCE.md` vb.) inceleyip resmi kanıt eşleme taslağını hazırlar, (b) `MO-05` veya `AQE-10` için sıradaki görev paketinin kabul kriterlerini ve negatif regresyon senaryolarını hazırlar, (c) `F-024 Model Hub` teknik tasarım açık noktalarını (`MODEL_HUB.md` §8) netleştirir.
  3. **Antigravity Local** bekleyen `PR #23` (veya `AQE-10` sonrası) yerel kabul veya bağımsız Windows kontrollerini paralel yürütür.
- **Antigravity Local erişilemez olduğunda (`DEVELOPER_PLAYBOOK.md` §5 senaryosu):** Cloud geliştirmesi Linux exact-head QA ile devam eder; Windows/Ollama kapıları "BLOCKED/AÇIK" bırakılır, sahte başarı yazılmaz.

---

## 3. Yönetim Karar Matrisi (Öneri)

| Karar Türü | AI Project Director (Kendi Alır) | Mentor (ChatGPT İncelemesi) | Ürün Sahibi (`oyersen`) |
|---|---|---|---|
| **Teknik hata düzeltmesi** | Onaylı kapsam/ADR içinde kalan regresyon ve bug fix paketlerini (negatif test + `qa:local` şartıyla) tanımlama. | Birden fazla modülü etkileyen tasarım seçimi içeriyorsa veya kritik mimari risk doğuruyorsa. | Kapsam/maliyet/takvim dengesini değiştiriyorsa. |
| **Mimari değişiklik** | Uygulama içi küçük refaktör sınırını aşmayan modüler düzenlemeler (mevcut sözleşme korunarak). | Şema/API/veri akışı değişikliği (`MO-*`, `AQE-*` tasarım çerçevesi); çözülemezse **Carbon Medium** danışmanlığı. | Yeni ADR gerektiren tüm yapısal kararlar (`ADR-01X`). |
| **Yeni bağımlılık** | Mevcut kilitli `three@0.183.2` dışında ekleme tekliflerini reddetme (`ADR-010`). | Alternatifsiz teknik zorunluluk varsa ücretsiz/MIT uygunluk ön değerlendirmesi. | Her yeni bağımlılık ekleme onayı (`GENEL KURALLAR`). |
| **Veritabanı migration** | `D-MO-06` (ayrı backup → restore → verify → manuel cutover) uyumluluğunu denetleme. | Yeni şema sürümü (`v3→v4` vb.) ve geri uyumluluk tasarımı. | Gerçek kullanıcı verisi cutover'ı veya şema sıfırlama/silme. |
| **Geliştirme önceliği** | Onaylı faz içindeki alt paket sıralaması (`AQE-10`, `MO-04→05`, bug fix vs doküman hizalama). | Fazlar arası teknik bağımlılık çatışması (`F-020` vs `F-023` senkronizasyonu). | Ana faz sıralaması (`F-020` vs `F-021` vs `F-024`) ve beta yayın önceliği. |
| **Yeni ürün özelliği** | Belge dışı istekleri aktif kodlamadan ayırıp "öneri" olarak kaydetme. | Vizyon (`VISION.md`) uyumluluk ve faz yerleştirme değerlendirmesi. | Kapsama alma, yeni `F-*` ID açma veya fikir havuzundan aktarma. |
| **Güvenlik açığı** | Loopback/RBAC/CSP/abort/secret sızıntısı şüphesinde ilgili özelliği/yolu derhal fail-closed tutma ve fix paketi açma. | Risk sınıflandırması ve güvenlik mimarisi doğrulaması. | Yayını durdurma, olay açıklaması veya güvenlik istisnası. |
| **Başarısız kabul testi** | Nedeni izole etme (ortam vs model vs kod), başarısız raporu koruma ve dar düzeltme paketi açma. | Tekrarlanan kabul başarısızlıklarında kök mimari karar (örn. SQL gramer sınırı). | Kısmi kabul ile devam veya kapıyı bloklu tutma kararı. |
| **Model ve kaynak değişikliği** | Görev karmaşıklığına göre mevcut yetkili ajan/model eşlemesi önerme (`ADR-010` sıfır ek ücret içinde). | Ajan rolleri ve eskalasyon (Carbon Medium) dengesi. | Ücretli model/API, yeni abonelik, hosted CI, kota artışı. |

---

## 4. Yönetim Verimliliği Protokolü (Öneri — Kalite/Güvenlikten Ödün Vermeden)

1. **Delta-Only Bağlam İlkesi:** Her oturumda tüm depo yeniden okunmaz. Yalnız `git ls-remote origin`, değişen dosyaların diff'i ve yerel `SYNTAGMA_*` bağlam dosyaları okunur; bağlam dosyaları yalnız değişen bilgiyle güncellenir.
2. **İki Katmanlı Test Ekonomisi:** Geliştirme sırasında yalnız değişen modülün negatif/pozitif `node --test <hedef>` dosyaları çalıştırılır; tam `npm run qa:local` (`8/8` Chromium dahil) yalnızca görev paketi bitip temiz kaynak commit'i atıldığında **tek kez** çalıştırılır. Windows'ta geçmişte geçmiş olan adımlar kod değişmedikçe tekrarlanmaz.
3. **Tek Seferlik Yapılandırılmış Ajan Brifingi:** Her görev tek seferde `Hedef Dal + Beklenen SHA + Kapsam + Kapsam Dışı + Negatif/Pozitif Kabul Kriteri + Güncellenecek Belgeler` formatıyla verilir; yarım brifing yüzünden gidip-gelen mesajlaşma (token israfı) önlenir.
4. **Tek Kaynak Kanıt Özeti:** Uzun ham test logları yerine `report.json` yolu, `HEAD SHA`, `PASS/FAIL/SKIP` sayıları ve yeni bulgu ID'leri kısa standart şablonla aktarılır; tekrar eden durum tabloları çoğaltılmaz.
5. **Eskalasyon Filtresi:** Günlük teknik ayrıntılar Project Director katmanında çözülür; yalnız gerçek çözümsüz mimari düğümlerde Carbon Medium'a, strateji/yetki/maliyet konularında Mentor ve Ürün Sahibine çıkılır.

---

## 5. Mimari Karar Önerisi (Mentor Tasarım Yönü — `AQE-11` & `PW-01`, 2026-12-03)

> **Statü:** Mentor tarafından tasarım yönü uygun bulunan **Mimari Karar Önerisi** (henüz ürün sahibi ADR'si olarak `docs/DECISIONS.md`'ye işlenmemiştir; kodlama başlatılmamıştır).

### Önerilen Bütçe Politikası (`AQE-11`)
1. **Merkezi Bütçe Modülü:** `workforce.mjs` ve `autonomous.mjs` içindeki dağınık çağrı sınırı hesapları tek ortak yardımcı modülde merkezileştirilir; manuel mod `N + 2` sınırını korur.
2. **Maksimum Otonom Tavan (`2N - 1`):** $N$ ajan (1 CEO + $W$ uzman + 1 Denetçi, $W = N - 2$) için tavan `2N - 1` çağrıdır (4 ajan → `7`, 8 ajan → `15` çağrı). Tek revizyon sınırı ve otomatik retry yasağı korunur.
3. **Nihai Denetim Rezervasyonu ve Gereksiz Üretimi Önleme:** Kalan bütçenin son `1` çağrısı yalnız 2. denetçi turuna ayrılır. Revizyon ve gerekli bağımlı (`stale`) yenilemeler + zorunlu 2. denetim bütçeye sığmıyorsa gereksiz uzman yeniden üretimi başlatılmaz; iş doğrudan `needs_review` ile sonlanır.
4. **Üç Aşamalı Günlük Kota Kontrolü (Kuyruk Farkındalıklı):** `ENABLE_LIVE=1` ortamında (a) kuyruğa girişte (`submit`) kuyruktaki bekleyen `live` işlerin kalan minimum ihtiyacı da hesaba katılarak aynı kotanın çakışması engellenir, (b) yürütme başlangıcında ve (c) her gerçek çağrı öncesi (`operations.begin`) günlük UTC limit yeniden doğrulanır.

### `PW-01` ve Paket Bağımsızlık İlkesi (Mentor Onaylı Uygulama Ayrıntıları)
- `AQE-10`, `AQE-11` ve `PW-01` birbirinden bağımsız, ölçülebilir paketler olarak hazırlanır; mevcut doğrulama servisleri (`taskContract`, `memory.validateChoice`, `integrations.validateChoice`, `operations`) **çoğaltılmaz**, doğrudan yeniden kullanılır.
- **`AQE-10`:** Geçersiz model teslimatının runtime validator (`validateDeliverables` → `validator.result` `ok:false` / `needs_review`) tarafından reddedilmesi ile iş gönderimindeki HTTP `422` sözleşme (`taskContract`) doğrulaması birbirine karıştırılmaz.
- **`AQE-11`:** Aktif ve kuyruktaki işlerin kota rezervasyonları, iptal sonrası rezervasyonun serbest bırakılması, günlük UTC kota yenilenmesi ve yönetici (`ADMIN`) tarafından limit değiştirilmesi (`PUT /api/admin/usage`) birlikte kapsanır.
- **`PW-01`:** Mevcut API hata kodları korunur (ör. yönetici tarafından etkinleştirilmemiş TXT Export `403`, onaysız seçenek `400`, `VIEWER` `403`, geçersiz sözleşme `422`). Kullanıcı dostu Task Contract formu sunulur; bağımlı görev kilidi yalnız geçerli `completed` + açık `ADMIN` kabulü sonrası açılır.
- `MO-04` tamamlanana kadar `feature/multi-office-architecture` dalına müdahale edilmez; sonraki entegrasyon sırası güncel remote SHA ve Bağımsız QA kanıtlarına göre belirlenir.
