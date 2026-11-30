# SYNTAGMA v0.1 — QA
## Doğrulanmış sonuçlar
- Node.js 22.16.0 Linux yerel ortam: yedi test, üç ardışık çalıştırma, her birinde 7/7 başarılı. Kaynak ve test blob SHA'ları GitHub ile karşılaştırıldı.
- [GitHub Actions 46515370005](https://github.com/oyersen/Syntagma-office/actions/runs/46515370005): Windows 22/24, Ubuntu 22/24, Chromium browser olmak üzere 5/5 job başarılı. Test edilen head: 4c03a22d476d29ccbc9f007521c3647d46e22f49. [PR #1](https://github.com/oyersen/Syntagma-office/pull/1) main'e merge edildi.
- [Görsel QA](https://github.com/oyersen/Syntagma-office/actions/runs/46515239328): masaüstü 1440px ve mobil 390px gerçek Chromium ekran görüntüleri incelendi; mobil yatay taşma yok.
- Demo workflow, kayıt kalıcılığı, input/origin doğrulama, yeniden başlatma, provider mock sözleşmesi, gerçek loopback HTTP üzerinden üç ayrı ajan rotası, handoff context, token izolasyonu, HTTP 429 sonrası otomatik tekrar olmaması, XSS metin render, sayfa yenileme.
## Düzeltmeler
- Parçalı HTTP body UTF-8 decoding.
- Playwright sürümü Ubuntu 26.04 ile uyumsuz olduğundan browser job Ubuntu 24.04'e sabitlendi.
- Playwright disabled option matcher DOM ile uyumsuzdu; native option.disabled ile düzeltildi.
## Henüz doğrulanmadı
- Kişisel ChatGPT Plus, Claude Pro veya Gemini hesabı ile gerçek inference.
- Gerçek OpenClaw kurulum ve sandbox politikası.
- Claw3D tam 3D entegrasyonu; 2.5D mevcut.
- Güvenlik penetrasyon testi, multi-tenant, ticari kullanım lisans/şartları incelemesi.
- Testlerde sahte sağlayıcı ve loopback kullanıldı; ücretli model çağrısı yapılmadı.
