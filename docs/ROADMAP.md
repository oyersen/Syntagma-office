# Roadmap
## 0.1 — Foundation
- [x] Claw3D ve OpenClaw LICENSE/README/package ve mimari incelemesi
- [x] Temel dokümanlar ve modüler iskelet
- [x] Üç aşamalı iş akışı, 2.5D ofis, kalıcı geçmiş
- [x] OpenClaw, Gemini API, Anthropic API adaptörleri
- [x] Otomatik regresyon testleri yazıldı
- [ ] Gerçek hesaplarla üç sağlayıcı kabul testi
## 0.2 — Runtime
- [ ] OpenClaw sabit sürüm ve ayrı kısıtlı ajanlar; canlı smoke test
- [ ] Claw3D custom runtime sözleşmesi: /health, /state, /registry, /v1/chat/completions; gerçek uyum testi
- [ ] SSE / WebSocket olayları, ajan zaman çizelgesi
- [ ] SQLite, görev iptali, arşiv dışa aktarımı, bütçe sınırı
## 0.3 — Workforce
- [ ] Dinamik ajan tanımları, görev DAG, insan onayı, sınırlı araç çalıştırma
- [ ] MCP ve MCP dışı API/CLI/worker entegrasyonu; izolasyon ve denetim kaydı
- [ ] React/Ant Design ve 3D ofis düzenleyici
## 1.0 — Commercial
- [ ] Tenant izolasyonu, kimlik ve RBAC, ödeme, lisans/SBOM/asset denetimi, gizlilik, penetrasyon testi, CI/CD.

## 2026-12-02 — Güncel yürütme sırası (yerel beta)
Eski 0.1–1.0 planı tarihsel olarak korunur. Tamamlanma için FEATURE_MATRIX.md ve TEST_MATRIX.md esas. Başlangıç planı: Foundation → Immersive Workforce → Avatar Engine → Autonomous Workforce → Company Builder → Integration Hub → Agent Memory → Visual Excellence I–III → Live Integration I–II → Native Runtime → Native Runtime Acceptance → User Acceptance & Release. Modüler kod mevcut; tüm aşamalar kabul edilmiş değildir.
- [x] Governance & Development Continuity (dokümantasyon katmanı; ürün kabulü değil)
- [x] Security Audit Phase 1 (hedefli fixture kanıtı)
- [x] Security Audit Phase 2 (F-018/I-001; yerel HTTP/RBAC ve oturum iptali hedefli kanıt; tam kabul değil)
- [x] Security Phase 3 hedefli sertleştirme (I-002; demo/outbound, backup, portable, dependency/license; tam kabul değil)
- [ ] Tam integration/regression (F-019)
- [ ] Windows, browser, performans ve recovery (I-003–005,I-012)
- [x] RC2 final hardening kodu ve Linux exact-head QA (QA-022-01, I-013, I-012 sentetik, I-004 Linux bölümü, I-014 inceleme, ADR-012); bağımsız QA ayrı.
- [ ] Sahip uygulama lisans kararı; gerçek Windows portable/ACL ve kullanıcı makinesi recovery kabulü.
- [x] Ürün sahibi Agent Intelligence & Quality Assurance / AQE-01–07 fazını onayladı; ayrı `feature/agent-quality-engine` dalı RC2 HEAD `30c6219` temelinde.
- [x] AQE hedefli ve kaynak `9c56e85` tam yerel QA (247 Node, 8 Chromium); bağımsız QA ayrı.
- [ ] AQE teknik kabul: bağımsız inceleme, Antigravity Local gerçek Ollama UAT ve ürün sahibi kararı; RC2 yayın kapıları ayrı.
- [ ] Beta release: tüm kapılar ve ayrı sürüm kararı; merge/yayın yok
- [ ] Nihai vizyon boşlukları: F-020/F-021, gerçek entegrasyonlar, ticari kapsam (F-022); ADR-010 geçerli, ücretli hizmet/CI hedefi aktif değil.
