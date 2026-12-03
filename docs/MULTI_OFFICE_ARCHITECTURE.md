# F-020 — Multi-Office Architecture / Phase 1

**Durum:** D-MO-01–06 ürün sahibi onaylı (ADR-015). MO-01/02 şema/kapsam kilidi, MO-03 prototip registry, MO-04 instance altyapısı, MO-05 şirket/oda/mobilya/3D ofis seçimi ve MO-06 proje/hafıza/entegrasyon/araç kapsamı geliştirildi; MO-07–08 ve ürün kabulü açık.

**Kaynak:** `feature/multi-office-architecture`, taban PR #23 `ccf13661db9b5199b914e4c8bf7bdc9a6a32b27f`, 2026-12-02.
**Sınır:** Yerel, tek SQLite dosyalı ve ortak kullanıcı/workspace beta. Ofis kapsamı veri ve çalışma bağlamıdır; ticari tenant, ayrı güvenlik alanı veya kullanıcıya özel ofis üyeliği değildir. F-021 paralel/hibrit akış bu faza dahil değildir. [VISION.md](VISION.md), [ARCHITECTURE.md](ARCHITECTURE.md), [REQUIREMENTS.md](REQUIREMENTS.md), [FEATURE_MATRIX.md](FEATURE_MATRIX.md) ve [DEVELOPER_PLAYBOOK.md](DEVELOPER_PLAYBOOK.md) geçerlidir.

**MO-01 uygulama aşaması:** `src/v2/office-migration.mjs` `PRAGMA user_version=1` ile sabit `default` ofisi, `active/archived` şema sözleşmesini ve yedi ana tablo için `office_*` üyelik kayıtlarını transaction içinde oluşturur. Mevcut kayıtlar aynı ID ve içerikle eşlenir; yeni legacy yazımlar trigger ile varsayılan ofise bağlanır. Yeni boş DB veya bellek DB `openDb()` içinde başlatılır; **mevcut legacy dosya açılışta otomatik değiştirilmez**. Operatör `tools/migrate-office.mjs <eski-sqlite> <yeni-yedek-dizini> <yeni-hedef-dizini>` ile online backup/verify, ayrı restore ve migration yapar; kaynağın cutover'ı ayrıca manuel olur. Tekrar açılış üyelik, integrity ve FK doğrular. Varsayılan ofis arşivlenemez/silinemez, ikinci ofis insert'i engellenir. Bu **geçiş şemasıdır**: hedef `office_id` sütunları, bileşik FK'ler, ofis seçimi ve prototip/instance modeli henüz yoktur; MO-02/03/04 kapsamıdır.

**MO-02 uygulama aşaması (2026-12-03):** `src/v2/office-scope-migration.mjs` v1 geçiş üyeliklerini 20 veri tablosundaki gerçek `office_id NOT NULL` sütunlarına taşır; ilişkiler için `(id,office_id)` benzersiz anahtar ve bileşik FK kurar. Eski sütunların satır hash'leri, SQLite integrity/FK ve sürüm transaction içinde karşılaştırılır; yarım/bozuk şema reddedilir. Mevcut v1 dosyası açılışta değiştirilmez: `tools/migrate-office-scope.mjs <v1-sqlite> <yeni-yedek-dizini> <yeni-hedef-dizini>` doğrulanmış backup ve ayrı restore kopyasında v2 migration yapar. v0 için önce MO-01 aracıyla ayrı v1 kopyası gerekir. Kaynak ve her yedek saklanır; cutover manuel. Yeni boş DB iki sürümü sırasıyla kurar.

`src/v2/office-scope.mjs` girişten sonra query/body `officeId` uyuşmazlığını reddeder; eksik değer `default` olur. Ofis kataloğu ve ADMIN create/archive/restore yalnız metadata içindir. Arşivli ofisin metadata'sı okunur, yazısı reddedilir. MO-03–07 kapsamındaki tüm ikinci-ofis veri yolları 409 ile kapalıdır; SQL trigger'ları ikinci ofise kayıt eklemeyi engeller, sunucu ayrıca kapsamlandırılmamış ikinci-ofis verisi algılarsa legacy operasyonları durdurur. Bu faz ikinci ofiste ajan/şirket/proje/görev/UI kullanımını veya tenant izolasyonunu **açmaz**. Global çağrı bütçesi ve tek iş kuyruğu değişmez. Gelecek MO-05–07 uygulamalarında ilgili modüller gerçek ofis filtrelerine geçirildikçe bu geçici kilitler kontrollü kaldırılmalıdır.

**MO-03 uygulama aşaması (2026-12-03):** `src/v2/agent-prototype-migration.mjs` v2→v3 transaction içinde `agent_prototypes`, değişmez `agent_prototype_versions` ve ajan bağlantılarını kurar. Her mevcut ajan kendi `agent:<id>` prototipinin v1 sürümüne bağlanır; ad/rol/sağlayıcı/bölüm aynen kopyalanır, ayrı talimat bulunmadığı için genel talimat boştur. `company_members.brief`, ajan etkin profili, geçmiş, AQE, kullanım ve teslimatlar değişmez. Yeni legacy ajan yazımı v1 prototipi otomatik oluşturur. Var olan v2 kaynak dosya açılışta yükseltilmez; `tools/migrate-agent-prototypes.mjs <v2-sqlite> <yeni-yedek-dizini> <yeni-hedef-dizini>` doğrulanmış backup ve ayrı restore üzerinde çalışır. Yarım migration rollback olur; SQLite FK/integrity ve kayıt hash'leri doğrulanır. ADMIN `GET/POST /api/admin/prototypes`, `GET /api/admin/prototypes/:id`, `POST /api/admin/prototypes/:id/versions` ve `/archive` ile liste/detay/oluştur/yeni sürüm/arşiv yapar; audit kaydı tutulur, model çağrısı yoktur. Sürümler SQL trigger ile değişmez; ajan bağı v1'de sabittir ve yeni sürüm etkin profili değiştirmez. MO-04 instance oluşturma/sürüm uygulama yoktur. İkinci ofis iş verisi ve bu API'nin ikinci ofis erişimi kapalıdır; tenant izolasyonu iddia edilmez.

**MO-04 uygulama aşaması (2026-12-03):** `src/v2/agent-instance-migration.mjs` v3→v4 transaction ile `agents` üzerinde `room_id`, etkin genel `instructions`, `profile_revision` ve değişmez `job_agent_snapshots` tablosunu kurar. Eski görevlerde snapshot üretilmez/tahmin edilmez. Eski ajan/prototip/contract/event/token/artifact/şirket brief kayıtları hash ile korunur. Mevcut v3 dosya otomatik açılış yükseltmesi yapmaz; `tools/migrate-agent-instances.mjs <v3-sqlite> <yeni-yedek-dizini> <yeni-hedef-dizini>` doğrulanmış ayrı yedek ve hedefe uygular. `agent-instances.mjs` ADMIN liste/detay/oluştur/etkin profil düzenle/açık sürüm uygula servisidir. Sürüm uygulaması beklenen profil revizyonu ve önceki prototip sürümünü denetler; etkin/queued görevde sunucu engeller. Aynı şablondan bağımsız instance'lar, oda/masa/şirket ofis ilişkileri izole iki-ofis servis fixture'ında test edilir. Görev submit'i seçili profil ve şirket bağlamını ayrı snapshot satırına kaydeder; genel job API talimat/brief içeriğini döndürmez. Prototype bellek/izin/şirket kopyalamaz. MO-02 sunucu ve veri kilidi ikinci ofisin genel iş akışında sürer; MO-05–07 kapsamları ve tenant izolasyonu uygulanmadı.

**MO-05 uygulama aşaması (2026-12-03):** `src/v2/office-scene-migration.mjs` ve `tools/migrate-office-scene.mjs` v4→v5 doğrulanmış ayrı yedek/hedef migration ile `objects`, `rooms`, `agents`, `companies`, `company_members` üzerindeki `mo02_*_blocked_insert` kilitlerini kaldırır; `companies.name_key` + `UNIQUE(office_id,name_key)` (Türkçe küçük harf anahtarı), `UNIQUE(office_id,desk)` ve `(room_id,office_id)` bileşik oda FK'si kurar, harici tablo trigger'larını yeniden oluşturur ve tarihi veriyi hash ile doğrular. `registry.mjs` (40 obje / 8 oda / 12 ajan sınırları, çakışma, oda kullanım engeli, `office_id` filtreleri), `company.mjs` (ofis bağlamlı plan, fingerprint ve kurulum), `db.mjs` (`snapshot(db, officeId)`, `audit(..., officeId)`), `office-scope.mjs` (`assertScopedDataReady` yalnız kilitli 15 MO-06/07 tablosu) ve `server.mjs` yalnız `state`, `company/templates|preview|install`, `objects`, `rooms`, `agents`, `instances` yollarını ikinci ofiste açar; MO-06/07 (`projects`, `jobs`, `artifacts`, `dashboard`, `memory`, `research`, `mcp`, `execution`, `integrations`) ve global yönetim yolları (`prototypes`, `usage`, `users`, `audit`, `provider-health`) `409` kilitli kalır. `dashboard`, `workforce`, `projects`, `memory`, `github-research`, `mcp`, `execution` varsayılan ofis dışında ajan/şirket sızıntısını reddeder. `public/v2/` aktif `#officeselect`/`#officebadge` ve ofis değişiminde eski WebGL `scene.destroy()`/`dispose()` ile sıfırdan `<canvas>` montajı sağlar.

**MO-06 uygulama aşaması (2026-12-03):** `src/v2/office-module-migration.mjs` ve `tools/migrate-office-modules.mjs` v5→v6 doğrulanmış ayrı yedek/hedef migration ile `projects`, `project_tasks`, `project_docs`, `memories`, `artifacts`, `research_grants`, `mcp_presets`, `mcp_runs`, `execution_presets`, `execution_runs` üzerindeki `mo02_*_blocked_insert` kilitlerini kaldırır; kanonik `project_agents` ve `task_dependencies` tabloları + bileşik `(id,office_id)` FK'leri + `mo06_*` trigger'ları kurar, mevcut JSON verilerini bire bir dönüştürür ve 30 tablonun hash'lerini doğrular; `MO-07` tabloları (`jobs`, `job_contracts`, `project_runs`, `events`, `usage_log`) kilitli kalır. `projects.mjs`, `memory.mjs` (`D-MO-05`), `integrations.mjs` (ofis bazlı `workspace_export_enabled` + `artifacts`), `github-research.mjs`, `mcp.mjs`, `execution.mjs`, `workforce.mjs`, `dashboard.mjs` (proje/artifact sızıntı engeli), `registry.mjs` (`project_agents` silme engeli), `office-scope.mjs` ve `server.mjs` MO-06 yollarını RBAC (`ADMIN`/`VIEWER`) + `404`/`409` izolasyonuyla açarken `MO-07` ve global admin yollarını `409` kilitli tutar. `public/v2/app.js` ve `integration-hub.js` artifact indirme bağlantılarına `?officeId=` ekler.

## 1. Mevcut durum ve kırılma noktaları

Aşağıdaki envanter Phase 1 tasarımının MO-02 öncesi fotoğrafıdır. Güncel uygulanmış sınır yukarıdaki MO-02 uygulama notudur.

`src/v2/db.mjs` tek bir `objects`, `rooms`, `agents`, `companies`, `projects`, `jobs` kümesi açar; `snapshot()` hepsini ofis filtresi olmadan okur. `company.mjs` planlama/kapasite/geometriyi tüm oda, mobilya ve ajanlara göre hesaplar. `registry.mjs` yerleşim çakışmalarını ve masa doluluğunu global kontrol eder; `agents.desk` global `UNIQUE` alanıdır, oda ilişkisi yoktur. `server.mjs` `/api/state`, proje, görev, job, artifact ve dashboard uçlarında ofis seçmez. `workforce.mjs` ajanları ID ile alır; `company_members` üzerinden brief ekler; yalnız bir aktif iş kuyruğu vardır. `auth.mjs` ADMIN/OPERATOR/VIEWER rollerini ortak workspace içinde uygular. Bu davranışlar bugün çoklu ofis sınırı sağlamaz.

| Güncel tablo/modül | Mevcut bağ | Çoklu ofis riski |
|---|---|---|
| `rooms`, `objects`, `agents`; `registry`, `company`, `public/v2/scene.js` | Global geometri, masa ve ajan listesi; oda–nesne FK yok | Diğer ofisin mobilyası geometri/kapasiteyi etkiler; sahneler karışır. |
| `companies`, `company_members` | Ajan ID'si şirket üyeliğinde birincil anahtar; ofis yok | Başka ofisin ajanı şirkete eklenebilir; şirket adı ve kurulum global çakışır. |
| `projects`, `project_tasks`, `project_runs`, `project_docs` | Proje ekibi ve görev bağımlılıkları JSON; kabul `accepted_job` ID'si | Bağımlılık, run, doküman ve teslim başka ofise bağlanabilir. |
| `jobs`, `job_contracts`, `events`, `usage_log`, `artifacts` | Contract/artifact job'a bağlı; events/usage için DB düzeyinde job FK yok | Inspector, dashboard ve export başka ofis içeriğini okuyabilir; olay/usage yanlış işe yazılabilir. |
| `memories` | `workspace/agent/company` kapsamı ve `scope_id`; ofis yok | “workspace” hafızası tüm ofislere sızar; kaynak iş veya ajan başka ofisten seçilebilir. |
| `research_grants`, `mcp_presets/runs`, `execution_presets/runs`, `audit` | Ajan/preset/job ID ve bazı JSON ajan listeleri; ofis yok | İzinler ve araç çıktıları ofis değişiminde taşınabilir. Global admin eylemi ofis eyleminden ayrılmıyor. |

`src/v2/projects.mjs` zaten görev bağımlılığını aynı proje ile sınırlar; bu kural korunup proje/ofis bağı da veritabanında zorlanmalıdır. `workforce.mjs` iptal, günlük çağrı bütçesi, 90 sn runtime timeout, AQE validator ve stale kuralları korunur. İlk fazda **kod veya şema değişikliği yoktur**.

## 2. Hedef ofis ve instance modeli (MO-02 altyapısı kısmi, instance tasarımı uygulanmadı)

`offices(id, name, status, created_at, archived_at)` temel kayıt olur. `id` değişmez; ad benzersizliği yerel workspace içinde yönetilir. Tek varsayılan ofis, mevcut verinin sahibi olarak migration sırasında oluşturulur. `status`: `active` veya `archived`; arşivlenmiş ofis okunabilir, yeni görev/yazma/entegrasyon çağrısı almaz. Çalışan/queued iş varken arşivleme reddedilir; aktif referansları olan ofis fiziksel silinmez. Kullanıcı hesabı, oturumu, genel sağlayıcı kataloğu ve günlük ücret sınırı **workspace genelinde** kalır; arşiv ofis ayırma veya yeni tenant yetkisi sağlamaz.

`agent_prototypes(id, current_version, status)` ve değişmez `agent_prototype_versions(prototype_id, version, name, default_role, default_provider, default_department, instructions, created_at)` yerel workspace kütüphanesidir. `agents` tablosu geriye uyum için **çalışan instance** tablosu olarak kalır: `id`, `office_id`, `(prototype_id, prototype_version)`, etkin ad/rol/sağlayıcı/bölüm, `desk`, isteğe bağlı `room_id`, durum. Bir prototip birden fazla ofiste farklı ID'li instance üretebilir. Aynı instance iki ofise ait olamaz. Mevcut agent ID'leri değiştirilmez. Prototip kişisel/operasyonel hafıza veya görev çıktısı taşımaz.

| Bağlam | Sahip ve çözümleme kuralı |
|---|---|
| Model/sağlayıcı, rol, genel talimat, ad/bölüm varsayılanı | Prototipin **sürümlü şablonu**; instance oluşturulduğunda etkin değerleri instance'a kopyalanır. Canlı onay/sağlayıcı hazır olma kontrolü iş başında yeniden yapılır. |
| Ofis, oda, masa ve etkin avatar/şirket üyeliği | Instance'a aittir. Masa ve oda aynı `office_id` içinde olmalı; şirket brief/title `company_members` ilişkisinde kalır. Şirket bir ofise aittir. |
| Hafıza | Ofis kapsamlı `workspace`, ofis içindeki belirli instance veya şirket ile sürüm/izin bağı. Prototipe otomatik hafıza kopyalanmaz. |
| Görev | Seçilen ofis, instance ID'leri, proje bağı, isteğe bağlı AQE contract ve **o andaki etkin profil/şirket bağlamı snapshot'ı** ile kaydedilir. Sonraki prototip/instance değişikliği tarihsel olayı veya çıktıyı yeniden yazmaz. |

**Onaylı prototip sürüm kararı (MO-03'te uygulandı; instance aktivasyonu MO-04):** Güncelleme yeni immutable sürüm yaratır; var olan instance'ın `prototype_version` ve etkin profil değerleri **kendiliğinden değişmez**. Yönetici her instance için ayrı “yeni sürümü uygula” işlemiyle farkı görüp kabul eder; çalışan/queued işte uygulanmaz. Böylece geçmiş görev tekrar üretilebilir ve provider/instruction değişimi sessizce canlı çağrı riskini değiştirmez. ADR-015/§9 onayı ürün testinin yerini almaz. MO-03 migration'ında her mevcut ajan için bire bir legacy prototip v1 oluşturulur; MO-01 bu işi yapmaz. Bugün ayrı ajan talimatı olmadığı için boş genel talimat icat edilmez, `company_members.brief` aynen korunur.

### Hedef ER (yalnız mantıksal model)

```mermaid
erDiagram
  OFFICES ||--o{ ROOMS : contains
  OFFICES ||--o{ OBJECTS : contains
  OFFICES ||--o{ COMPANIES : contains
  OFFICES ||--o{ AGENTS : contains
  OFFICES ||--o{ PROJECTS : contains
  OFFICES ||--o{ JOBS : contains
  OFFICES ||--o{ MEMORIES : contains
  AGENT_PROTOTYPES ||--o{ AGENT_PROTOTYPE_VERSIONS : versions
  AGENT_PROTOTYPE_VERSIONS ||--o{ AGENTS : instantiates
  ROOMS o|--o{ OBJECTS : locates
  ROOMS o|--o{ AGENTS : locates
  OBJECTS o|--o| AGENTS : desk
  COMPANIES ||--o{ COMPANY_MEMBERS : employs
  AGENTS ||--o| COMPANY_MEMBERS : assigned
  PROJECTS ||--o{ PROJECT_TASKS : owns
  PROJECTS ||--o{ PROJECT_AGENTS : assigns
  AGENTS ||--o{ PROJECT_AGENTS : participates
  PROJECT_TASKS ||--o{ TASK_DEPENDENCIES : depends
  PROJECT_TASKS ||--o{ PROJECT_RUNS : attempts
  JOBS ||--o| JOB_CONTRACTS : contract
  JOBS ||--o{ JOB_AGENTS : team_snapshot
  AGENTS ||--o{ JOB_AGENTS : participates
  JOBS ||--o{ EVENTS : history
  JOBS ||--o{ USAGE_LOG : calls
  JOBS ||--o| ARTIFACTS : export
  JOBS ||--o| PROJECT_RUNS : project_link
  OFFICES {
    text id PK
    text status
  }
  AGENT_PROTOTYPES {
    text id PK
    integer current_version
  }
  AGENT_PROTOTYPE_VERSIONS {
    text prototype_id PK,FK
    integer version PK
  }
  AGENTS {
    text id PK
    text office_id FK
    text prototype_id FK
    integer prototype_version FK
  }
  JOBS {
    text id PK
    text office_id FK
    text status
  }
```

Her ofis varlığında `office_id NOT NULL REFERENCES offices(id)` ve `UNIQUE(id, office_id)` gerekir. Çocuk→ebeveyn bağlantıları `(parent_id, office_id) REFERENCES parent(id, office_id)` biçimindedir; böylece global benzersiz UUID tek başına ofisler arası bağa izin vermez. `project_runs` hem task hem job için, `project_tasks.accepted_job` task/proje ofisi için, `artifacts`/`job_contracts`/`events`/`usage_log`/`job_agents` job için aynı ofis bileşik FK kullanır. `job_agents` seçili instance ve sınırlı etkin profil snapshot'ını tutar; talimat snapshot'ı sır içermemeli ve genel state API'sine açılmamalıdır. `company_members` şirket ve instance'ı aynı ofiste eşler; masa ilişkisi `(desk, office_id)` ile `objects` tablosuna bağlanır ve `type='desk'` uygulama/trigger doğrulamasıyla korunur. İsteğe bağlı oda bağı aynı ofiste doğrulanır; boş oda ataması `NULL` olabilir. Mevcut mobilyaya migration sırasında doğrulanmamış bir oda **atanmaz**. `companies` için ad benzersizliği globalden ofis bazına taşınır; mevcut Türkçe harf davranışını koruyan normalize ad anahtarı ve `UNIQUE(office_id, name_key)` tasarlanır. Instance masa benzersizliği `UNIQUE(office_id, desk)` olur.

`projects.agents` ve `project_tasks.depends` JSON alanları tek güven kaynağı olamaz: `project_agents(office_id, project_id, agent_id)` ve `task_dependencies(office_id, task_id, depends_on)` ilişkileri kanonik olur; eski JSON alanları API yanıt uyumu için geçişte türetilir. AQE contract, plan, bağımlılık ve event metinlerindeki tarihsel agent ID'leri **yeniden yazılmaz**. Yeni yazımlarda sözleşme içindeki tüm ID'ler ofisle birlikte doğrulanır; tarihsel kayıtlar salt okunur ve kendi ofisleri üzerinden okunur. SQLite `CHECK`/FK JSON içindeki keyfi ID'yi güvenle doğrulayamayacağı için API doğrulaması ve ilişki tabloları zorunludur.

## 3. MO-02 kapsam haritası

| Varlık | Ofis sahipliği / erişim kuralı |
|---|---|
| Şirket, oda, mobilya | Her biri tek ofise ait. Geometri, kapasite, şirket adı ve kurulum yalnız seçilen ofisin kayıtlarıyla hesaplanır. Şirket/oda taşıma otomatik değildir. |
| Ajan instance | Tek ofis; şirket/oda/masa bağlantıları aynı ofis. Prototip workspace kütüphanesinden alınabilir, ancak instance veya talimat/hafıza başka ofise otomatik taşınmaz. |
| Proje, proje ajanı, proje görevi, bağımlılık, proje belgesi | Proje bir ofise ait; ajan/bağımlılık/belge ve kabul edilen job aynı ofiste olmalı. Proje başka ofise sessizce aktarılamaz. |
| Bağımsız job, project run, Task Contract | Job oluştururken etkin ofis sabitlenir. Tüm seçili instance'lar aynı ofiste; contract requiredExperts/deliverables/CEO planı bu kümenin içindedir. |
| Events, çıktı sürümleri, revizyon, normalization/validator, usage, artifact | Job ofisinden türetilir; bağımsız erişim ve ekleme `office_id` + `job_id` ile kısıtlanır. Inspector/dashboard/export filtreleri aynı ofisi kullanır. Eski çıktı başka ofise kopyalanmaz. |
| Hafıza | `workspace` bugünkü anlamını koruyacak şekilde **seçili ofisin ortak hafızası** olur; `agent` ve `company` kapsamları aynı ofisin ID'sine bağlanır. `source_job`, seçili takım ve sürüm aynı ofiste doğrulanır. Ofisler arası paylaşım bu fazda yoktur. |
| GitHub izni, MCP/execution preset ve run | Agent bağlı izinler ofis+instance'a, preset ve izinli ekip listesi seçili ofise bağlı; dış araç/çıktı yeni ofise otomatik açılmaz. Güvenilir MCP sunucu kataloğu/sağlayıcı kataloğu workspace genelinde kalabilir; etkin preset ofise özgüdür. |
| Kullanıcı, session, global günlük çağrı bütçesi | Ortak yerel workspace'de kalır; mevcut ADMIN/OPERATOR/VIEWER yetkileri bütün ofislerde aynıdır. Ofis seçmek yeni kullanıcı yetkisi veya ticari tenant güvenliği vermez. |
| Audit | Yönetim eyleminde `office_id` kaydedilir; hesap/giriş gibi global eylemde `NULL`. Global admin audit erişimi korunur. |

## 4. Sunucu ve API sınırı

Önerilen merkezi `resolveOffice(request, user)` katmanı kimlik doğrulamasından **sonra** çalışır. Yeni istek açık `officeId` taşır; legacy istekte eksikse **yalnız varsayılan ofis** seçilir. Başka ofis otomatik seçilmez. ID var, aktif ve yazma için uygun değilse reddedilir. Tek istekte query/body/path içindeki ofis kimlikleri çelişirse 400; varlığı gizlenmesi gereken çapraz ofis nesne ID'si 404; yetkisiz rol 403; eski/çakışan sürüm 409. Bu statüler API sözleşmesi olarak tasarım önerisidir, uygulama/test öncesi kesin kabul değildir.

- `/api/state?officeId=...`, `/api/projects?officeId=...`, `/api/jobs/:id?officeId=...`, `/api/artifacts?officeId=...`, `/api/admin/dashboard?officeId=...` ve yeni `/api/offices` envanteri ofis bağlamlı olur. Mevcut URL ve gövde biçimleri ofis parametresi yoksa varsayılan ofiste aynı davranır. `/api/admin/agents|objects|rooms|company|memory|mcp|execution` yazımlarında `officeId` kabul edilse bile ilişkili ID'ler sunucuda/FK ile doğrulanır. Proje/task/job gibi yol ID'lerinden ofis seçimi **çıkarılmaz**; istek ofisiyle eşleşmeleri aranır.
- Yetki önce mevcut rol/oturum, sonra ofis kapsamı, sonra nesne sahipliği/izin sırasıyla uygulanır. Mevcut job cancel owner veya ADMIN kuralı; artifact sahibi, hafıza ve preset açık onayı; MCP read-only allowlist, execution sandbox, live onay, günlük bütçe ve timeout değişmez. Ofis bağlamı request boyunca workforce'a sabit parametre olarak iletilir; async sağlayıcı dönüşünde yeniden doğrulanmadan başka ofise yazılmaz.
- Her SQL listesi ve dashboard aggregate `office_id` filtresi taşır. `snapshot`, company preview/install, registry geometri sorguları, project list/accept/readDoc, job history, artifact list/download, memory metadata/resolve, research grant, MCP/execution choices ve event/usage sorguları denetim envanteridir. Yalnız UI filtresi güvenlik sınırı sayılmaz.
- Tarayıcı seçilen ofis ID'sini açıkça gösterir ve ofis değişiminde sahne, avatar, proje, Inspector ve cache durumunu sıfırlar. Eşzamanlı sekmeler farklı ofis seçebilir; seçim server session içine gizli global değişken olarak yazılmaz. İlk aşamada tek global iş kuyruğu/çağrı bütçesi korunur; ofis başına paralel çalışma F-021'e kaymaz.

## 5. Migration ve geriye uyumluluk tasarımı

1. **Ön koşul:** Uygulamayı durdur; gerçek kullanıcı dosyasını izole yedekle (`tools/backup.mjs`), doğrula, kaynak ve yedek SHA/SQLite integrity ve satır sayılarını kaydet. Kullanıcı verisine dokunmadan önce ayrı sentetik kopyada prova. WAL/checkpoint ve tek süreç şartı. İşler `running/queued` ise mevcut açılış davranışıyla `interrupted` kayıtları korunur; tekrar model çağrısı yapılmaz.
2. **Tek varsayılan ofis:** Sabit/değişmez ID ile `offices` kaydı. MO-01 var olan `rooms`, `objects`, `agents`, `companies`, `projects`, `jobs`, `memories` kayıtlarını üyelik tablolarıyla eşler; çocuk kayıtları mevcut ebeveyn ilişkisiyle varsayılan ofise aittir. Orijinal ID, metin, koordinat, tarih, status, token, kontrat, event sıra numarası ve blob byte'ları aynen korunur. Her legacy agent için v1 prototip snapshot'ı **MO-03'te** oluşturulacak; MO-01 agent ID'lerini değiştirmez. Eksik oda ilişkileri tahmin edilmez. Bugünkü `jobs` tablosunda tam ekip listesi bulunmadığından eski işler için `job_agents` veya profil snapshot'ı olay metninden tahmin edilmez; yeni işlerde zorunlu, legacy geçmişte “bilinmiyor” kalır.
3. **Şema kurulumu:** MO-01 `PRAGMA user_version` ve `BEGIN IMMEDIATE` ile yeni registry tabloları/trigger'ları, backfill, `foreign_key_check`, `integrity_check`, orphan ve üyelik sayımı yapar; mevcut tablolar yeniden kurulmadığı için `foreign_keys=ON` kalır. MO-02 hedef bileşik FK için tablo yeniden kurarsa `foreign_keys=OFF` yalnız transaction dışında, kontrollü tek süreçte kullanılmalı; commit öncesi ve sonrası FK/check/count/hash doğrulanmalı. Her sürüm idempotent olmalı; yarım durumu sessiz devam ettirmemeli.
4. **JSON alanları:** `projects.agents` → `project_agents`, `project_tasks.depends` → `task_dependencies` bire bir dönüştürülür. Eksik/bozuk/çakışan referans varsa migration **durur**, kayıt atılmaz veya başka ofise eşlenmez. Contract/events içeriği değişmez; yeni yazma yolları ilişkili ID'leri doğrular. Eski API aynı ID ve yanıt biçimini korur; `officeId` yoksa varsayılan ofis, başka ofis için açık seçim gerekir. Yeni ofis oluşturulmadan önce eski API ve UI regresyonu ayrıca çalıştırılır.
5. **Kurtarma:** Başarısız transaction `ROLLBACK`; veri dosyası hasarı/yarım dış işlem durumunda yalnız durmuş uygulamada doğrulanmış yedeği **ayrı hedefe** restore et, kaynağı ve başarısız kopyayı sakla; manuel onaylı cutover ile dosya yolunu değiştir. Canlı veriye otomatik üzerine yazma yok. Downgrade kodu yeni şemayı anlamıyorsa eski şemaya in-place dönüş yok; yalnız migration öncesi yedekle ayrı kopyaya geri dönüş. Restore sonrası gerçek ofis/iş sayısı, FK, audit, AQE contract/events/usage ve artifact hash'i karşılaştırılır.

MO-01 aracı v0→v1 için ayrı yedek/hedef üretir. MO-02 aracı v1→v2 için ikinci doğrulanmış yedek ve ayrı hedef üretir; uygulama hiçbir mevcut dosyayı kendiliğinden dönüştürmez. Tablo yeniden kurma ve merkezi ofis resolver MO-02'de uygulandı. Instance, JSON ilişki tabloları, ikinci ofisin UI ve veri kullanımı MO-04–07'de açık; gerçek kullanıcı verisi cutover yapılmadı.

## 6. MO-01–08 görev ve bağımlılık sırası

| ID | Teslimat | Ön koşul / doğrulama |
|---|---|---|
| MO-01 | Office Registry: geçiş şeması, sabit default ofis ve migration geliştirildi | Sentetik backup, FK/count/hash, idempotency ve negatif rollback hedefli testleri; exact-head tam QA ve bağımsız inceleme ayrı. |
| MO-02 | Gerçek `office_id`, bileşik FK, merkezi resolver ve kapsamlandırılmamış ikinci-ofis veri yolları için fail-closed kilit geliştirildi; ikinci ofis UI/veri kullanımı MO-05–07'de açılır | MO-01; sentetik negatif API/SQLite ve legacy default regresyonu geliştirildi; exact-head ve bağımsız kabul ayrı. |
| MO-03 | Sürümlü, değişmez prototip registry, ADMIN servis/API ve v2→v3 legacy eşleme geliştirildi | ADR-015 D-MO-03; sentetik migration, sürüm/izin, restart testleri. Bağımsız QA açık. |
| MO-04 | v4 Agent Instance: profil sürümü, oda/masa/şirket doğrulaması, ADMIN yaşam döngüsü ve yeni görev snapshot kaydı geliştirildi | MO-02/03; iki ofisli servis senaryosu yalnız izole fixture, genel ikinci ofis API kilidi açık. |
| MO-05 | Şirket/oda/mobilya/3D ofis seçimi ve kapasite kapsamı geliştirildi | MO-02 + MO-04; son kaynak `20c4e21` exact-head tam `qa:local` **12/12** geçti (`qa-reports/run-p3aiwW/report.json`); önceki `36c0ae5` (`run-T0lyMJ`) RBAC ek kontrolü ile yenilendi; bağımsız QA ve MO-06/07 açık. |
| MO-06 | Proje/görev/belge/hafıza/Integration Hub ve MCP/Execution kapsamı geliştirildi | MO-02 + MO-04; kaynak `bec9c2a` exact-head tam `qa:local` **12/12** geçti (`qa-reports/run-g7Z5vg/report.json`); bağımsız QA ve MO-07 açık. |
| MO-07 | AQE/Inspector/dashboard ve iş yaşam döngüsü kapsamı geliştirildi (`office-workforce-migration.mjs` v7, `jobs`/`job_contracts`/`project_runs`/`events`/`usage_log`, `/api/jobs*`, `/api/project-tasks/*/run|accept`, `/api/admin/dashboard`, global bütçe/kuyruk ve `activeOffice` koruması) | MO-04 + MO-06; kaynak `c104cbb` exact-head tam `qa:local` **12/12** geçti (`qa-reports/run-zUem3s/report.json`); bağımsız QA ve MO-08 açık. |
| MO-08 | Bütünleşik migration (`v0→v7` zinciri), v7 `tools/recovery-drill.mjs` ve `MO-P1..P4`/`MO-N1..N3` bütünleşik kabul paketi tamamlandı | MO-01–07; kaynak `34399c4` exact-head `qa:local` **12/12** geçti (`qa-reports/run-ltb5zM/report.json`); **Independent QA** ve **Ürün Sahibi** kabulü açık. |

MO-01 registry ve MO-02 şema/resolver/kapalı ikinci-ofis güvenlik sınırı kodlandı. MO-04 instance altyapısı, MO-05–08 gerçek ikinci-ofis iş akışları ve kabul taslağıdır. F-021 orkestrasyon biçimi değişmez.

## 7. Pozitif ve negatif kabul senaryoları (MO-01–08 sentetik/HTTP/migration/recovery test edildi; Independent QA, Ürün Sahibi kabulü, gerçek Ollama ve cutover açık)

| ID | Beklenen kanıt |
|---|---|
| MO-P1 | Eski SQLite kopyası migration sonrası default ofiste bire bir ID/satır/token/contract/event/artifact hash eşleşir; eski ofis parametresiz API akışı aynı sonucu verir. |
| MO-P2 | İki ofisin şirket, oda ve mobilyaları ayrı sahne/kapasiteyle listelenir; eş adlı şirket ve aynı koordinat farklı ofiste çakışmaz. |
| MO-P3 | Tek prototip v1 iki ofiste iki ayrı instance üretir; sürüm v2 yeni instance'a uygulanır, eski instance/görev snapshot'ı değişmez. |
| MO-P4 | Her ofiste proje→görev→AQE→reviewer→Inspector ve ayrı backup/restore kayıtları tutarlı kalır; ortak günlük canlı çağrı limiti korunur. |
| MO-N1 | Ofis A isteği, B'nin job/artifact/contract/event/usage/proje belgesi veya hafızasını ID tahmin ederek okuyamaz/yazamaz; 404/ret, olay veya çağrı yok. |
| MO-N2 | A'nın ajanı/masası/şirket brief'i, B'nin project team, company member, Task Contract requiredExperts, hafıza sourceJob veya preset ekip listesine bağlanamaz; transaction ve FK kontrolü geçmez. |
| MO-N3 | Yanlış officeId + doğru nesne ID, query/body çelişkisi, arşivlenmiş ofiste yazma, çalışan işte ofis arşivleme, bozuk JSON bağımlılığı migration'ı güvenli biçimde reddeder. |
| MO-N4 | İptal/timeout sonrası geç model yanıtı başka ofiste veya eski ofiste teslimat yaratamaz; queued/running restart `interrupted` olur, otomatik tekrar yoktur. |
| MO-N5 | Migration yarıda kesildiğinde eski kaynak/yedek değişmeden kalır; ayrı restore yeni hedefte doğrulanır; önceki kod yeni şemayı sessizce açmaz. |

Kontroller hem izinli rol hem yetkisiz rol, doğrudan HTTP hem SQLite FK/transaction düzeyinde olmalı. Demo/fixture kanıtı gerçek Windows, Ollama, kullanıcı verisi cutover veya tenant güvenliği kabulü değildir. F-018 ve AQE kalite kapıları gevşetilmez.

## 8. Uygulama dosyaları ve inceleme haritası

İlk kod fazında `src/v2/db.mjs` ve ayrı migration modülü, `server.mjs`/`request-policy.mjs`/`auth.mjs` bağlam çözücüsü, `registry.mjs`/`company.mjs`/`projects.mjs`/`workforce.mjs`/`memory.mjs`/`integrations.mjs` ve `github-research.mjs`/`mcp.mjs`/`execution.mjs` kapsam sorguları gerekecek. `public/v2/app.js`, `scene.js`, `office-view.js`, şirket/proje/Inspector/Integration Hub panelleri seçili ofisi açık taşımalı. `tools/backup.mjs`, `tools/local-qa.mjs`, güvenlik, proje, AQE ve browser testlerinin mevcut API/dosya uyumluluğu korunarak yeni senaryolar eklenmeli. Bu liste kod değişikliği emri değildir; her MO görevi ayrıca küçük commit ve kanıt üretir.

## 9. Onaylı mimari kararlar — ADR-015

| Karar | Öneri / etkisi | Bu fazın durumu |
|---|---|---|
| D-MO-01 Varsayılan ofis | Parametresiz eski API daima sabit default ofise gider; UI'da seçim açık. Sessiz “son kullanılan ofis” sunucu varsayımı veri sızıntısı doğurabilir. | Onaylı; registry MO-01, sunucu resolver MO-02; MO-05 UI `#officeselect` ile aktif ofis seçimi açık, parametresiz API `default` korur. |
| D-MO-02 Şirket/ofis ilişkisi | Şirket tek ofise, instance tek şirkete bağlanır. Çapraz ofis şirket taşıma otomatik yapılmaz; gelecekte açık export/import ayrı iş. | Onaylı; MO-04 instance bağları izole testte doğrulandı, genel ikinci ofis ürün yolu MO-05–07 bekler. |
| D-MO-03 Prototip güncellemesi | Değişmez sürüm, instance pinned; güncelleme yalnız açık yönetici eylemiyle ve çalışan iş yokken. Tarihsel görev snapshot'ı korunur. | Onaylı; MO-03 immutable sürümler ve MO-04 açık ADMIN apply/revision/audit, görev snapshot'ı geliştirildi; bağımsız kabul açık. |
| D-MO-04 Ofis lifecycle | Arşivle/oku; aktif referanslı hard delete yok. Arşivden geri açma ADMIN eylemi ve audit gerektirir. | Onaylı; MO-02 metadata create/archive/restore ve audit, default değişmez; ikinci ofiste veri kullanımı kapalı. |
| D-MO-05 Hafıza ve araç izinleri | Eski `workspace` hafızası default ofis içinde kalır. Yeni ofisler arasında otomatik hafıza/preset paylaşımı yok; küresel prototip yalnız şablon. | Onaylı; MO-06 ile `workspace` hafızası, ofis bazlı `workspace.export`, `research_grants`, `mcp_presets` ve `execution_presets` uygulandı; otomatik paylaşım yok. |
| D-MO-06 Migration cutover | Önce doğrulanmış ayrı backup; transaction + FK/check; rollback ve yalnız manuel doğrulanmış cutover. Eski kodla in-place downgrade yok. | Onaylı; sentetik MO-01 tatbikatı, gerçek veri cutover yapılmadı. |

Kararlar ADR-015 ile onaylandı. MO-02 altyapısının uygulanması MO-03–08, gerçek ikinci-ofis ürünü veya nihai kabul anlamına gelmez. Mevcut PR #21/#22/#23, beta ve AQE kabul kapıları değişmez; gerçek Windows/Ollama, bağımsız QA, lisans ve sıfır ek ücret koşulları açık kalır.
