import React, { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useAdminUsage, useOfficeState } from '@/api/office';
import {
  type AdminUserRecord,
  useAdminAudit,
  useAdminDashboard,
  useAdminUsers,
  useDeleteAdminUser,
  useProbeProvider,
  useProviderHealth,
  useSaveAdminUser,
  useSetDailyLiveLimit,
} from '@/api/panels';
import {
  Badge,
  Button,
  Card,
  Input,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useToast,
} from '@/components/ui';
import { formatTimeTr } from '@/lib/events';
import { useOfficeStore } from '@/store/officeStore';

export const DashboardPage: React.FC = () => {
  const { activeOfficeId, user } = useOfficeStore();
  const [days, setDays] = useState<7 | 30>(7);
  const { data, isLoading } = useAdminDashboard(activeOfficeId, days, user?.role === 'ADMIN');

  const totalJobs = data?.jobs.reduce((s, x) => s + x.n, 0) ?? 0;
  const completedJobs = data?.jobs.find((x) => x.status === 'completed')?.n ?? 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-text">Yönetici Kontrol Paneli</h1>
          <p className="text-xs text-muted">Anlık veritabanı raporu (UTC dönem bazlı).</p>
        </div>
        <div className="w-44">
          <Select
            aria-label="Rapor dönemi"
            value={String(days)}
            onChange={(e) => setDays(Number(e.target.value) as 7 | 30)}
            options={[
              { value: '7', label: 'Son 7 UTC günü' },
              { value: '30', label: 'Son 30 UTC günü' },
            ]}
          />
        </div>
      </div>

      {isLoading || !data ? (
        <p className="text-sm text-muted">Rapor yükleniyor...</p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Card padding="sm">
              <span className="text-[11px] uppercase text-muted">Oluşturulan Görev</span>
              <p className="mt-1 text-2xl font-semibold text-text">{totalJobs}</p>
            </Card>
            <Card padding="sm">
              <span className="text-[11px] uppercase text-muted">Tamamlanan</span>
              <p className="mt-1 text-2xl font-semibold text-ok">{completedJobs}</p>
            </Card>
            <Card padding="sm">
              <span className="text-[11px] uppercase text-muted">Model Çağrısı</span>
              <p className="mt-1 text-2xl font-semibold text-accent">{data.calls.attempts}</p>
            </Card>
            <Card padding="sm">
              <span className="text-[11px] uppercase text-muted">Dosya Çıktısı</span>
              <p className="mt-1 text-2xl font-semibold text-text">{data.artifacts}</p>
            </Card>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Ajan</TableHead>
                <TableHead>Departman</TableHead>
                <TableHead>Model</TableHead>
                <TableHead>Deneme</TableHead>
                <TableHead>Tamamlanan</TableHead>
                <TableHead>Canlı / Demo</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.agents.map((a, idx) => (
                <TableRow key={`${a.name}-${idx}`}>
                  <TableCell className="font-medium">{a.name}</TableCell>
                  <TableCell className="text-xs text-muted">{a.department}</TableCell>
                  <TableCell className="text-xs">{a.provider}</TableCell>
                  <TableCell>{a.attempts}</TableCell>
                  <TableCell>{a.completed}</TableCell>
                  <TableCell className="text-xs text-muted">
                    {a.live} / {a.demo}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </>
      )}
    </div>
  );
};

export const UsagePage: React.FC = () => {
  const { user } = useOfficeStore();
  const { data: usage, isLoading } = useAdminUsage(user?.role === 'ADMIN');
  const setLimit = useSetDailyLiveLimit();
  const toast = useToast();
  const [limitInput, setLimitInput] = useState('');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await setLimit.mutateAsync(Number(limitInput));
      toast.success('Günlük canlı çağrı sınırı güncellendi.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Sınır güncellenemedi.');
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-text">Kullanım & Limitler</h1>
        <p className="text-xs text-muted">
          UTC bugün: {usage ? `${usage.liveCallsToday} / ${usage.dailyLiveLimit}` : '—'} gerçek model çağrısı.
        </p>
      </div>

      <Card padding="md" className="max-w-md">
        <form onSubmit={(e) => void handleSave(e)} className="flex items-end gap-3">
          <Input
            label="Günlük Gerçek Çağrı Sınırı (0 = kapalı)"
            type="number"
            min={0}
            value={limitInput || String(usage?.dailyLiveLimit ?? 20)}
            onChange={(e) => setLimitInput(e.target.value)}
            required
          />
          <Button type="submit" isLoading={setLimit.isPending}>
            Kaydet
          </Button>
        </form>
      </Card>

      {isLoading ? (
        <p className="text-sm text-muted">Kullanım verisi yükleniyor...</p>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {(usage?.providers ?? []).map((p) => (
            <Card key={p.provider} padding="md">
              <strong className="text-sm text-text">{p.provider}</strong>
              <p className="mt-1 text-xs text-muted">
                {p.calls} çağrı · {p.measured} ölçümlü · girdi {p.input_tokens ?? 'bilinmiyor'} · çıktı{' '}
                {p.output_tokens ?? 'bilinmiyor'}
              </p>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export const UsersPage: React.FC = () => {
  const { user } = useOfficeStore();
  const { data: users = [] } = useAdminUsers(user?.role === 'ADMIN');
  const saveUser = useSaveAdminUser();
  const deleteUser = useDeleteAdminUser();
  const toast = useToast();

  const [editUser, setEditUser] = useState<AdminUserRecord | null>(null);
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'ADMIN' | 'OPERATOR' | 'VIEWER'>('VIEWER');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await saveUser.mutateAsync({
        id: editUser?.id,
        data: { name: name.trim(), ...(password ? { password } : {}), role },
      });
      setEditUser(null);
      setName('');
      setPassword('');
      setRole('VIEWER');
      toast.success('Kullanıcı kaydedildi.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Kullanıcı kaydedilemedi.');
    }
  };

  return (
    <div className="flex flex-col gap-5 lg:flex-row">
      <Card padding="md" className="w-full shrink-0 space-y-4 lg:w-[320px]">
        <h1 className="text-base font-semibold text-text">
          {editUser ? 'Kullanıcı Düzenle' : 'Yeni Kullanıcı'}
        </h1>
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
          <Input label="Kullanıcı Adı" value={name} onChange={(e) => setName(e.target.value)} required />
          <Input
            label={editUser ? 'Yeni Parola (opsiyonel)' : 'Parola (en az 12 karakter)'}
            type="password"
            minLength={12}
            required={!editUser}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <Select
            label="Rol"
            value={role}
            onChange={(e) => setRole(e.target.value as AdminUserRecord['role'])}
            options={[
              { value: 'ADMIN', label: 'ADMIN' },
              { value: 'OPERATOR', label: 'OPERATOR' },
              { value: 'VIEWER', label: 'VIEWER' },
            ]}
          />
          <Button type="submit" className="w-full" isLoading={saveUser.isPending}>
            Kaydet
          </Button>
        </form>
      </Card>

      <div className="min-w-0 flex-1 space-y-2">
        {users.map((u) => (
          <Card key={u.id} padding="sm" className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <strong className="text-sm text-text">{u.name}</strong>
              <Badge variant="primary" size="sm">
                {u.role}
              </Badge>
            </div>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setEditUser(u);
                  setName(u.name);
                  setPassword('');
                  setRole(u.role);
                }}
              >
                Düzenle
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={() => void deleteUser.mutateAsync(u.id)}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};

export const AuditPage: React.FC = () => {
  const { user } = useOfficeStore();
  const { data: rows = [], isLoading } = useAdminAudit(user?.role === 'ADMIN');

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold text-text">Denetim Kayıtları</h1>
      {isLoading ? (
        <p className="text-sm text-muted">Kayıtlar yükleniyor...</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Zaman</TableHead>
              <TableHead>Aktör</TableHead>
              <TableHead>İşlem</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r.seq}>
                <TableCell className="text-xs text-muted">{formatTimeTr(r.created)}</TableCell>
                <TableCell className="text-xs font-medium">{r.actor}</TableCell>
                <TableCell className="text-xs">{r.action}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
};

export const ProvidersPage: React.FC = () => {
  const { activeOfficeId, user } = useOfficeStore();
  const { data: state } = useOfficeState(activeOfficeId);
  const { data: healthList = [] } = useProviderHealth(user?.role === 'ADMIN');
  const probe = useProbeProvider();
  const toast = useToast();

  const providers = (state?.providers ?? []) as Array<{
    id: string;
    label: string;
    model?: string;
    configured?: boolean;
    probeSupported?: boolean;
  }>;

  const healthById = new Map(healthList.map((h) => [h.id, h.last]));

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold text-text">Model Sağlayıcıları</h1>
        <p className="text-xs text-muted">
          Metadata bağlantı kontrolü üretim yapmaz; model profilleri yerel .env dosyasında tanımlanır.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {providers.map((p) => {
          const last = healthById.get(p.id);
          return (
            <Card key={p.id} padding="md" className="space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <strong className="text-sm text-text">{p.label}</strong>
                  {p.model && <p className="text-xs text-muted">Model: {p.model}</p>}
                </div>
                <Badge variant={p.configured ? 'success' : 'default'} size="sm">
                  {p.configured ? 'Yapılandırılmış' : 'Kapalı'}
                </Badge>
              </div>
              {last && (
                <p className="text-xs text-accent">
                  Son kontrol: {last.status} · {formatTimeTr(last.checkedAt)}
                </p>
              )}
              {p.probeSupported && p.configured && (
                <Button
                  variant="secondary"
                  size="sm"
                  isLoading={probe.isPending}
                  onClick={() =>
                    void probe
                      .mutateAsync(p.id)
                      .then(() => toast.success(`${p.label} kontrol edildi.`))
                      .catch((e) => toast.error(e instanceof Error ? e.message : 'Hata'))
                  }
                >
                  Bağlantıyı Kontrol Et
                </Button>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
};
