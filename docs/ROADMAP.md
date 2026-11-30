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
