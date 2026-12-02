# SYNTAGMA — Intelligence in Formation

**v1.0.0-beta.1 — bütünleşik sürüm adayı (RC2), doğrulama bekliyor.** Yerel 3D yapay zekâ ajan ofisi, şirket ve proje yönetimi. Henüz yayımlanmış veya CI onaylı bir sürüm değildir.

## Yerel, dış servisleri kapalı demo

Node.js 22.16+ (22.x) veya 24 LTS, Git ve npm gerekir. Sürüm adayı dalında:

```powershell
git clone --branch release/v1-beta-local-only https://github.com/oyersen/Syntagma-office.git
cd Syntagma-office
npm.cmd run beta:launch
```

http://127.0.0.1:4180 — kullanıcı adı `admin`. İlk parola yerel `.env` dosyasında. Mevcut .env değişmez; ilk kurulumda parola yoksa benzersiz bir parola ekleyin. macOS/Linux'ta npm.cmd yerine npm kullanın. Demo gerçek model üretimi değildir. Beta ayrı `data/beta.sqlite` kullanır; canlı sağlayıcı, MCP, GitHub kaynak fetch ve Docker çağrısı kapalıdır. İlk bağımlılık kurulumu npm ağı gerektirir.

[Bütünleşik kabul durumu](docs/INTEGRATED_ACCEPTANCE.md) · [Beta kurulum ve kabul ölçütleri](docs/BETA_RELEASE.md) · [Mimari](docs/ARCHITECTURE.md) · [Gereksinimler](docs/REQUIREMENTS.md) · [Kararlar](docs/DECISIONS.md) · [Yol haritası](docs/ROADMAP.md)

Eski 2.5D MVP `npm start` (4173); deneysel canlı 3D mod `npm run start:v2` (4180). Canlı kurulum henüz doğrulanmadı. Yerel çalışma alanını internete açmayın; sırları veya verileri commit etmeyin.

## Yedekleme ve kurtarma

Node.js 22.16+ ile yerel SQLite yedeği oluşturma, doğrulama ve yeni dizine kurtarma: [Yedekleme ve kurtarma kılavuzu](docs/BACKUP_RECOVERY.md). Uygulamayı durdurun, yedekleri özel yerel dizinde tutun. Mevcut veritabanı otomatik değiştirilmez.

## Sıfır ek ücret politikası

GitHub yalnızca kaynak kod deposudur. Bu dalda aktif GitHub Actions workflow yoktur. Otomatik bulut testi, ücretli API/model, ücretli servis veya abonelik kullanılmaz. Gerçek sağlayıcılar varsayılan kapalı; demo başlangıcı için `npm run start:beta` kullanın. Claude üyeliği gerekmez. Yerel kabul raporu için [ücretsiz geliştirme ve test politikası](docs/ZERO_COST_DEVELOPMENT.md). Eski dallardaki Actions ve önceden kuyruklanmış işler için depo sahibinin ayrıca ayarları kontrol etmesi gerekir.

## Kullanıcı kabulü

Yerel otomatik başlangıç kabulü artık demo görev, TXT teslim bütünlüğü, dashboard ve oturum kontrollerini de kapsar. Kullanıcı verilerine dokunmayan test kopyası ve ilk manuel kabul sırası: [Kullanıcı kabul kılavuzu](docs/USER_ACCEPTANCE.md). Tam kabul henüz bekliyor.

## Tek komutlu beta hazırlığı

Temiz Git kopyasında `npm.cmd run beta:prepare` bağımlılık kontrolü/eksik Three.js kurulumu, çekirdek yerel kabul ve ilk `.env` hazırlığını yapar; uygulamayı başlatmaz. `npm.cmd run beta:launch` aynı kontrollerden sonra demo uygulamayı başlatır. Mevcut `.env` korunur; veri varken eksik `.env` otomatik yeniden oluşturulmaz. Varsayılan yerel adres http://127.0.0.1:4180. Başarısız testte başlatma durur. İlk npm kurulumu ücretsiz paket deposuna normal internet erişimi gerektirir. Çekirdek test tarayıcı ve tam kullanıcı kabulünün yerine geçmez. Ayrıntılar: [Yerel beta başlatıcı](docs/LOCAL_BETA_LAUNCH.md).

## Taşınabilir Windows paketi (yerel aday)

Önceki temiz Git kopyasından, Windows x64/ARM64 üzerinde çekirdek kabulü geçtikten sonra yerel Node çalıştırıcısı ve Three.js dosyalarını içeren bir klasör üretmek için [Portable Windows kılavuzuna](docs/PORTABLE_WINDOWS.md) bakın. Hedeflenen kullanım `start-syntagma.cmd` ile çevrimdışı demo başlangıcıdır. Gerçek Windows paketi henüz üretilmedi/test edilmedi; imzalı veya dağıtıma onaylı sürüm değildir.

## Geliştirme sürekliliği
[Ajan talimatları](AGENTS.md) · [Devir](docs/HANDOVER.md) · [Vizyon](docs/VISION.md) · [Güncel durum](docs/PROJECT_STATE.md) · [Özellik matrisi](docs/FEATURE_MATRIX.md) · [Test matrisi](docs/TEST_MATRIX.md) · [Geliştirme kuralları](docs/DEVELOPMENT_RULES.md) · [Açık sorunlar](docs/KNOWN_ISSUES.md) · [Günlük](docs/DEVELOPMENT_LOG.md). Tarihsel MVP belgeleri güncel kabulü göstermez.
