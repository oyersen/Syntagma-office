# Gereksinimler
| ID | İhtiyaç | v0.1 |
|---|---|---|
| F01 | 3 rollü çalışma akışı | Uygulandı |
| F02 | Her role model seçimi | Uygulandı |
| F03 | Claude Pro, ChatGPT Plus, Gemini bağlantı seçenekleri | Adaptör hazır; gerçek hesap doğrulaması bekliyor |
| F04 | Görsel ofis, görev durumu, geçmiş | 2.5D olarak uygulandı |
| F05 | Görev çıktısı ve hata izleme | Uygulandı |
| F06 | Demo modunda ücret olmaması | Uygulandı |
| F07 | Açık kaynak lisans incelemesi | Temel depo dosyaları incelendi |
| F08 | Claw3D gerçek 3D sahne ve gateway uyumu | Sonraki faz |
| F09 | MCP + araç ve dosya iş akışı, kullanıcı onayı | Sonraki faz |
| F10 | Çoklu kullanıcı, ödeme ve tenant güvenliği | Sonraki faz |
## Kabul kriterleri
Node 22+; bağımlılıksız açılış. Demo görev üç aşamayı tamamlamalı ve geçmişe kaydedilmeli. Boş/uzun görev, yabancı origin, yapılandırılmamış sağlayıcı ve onaysız gerçek kullanım reddedilmeli. Hata sonrasında akış durmalı. Yeniden başlatmada tamamlanan kayıtlar korunmalı, yarım görevler yeniden ücretlenmemeli. Gerçek hesap kabulü ayrıca her sağlayıcıya kontrollü bir küçük görevle yapılır.

## 2026-12-02 — Sürüm notu
Bu belge tarihsel v0.1 temelini korur. Güncel yerel beta kapsamı için V2_IMPLEMENTATION.md, INTEGRATED_ACCEPTANCE.md, VISION.md, FEATURE_MATRIX.md, PROJECT_STATE.md ve DECISIONS.md (ADR-010/011) kullanılır. Mevcut kod varlığı nihai kabul değildir; önceki maliyet/CI veya gerçek hesap beklentileri ADR-010'a tabidir.
