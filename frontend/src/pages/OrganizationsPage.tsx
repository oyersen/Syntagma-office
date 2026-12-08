import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Building2, Plus } from 'lucide-react';
import { useOfficesCatalog, useProjectsList } from '@/api/admin';
import { useOfficeState } from '@/api/office';
import { Badge, Button, Card } from '@/components/ui';
import { useOfficeStore } from '@/store/officeStore';

export const OrganizationsPage: React.FC = () => {
  const navigate = useNavigate();
  const { activeOfficeId, setActiveOffice, user } = useOfficeStore();
  const { data: state } = useOfficeState(activeOfficeId);
  const { data: offices = [] } = useOfficesCatalog();
  const { data: projects = [] } = useProjectsList(activeOfficeId);

  const activeOffice = offices.find((o) => o.id === activeOfficeId);
  const schemaLabel = typeof state?.schema === 'string' ? state.schema : 'v2-scoped';

  const handleOpenOffice = async (officeId: string) => {
    await setActiveOffice(officeId);
    navigate('/office');
  };

  return (
    <div className="space-y-6">
      {/* Active Office Context Bar */}
      <Card padding="md" className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-elevated text-accent">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-semibold text-text">
                {activeOffice?.name ?? 'Varsayılan Ofis'}
              </h1>
              <Badge variant="primary" size="sm">
                Şema: {schemaLabel}
              </Badge>
            </div>
            <p className="text-xs text-muted">
              Aktif çalışma alanı kimliği: <code>{activeOfficeId}</code>
            </p>
          </div>
        </div>

        {user?.role === 'ADMIN' && (
          <Button onClick={() => navigate('/company')}>
            <Plus className="mr-1.5 h-4 w-4" />
            Şirket Oluştur
          </Button>
        )}
      </Card>

      {/* 3 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card padding="sm">
          <span className="text-[11px] font-medium uppercase tracking-wider text-muted">
            Toplam Ofis
          </span>
          <p className="mt-1 text-2xl font-semibold text-text">{offices.length}</p>
        </Card>
        <Card padding="sm">
          <span className="text-[11px] font-medium uppercase tracking-wider text-muted">
            Aktif Ofis Ajanları
          </span>
          <p className="mt-1 text-2xl font-semibold text-accent">{state?.agents?.length ?? 0}</p>
        </Card>
        <Card padding="sm">
          <span className="text-[11px] font-medium uppercase tracking-wider text-muted">
            Aktif Ofis Projeleri
          </span>
          <p className="mt-1 text-2xl font-semibold text-text">{projects.length}</p>
        </Card>
      </div>

      {/* Office Card Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {offices.map((office) => {
          const isCurrent = office.id === activeOfficeId;
          return (
            <Card key={office.id} padding="md" className="flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-sm font-semibold text-text">{office.name}</h2>
                  <Badge variant={office.status === 'active' ? 'success' : 'default'} size="sm">
                    {office.status === 'active' ? 'Aktif' : office.status}
                  </Badge>
                </div>
                <p className="text-xs text-muted">
                  Ofis ID: <code>{office.id}</code>
                </p>
              </div>

              <div className="flex items-center justify-between border-t border-border pt-3">
                {isCurrent ? (
                  <Badge variant="primary" size="sm">
                    Seçili Ofis
                  </Badge>
                ) : (
                  <span className="text-xs text-muted">İzole çalışma alanı</span>
                )}
                <Button
                  variant={isCurrent ? 'secondary' : 'primary'}
                  size="sm"
                  onClick={() => void handleOpenOffice(office.id)}
                >
                  Çalışma Alanını Aç
                  <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                </Button>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
};
