import React, { useMemo, useState } from 'react';
import { Bot, Pencil, Plus, Trash2 } from 'lucide-react';
import {
  type AgentMutationPayload,
  useDeleteAgent,
  usePrototypes,
  useSaveAgent,
} from '@/api/admin';
import { useOfficeState } from '@/api/office';
import { Badge, Button, Card, Input, Modal, Select, useToast } from '@/components/ui';
import { useOfficeStore } from '@/store/officeStore';
import type { AgentRecord } from '@/types/common';

const ROLE_LABELS: Record<string, string> = {
  planner: 'Planlama',
  maker: 'Üretim',
  reviewer: 'Denetim',
};

export const AgentsPage: React.FC = () => {
  const { activeOfficeId, user } = useOfficeStore();
  const { data: state } = useOfficeState(activeOfficeId);
  const { data: prototypes = [] } = usePrototypes(user?.role === 'ADMIN');
  const saveMutation = useSaveAgent(activeOfficeId);
  const deleteMutation = useDeleteAgent(activeOfficeId);
  const toast = useToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingAgent, setEditingAgent] = useState<AgentRecord | null>(null);
  const [form, setForm] = useState<AgentMutationPayload>({
    name: '',
    department: 'Operasyon',
    role: 'maker',
    provider: 'demo',
    desk: '',
  });

  const agents = state?.agents ?? [];
  const providers = state?.providers ?? [];
  const desks = useMemo(
    () =>
      (state?.objects ?? []).filter(
        (o): o is { id: string; name: string; type: string } =>
          o.type === 'desk' && typeof o.id === 'string' && typeof o.name === 'string'
      ),
    [state?.objects]
  );

  const openCreateModal = () => {
    setEditingAgent(null);
    setForm({
      name: '',
      department: 'Operasyon',
      role: 'maker',
      provider: providers[0]?.id ?? 'demo',
      desk: desks[0]?.id ?? '',
    });
    setModalOpen(true);
  };

  const openEditModal = (agent: AgentRecord) => {
    setEditingAgent(agent);
    setForm({
      name: agent.name,
      department: agent.department,
      role: (agent.role as AgentMutationPayload['role']) || 'maker',
      provider: agent.provider,
      desk: agent.desk ?? desks[0]?.id ?? '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await saveMutation.mutateAsync({ id: editingAgent?.id, data: form });
      toast.success(editingAgent ? 'Ajan güncellendi.' : 'Yeni ajan oluşturuldu.');
      setModalOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Ajan kaydedilemedi.');
    }
  };

  const handleDelete = async (agent: AgentRecord) => {
    if (!window.confirm(`${agent.name} silinsin mi?`)) return;
    try {
      await deleteMutation.mutateAsync(agent.id);
      toast.success(`${agent.name} silindi.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Ajan silinemedi.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-text">Ajan Yönetimi</h1>
          <p className="text-xs text-muted">
            Aktif ofisteki ajanlar, masa atamaları ve model sağlayıcıları ({agents.length} ajan).
          </p>
        </div>
        <Button onClick={openCreateModal}>
          <Plus className="mr-1.5 h-4 w-4" />
          Yeni Ajan
        </Button>
      </div>

      {/* Agent Card Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {agents.map((agent) => (
          <Card key={agent.id} padding="md" className="flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-md border border-border bg-elevated text-accent">
                    <Bot className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-text">{agent.name}</h2>
                    <p className="text-xs text-muted">{agent.department}</p>
                  </div>
                </div>
                <Badge variant="primary" size="sm">
                  {agent.prototype_version ? `v${agent.prototype_version}` : 'Yerel Ajan'}
                </Badge>
              </div>

              <dl className="grid grid-cols-2 gap-y-1.5 text-xs">
                <dt className="text-muted">Rol</dt>
                <dd className="text-right text-text">{ROLE_LABELS[agent.role] ?? agent.role}</dd>
                <dt className="text-muted">Masa</dt>
                <dd className="truncate text-right text-text">{agent.desk || '—'}</dd>
                <dt className="text-muted">Model</dt>
                <dd className="truncate text-right text-accent">{agent.provider}</dd>
              </dl>
            </div>

            <div className="flex justify-end gap-2 border-t border-border pt-3">
              <Button variant="secondary" size="sm" onClick={() => openEditModal(agent)}>
                <Pencil className="mr-1.5 h-3.5 w-3.5" />
                Düzenle
              </Button>
              <Button
                variant="danger"
                size="sm"
                disabled={deleteMutation.isPending}
                onClick={() => void handleDelete(agent)}
              >
                <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                Sil
              </Button>
            </div>
          </Card>
        ))}
      </div>

      {/* Read-only / Managed Prototypes Summary */}
      <Card padding="md" className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-text">Ajan Prototipleri Özeti</h2>
            <p className="text-xs text-muted">Merkezi prototip kataloğu ve güncel sürümler.</p>
          </div>
          <Badge>{prototypes.length} prototip</Badge>
        </div>

        {prototypes.length === 0 ? (
          <p className="text-xs text-muted">Kayıtlı prototip bulunamadı.</p>
        ) : (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {prototypes.map((proto) => (
              <div
                key={proto.id}
                className="flex items-center justify-between rounded-md border border-border bg-elevated/40 px-3 py-2 text-xs"
              >
                <div>
                  <p className="font-medium text-text">{proto.name}</p>
                  <p className="text-[11px] text-muted">
                    {ROLE_LABELS[proto.role] ?? proto.role}
                    {proto.department ? ` · ${proto.department}` : ''}
                  </p>
                </div>
                <Badge variant={proto.archived ? 'default' : 'success'} size="sm">
                  v{proto.latest_version ?? 1}
                </Badge>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Create / Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingAgent ? 'Ajanı Düzenle' : 'Yeni Ajan Oluştur'}
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setModalOpen(false)}>
              İptal
            </Button>
            <Button
              type="submit"
              form="agent-form"
              size="sm"
              isLoading={saveMutation.isPending}
            >
              Kaydet
            </Button>
          </>
        }
      >
        <form id="agent-form" onSubmit={(e) => void handleSave(e)} className="space-y-3">
          <Input
            label="Ajan Adı"
            required
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          />
          <Input
            label="Departman"
            required
            value={form.department}
            onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))}
          />
          <Select
            label="Uzmanlık Rolü"
            value={form.role}
            onChange={(e) =>
              setForm((f) => ({ ...f, role: e.target.value as AgentMutationPayload['role'] }))
            }
            options={[
              { value: 'planner', label: 'Planlama' },
              { value: 'maker', label: 'Üretim' },
              { value: 'reviewer', label: 'Denetim' },
            ]}
          />
          <Select
            label="Model Sağlayıcısı"
            value={form.provider}
            onChange={(e) => setForm((f) => ({ ...f, provider: e.target.value }))}
            options={providers.map((p) => ({
              value: p.id,
              label: `${p.label}${p.model ? ` · ${p.model}` : ''}${p.configured ? '' : ' · kapalı'}`,
            }))}
          />
          <Select
            label="Masa"
            value={form.desk}
            onChange={(e) => setForm((f) => ({ ...f, desk: e.target.value }))}
            options={desks.map((d) => ({ value: d.id, label: d.name }))}
          />
        </form>
      </Modal>
    </div>
  );
};
