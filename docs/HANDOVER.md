# SYNTAGMA — Oturumlar arası devir
Tarih: 2026-12-02. Bu dosya sohbet yerine kalıcı giriş noktasıdır. Önce gerçek dal HEAD'ini oku; aşağıdaki referans son ürün değişikliğidir, dokümantasyon commit'inin SHA'sı değildir.
- Repo oyersen/Syntagma-office; release/v1-beta-local-only.
- Release dalındaki önceki ürün commit'i 96455ebfacf422e6a4ee6ba65438f18d1db0d5f8: Security Audit Phase 1, 7 hedefli fixture testi; tam app doğrulanmadı.
- Governance & Development Continuity: doküman katmanı kullanıcı onayı ile eklendi; ürün kodu değişmedi.
- Phase 2 uygulaması: `audit/security-phase-2` yerel inceleme dalında F-018 / I-001 / T-004. Kaynak commit'i `a5f1a31` yerel exact-head core QA'dan geçti: 232 Node testi ve gerçek beta startup smoke. Gerçek loopback HTTP rol/oturum/ortak workspace testleri eklendi; kullanıcı adı değişiminin eski oturumları açık bırakması giderildi. Kanıt ve sınırlar SECURITY_AUDIT.md ile TEST_MATRIX.md'de. Dal HEAD'ini her oturumda yeniden oku; bu metindeki eski ürün SHA'sına geçme.
- Aktif sıradaki görev: I-002 — demo/outbound kontrolü, backup/portable bütünlüğü, bağımlılık/lisans güvenliği. I-013 global login limiter riski açık. Ardından full acceptance, Windows/browser, performans ve recovery. F-020/F-021 ürün vizyonu korunacak fakat release kapsamı ile karıştırılmayacak.
- Sıfır ek ücret, demo varsayılan, canlı kapalı; hosted CI/merge/release yok. QA salt okunur, bağımsız.
Başlangıç komutu: “AGENTS.md ve docs/HANDOVER.md dosyalarını oku; gerçek HEAD, QA, kurallar ve vizyonu doğrula, aktif görevden devam et.”
Sonraki oturum, bu dosyayı günceller; tamamlanan işin kanıtını DEVELOPMENT_LOG.md ve TEST_MATRIX.md'ye işler. 
