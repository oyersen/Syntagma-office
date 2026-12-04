# Geliştirme Standardı (Sadeleştirilmiş)

1. **Oturum Başlangıcı:** Yalnızca `AGENTS.md`, `docs/STATUS.md` ve ilgili modül kaynak/belgelerini oku; güncel `HEAD` değerini doğrula.
2. **Günlük Geliştirme Akışı:** Küçük, tek sorumluluğa sahip ve geri alınabilir kod değişiklikleri yap. Günlük commit'lerde yalnızca **kod + ilgili birim testi** yeterlidir; her commit'te 6–7 dokümanı senkronize etme zorunluluğu kaldırılmıştır.
3. **İki Katmanlı Test Stratejisi:**
   - **Geliştirme sırasında:** Yalnızca ilgili hedefli testleri çalıştır (`node --test <ilgili-test>`).
   - **PR / Release / Milestone öncesinde:** Tam yerel QA kapısını çalıştır (`npm run qa:local` veya Windows'ta `npm.cmd run qa:local`).
4. **Faz / PR Kapanışı:** `FEATURE_MATRIX.md`, `TEST_MATRIX.md`, `QA_REPORT.md`, `KNOWN_ISSUES.md` ve `STATUS.md` güncellemelerini yalnızca faz/milestone veya PR kapanışında tek seferde yap.
5. **Güvenlik ve Maliyet (ADR-010):** Gizli veri, ücretli API, hosted CI, gerçek model çağrısı, `force push` veya sahip onayı olmadan merge/yayın yapma.
