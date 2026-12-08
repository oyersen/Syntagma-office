import React, { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Crosshair, PanelRightClose, PanelRightOpen, Plus, UserPlus } from 'lucide-react';
import { useAdminUsage, useOfficeState } from '@/api/office';
import { OfficeCanvas, type OfficeCanvasHandle } from '@/components/OfficeCanvas';
import { Badge, Button, Card } from '@/components/ui';
import { formatEventLabel, formatTimeTr } from '@/lib/events';
import { cn } from '@/lib/utils';
import { useOfficeStore } from '@/store/officeStore';

export const OfficePage: React.FC = () => {
  const navigate = useNavigate();
  const canvasRef = useRef<OfficeCanvasHandle>(null);
  const {
    user,
    activeOfficeId,
    selectedAgentId,
    setSelectedAgentId,
    addTaskDraftAgent,
  } = useOfficeStore();

  const { data: state, isLoading } = useOfficeState(activeOfficeId);
  const { data: usage } = useAdminUsage(user?.role === 'ADMIN');
  const [drawerOpen, setDrawerOpen] = useState(true);

  const agents = state?.agents ?? [];
  const events = state?.events ?? [];
  const selectedAgent = useMemo(
    () => agents.find((a) => a.id === selectedAgentId) ?? null,
    [agents, selectedAgentId]
  );

  const agentNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const a of agents) map.set(a.id, a.name);
    return map;
  }, [agents]);

  const selectedAgentEvents = useMemo(() => {
    const filtered = selectedAgent
      ? events.filter((ev) => ev.actor === selectedAgent.id || ev.target === selectedAgent.id)
      : events;
    return filtered.slice(-12).reverse();
  }, [events, selectedAgent]);

  const latestAgentStatus = useMemo(() => {
    if (!selectedAgent) return '—';
    const lastEv = [...events]
      .reverse()
      .find((ev) => ev.actor === selectedAgent.id || ev.target === selectedAgent.id);
    return lastEv ? formatEventLabel(lastEv.kind) : 'Hazır';
  }, [events, selectedAgent]);

  const recentStream = useMemo(() => events.slice(-15).reverse(), [events]);

  const quotaLabel = useMemo(() => {
    if (usage) {
      return `${usage.liveCallsToday} / ${usage.dailyLiveLimit}`;
    }
    const configured = (state?.providers ?? []).filter((p) => p.configured).length;
    return `${configured} aktif sağlayıcı`;
  }, [usage, state?.providers]);

  const handleAddToTask = (agentId: string) => {
    addTaskDraftAgent(agentId);
    navigate('/tasks');
  };

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      {/* Top 4 KPI Strip (No Pause button) */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="grid flex-1 grid-cols-2 gap-3 sm:grid-cols-4">
          <Card padding="sm" className="flex flex-col justify-between">
            <span className="text-[11px] font-medium uppercase tracking-wider text-muted">Aktif Ajan</span>
            <span className="mt-1 text-xl font-semibold text-text">
              {isLoading ? '—' : agents.length}
            </span>
          </Card>
          <Card padding="sm" className="flex flex-col justify-between">
            <span className="text-[11px] font-medium uppercase tracking-wider text-muted">Aktif Görev</span>
            <span className="mt-1 text-xl font-semibold text-accent">
              {isLoading ? '—' : state?.active ? 1 : 0}
            </span>
          </Card>
          <Card padding="sm" className="flex flex-col justify-between">
            <span className="text-[11px] font-medium uppercase tracking-wider text-muted">Kuyrukta</span>
            <span className="mt-1 text-xl font-semibold text-warn">
              {isLoading ? '—' : (state?.queued ?? 0)}
            </span>
          </Card>
          <Card padding="sm" className="flex flex-col justify-between">
            <span className="text-[11px] font-medium uppercase tracking-wider text-muted">
              Günlük UTC Kota
            </span>
            <span className="mt-1 text-xl font-semibold text-text">{quotaLabel}</span>
          </Card>
        </div>

        <Button onClick={() => navigate('/tasks')} className="shrink-0">
          <Plus className="mr-1.5 h-4 w-4" />
          Yeni Görev
        </Button>
      </div>

      {/* Main 3D Scene + Collapsible Right Inspector Drawer */}
      <div className="flex min-h-0 flex-1 gap-3">
        <div className="min-w-0 flex-1">
          <OfficeCanvas
            ref={canvasRef}
            officeId={activeOfficeId}
            officeState={state}
            selectedAgentId={selectedAgentId}
            onSelectAgent={(id) => {
              setSelectedAgentId(id);
              setDrawerOpen(true);
            }}
          />
        </div>

        <aside
          style={{ width: drawerOpen ? 320 : 44 }}
          className="flex shrink-0 flex-col overflow-hidden rounded-lg border border-border bg-surface transition-[width] duration-150"
          aria-label="Ajan Denetçisi"
        >
          <div className="flex h-11 items-center justify-between border-b border-border px-2.5">
            {drawerOpen && (
              <span className="text-xs font-semibold uppercase tracking-wider text-muted">
                Ajan Denetçisi
              </span>
            )}
            <button
              type="button"
              onClick={() => setDrawerOpen((prev) => !prev)}
              className="mx-auto inline-flex h-7 w-7 items-center justify-center rounded text-muted hover:bg-elevated hover:text-text"
              aria-label={drawerOpen ? 'Denetçiyi daralt' : 'Denetçiyi genişlet'}
            >
              {drawerOpen ? (
                <PanelRightClose className="h-4 w-4" />
              ) : (
                <PanelRightOpen className="h-4 w-4" />
              )}
            </button>
          </div>

          {drawerOpen && (
            <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3">
              {/* Quick Agent Pills */}
              <div className="flex flex-wrap gap-1.5">
                {agents.map((agent) => (
                  <button
                    key={agent.id}
                    type="button"
                    onClick={() => setSelectedAgentId(agent.id)}
                    className={cn(
                      'rounded-full border px-2.5 py-1 text-xs font-medium transition-colors',
                      selectedAgentId === agent.id
                        ? 'border-accent bg-accent/15 text-accent'
                        : 'border-border bg-elevated text-muted hover:text-text'
                    )}
                  >
                    {agent.name}
                  </button>
                ))}
              </div>

              {/* Selected Agent Profile Card */}
              {selectedAgent ? (
                <div className="space-y-3 rounded-lg border border-border bg-elevated/50 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-sm font-semibold text-text">{selectedAgent.name}</h2>
                      <p className="text-xs text-muted">
                        {selectedAgent.department} · {selectedAgent.role}
                      </p>
                    </div>
                    <Badge variant="primary" size="sm">
                      {selectedAgent.prototype_version
                        ? `v${selectedAgent.prototype_version}`
                        : 'Yerel Ajan'}
                    </Badge>
                  </div>

                  <dl className="grid grid-cols-2 gap-x-2 gap-y-1.5 text-xs">
                    <dt className="text-muted">Masa</dt>
                    <dd className="truncate text-right text-text">{selectedAgent.desk || '—'}</dd>
                    <dt className="text-muted">Model</dt>
                    <dd className="truncate text-right text-text">{selectedAgent.provider}</dd>
                    <dt className="text-muted">Son Durum</dt>
                    <dd className="truncate text-right text-accent">{latestAgentStatus}</dd>
                  </dl>

                  <div className="flex gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      className="flex-1"
                      onClick={() => canvasRef.current?.focusSelected()}
                    >
                      <Crosshair className="mr-1.5 h-3.5 w-3.5" />
                      Kamerayı Odakla
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      className="flex-1"
                      onClick={() => handleAddToTask(selectedAgent.id)}
                    >
                      <UserPlus className="mr-1.5 h-3.5 w-3.5" />
                      Göreve Ekle
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="rounded-lg border border-dashed border-border p-4 text-center text-xs text-muted">
                  3D sahneden veya yukarıdaki listeden bir ajan seçin.
                </div>
              )}

              {/* Last 12 real events */}
              <div className="flex min-h-0 flex-1 flex-col">
                <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted">
                  Son Olaylar ({selectedAgentEvents.length})
                </h3>
                <div className="space-y-1.5 overflow-y-auto pr-1">
                  {selectedAgentEvents.length === 0 ? (
                    <p className="text-xs text-muted">Olay kaydı bulunmuyor.</p>
                  ) : (
                    selectedAgentEvents.map((ev) => (
                      <div
                        key={ev.seq}
                        className="rounded border border-border bg-canvas/60 px-2.5 py-1.5 text-xs"
                      >
                        <div className="flex items-center justify-between text-[11px] text-muted">
                          <span className="font-medium text-accent">{formatEventLabel(ev.kind)}</span>
                          <span>{formatTimeTr(ev.created)}</span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-muted">
                          {agentNameById.get(ev.actor ?? '') ?? 'Sistem'}
                          {ev.target ? ` → ${agentNameById.get(ev.target) ?? ev.target}` : ''}
                        </p>
                        {ev.text && <p className="mt-0.5 line-clamp-2 text-text">{ev.text}</p>}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* Bottom Horizontal Live Event Stream Strip */}
      <div className="flex h-12 shrink-0 items-center gap-3 overflow-x-auto rounded-lg border border-border bg-surface px-3">
        <span className="shrink-0 text-[11px] font-semibold uppercase tracking-wider text-accent">
          Canlı Akış
        </span>
        <div className="flex items-center gap-2">
          {recentStream.length === 0 ? (
            <span className="text-xs text-muted">Henüz canlı olay yok.</span>
          ) : (
            recentStream.map((ev) => (
              <div
                key={ev.seq}
                className="flex shrink-0 items-center gap-1.5 rounded border border-border bg-elevated/60 px-2.5 py-1 text-xs"
              >
                <span className="text-[11px] text-muted">{formatTimeTr(ev.created)}</span>
                <span className="font-medium text-text">
                  {agentNameById.get(ev.actor ?? '') ?? 'Sistem'}
                </span>
                <span className="text-accent">{formatEventLabel(ev.kind)}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
