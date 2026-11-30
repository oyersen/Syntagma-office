# Kurulum — Windows / Linux / macOS
## Ücretsiz demo
Node.js 22+ ve Git:
```powershell
git clone https://github.com/oyersen/Syntagma-office.git
cd Syntagma-office
npm test
npm start
```
http://127.0.0.1:4173 aç. Üç sağlayıcı Demo seçiliyken görev gir. Çıktılar simülasyon olarak etiketlenir; gerçek üretim değildir. npm install gerekmez.
## Gerçek modeller (kişisel lokal kullanım)
1. OpenClaw kurulumunu [resmi kılavuzdan](https://docs.openclaw.ai/install) yap; güncel Node gereksinimini karşıla. Ayrı yerel Gateway ve her sağlayıcı için ayrı kısıtlı ajan kullan.
2. ChatGPT Plus: `openclaw models auth login --provider openai`. OpenClaw model listesinden hesapta görülen Codex modelini seç ve ayrı ajanına ata.
3. Claude Pro: resmi, değiştirilmemiş Claude Code'da `claude auth login`, sonra `openclaw models auth login --provider anthropic --method cli`. Yalnızca kişisel kullanım ve mevcut Anthropic şartları dahilinde. Ticari ürün/üçüncü taraf kullanıcı için Claude API anahtarı kullan. SYNTAGMA token toplamaz.
4. Gemini: Google AI Studio API anahtarı veya OpenClaw Google/Vertex AI profili. Ücretsiz kota ve ücretli tier ayrı olabilir. Yeni Gemini CLI OAuth'u OpenClaw üzerinden kurmaya çalışma.
5. Gateway yapılandırmasında `gateway.http.endpoints.chatCompletions.enabled: true` etkinleştir. Gateway localhost'a bağlı kalsın. [Tool policy](https://docs.openclaw.ai/gateway/security/tool-permissions) üzerinden ayrı ajanların filesystem/shell/browser/network/MCP/cron/gateway/agent-to-agent araçlarını kapat, sandbox mode all ve workspace access none kullan; modelle sadece metin üretimi. Gateway token tam operatör yetkisidir. Kısıtları gerçek gateway'de doğrulamadan etkinleştirme.
6. PowerShell `Copy-Item .env.example .env` (Linux/macOS `cp .env.example .env`). Yerel .env dosyasına ENABLE_LIVE=1, OPENCLAW_TOKEN, OPENCLAW_CODEX_AGENT, OPENCLAW_CLAUDE_AGENT, OPENCLAW_GEMINI_AGENT (oluşturduğun gerçek ID'ler), gerekiyorsa OPENCLAW_PORT yaz. Alternatif olarak GEMINI_API_KEY + GEMINI_MODEL ve ANTHROPIC_API_KEY + ANTHROPIC_MODEL kullan. Model ID'lerini hesabın sağlayıcı listesinden al; bu değerler uydurulmadı. Sırları paylaşma veya repoya ekleme.
7. npm start ile yeniden başlat. Etkin sağlayıcıların her biri için üç aşamalı kısa test yap; gerçek kullanım onayını işaretle. Üç adım = en az üç model isteği; gateway araç/ajan ayarları ek çağrı yaratabilir. Abonelik/ücretsiz kota garanti değildir; ücretli fallback otomatik yoktur. OpenClaw auth profilinde ücretli anahtara otomatik geçişi kapat.
## Veri ve güvenlik
data/tasks.json yerel açık metin; görev ve çıktı hassas olabilir. Yedekle, tek süreç çalıştır; silmek için sunucuyu durdur, yedeğini al, dosyayı sil. Varsayılan port 4173; ağ erişimine açma. Gerçek sağlayıcı doğrulanmış değil; configured sadece env kontrolüdür, canlı auth testi değildir. CLI ve upstream bağımlılık kurulumu bu repo tarafından otomatik yapılmaz.

## Bağlantı tanılama
- `npm run doctor` yerel konfigürasyonu kontrol eder; model isteği yapmaz.
- `npm run doctor:gateway` loopback Gateway /v1/models listesine bakar. Gateway erişimini ve tanımlı ajan ID'lerini kontrol eder; abonelik/kota veya inference çalışmasını kanıtlamaz.
- OpenClaw ajan oluşturma: `openclaw agents add <id>` (interaktif) veya resmi [CLI automation](https://docs.openclaw.ai/start/wizard-cli-automation) kılavuzuna göre --workspace / --model. Örnek ID'ler: syntagma-codex, syntagma-claude, syntagma-gemini. Model referansını kendi katalogundan al.
- Kısıtlı ajan ayarları için [sandbox ve tool policy](https://docs.openclaw.ai/tools/multi-agent-sandbox-tools). Boş allowlist bazı OpenClaw sürümlerinde inference'ı engeller; dar kapsamlı güvenli araç politikası ve ayrı workspace tercih et. Gateway policy kontrolü geçmeden canlı kullanım yapma.
## Opsiyonel gerçek 3D: Claw3D
Claw3D bağımsız bir uygulama olarak [resmi repo](https://github.com/iamlukethedev/Claw3D) kurulumuyla açılabilir. SYNTAGMA'nın kullandığı **aynı yerel OpenClaw Gateway** bağlantısı Claw3D'ye tanımlanabilir. Bu yol gerçek OpenClaw ajanlarını kendi 3D sahnesinde izlemeyi hedefler; SYNTAGMA demo ve doğrudan API adımları orada görünmez. Bu ortak Gateway topolojisi henüz canlı ortamda test edilmedi. SYNTAGMA kendi 2.5D panelini kullanmaya devam eder. Claw3D'nin özel HTTP runtime protokolü ayrı fazdır.
