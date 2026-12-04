# SYNTAGMA — AI Governance Framework

> **Belge Statüsü:** Ortak Yönetim Çerçevesi (`docs/project-governance` dalı)  
> **Tekil Kaynak İlkesi:** Bu belge `docs/DECISIONS.md`, `docs/DEVELOPMENT_RULES.md`, `docs/ZERO_COST_DEVELOPMENT.md`, `SYNTAGMA_PROJECT_DIRECTOR_PLAYBOOK.md` (`PLAYBOOK`) ve `SYNTAGMA_AGENT_MANAGEMENT.md` (`AGENT_MGMT`) içindeki onaylı kuralları **tekrar etmez**, referanslar ve eksik mekanizmaları tamamlar.  
> **Etiketleme:** `[ONAYLI]` yürürlükteki ve ürün sahibi tarafından onaylanmış kuralları gösterir.

---

## 1. Değişmez Yönetişim İlkeleri `[ONAYLI]`
1. **Tam Kapsam:** Director dahil hiçbir ajan geçerli protokollerden muaf değildir.
2. **Yetki Sınırı:** Director kendi yetkilerini genişletemez, kendisini denetimden muaf tutamaz; Bağımsız QA, Ürün Sahibi ve Chief AI Architect (Mentor) sınırları korunur.
3. **Verimlilik:** Protokoller token ve iletişim yükünü artırmaz; gereksiz tekrar ve uzun sohbet çıktısı yasaktır (`AGENT_MGMT` §5.3).
4. **Sözleşme & Kanıt:** Görev verilmeden Task Contract eksiksizliği doğrulanır; teslimatlar erişilebilir dosya ve somut kanıt okunarak değerlendirilir.

---

## 2. On Çekirdek Yönetim Mekanizması

| # | Mekanizma | Durum & Birincil Referans | Tamamlanan / Netleştirilen Kural |
|---|---|---|---|
| 1 | **Role Contract** | `[ONAYLI]` `PLAYBOOK` §1, `SUBAGENT_REGISTRY.md` §3 | Tüm roller sabit yetki sınırına tabidir; rol dışı işlem otomatik reddedilir. **Dinamik Yaşam Döngüsü:** Director, mevcut envanter yetersizse geçici/salt okunur uzman subagent oluşturup görev bitince sonlandırabilir; yeni kalıcı rol, yazma/geniş yetki ve ücretli kaynak PO onayına tabidir. |
| 2 | **Task Contract** | `[ONAYLI]` `AGENT_MGMT` §5.1, `PLAYBOOK` §8 | Director görev göndermeden 8 zorunlu alanın tamlığını kontrol eder; eksik sözleşmeyle görev başlatılmaz. |
| 3 | **Deliverable Contract** | `[ONAYLI]` `AGENT_MGMT` §5.1–5.2 | Artifact istisnası repo yazma yasağından ayrı yazılır; teslimatlar tam erişilebilir yol + etiket (`CONCEPT / PROTOTYPE / PROD`) taşır. |
| 4 | **Communication Protocol** | `[ONAYLI]` `AGENT_MGMT` §4.2, §5.3 | Ajanlar ≤120 kelimelik standart şablonla, Director PO'ya ≤120 kelimelik karar/risk özetiyle döner. |
| 5 | **Quality Gate** | `[ONAYLI]` `PLAYBOOK` §6, `AGENT_MGMT` §5.4 | 4 katmanlı ürün kapısı + Director teslimat kararı (`ACCEPTED` / `REVISION_REQUIRED` / `BLOCKED`). Tasarım kabulü ≠ kod/ürün kabulü. |
| 6 | **Decision Protocol** | `[ONAYLI]` `PLAYBOOK` §3, `DECISIONS.md` | Rutin operasyonel karar: **Director**; Kritik mimari/güvenlik/vizyon: **Chief AI Architect**; Kapsam/maliyet/lisans/merge/yayın: **Ürün Sahibi**. |
| 7 | **Resource Policy** | `[ONAYLI]` `ZERO_COST_DEVELOPMENT.md`, `CONTEXT` §7, `CONTEXT_LIFECYCLE_AND_CHECKPOINT.md` | Sıfır ek maliyet (`ADR-010`), dar okuma kapsamı, **Context Lifecycle (100K uyarı / 150K checkpoint / 200K yenileme)**, **Tool Efficiency** (gruplu düzenleme, uzun çıktı dosyada), ilk dönemde `lead-developer` modeli (`pro`) korunumu ve 3 görevlik ölçüm kabulü. |
| 8 | **Knowledge Management** | `[ONAYLI]` `docs/governance/README.md`, `DEVELOPMENT_RULES.md` | GitHub tekil bilgi kaynağıdır; resmi `docs/*.md` ile `docs/governance/*` rolü ayrılır; SHA ve başarısız QA kayıtları silinmez. |
| 9 | **Performance & CAPA** | `[ONAYLI]` `AGENT_MGMT` §1–3 + Bölüm 3 (PO Onaylı) | 100 puanlık değerlendirme, 5 adımlı müdahale ve Bölüm 3'teki *Protokol İhlali & Düzeltici/Önleyici Faaliyet (CAPA)* mekanizması (Director hataları dahil) uygulanır. |
| 10 | **Change Management** | `[ONAYLI]` `PLAYBOOK` §4, §5, §7 | Dal başına tek yazıcı, `git ls-remote` + expected-head fast-forward, ayrı `docs/*` dalı ve `D-MO-06` yedekli migration kuralı. |

---

## 3. Protokol İhlali ve Düzeltici / Önleyici Faaliyet (CAPA) `[ONAYLI — Ürün Sahibi Onaylı]`

> **Değişmez Kurallar:** Director dahil tüm ajanlar protokollere tabidir. İyi niyetli hata bildirimi cezalandırılmaz; amaç organizasyonun öğrenmesi ve gelişmesidir. **Kanıt bulunmadan ihlal veya başarılı düzeltme kaydı oluşturulmaz.**

Yönetim hataları (Director dahil) ve ajan ihlalleri izlenebilir kayıt altına alınır:

| Seviye | Örnek İhlal | Zorunlu Düzeltici Faaliyet |
|---|---|---|
| **Hafif (L1)** | Eksik dönüş şablonu, 120 kelime aşımı, eksik yol formatı | Tek seferlik hedefli uyarı + şablon düzeltmesi; **tekrarlanan ihlallerde** yalnız uyarı değil zorunlu önleyici faaliyet uygulanır. |
| **Orta (L2)** | Eksik Task Contract ile görev verme (Director), kanıt okumadan kabul eğilimi, kapsam taşması | `REVISION_REQUIRED` kararı + kök neden ve önleyici faaliyet; **Director kendi L2 ihlallerini kayıt altına alır ve kapatma işlemi bağımsız olarak doğrulanır.** |
| **Kritik (L3)** | Yetkisiz kod/Git/merge işlemi, `ADR-010` maliyet/güvenlik ihlali, bağımsız QA'yı atlama, kanıtsız ihlal/düzeltme kaydı | İşlem **derhal `BLOCKED`**; kirli değişiklik izole edilir. **L3 ihlalleri yalnız yetkili bağımsız inceleme ve gerekli ürün sahibi onayıyla kapatılabilir.** |



---

## 4. Yeniden Kullanılabilir Kompakt Şablonlar `[ONAYLI]`

- **Görev & Teslimat Şablonları:** Bkz. `AGENT_MGMT` §5.1, §5.3 ve `PLAYBOOK` §8.
- **Director İnceleme / Kabul Kararı:**
  `KARAR: [ACCEPTED | REVISION_REQUIRED | BLOCKED] | GÖREV: [ID] | KANIT: [Okunan dosya/SHA] | EKSIK/DÜZELTME: [Yalnız değişecek noktalar] | SONRAKİ: [Tek adım]`
- **Karar Önerisi (PO / Chief AI Architect Eskalasyonu):**
  `KONU: [Başlık] | TİP: [Mimari / Güvenlik / Kapsam / Maliyet] | SEÇENEKLER: [A vs B + etki] | ÖNERİ: [Gerekçeli tek tercih] | ONAY TALEBİ: [Evet/Hayır]`
- **Yönetici Özeti (PO):** Bkz. `AGENT_MGMT` §4.2 (≤120 kelime).

---

## 5. Director Süreç Uyum Kontrol Listesi (Kısa) `[ONAYLI]`

1. **Görev Öncesi:** 8 alanlı Task Contract tam mı? Reference SHA doğrulandı mı? Tek yazıcı ve sıfır maliyet kuralları korunuyor mu?
2. **Teslimat İncelemesi:** Teslimat dosyalarını bizzat açıp okudum mu? Yalnız ajanın beyanıyla onay vermekten kaçındım mı?
3. **Yetki & Öz Denetim:** Kendi yetki sınırımın dışına çıktım mı? Hata yaptıysam gizlemeden L1–L3 kaydına işledim mi?
4. **Verimlilik:** Yanıt ve brifingler minimum tokenla, gereksiz tekrar olmadan iletildi mi?
