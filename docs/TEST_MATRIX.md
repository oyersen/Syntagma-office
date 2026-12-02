# Test ve kabul matrisi
Başlangıç 2026-12-02; kaynak HEAD 96455eb. Bu kayıt yeni test çalıştırmadı. Sayılar farklı tarih/kapsamlara ait, toplanmaz ve güncel tüm test sonucu değildir.
| ID | Kapsam | Belgelenen kanıt | Kalan |
|---|---|---|---|
| T-001 | Native/provider/workforce (F-005,F-012,F-013) | 27 hedefli Node 22.16 Linux test; fixture (INTEGRATED_ACCEPTANCE.md) | gerçek CLI/hesap ayrı |
| T-002 | Backup ve yerel QA (F-015,F-019) | 39 ve 43 hedefli Linux test raporları (ZERO_COST_DEVELOPMENT.md) | tam core/browser ve gerçek backup drill |
| T-003 | Beta kabul harness (F-019) | 48 hedefli Linux test; gerçek loopback fixture, tam uygulama değil (USER_ACCEPTANCE.md) | gerçek beta process smoke |
| T-004 | Security Phase 1 (F-018) | 7 hedefli Linux SQLite/header fixture testi; SECURITY_AUDIT.md | tam HTTP/RBAC, revocation, workspace sınırı |
| T-005 | Önceki CI | BETA_RELEASE.md: eski head Node matrix geçti; memory browser başarısız, diğerleri atlandı | güncel head kabulü değildir; CI tekrar yok |
| T-006 | Tarayıcı ve WebGL | 8 Playwright config mevcut | tam gerçek tarayıcı çalıştırılmadı |
| T-007 | Windows ve portable | test/portable.test.mjs ve kılavuz mevcut | gerçek Windows kurulum/paket/kabul |
| T-008 | Render ve navigasyon | RENDER_PERFORMANCE.md, WORKSPACE_NAV_UX.md; hedefli testler | gerçek GPU/CPU/UX ölçümü |
| T-009 | Diğer modüller | test/ altında modüler testler; FEATURE_MATRIX.md | exact-head tam regresyon |
## Çalıştırma
Temiz checkout, Node 22.16+ veya 24 LTS, yerel bağımlılıklar; ZERO_COST_DEVELOPMENT.md ve USER_ACCEPTANCE.md takip edilir. Windows: npm.cmd run qa:local -- --core; tam npm.cmd run qa:local. Test çalıştırıcı ağ/OS sandbox değildir. Aktif gerçek uygulama/veri kullanılmaz. Yeni sonuçlarda komut, ortam, tam SHA, pass/fail/skip, kanıt yolu ve çalıştırılmayan kapılar belirtilir.
