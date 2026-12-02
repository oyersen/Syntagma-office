# Proje durumu
- Depo: oyersen/Syntagma-office; ana geliştirme: release/v1-beta-local-only; v1.0.0-beta.1 RC2, yayımlanmadı.
- 2026-12-02 başlangıç referansı: 96455ebfacf422e6a4ee6ba65438f18d1db0d5f8; main'e göre 88 ileri, 0 geri (bu dokümantasyon değişikliğinden önceki ölçüm). Her oturum HEAD'i tekrar ölçer.
- Release dalındaki son ürün değişikliği: Security Audit Phase 1; kimlik/oturum/HTTP boundary; 7 hedefli Linux fixture testi belgelendi. Yerel inceleme dalındaki Phase 2 değişikliği aşağıdadır.
- 2026-12-02 yönetim devri: kalıcı dokümantasyon yapısı; ürün kodu değişmedi. Tam kabul yok.
- Security Audit Phase 2 / F-018: yerel `audit/security-phase-2` inceleme dalında gerçek HTTP/RBAC ve oturum iptali regresyonu eklendi; ad değişiminde açık kalan oturumlar giderildi. Kaynak commit'i `a5f1a31` yerel core QA'dan geçti; browser/Windows ve tam ürün kabulü bekliyor. SECURITY_AUDIT.md.
- Phase 3 / I-002: `audit/security-phase-3` dalı Phase 2 HEAD `5bc44c8` temelinde; release hedefli PR #22 incelemeye açık, PR #21 açık kalır. Demo sırlarının ortamdan ayıklanması, POSIX yedek izinleri, portable manifest ve kilitli Three.js/MIT denetimi tamamlandı. Kaynak HEAD `dcb2277` tam yerel QA'da 235/235 Node ve 8/8 Chromium kapısını geçti; TEST_MATRIX.md. Windows, gerçek backup drill ve lisans kararı açık; tam kabul değil.
- Sıradaki: I-003 tam exact-head Linux/browser ve Windows kabulü, I-012 gerçek backup drill, I-004 Windows portable test; I-013 global login limiter ve I-014 lisans/provenance açık. Ancak tüm kapılar geçince ayrı sürüm kararı.
- Engeller: tam checkout/bağımlılık ve tarayıcı ortamı geçmişte eksik; Windows kullanıcı testi yapılmadı; gerçek sağlayıcı/CLI doğrulanmadı. QA otomasyonu bağımsız ve salt okunur; saatlik. Actions kapalı kullanıcı bildirimi, eski kuyruk bağımsız doğrulanmadı.
- Maliyet: ADR-010. Hiçbir gerçek model çağrısı, hosted CI, merge/yayın yok.
