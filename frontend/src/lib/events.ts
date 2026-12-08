export const EVENT_KIND_LABELS: Record<string, string> = {
  'task.created': 'Yeni görev',
  'task.assigned': 'Görev atandı',
  'agent.working': 'Çalışıyor',
  'agent.output': 'Ajan çıktısı',
  'handoff.requested': 'Görev aktarımı',
  'message.sent': 'Mesaj gönderildi',
  'message.received': 'Mesaj alındı',
  'meeting.started': 'Toplantı başladı',
  'meeting.ended': 'Toplantı tamamlandı',
  'consult.requested': 'Destek isteği',
  'consult.response': 'Destek yanıtı',
  'consult.resumed': 'Göreve dönüş',
  'plan.created': 'CEO planı',
  'review.decision': 'Denetçi kararı',
  'revision.requested': 'Revizyon talebi',
  'review.unresolved': 'Denetim sonuçlanmadı',
  'deliverable.ready': 'Nihai teslim',
  'execution.started': 'Kod çalıştırılıyor',
  'execution.completed': 'Kod çıkışı alındı',
  'mcp.started': 'MCP çağrısı',
  'mcp.completed': 'MCP sonucu alındı',
  'memory.selected': 'Hafıza seçildi',
  'research.started': 'Kaynak okunuyor',
  'research.completed': 'Kaynak doğrulandı',
  'artifact.created': 'Dosya üretildi',
  'artifact.failed': 'Dosya üretilemedi',
  'task.needs_review': 'İnsan incelemesi gerekli',
  'task.completed': 'Tamamlandı',
  'task.failed': 'Başarısız',
  'task.cancelled': 'İptal edildi',
  'task.queue.cancelled': 'Kuyruktan çıkarıldı',
  'task.cancel.requested': 'İptal bekleniyor',
};

export function formatEventLabel(kind: string): string {
  return EVENT_KIND_LABELS[kind] ?? kind;
}

export function formatTimeTr(timestamp?: number | string | null): string {
  if (!timestamp) return '—';
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleTimeString('tr-TR');
}
