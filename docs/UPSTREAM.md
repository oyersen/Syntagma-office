# Upstream kaynak kod ve lisans incelemesi
İncelenen kaynaklar: GitHub main dalındaki dosyalar. Tam dosya ağacı, bağımlılık/asset SBOM, güvenlik taraması, build ve upstream E2E yapılmadı. Sürüm etiketleri incelenen package.json içeriğine dayanır.
## Claw3D (package 0.1.4)
- [LICENSE](https://github.com/iamlukethedev/Claw3D/blob/main/LICENSE): MIT, Copyright (c) 2026 Luke The Dev. Kopya veya önemli bölümlerde lisans ve telif bildirimi korunmalıdır; garanti yoktur.
- [README](https://github.com/iamlukethedev/Claw3D/blob/main/README.md), [package.json](https://github.com/iamlukethedev/Claw3D/blob/main/package.json), [ARCHITECTURE](https://github.com/iamlukethedev/Claw3D/blob/main/ARCHITECTURE.md), [runtime profiles](https://github.com/iamlukethedev/Claw3D/blob/main/docs/runtime-profiles.md).
- Next.js, React, Three.js, React Three Fiber, WebSocket. src/app rotalar; features/agents, office, retro-office; server proxy; src/lib adapter. Studio sadece UI tercihleri; OpenClaw runtime gerçeği tutar. HTTP custom profil /health, /state, /registry ve /v1/chat/completions bekler. Bu repo henüz bu sözleşmeyi uygulamıyor. Claw3D kodu/assetleri kopyalanmadı; özgün arayüz.
- Risk: gateway tokenı tarayıcı bellek sınırına girebilir; üçüncü taraf asset ve bağımlılık lisansları ayrıca doğrulanmalıdır. MIT marka kullanım hakkı anlamına gelmez.
## OpenClaw (package 2026.11.12)
- [LICENSE](https://github.com/openclaw/openclaw/blob/main/LICENSE): MIT, Copyright (c) 2026 OpenClaw Foundation. Aynı bildirim yükümlülüğü.
- [README](https://github.com/openclaw/openclaw/blob/main/README.md), [package.json](https://github.com/openclaw/openclaw/blob/main/package.json). Gateway tek kontrol düzlemi, oturumlar, kanallar, araçlar, auth, olaylar; CLI/UI istemcileri; pnpm workspace; SQLite/PostgreSQL desteği. Upstream kendi Node sürüm gereksinimini belirtir (24.16+ veya 26.1+).
- [HTTP API](https://docs.openclaw.ai/gateway/openai-http-api): POST /v1/chat/completions, varsayılan kapalı, model openclaw/<agentId>, gateway bearer token. [Güvenlik](https://docs.openclaw.ai/gateway/security): gateway operatör sınırı, tool policy ve sandbox zorunlu değerlendirme. SYNTAGMA HTTP adaptörü bu sözleşmeye göre yazıldı, gerçek gateway test edilmedi.
- [OAuth](https://docs.openclaw.ai/oauth): OpenAI ChatGPT/Codex OAuth ve kişisel Claude CLI reuse. [Anthropic şartları](https://code.claude.com/docs/en/legal-and-compliance): üçüncü taraf ürünlerde Claude abonelik kimliği aracılığı yasak; resmi CLI kişisel kullanım ile ticari API ayrı. [Google auth](https://docs.openclaw.ai/help/faq-first-run/providers-and-hosting): yeni Gemini CLI/Antigravity OAuth kurulumu yok; API key veya Vertex AI.
- Bağımlılık olarak kurulmadı; ayrı runtime, HTTP sınırı. Lisans analizinin tam hukuki inceleme olmadığı not edilmelidir.

## Kaynak düzeyinde ek inceleme
Aşağıdaki dosyaların başlangıç bölümleri incelendi; blob SHA inceleme anındaki içeriği tanımlar.
| Kaynak | Blob SHA | Bulgular |
|---|---|---|
| [Claw3D server/index.js](https://github.com/iamlukethedev/Claw3D/blob/main/server/index.js) | 0dd27694b2c813b1c2093ddb7265303975262f17 | Next.js özel HTTP/HTTPS sunucusu, access gate, network policy, WS proxy. |
| [Claw3D GatewayClient.ts](https://github.com/iamlukethedev/Claw3D/blob/main/src/lib/gateway/GatewayClient.ts) | 1b643b6fb5382e6ae425f71c390c309a64b50673 | Request/response/event frame sözleşmesi ve agent session key; custom runtime probe. |
| [Claw3D RetroOffice3D.tsx](https://github.com/iamlukethedev/Claw3D/blob/main/src/features/retro-office/RetroOffice3D.tsx) | a0714eb5bc95db59149061d597bb7137fe7d3d7b | React Three Fiber Canvas, OrbitControls, ofis navigasyon ve immersive ekran bileşenleri. |
| [OpenClaw server.ts](https://github.com/openclaw/openclaw/blob/main/src/gateway/server.ts) | 854748bb55e8076e1388578f8693ceaa6e0602d9 | Lazy gateway başlangıcı, veritabanı motoru, gateway lock ve shutdown cleanup. |
| [OpenClaw openai-http.ts](https://github.com/openclaw/openclaw/blob/main/src/gateway/openai-http.ts) | 8894df0ebd8d453e391c48d82792c770d71ca22d | Zod istek şeması, auth/session/model yönlendirmesi, SSE, araç ve upload politikaları. |
| [OpenClaw resolve-route.ts](https://github.com/openclaw/openclaw/blob/main/src/routing/resolve-route.ts) | 5b89aafb17e2b8348b4e118084744219c41aeeaa | Kanal/hesap/peer binding indeksleme, agent seçim ve session key mekanizması. |

Karar: upstream kodunu veya assetleri kopyalamak yerine bağımsız HTTP adaptörü kullan. Claw3D'nin tam runtime sözleşmesi ve WS event uyumu, lisans/bağımlılık envanteri ve gerçek 3D build testi sonraki faza kalır.
