import React, { useMemo, useState } from 'react';
import { RefreshCw, Sparkles } from 'lucide-react';
import {
  type ModelCatalogItem,
  type ModelScoreMetric,
  recommendModel,
  useModelCatalog,
  useSetModelPolicy,
  useSyncModels,
} from '@/api/admin';
import {
  Badge,
  Button,
  Card,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useToast,
} from '@/components/ui';
import { cn } from '@/lib/utils';
import { useOfficeStore } from '@/store/officeStore';

type FilterTab = 'all' | 'local' | 'free_cloud' | 'measured';

const FILTER_TABS: Array<{ key: FilterTab; label: string }> = [
  { key: 'all', label: 'Tümü' },
  { key: 'local', label: 'Yerel' },
  { key: 'free_cloud', label: 'Ücretsiz Bulut' },
  { key: 'measured', label: 'Ölçülmüş' },
];

function formatScoreCell(metric?: ModelScoreMetric): string {
  if (!metric || !Number.isFinite(metric.score) || !metric.sampleCount) {
    return 'Ölçülmedi';
  }
  return `${metric.score} (n=${metric.sampleCount})`;
}

export const ModelHubPage: React.FC = () => {
  const { activeOfficeId, user } = useOfficeStore();
  const { data: catalog, isLoading } = useModelCatalog(activeOfficeId);
  const syncMutation = useSyncModels(activeOfficeId);
  const policyMutation = useSetModelPolicy(activeOfficeId);
  const toast = useToast();

  const [activeFilter, setActiveFilter] = useState<FilterTab>('all');
  const [selectedRole, setSelectedRole] = useState<string>('');
  const [recommendText, setRecommendText] = useState<string>(
    'Rol seçerek kanıtlı model önerisi alın (kanıtsız modelde puan uydurulmaz).'
  );
  const [recommending, setRecommending] = useState(false);

  // Per-model local consent checkbox states
  const [consentMap, setConsentMap] = useState<
    Record<string, { cloudConsent: boolean; dataWarningAck: boolean }>
  >({});

  const models = catalog?.models ?? [];
  const quota = catalog?.quota ?? { liveCallsToday: 0, dailyLiveLimit: 20 };

  const filteredModels = useMemo(() => {
    return models.filter((m) => {
      if (activeFilter === 'local') return m.accessType === 'local';
      if (activeFilter === 'free_cloud') return m.accessType === 'free_cloud';
      if (activeFilter === 'measured') return m.measuredCount > 0;
      return true;
    });
  }, [models, activeFilter]);

  const handleSync = async () => {
    try {
      const res = await syncMutation.mutateAsync();
      toast.success(
        `Senkronize edildi (${res.source}): +${res.added.length} eklendi, ${res.changed.length} değişti.`
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Senkronizasyon başarısız.');
    }
  };

  const handleRecommend = async (roleId: string, roleLabel: string) => {
    setSelectedRole(roleId);
    setRecommending(true);
    setRecommendText('Öneri hesaplanıyor...');
    try {
      const res = await recommendModel(roleId, activeOfficeId);
      setRecommendText(
        res.recommended
          ? `Önerilen (${roleLabel}): ${res.recommended.label} · ${res.reason}`
          : `Öneri yok (${roleLabel}): ${res.reason}`
      );
    } catch (err) {
      setRecommendText(err instanceof Error ? err.message : 'Öneri alınamadı.');
    } finally {
      setRecommending(false);
    }
  };

  const getConsentState = (m: ModelCatalogItem) =>
    consentMap[m.id] ?? {
      cloudConsent: Boolean(m.cloudConsent),
      dataWarningAck: Boolean(m.dataWarningAck),
    };

  const handlePolicyToggle = async (m: ModelCatalogItem) => {
    const nextEnabled = !m.enabled;
    const consent = getConsentState(m);
    if (m.requiresConsent && nextEnabled && !(consent.cloudConsent && consent.dataWarningAck)) {
      toast.warning('Bulut veri aktarımı uyarısı ve erişim onayı gereklidir.');
      return;
    }
    try {
      await policyMutation.mutateAsync({
        modelId: m.id,
        enabled: nextEnabled,
        ...(m.requiresConsent
          ? { cloudConsent: consent.cloudConsent, dataWarningAck: consent.dataWarningAck }
          : {}),
      });
      toast.success('Model politikası güncellendi.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Politika güncellenemedi.');
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-text">
            Model Hub · Sıfır Maliyet & Kanıta Dayalı Katalog
          </h1>
          <p className="text-xs text-muted">
            Ölçülmemiş modellerde skor uydurulmaz; bulut modelleri açık onay kapısı gerektirir.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Badge variant="primary">
            Günlük UTC Kota: {quota.liveCallsToday} / {quota.dailyLiveLimit} Canlı Çağrı
          </Badge>
          {user?.role === 'ADMIN' && (
            <Button
              variant="secondary"
              size="sm"
              isLoading={syncMutation.isPending}
              onClick={() => void handleSync()}
            >
              <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
              Senkronize Et (Metadata)
            </Button>
          )}
        </div>
      </div>

      {/* Smart Router Role Recommendation */}
      <Card padding="md" className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-accent" />
            <h2 className="text-sm font-semibold text-text">Akıllı Model Önerisi (Smart Router)</h2>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['planner', 'Planlama'],
                ['maker', 'Üretim'],
                ['reviewer', 'Denetim'],
              ] as const
            ).map(([rId, rLabel]) => (
              <Button
                key={rId}
                variant={selectedRole === rId ? 'primary' : 'secondary'}
                size="sm"
                disabled={recommending}
                onClick={() => void handleRecommend(rId, rLabel)}
              >
                {rLabel}
              </Button>
            ))}
          </div>
        </div>
        <p className="text-xs text-muted">{recommendText}</p>
      </Card>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Model filtreleri">
        {FILTER_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveFilter(tab.key)}
            className={cn(
              'rounded-md border px-3 py-1.5 text-xs font-medium transition-colors',
              activeFilter === tab.key
                ? 'border-accent bg-accent/15 text-accent'
                : 'border-border bg-surface text-muted hover:text-text'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Catalog Table */}
      {isLoading ? (
        <p className="text-sm text-muted">Katalog yükleniyor...</p>
      ) : filteredModels.length === 0 ? (
        <Card padding="md">
          <p className="text-xs text-muted">Bu filtreye uygun model kaydı bulunamadı.</p>
        </Card>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Model / Sağlayıcı</TableHead>
              <TableHead>Tür</TableHead>
              <TableHead>Planlama</TableHead>
              <TableHead>Üretim</TableHead>
              <TableHead>Denetim</TableHead>
              <TableHead>Kullanım</TableHead>
              <TableHead>Durum</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredModels.map((m) => {
              const usageText = m.usage?.calls
                ? `${m.usage.calls} çağrı · ${
                    m.usage.inputTokens !== null && m.usage.outputTokens !== null
                      ? `${m.usage.inputTokens}/${m.usage.outputTokens} tok`
                      : 'Bilinmiyor'
                  }`
                : 'Ölçülmedi';

              return (
                <TableRow key={m.id}>
                  <TableCell>
                    <div className="font-medium text-text">{m.label}</div>
                    <div className="text-[11px] text-muted">
                      {m.id}
                      {m.modelName ? ` · ${m.modelName}` : ''}
                    </div>
                  </TableCell>
                  <TableCell className="text-xs text-muted">{m.costLabel}</TableCell>
                  <TableCell className="text-xs">{formatScoreCell(m.scores?.planner)}</TableCell>
                  <TableCell className="text-xs">{formatScoreCell(m.scores?.maker)}</TableCell>
                  <TableCell className="text-xs">{formatScoreCell(m.scores?.reviewer)}</TableCell>
                  <TableCell className="text-xs text-muted">{usageText}</TableCell>
                  <TableCell>
                    <Badge
                      variant={!m.enabled ? 'default' : m.configured ? 'success' : 'primary'}
                      size="sm"
                    >
                      {!m.enabled ? 'Kapalı' : m.configured ? 'Hazır' : 'Onaylı'}
                    </Badge>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}

      {/* Policy & Cloud Consent Gate (ADMIN) */}
      {user?.role === 'ADMIN' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredModels
            .filter((m) => m.id !== 'demo')
            .map((m) => {
              const consent = getConsentState(m);
              const blockedByConsent =
                Boolean(m.requiresConsent) &&
                !m.enabled &&
                !(consent.cloudConsent && consent.dataWarningAck);

              return (
                <Card key={m.id} padding="md" className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-semibold text-text">{m.label}</h3>
                      <p className="text-xs text-muted">
                        {m.costLabel} · Mevcut: {m.enabled ? 'Etkin' : 'Kapalı'}
                      </p>
                    </div>
                    <Button
                      variant={m.enabled ? 'secondary' : 'primary'}
                      size="sm"
                      disabled={blockedByConsent || policyMutation.isPending}
                      onClick={() => void handlePolicyToggle(m)}
                    >
                      {m.enabled ? 'Devre Dışı Bırak' : 'Etkinleştir'}
                    </Button>
                  </div>

                  {m.requiresConsent && (
                    <div className="space-y-2 rounded-md border border-warn/30 bg-warn/10 p-3 text-xs">
                      <p className="font-medium text-warn">
                        Bulut Onayı: {m.dataWarning || 'Görev bağlamı harici sağlayıcıya gönderilir.'}
                      </p>
                      <label className="flex items-center gap-2 text-text">
                        <input
                          type="checkbox"
                          checked={consent.dataWarningAck}
                          onChange={(e) =>
                            setConsentMap((prev) => ({
                              ...prev,
                              [m.id]: { ...consent, dataWarningAck: e.target.checked },
                            }))
                          }
                        />
                        Veri aktarımı uyarısını okudum ve onaylıyorum
                      </label>
                      <label className="flex items-center gap-2 text-text">
                        <input
                          type="checkbox"
                          checked={consent.cloudConsent}
                          onChange={(e) =>
                            setConsentMap((prev) => ({
                              ...prev,
                              [m.id]: { ...consent, cloudConsent: e.target.checked },
                            }))
                          }
                        />
                        Ücretsiz bulut erişimini açıkça onaylıyorum
                      </label>
                    </div>
                  )}
                </Card>
              );
            })}
        </div>
      )}
    </div>
  );
};
