# SYNTAGMA — Oturumlar arası devir
Tarih: 2026-12-02. Bu dosya sohbet yerine kalıcı giriş noktasıdır. Önce gerçek dal HEAD'ini oku; aşağıdaki referans son ürün değişikliğidir, dokümantasyon commit'inin SHA'sı değildir.
- Repo oyersen/Syntagma-office; release/v1-beta-local-only.
- Son ürün commit'i 96455ebfacf422e6a4ee6ba65438f18d1db0d5f8: Security Audit Phase 1, 7 hedefli fixture testi; tam app doğrulanmadı.
- Governance & Development Continuity: doküman katmanı kullanıcı onayı ile eklendi; ürün kodu değişmedi.
- Aktif görev: F-018 / I-001 / T-004 — Security Audit Phase 2. src/v2/server.mjs, auth.mjs, registry.mjs, request-policy.mjs ve mevcut API testlerini oku. ADMIN/OPERATOR/VIEWER erişim matrisi, kullanıcı değişimi/silme/şifre reset ve oturum revocation, ortak workspace sınırı, deny-by-default regresyonu; kanıt olmayan bulguyu sonuç diye yazma. Mevcut API davranışını koru; yalnız gerekli güvenlik düzeltmesi.
- Devam: I-002 demo/outbound, backup/portable ve bağımlılık/lisans; ardından full acceptance, Windows/browser, performans ve recovery. F-020/F-021 ürün vizyonu korunacak fakat release kapsamı ile karıştırılmayacak.
- Sıfır ek ücret, demo varsayılan, canlı kapalı; hosted CI/merge/release yok. QA salt okunur, bağımsız.
Başlangıç komutu: “AGENTS.md ve docs/HANDOVER.md dosyalarını oku; gerçek HEAD, QA, kurallar ve vizyonu doğrula, aktif görevden devam et.”
Sonraki oturum, bu dosyayı günceller; tamamlanan işin kanıtını DEVELOPMENT_LOG.md ve TEST_MATRIX.md'ye işler. 
