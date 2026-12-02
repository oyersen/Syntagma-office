# Test ve kabul matrisi
Başlangıç 2026-12-02; kaynak HEAD 96455eb. Bu kayıt yeni test çalıştırmadı. Sayılar farklı tarih/kapsamlara ait, toplanmaz ve güncel tüm test sonucu değildir.
| ID | Kapsam | Belgelenen kanıt | Kalan |
|---|---|---|---|
| T-001 | Native/provider/workforce (F-005,F-012,F-013) | 27 hedefli Node 22.16 Linux test; fixture (INTEGRATED_ACCEPTANCE.md) | gerçek CLI/hesap ayrı |
| T-002 | Backup ve yerel QA (F-015,F-019) | 39 ve 43 hedefli Linux test raporları (ZERO_COST_DEVELOPMENT.md) | tam core/browser ve gerçek backup drill |
| T-003 | Beta kabul harness (F-019) | 48 hedefli Linux test; gerçek loopback fixture, tam uygulama değil (USER_ACCEPTANCE.md) | gerçek beta process smoke |
| T-004 | Security Phase 1+2 (F-018) | Phase 1: 7 SQLite/header fixture. Phase 2: 3 gerçek loopback HTTP/SQLite testi; ad değişiminde eski oturumun 200 dönmesi önce yeniden üretildi, düzeltme sonrası 3/3 ve mevcut auth/v2 ile 14/14 geçti. Node 24.22.3 Linux, `audit/security-phase-2`, parent 95a9173; SECURITY_AUDIT.md | browser/Windows, I-002 ve tam güvenlik kabulü |
| T-005 | Önceki CI | BETA_RELEASE.md: eski head Node matrix geçti; memory browser başarısız, diğerleri atlandı | güncel head kabulü değildir; CI tekrar yok |
| T-006 | Tarayıcı ve WebGL | Phase 3 kaynak HEAD `dcb2277`: Linux Chromium üzerinde 8/8 Playwright yapılandırması geçti; aşağıdaki tam QA raporu | Windows ve hedef GPU/performance kabulü |
| T-007 | Windows ve portable | test/portable.test.mjs ve kılavuz mevcut | gerçek Windows kurulum/paket/kabul |
| T-008 | Render ve navigasyon | RENDER_PERFORMANCE.md, WORKSPACE_NAV_UX.md; hedefli testler | gerçek GPU/CPU/UX ölçümü |
| T-009 | Diğer modüller | test/ altında modüler testler; FEATURE_MATRIX.md | exact-head tam regresyon |
| T-010 | Security Phase 3 (F-015,F-016,F-018) | Node 24.22.3 Linux: `npm ci` kilitli kurulum; hedefli backup/portable/beta/QA/release 36/36; çalışma ağacı `npm test` 235/235; kaynak HEAD `dcb2277` üzerinde tam yerel QA geçti: syntax, 235/235 Node, setup, beta smoke, 8/8 Chromium Playwright. SECURITY_AUDIT.md. | gerçek Windows/ACL/portable, backup drill, uygulama lisansı/provenance kararı |

Phase 3 ilk exact-head tam QA (`aea5a273bf85c33ecedf096e1b7443468276a27a`, Linux/Chromium) core kapılarını ve 8 tarayıcı yapılandırmasının 6'sını geçti; `qa-reports/run-NQE6eH/report.json`. V2 görünmeyen etiket üründeki değişken gölgelemesi, memory hatası gizli preview ile çakışan test seçicisiydi. Düzeltme sonrası tam QA sonucu aşağıda; ilk başarısız sonuç silinmez.

Düzeltme kaynak HEAD'i `dcb22779c6213545402a65ce108a7bd2e25387a2`, Node v24.22.3, Linux, `three@0.183.2`, `@playwright/test@1.58.0`: `PLAYWRIGHT_BROWSERS_PATH=/workspace/scratch/syntagma-playwright npm run qa:local` **geçti**. Syntax 141 dosya/0 hata, Node **235/235**, izole setup, gerçek beta smoke ve sekiz Chromium Playwright yapılandırması **8/8** başarılı; kanıt `qa-reports/run-JzGImZ/report.json`. Yerel testler demo ve izole veritabanı kullandı. Windows/ACL/portable hedef makine, gerçek backup drill, Node binary provenance, kök uygulama lisansı ve harici sağlayıcı kabulü çalıştırılmadı; tam sürüm kabulü verilmedi. Bu kanıtı kaydeden sonraki yalnız belgeleme commit'i ürün kaynaklarını değiştirmez.
## Çalıştırma
Temiz checkout, Node 22.16+ veya 24 LTS, yerel bağımlılıklar; ZERO_COST_DEVELOPMENT.md ve USER_ACCEPTANCE.md takip edilir. Windows: npm.cmd run qa:local -- --core; tam npm.cmd run qa:local. Test çalıştırıcı ağ/OS sandbox değildir. Aktif gerçek uygulama/veri kullanılmaz. Yeni sonuçlarda komut, ortam, tam SHA, pass/fail/skip, kanıt yolu ve çalıştırılmayan kapılar belirtilir.

## Phase 2 yerel çalışma kanıtı (2026-12-02)

- Başlangıç: temiz parent `95a91738fb1a9f6b922862ff560f0ad77d8c26b1`, Node 24.22.3 Linux; ücretsiz sabit `three@0.183.2` bağımlılığı kuruldu. `npm test`: **229/229 geçti**.
- Kod ve test değişiklikleri çalışma ağacındayken `node --test test/security-phase2.test.mjs test/auth-boundary.test.mjs test/v2.test.mjs`: **14/14 geçti**. İlk Phase 2 denemesinde ad değiştirme testi beklenen şekilde 200/401 farkıyla başarısızdı; oturum iptali düzeltildi. Tam regresyonun ilk denemesinde yeni test, çalışan demo işi sırasında yapı değişikliğine verilen beklenen 409 yüzünden 231/232 oldu; işin tamamlanmasını bekleme adımı eklendi. Son `npm test`: **232/232 geçti**. Komut sonucu `/tmp/syntagma-phase2-npm-test.log` yerel geçici kaydında.
- Kod ve testlerin commit'i `a5f1a3171c68c72d540462eca342c6c3dbcb7f83` üzerinde temiz çalışma ağacında `npm run qa:local -- --core` **geçti**: syntax 140 dosya/0 hata, Node 232/232, izole setup ve gerçek beta startup smoke (kimlik, demo varsayılanı, yerel asset, görev, artifact bütünlüğü, dashboard/usage, logout). Node 24.22.3 Linux, `three@0.183.2`; yerel kanıt `qa-reports/run-BYMqDN/report.json` dosyasında exact head ve dört başarılı kapı. Sonraki yalnız belgeleme commit'i ürün kaynaklarını değiştirmez. Tam tarayıcı, Windows, gerçek sağlayıcı, performans ve backup drill çalıştırılmadı; tam kabul bekliyor. Testler yalnız demo ve yerel fixture kullandı; harici model, CI ve ücretli servis yok.
