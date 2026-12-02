# Proje durumu
- Depo: oyersen/Syntagma-office; ana geliştirme: release/v1-beta-local-only; v1.0.0-beta.1 RC2, yayımlanmadı.
- 2026-12-02 başlangıç referansı: 96455ebfacf422e6a4ee6ba65438f18d1db0d5f8; main'e göre 88 ileri, 0 geri (bu dokümantasyon değişikliğinden önceki ölçüm). Her oturum HEAD'i tekrar ölçer.
- Release dalındaki son ürün değişikliği: Security Audit Phase 1; kimlik/oturum/HTTP boundary; 7 hedefli Linux fixture testi belgelendi. Yerel inceleme dalındaki Phase 2 değişikliği aşağıdadır.
- 2026-12-02 yönetim devri: kalıcı dokümantasyon yapısı; ürün kodu değişmedi. Tam kabul yok.
- Security Audit Phase 2 / F-018: yerel `audit/security-phase-2` inceleme dalında gerçek HTTP/RBAC ve oturum iptali regresyonu eklendi; ad değişiminde açık kalan oturumlar giderildi. Kaynak commit'i `a5f1a31` yerel core QA'dan geçti; browser/Windows ve tam ürün kabulü bekliyor. SECURITY_AUDIT.md.
- Sıradaki aktif görev: I-002 demo/outbound, backup/portable ve bağımlılık/lisans güvenlik incelemesi. I-013 global login limiter riski ayrıca açık.
- Sonraki: demo/outbound, yedek/portable, bağımlılık/lisans güvenliği; bütünleşik regresyon, tarayıcı ve Windows kabulü; ölçümler ve backup drill; ancak tüm kapılar geçince ayrı sürüm kararı.
- Engeller: tam checkout/bağımlılık ve tarayıcı ortamı geçmişte eksik; Windows kullanıcı testi yapılmadı; gerçek sağlayıcı/CLI doğrulanmadı. QA otomasyonu bağımsız ve salt okunur; saatlik. Actions kapalı kullanıcı bildirimi, eski kuyruk bağımsız doğrulanmadı.
- Maliyet: ADR-010. Hiçbir gerçek model çağrısı, hosted CI, merge/yayın yok.
