# SYNTAGMA — Project Governance Documentation Index

Bu dizin, ürün sahibi onayıyla `docs/project-governance` dalında konsolide edilen yönetişim, strateji, tasarım yönlendirmesi ve kabul belgelerini içerir.

## Tekil Bilgi Kaynağı ve Sınıflandırma

Resmi proje kararları, ürün durumu, yol haritası ve devir kayıtları için birincil kaynak `docs/` kökündeki belgelerdir (`VISION.md`, `DECISIONS.md`, `PROJECT_STATE.md`, `HANDOVER.md`, `ROADMAP.md`, `FEATURE_MATRIX.md`, `TEST_MATRIX.md`, `KNOWN_ISSUES.md`). Aşağıdaki belgeler bu kaynakların yerine geçmez; yönetim, koordinasyon, tasarım yönlendirmesi ve UAT izlenebilirliği sağlar.

| Klasör / Belge | Sınıf | İçerik Özeti | Güncellik / Not |
|---|---|---|---|
| `docs/governance/SYNTAGMA_AI_GOVERNANCE_FRAMEWORK.md` | Ortak Yönetişim Çerçevesi (Onaylı) | 10 çekirdek mekanizma, L1–L3 CAPA, kompakt şablonlar ve Director kontrol listesi | Ürün sahibi tarafından L1–L3 CAPA ve 6 ek kuralıyla birlikte onaylandı |
| `docs/governance/DEVELOPER_HANDOVER.md` | Geliştirici Devir Paketi (`LD-02`) | `lead-developer` için tek giriş noktası, doğrulanmış SHA vs beyan ayrımı | `84f6630` erişilemedi; `54a000c` ve `08ede92` doğrulandı |
| `docs/governance/CONTEXT_LIFECYCLE_AND_CHECKPOINT.md` | Token Baseline & Checkpoint | Başlangıç `transcript.jsonl` ölçümleri ve Director `511K` güvenli oturum yenileme checkpoint'i | `Token Efficiency & Context Lifecycle Protocol` referans kaydı |
| `docs/governance/SUBAGENT_REGISTRY.md` | Subagent Organizasyon Kaydı | `ui-ux-threejs-engineer`, `local-tester`, `architecture-advisor`, `lead-developer` profilleri (`LD-05`) | Codex emekli edildi; `lead-developer` pilotu (`2a6936f`) doğrulandı; Context Lifecycle (100K/150K/200K) eklendi |
| `docs/governance/SYNTAGMA_CONTEXT.md` | Operasyonel Bağlam & Harita | Mimari özet, dal×belge haritası | Güncel uzak SHA'lar (`08ede92`, `54a000c`, `6560e96`) işlendi; kişisel yollar anonimleştirildi |
| `docs/governance/SYNTAGMA_PROJECT_DIRECTOR_PLAYBOOK.md` | Operasyonel Rehber & Yetki Sınırı | Yönetici rolü, denetim ve kabul kuralları | *Accelerated Executive Handover* yetki modeli (günlük operasyonel yönetim + yalnız `docs/project-governance` yazma yetkisi) ve *Chief AI Architect & Strategic Advisor* ayrımı işlendi; tarihsel *Supervised Management 01* kayıtları korundu |
| `docs/governance/SYNTAGMA_HANDOVER_ASSESSMENT.md` | Devir Değerlendirmesi (Tarihsel Anlık Görüntü) | Başlangıç devir analizi (`95a9173` tabanı) | Anlık değerlendirmedir; güncel durum için `docs/PROJECT_STATE.md` ve `docs/HANDOVER.md` esas alınır |
| `docs/governance/SYNTAGMA_DIRECTOR_STRATEGY.md` | Öneri & Görev Planı | AQE-10/11, PW-01 görev paketleri ve strateji | Öneriler/görev planlarıdır; resmi onaylı kararlar `docs/DECISIONS.md` içindedir |
| `docs/governance/SYNTAGMA_CRISIS_PLAYBOOK.md` | **Varsayımsal Eğitim / Kriz Senaryoları** | Olası kriz ve blokaj senaryoları | Gerçekleşmiş olay raporu değildir; eğitim ve hazırlık senaryolarıdır |
| `docs/governance/SYNTAGMA_AGENT_MANAGEMENT.md` | Operasyonel Rehber | Ajan performans puanlama ve brifing kuralları | Ölçülmemiş veri yasağı geçerlidir |
| `docs/design/SYNTAGMA_DESIGN_VISION.md` | Tasarım Yönlendirmesi (Öneri) | AI Workforce OS görsel kimlik, `UI-CORE-01`, Three.js yönü | 4 referans görsel lisans doğrulaması olmadığı için repoya eklenmedi; kodlama yetkisi içermez |
| `docs/acceptance/SYNTAGMA_PO_UAT_01.md` | Kabul & PO-UAT İzleme | Canlı UAT geri bildirimleri (`PO-UAT-01..05`) | Fonksiyonel kabul kriterleri; `docs/USER_ACCEPTANCE.md` ile uyumlu tutulur |
| `docs/acceptance/LIVE_UX_AGENT_TEST_01_REPORT.md` | Canlı UX/Ajan Test Raporu (Tarihsel) | `08ede92` öncesi UX/ajan test gözlemleri | İlgili oturumun tarih/SHA kapsamıyla sınırlıdır |

## Resmi Dokümantasyona Entegrasyon Önerisi

1. Onaylı mimari/tasarım kararları (`UI-CORE-01`, bütçe politikası vb.) yürürlüğe girdiğinde yalnızca özet ADR maddeleri `docs/DECISIONS.md` ve `docs/ROADMAP.md` içine işlenmeli, ayrıntılı spec'ler burada referanslanmalıdır.
2. `PO-UAT-01..05` kabul sonuçları doğrulandıkça `docs/TEST_MATRIX.md` ve `docs/USER_ACCEPTANCE.md` ile çapraz bağlanmalıdır.
3. Tarihsel anlık değerlendirmeler (`SYNTAGMA_HANDOVER_ASSESSMENT.md`, `LIVE_UX_AGENT_TEST_01_REPORT.md`) ileride `docs/archive/` altına taşınabilir.
