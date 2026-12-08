import React from 'react';
import { useCancelJob, useJobDetail } from '@/api/office';
import { Badge, Button, Modal } from '@/components/ui';
import { formatEventLabel, formatTimeTr } from '@/lib/events';
import { useOfficeStore } from '@/store/officeStore';

export interface JobDetailModalProps {
  jobId: string | null;
  onClose: () => void;
}

export function jobStatusVariant(status: string): 'default' | 'primary' | 'success' | 'warning' | 'danger' {
  if (status === 'completed') return 'success';
  if (status === 'running') return 'primary';
  if (status === 'queued' || status === 'needs_review') return 'warning';
  if (status === 'failed' || status === 'cancelled') return 'danger';
  return 'default';
}

export function jobStatusLabel(status: string): string {
  const map: Record<string, string> = {
    queued: 'Kuyrukta',
    running: 'Çalışıyor',
    completed: 'Tamamlandı',
    failed: 'Başarısız',
    cancelled: 'İptal Edildi',
    needs_review: 'İnceleme Gerekli',
  };
  return map[status] ?? status;
}

export const JobDetailModal: React.FC<JobDetailModalProps> = ({ jobId, onClose }) => {
  const { activeOfficeId, user } = useOfficeStore();
  const { data, isLoading, error } = useJobDetail(jobId, activeOfficeId);
  const cancelMutation = useCancelJob(activeOfficeId);

  const job = data?.job;
  const canCancel =
    Boolean(job) &&
    user?.role !== 'VIEWER' &&
    (job?.status === 'queued' || job?.status === 'running');

  const previewText = data?.contract
    ? JSON.stringify(data.contract, null, 2)
    : job?.deliverable || job?.output || job?.error || null;

  const handleCancel = async () => {
    if (!jobId) return;
    await cancelMutation.mutateAsync(jobId);
  };

  return (
    <Modal
      isOpen={Boolean(jobId)}
      onClose={onClose}
      title={job ? job.title : 'Görev Detayı'}
      description={job ? `Görev ID: ${job.id}` : undefined}
      maxWidth="2xl"
      footer={
        <>
          {canCancel && (
            <Button
              variant="danger"
              size="sm"
              isLoading={cancelMutation.isPending}
              onClick={() => void handleCancel()}
            >
              İptal Et
            </Button>
          )}
          <Button variant="secondary" size="sm" onClick={onClose}>
            Kapat
          </Button>
        </>
      }
    >
      {isLoading && <p className="text-sm text-muted">Görev detayları yükleniyor...</p>}
      {error && (
        <p className="rounded border border-danger/30 bg-danger/10 p-3 text-sm text-danger">
          {error instanceof Error ? error.message : 'Görev bilgisi alınamadı.'}
        </p>
      )}
      {data && job && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
            <Badge variant={jobStatusVariant(job.status)}>{jobStatusLabel(job.status)}</Badge>
            <span>Mod: {job.mode === 'autonomous' ? 'Otonom (AQE)' : 'Manuel'}</span>
            <span>Başlangıç: {formatTimeTr(job.created)}</span>
            {job.finished && <span>Bitiş: {formatTimeTr(job.finished)}</span>}
          </div>

          {data.profiles.length > 0 && (
            <div>
              <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-muted">
                Görev Ekibi
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {data.profiles.map((p) => (
                  <Badge key={`${p.position}-${p.agent_id}`} variant="outline" size="sm">
                    {p.name} · {p.role}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {previewText && (
            <div>
              <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-muted">
                {data.contract ? 'AQE Sözleşme / Ön İzleme' : 'Çıktı / Teslim'}
              </h3>
              <pre className="max-h-56 overflow-auto rounded-md border border-border bg-canvas p-3 text-xs text-text">
                {previewText}
              </pre>
            </div>
          )}

          <div>
            <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-muted">
              Zaman Çizelgesi ({data.events.length})
            </h3>
            {data.events.length === 0 ? (
              <p className="text-xs text-muted">Henüz olay kaydı yok.</p>
            ) : (
              <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                {data.events.map((ev) => (
                  <div
                    key={ev.seq}
                    className="rounded-md border border-border bg-elevated/40 px-3 py-2 text-xs"
                  >
                    <div className="flex items-center justify-between text-muted">
                      <span className="font-medium text-accent">{formatEventLabel(ev.kind)}</span>
                      <span>{formatTimeTr(ev.created)}</span>
                    </div>
                    {ev.text && <p className="mt-1 text-text">{ev.text}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
};
