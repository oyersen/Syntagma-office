import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Check, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  type CompanyPreviewPlan,
  createIsolatedOffice,
  createOfficeObject,
  installCompanyForOffice,
  previewCompanyForOffice,
  useCompanyTemplates,
  useInstallCompany,
  usePreviewCompany,
} from '@/api/admin';
import { Badge, Button, Card, Input, Select, useToast } from '@/components/ui';
import { cn } from '@/lib/utils';
import { useOfficeStore } from '@/store/officeStore';

const STEPS = [
  '1. Şirket & Sektör',
  '2. Ofis Önizleme',
  '3. Ekip Yapısı',
  '4. Özet & Kurulum',
];

const ROLE_LABELS: Record<string, string> = {
  planner: 'CEO / Planlama',
  maker: 'Uzman / Üretim',
  reviewer: 'Kalite / Denetim',
};

type WizardMode = 'new-company' | 'add-department';

export const CompanyWizardPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { activeOfficeId, setActiveOffice, user } = useOfficeStore();
  const { data: templates = [], isLoading } = useCompanyTemplates(user?.role === 'ADMIN');
  const previewMutation = usePreviewCompany(activeOfficeId);
  const installMutation = useInstallCompany(activeOfficeId);
  const toast = useToast();

  const [wizardMode, setWizardMode] = useState<WizardMode>('new-company');
  const [provider, setProvider] = useState<'demo' | 'ollama'>('demo');
  const [step, setStep] = useState(0);
  const [templateId, setTemplateId] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [plan, setPlan] = useState<CompanyPreviewPlan | null>(null);
  const [confirmInstall, setConfirmInstall] = useState(false);
  const [installingNew, setInstallingNew] = useState(false);

  const selectedTemplate = templates.find((t) => t.id === templateId) ?? null;

  const handleNextFromStep1 = async () => {
    if (!templateId) {
      toast.warning('Lütfen bir sektör şablonu seçin.');
      return;
    }
    const clean = companyName.trim();
    if (clean.length < 2 || clean.length > 40) {
      toast.warning('Şirket adı 2–40 karakter arasında olmalıdır.');
      return;
    }
    try {
      const nextPlan =
        wizardMode === 'new-company' && selectedTemplate
          ? {
              name: clean,
              templateId: selectedTemplate.id,
              room: {
                name: `${clean} · ${selectedTemplate.name}`,
                x: 6,
                z: 4,
                width: 4,
                depth: 4,
                doorSide: 'north',
                doorOffset: 0,
              },
              decor: { name: `${clean} · Bitki`, type: 'plant', x: 5, z: 3, rotation: 0 },
              desks: selectedTemplate.team.map((m, idx) => ({
                name: `${clean} · ${m.title}`,
                type: 'desk',
                x: -6 + idx * 3,
                z: 4,
                rotation: 0,
              })),
              team: selectedTemplate.team,
              example: selectedTemplate.example,
              fingerprint: '',
            }
          : await previewMutation.mutateAsync({ templateId, name: clean });
      setPlan(nextPlan);
      setConfirmInstall(false);
      setStep(1);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Önizleme oluşturulamadı.');
    }
  };

  const resetWizard = () => {
    setStep(0);
    setTemplateId('');
    setCompanyName('');
    setPlan(null);
    setConfirmInstall(false);
  };

  const handleInstall = async () => {
    if (!plan || !confirmInstall) return;

    if (wizardMode === 'add-department') {
      try {
        const res = await installMutation.mutateAsync({
          name: plan.name,
          templateId: plan.templateId,
          fingerprint: plan.fingerprint,
          provider,
          confirm: true,
        });
        toast.success(
          `"${res.name || plan.name}" departmanı/ekibi eklendi (${res.agentCount} ajan, ${res.roomCount} oda).`
        );
        resetWizard();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Kurulum başarısız.');
      }
      return;
    }

    // Model A: Yeni İzole Şirket Kur
    setInstallingNew(true);
    try {
      const { id: newOfficeId } = await createIsolatedOffice(plan.name);
      await createOfficeObject(newOfficeId, {
        name: 'Toplantı Masası',
        type: 'meeting',
        x: 0,
        z: -4,
        rotation: 0,
      });
      const freshPlan = await previewCompanyForOffice(newOfficeId, {
        templateId: plan.templateId,
        name: plan.name,
      });
      const res = await installCompanyForOffice(newOfficeId, {
        name: freshPlan.name,
        templateId: freshPlan.templateId,
        fingerprint: freshPlan.fingerprint,
        provider,
        confirm: true,
      });
      await queryClient.invalidateQueries({ queryKey: ['offices-catalog'] });
      await setActiveOffice(newOfficeId);
      toast.success(
        `"${res.name || freshPlan.name}" izole şirketi kuruldu ve aktif edildi (${res.agentCount} ajan, ${res.roomCount} oda).`
      );
      resetWizard();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Yeni izole şirket kurulumu başarısız.');
    } finally {
      setInstallingNew(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-text">Şirket Kurulumu (4 Adımlı Sihirbaz)</h1>
        <p className="text-xs text-muted">
          Model A kapsamında yeni izole şirket oluşturun veya mevcut şirkete departman/ekip ekleyin.
        </p>
      </div>

      {/* Stepper */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {STEPS.map((label, idx) => (
          <div
            key={label}
            className={cn(
              'rounded-md border px-3 py-2 text-xs font-medium',
              step === idx
                ? 'border-accent bg-accent/15 text-accent'
                : idx < step
                  ? 'border-ok/40 bg-ok/10 text-ok'
                  : 'border-border bg-surface text-muted'
            )}
          >
            {label}
          </div>
        ))}
      </div>

      <Card padding="lg" className="space-y-6">
        {step === 0 && (
          <div className="space-y-5">
            {/* Kurulum Modu Seçici */}
            <div className="space-y-2">
              <h2 className="text-sm font-semibold text-text">Kurulum Modu</h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => {
                    setWizardMode('new-company');
                    setPlan(null);
                  }}
                  className={cn(
                    'rounded-lg border p-3.5 text-left transition-colors',
                    wizardMode === 'new-company'
                      ? 'border-accent bg-accent/10'
                      : 'border-border bg-elevated/40 hover:border-accent/40'
                  )}
                >
                  <div className="flex items-center justify-between">
                    <strong className="text-xs font-semibold text-text">Yeni İzole Şirket Kur</strong>
                    {wizardMode === 'new-company' && (
                      <Badge variant="primary" size="sm">
                        Varsayılan
                      </Badge>
                    )}
                  </div>
                  <p className="mt-1 text-[11px] text-muted">
                    Ayrı izole şirket/ofis alanı, toplantı masası, oda ve ekip kurar; kurulum sonrası otomatik geçer.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setWizardMode('add-department');
                    setPlan(null);
                  }}
                  className={cn(
                    'rounded-lg border p-3.5 text-left transition-colors',
                    wizardMode === 'add-department'
                      ? 'border-accent bg-accent/10'
                      : 'border-border bg-elevated/40 hover:border-accent/40'
                  )}
                >
                  <strong className="text-xs font-semibold text-text">
                    Mevcut Şirkete Departman/Ekip Ekle
                  </strong>
                  <p className="mt-1 text-[11px] text-muted">
                    Seçili aktif şirkete mevcut kayıtları silmeden yeni oda ve ekip ekler.
                  </p>
                </button>
              </div>
            </div>

            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-text">Sektör Şablonu Seçin</h2>
              {isLoading ? (
                <p className="text-xs text-muted">Şablonlar yükleniyor...</p>
              ) : (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {templates.map((tpl) => {
                    const chosen = tpl.id === templateId;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => {
                          setTemplateId(tpl.id);
                          setPlan(null);
                        }}
                        className={cn(
                          'flex flex-col justify-between rounded-lg border p-4 text-left transition-colors',
                          chosen
                            ? 'border-accent bg-accent/10'
                            : 'border-border bg-elevated/40 hover:border-accent/50'
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <strong className="text-sm text-text">{tpl.name}</strong>
                          {chosen && (
                            <Badge variant="primary" size="sm">
                              <Check className="mr-1 h-3 w-3" />
                              Seçili
                            </Badge>
                          )}
                        </div>
                        <p className="mt-1.5 text-xs text-muted">{tpl.description}</p>
                        <span className="mt-3 text-[11px] text-accent">
                          {tpl.team.length} ajan · 1 oda
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <Select
              label="Varsayılan Ajan Sağlayıcısı"
              value={provider}
              onChange={(e) => setProvider(e.target.value === 'ollama' ? 'ollama' : 'demo')}
              options={[
                { value: 'demo', label: 'Demo (Ücretsiz Yerel Simülasyon)' },
                { value: 'ollama', label: 'Ollama (Yerel Canlı Model)' },
              ]}
            />

            <Input
              label={wizardMode === 'new-company' ? 'Yeni Şirket Adı' : 'Departman / Ekip Adı'}
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="Örn: Acme Studio"
              maxLength={40}
            />
          </div>
        )}

        {step === 1 && plan && (
          <div className="space-y-4">
            <h2 className="text-sm font-semibold text-text">
              Ofis Yerleşim Önizlemesi · {plan.name}
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-md border border-border bg-elevated/40 p-3 text-xs space-y-1">
                <p className="font-semibold text-accent">Yeni Oda</p>
                <p className="text-text">{plan.room.name}</p>
                <p className="text-muted">
                  Konum: ({plan.room.x}, {plan.room.z}) · Boyut: {plan.room.width}×{plan.room.depth} · Kapı: {plan.room.doorSide}
                </p>
              </div>
              <div className="rounded-md border border-border bg-elevated/40 p-3 text-xs space-y-1">
                <p className="font-semibold text-accent">Mobilya & Masalar</p>
                {wizardMode === 'new-company' && (
                  <p className="text-text">Varsayılan Toplantı Masası: (0, -4) · 0°</p>
                )}
                {plan.desks.map((d, i) => (
                  <p key={i} className="text-muted">
                    {d.name}: ({d.x}, {d.z}) · {d.rotation}°
                  </p>
                ))}
              </div>
            </div>
          </div>
        )}

        {step === 2 && plan && (
          <div className="space-y-4">
            <h2 className="text-sm font-semibold text-text">
              Kurulacak Ekip ({plan.team.length} Ajan)
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {plan.team.map((member, idx) => (
                <div
                  key={idx}
                  className="rounded-md border border-border bg-elevated/40 p-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <strong className="text-text">{member.title}</strong>
                    <Badge variant="primary" size="sm">
                      {ROLE_LABELS[member.role] ?? member.role}
                    </Badge>
                  </div>
                  {member.department && <p className="text-muted">{member.department}</p>}
                  {member.brief && <p className="text-muted/90">{member.brief}</p>}
                </div>
              ))}
            </div>
          </div>
        )}

        {step === 3 && plan && (
          <div className="space-y-4">
            <h2 className="text-sm font-semibold text-text">Özet & Onaylı Kurulum</h2>
            <div className="rounded-md border border-border bg-elevated/40 p-4 text-xs space-y-1.5">
              <p>
                <span className="text-muted">Mod:</span>{' '}
                <strong className="text-accent">
                  {wizardMode === 'new-company'
                    ? 'Yeni İzole Şirket Kur'
                    : 'Mevcut Şirkete Departman/Ekip Ekle'}
                </strong>
              </p>
              <p>
                <span className="text-muted">Şirket:</span>{' '}
                <strong className="text-text">{plan.name}</strong> ({selectedTemplate?.name})
              </p>
              <p>
                <span className="text-muted">Oda:</span> {plan.room.name} ({plan.room.x}, {plan.room.z})
              </p>
              <p>
                <span className="text-muted">Ekip:</span> {plan.team.length} ajan · {plan.desks.length} masa
              </p>
              <p>
                <span className="text-muted">Önizleme Parmak İzi (fingerprint):</span>{' '}
                <code className="text-accent">{plan.fingerprint}</code>
              </p>
            </div>

            <label className="flex items-center gap-2 text-xs text-text">
              <input
                type="checkbox"
                checked={confirmInstall}
                onChange={(e) => setConfirmInstall(e.target.checked)}
              />
              {wizardMode === 'new-company'
                ? 'Yeni izole şirket alanı oluşturulmasını ve kurulum sonrası geçiş yapılmasını onaylıyorum.'
                : 'Önizlemedeki eklemeleri onaylıyorum. Mevcut kayıtlar korunacaktır.'}
            </label>
          </div>
        )}

        {/* Wizard Footer Navigation */}
        <div className="flex items-center justify-between border-t border-border pt-4">
          <Button
            variant="secondary"
            size="sm"
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
          >
            <ChevronLeft className="mr-1 h-4 w-4" />
            Geri
          </Button>

          {step === 0 && (
            <Button
              size="sm"
              isLoading={previewMutation.isPending}
              onClick={() => void handleNextFromStep1()}
            >
              Önizlemeye Geç
              <ChevronRight className="ml-1 h-4 w-4" />
            </Button>
          )}
          {step === 1 && (
            <Button size="sm" onClick={() => setStep(2)}>
              Ekip Yapısı
              <ChevronRight className="ml-1 h-4 w-4" />
            </Button>
          )}
          {step === 2 && (
            <Button size="sm" onClick={() => setStep(3)}>
              Özete Geç
              <ChevronRight className="ml-1 h-4 w-4" />
            </Button>
          )}
          {step === 3 && (
            <Button
              size="sm"
              disabled={!confirmInstall}
              isLoading={installMutation.isPending || installingNew}
              onClick={() => void handleInstall()}
            >
              <Check className="mr-1.5 h-4 w-4" />
              {wizardMode === 'new-company' ? 'İzole Şirketi Kur' : 'Şirketi Kur'}
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
};
