# RC2 yönetim raporu — yayın hazırlığı

Durum: PR #22 incelemeye açık; PR #21 bağımsız Phase 2 QA için açık. Merge ve yayın yapılmadı. Geliştirme dalı `audit/security-phase-3`.

Kaynak commit'i `31d809e` tam yerel QA'da geçti: 238/238 Node, 8/8 Chromium, beta smoke ve syntax 142/0. Resmi Windows x64 Node ikilisiyle Linux'ta paket birleştirme/doğrulama geçti; Windows ortamında çalıştırma yapılmadı. Kanıt QA_REPORT.md ve TEST_MATRIX.md'de.

## Tamamlanan çalışma

- QA-022-01: güvenilir npm paketinin SHA-512 doğrulamasından türetilen sabit Three.js dosya hash'leriyle dağıtım içeriği kontrolü.
- I-013: hesap bazlı giriş sınırı; bilinmeyen adlar meşru hesabı kilitlemiyor.
- I-012: geçici, sentetik verilerle gerçek SQLite yedek/kurtarma tatbikatı; üzerine yazma yok.
- I-004: Linux'ta mümkün olan PE mimari, paket/manifest ve resmi Node kaynak kontrolü.
- I-014: bağımlılık, lisans ve Node köken incelemesi; uygulama lisansı seçimi sahibine bırakıldı.
- ADR-012: Codex Cloud, ajan sorumlulukları, değişiklik odaklı QA ve token politikası kaydedildi.

## Açık karar ve kabul

1. Ürün sahibi uygulamanın lisansını ve kamuya dağıtım iznini belirlemeli. Öneri ve seçenekler SECURITY_AUDIT.md'de.
2. Windows x64/ARM64 hedef makinede portable başlangıç, dosya erişim izinleri, yedek kurtarma ve tarayıcı akışı doğrulanmalı.
3. Bağımsız QA, PR #22 düzeltmelerini ve tam exact-head raporunu incelemeli. Bu olmadan RC2 yayın kabulü yok.

Sıfır ek ücret geçerli: Actions, gerçek model çağrısı, ücretli API, merge ve yayın yok. Görev kimlikleri TASK_QUEUE.md'de, teknik kanıt QA_REPORT.md ve TEST_MATRIX.md'de.
