import React from 'react';
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui';
import { useOfficeStore } from '@/store/officeStore';

export interface PlaceholderPageProps {
  id: string;
  heading: string;
  adminOnly?: boolean;
}

export const PlaceholderPage: React.FC<PlaceholderPageProps> = ({ id, heading, adminOnly }) => {
  const { activeOfficeId, offices, isLoadingState } = useOfficeStore();
  const activeOffice = offices.find((o) => o.id === activeOfficeId)?.name ?? 'Varsayılan Ofis';

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-text">{heading}</h1>
          <p className="mt-1 text-xs text-muted">
            Aktif ofis: <span className="text-text">{activeOffice}</span> · Görünüm kodu: <code>{id}</code>
          </p>
        </div>
        <div className="flex items-center gap-2">
          {adminOnly && <Badge variant="warning">ADMIN</Badge>}
          <Badge variant="default">{isLoadingState ? 'Yükleniyor' : 'FE-02 Hazır'}</Badge>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{heading}</CardTitle>
          <CardDescription>
            Bu görünüm FE-01 kabuk iskeleti kapsamında tanımlanmıştır. Sayfa içeriği FE-02 paketinde bağlanacaktır.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border border-dashed border-border bg-elevated/40 p-6 text-center text-sm text-muted">
            {heading} bileşeni yer tutucusu
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
