# Zorunlu geliştirme standardı
1. AGENTS.md, HANDOVER.md, PROJECT_STATE.md, ROADMAP.md, VISION.md, FEATURE_MATRIX.md, DECISIONS.md, TEST_MATRIX.md, KNOWN_ISSUES.md ve ZERO_COST_DEVELOPMENT.md oku. Güncel HEAD ve QA bulgularını kontrol et.
2. Mevcut yol haritasındaki görevi seç. Vizyon/maliyet/yetki değişikliği yapma; belirsiz kararları öneri olarak kaydet. Modüler, küçük ve geri alınabilir değişiklik yap. Ücretsiz/izinli bağımlılıkları ayrı değerlendir; yeni bağımlılık gereksinimini belgele.
3. Gerçek kaynak ve gereksinimleri eşleştir. Önce test senaryosu, sonra mümkün olan yerel test; fixture ile gerçek ortamı ayır. Kanıt için komut, ortam, kaynak SHA, sonuç, kapsam ve çalıştırılmayan kapılar.
4. Aynı commit'te etkilenen özellik ID ve durum, test matrisi, sorunlar, güncel durum, devir ve kronolojik log'u güncelle. Doküman değişikliği de loglanır. Gizli veri yok.
5. Dal başını yeniden doğrula; fast-forward/expected SHA kullan. Mevcut PR/ref geçmişini koru. Aktif Actions ekleme, CI rerun, ücretli servis, gerçek model çağrısı, main merge veya yayın yapma. Güvenli olmayan işlemi durdur.
6. Her oturum sonunda commit, test, engel, sonraki görev raporla. QA otomasyonu bağımsız salt okunur; doküman ile kod ve kanıt uyumsuzluğunu raporlar, ref değiştirmez. Dokümantasyonu güncellenmeyen geliştirme tamamlanmış sayılmaz.
7. Nihai kabul yalnız güncel exact-head core/full browser, Windows ve gereken Linux, güvenlik, performans, backup drill ve manuel kabul kanıtlarıyla. Fixture testleri, eski CI ve kod varlığı kabul değildir. No public deployment.

## ADR-012 uygulaması
GitHub PR yorumlarında TASK_QUEUE.md biçimiyle görev ID, SHA, kodlama/test/kabul ayrımı, kısa kanıt ve engel kullan. Geliştirme ajanı ilgili dosyalarla belgeleri aynı küçük commit'e alır; bağımsız QA ajanı salt okunur inceler ve bulguları ID ile döner; yönetim ajanı açık kararları izler. Değişiklik odaklı hedefli testleri çalıştır, ardından tüm görevler bitince exact-head tam QA yap. Önceden okunan değişmemiş dosyaları gereksiz çözümleme; bu ilke test kapsamını veya güvenlik incelemesini azaltmaz.
