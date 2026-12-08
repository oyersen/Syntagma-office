import React, { useMemo, useState } from 'react';
import { Columns3, Play, Search, Table2 } from 'lucide-react';
import { useCancelJob, useCreateJob, useOfficeState } from '@/api/office';
import { JobDetailModal, jobStatusLabel, jobStatusVariant } from '@/components/JobDetailModal';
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
import { cn } from '@/lib/utils';
import { useOfficeStore } from '@/store/officeStore';
import type { JobRecord } from '@/types/common';

type ViewMode = 'kanban' | 'table';
type TableTab = 'all' | 'running' | 'queued' | 'completed';

const KANBAN_COLUMNS: Array<{ key: string; title: string; statuses: string[] }> = [
  { key: 'queued', title: 'Kuyrukta', statuses: ['queued'] },
  { key: 'running', title: 'Çalışıyor', statuses: ['running'] },
  { key: 'review_error', title: 'İnceleme / Hata', statuses: ['needs_review', 'failed', 'cancelled'] },
  { key: 'completed', title: 'Tamamlanan', statuses: ['completed'] },
];

export const TasksPage: React.FC = () => {
  const { activeOfficeId, user, taskDraftAgentIds, setTaskDraftAgents } = useOfficeStore();
  const { data: state } = useOfficeState(activeOfficeId);
  const createJobMutation = useCreateJob(activeOfficeId);
  const cancelJobMutation = useCancelJob(activeOfficeId);
  const toast = useToast();

  // Form state
  const [title, setTitle] = useState('');
  const [mode, setMode] = useState<'manual' | 'autonomous'>('manual');
  const [presetId, setPresetId] = useState('');
  const [allowConsult, setAllowConsult] = useState(false);
  const [confirmLive, setConfirmLive] = useState(false);
  const [exportFile, setExportFile] = useState(false);
  const [selectedMemoryIds, setSelectedMemoryIds] = useState<string[]>([]);
  const [memoryConfirm, setMemoryConfirm] = useState(false);
  const [mcpId, setMcpId] = useState('');
  const [mcpConfirm, setMcpConfirm] = useState(false);
  const [researchKey, setResearchKey] = useState('');
  const [researchConfirm, setResearchConfirm] = useState(false);

  // Right panel state
  const [viewMode, setViewMode] = useState<ViewMode>('kanban');
  const [tableTab, setTableTab] = useState<TableTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [detailJobId, setDetailJobId] = useState<string | null>(null);

  const agents = state?.agents ?? [];
  const companies = state?.companies ?? [];
  const jobs = state?.jobs ?? [];
  const canExport = Boolean(state?.tools?.some((t) => t.id === 'workspace.export' && t.enabled));

  const validDraftAgentIds = useMemo(
    () => taskDraftAgentIds.filter((id) => agents.some((a) => a.id === id)),
    [taskDraftAgentIds, agents]
  );

  const teamAgents = useMemo(
    () =>
      validDraftAgentIds
        .map((id) => agents.find((a) => a.id === id))
        .filter((a): a is NonNullable<typeof a> => Boolean(a)),
    [validDraftAgentIds, agents]
  );

  const researchOptions = useMemo(() => {
    const grants = state?.researchGrants ?? [];
    if (teamAgents.length === 0) return [];
    const seen = new Map<string, string>();
    for (const g of grants) {
      const allHave = teamAgents.every((a) =>
        grants.some((x) => x.agent_id === a.id && x.repo === g.repo && x.path === g.path && x.ref === g.ref)
      );
      if (allHave) {
        const key = JSON.stringify({ repo: g.repo, path: g.path, ref: g.ref });
        seen.set(key, `${g.repo}/${g.path} @ ${g.ref.slice(0, 8)}`);
      }
    }
    return Array.from(seen.entries()).map(([value, label]) => ({ value, label }));
  }, [state?.researchGrants, teamAgents]);

  const mcpOptions = useMemo(() => {
    const choices = state?.mcpChoices ?? [];
    return choices
      .filter((c) => !c.agents || teamAgents.every((a) => c.agents?.includes(a.id)))
      .map((c) => ({ value: c.id, label: c.label ?? c.id }));
  }, [state?.mcpChoices, teamAgents]);

  const memoryOptions = useMemo(() => {
    const memories = state?.memories ?? [];
    return memories.filter((m) => !m.agent_id || validDraftAgentIds.includes(m.agent_id));
  }, [state?.memories, validDraftAgentIds]);

  const isTeamValid = useMemo(() => {
    if (mode === 'autonomous') {
      return (
        teamAgents.length >= 3 &&
        teamAgents.length <= 8 &&
        teamAgents[0]?.role === 'planner' &&
        teamAgents[teamAgents.length - 1]?.role === 'reviewer' &&
        teamAgents.slice(1, -1).every((a) => a.role === 'maker')
      );
    }
    return teamAgents.length >= 1 && teamAgents.length <= 8;
  }, [mode, teamAgents]);

  const handlePresetChange = (nextPresetId: string) => {
    setPresetId(nextPresetId);
    const preset = companies.find((c) => c.id === nextPresetId);
    if (preset) {
      setTaskDraftAgents(preset.members.map((m) => m.agent_id));
      setMode('autonomous');
    }
  };

  const toggleAgent = (agentId: string) => {
    setPresetId('');
    const next = validDraftAgentIds.includes(agentId)
      ? validDraftAgentIds.filter((id) => id !== agentId)
      : [...validDraftAgentIds, agentId];
    setTaskDraftAgents(next);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !isTeamValid) return;

    const selectedMemories = memoryOptions
      .filter((m) => selectedMemoryIds.includes(m.id))
      .map((m) => ({ id: m.id, version: m.version ?? 1 }));

    try {
      await createJobMutation.mutateAsync({
        title: title.trim(),
        agents: validDraftAgentIds,
        mode,
        allowConsult: mode === 'manual' && allowConsult,
        contract: null,
        execution: null,
        mcp: mcpId ? { id: mcpId, confirm: mcpConfirm } : null,
        memory:
          selectedMemories.length > 0 ? { items: selectedMemories, confirm: memoryConfirm } : null,
        research: researchKey
          ? { source: JSON.parse(researchKey) as Record<string, unknown>, confirm: researchConfirm }
          : null,
        exportFile: canExport && exportFile,
        confirmLive,
      });
      setTitle('');
      setConfirmLive(false);
      setExportFile(false);
      toast.success('Görev kuyruğa alındı.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Görev oluşturulamadı.');
    }
  };

  const filteredJobs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return jobs.filter((job) => {
      if (q && !job.title.toLowerCase().includes(q) && !job.id.toLowerCase().includes(q)) {
        return false;
      }
      if (viewMode === 'table' && tableTab !== 'all' && job.status !== tableTab) {
        return false;
      }
      return true;
    });
  }, [jobs, searchQuery, viewMode, tableTab]);

  const canSubmit =
    user?.role !== 'VIEWER' &&
    Boolean(title.trim()) &&
    isTeamValid &&
    (state?.queued ?? 0) < 10 &&
    (!mcpId || mcpConfirm) &&
    (selectedMemoryIds.length === 0 || (selectedMemoryIds.length <= 3 && memoryConfirm)) &&
    (!researchKey || researchConfirm);

  return (
    <div className="flex h-full min-h-0 flex-col gap-4 lg:flex-row">
      {/* Left Panel: Compact New Job Form */}
      <Card padding="md" className="w-full shrink-0 overflow-y-auto lg:w-[340px]">
        <h1 className="text-base font-semibold text-text">Yeni Görev</h1>
        <p className="mt-0.5 text-xs text-muted">
          Kuyruk: {state?.queued ?? 0} · {state?.active ? '1 aktif görev' : 'Aktif görev yok'}
        </p>

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-3.5">
          <Input
            label="Görev Başlığı"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Örn: Haftalık durum özeti hazırla"
            required
          />

          <Select
            label="Çalışma Modu"
            value={mode}
            onChange={(e) => setMode(e.target.value as 'manual' | 'autonomous')}
            options={[
              { value: 'manual', label: 'Manuel' },
              { value: 'autonomous', label: 'Otonom (AQE)' },
            ]}
          />

          {companies.length > 0 && (
            <Select
              label="Hazır Şirket Ekibi"
              value={presetId}
              onChange={(e) => handlePresetChange(e.target.value)}
              options={[
                { value: '', label: 'Elle seç' },
                ...companies.map((c) => ({ value: c.id, label: c.name })),
              ]}
            />
          )}

          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-text">
              Yetkili Ajanlar ({validDraftAgentIds.length})
            </span>
            <p className="text-[11px] text-muted">
              {mode === 'autonomous'
                ? 'Otonom mod: 1 planlayıcı → 1–6 üretici → 1 denetçi.'
                : 'Manuel mod: 1–8 ajan seçin.'}
            </p>
            <div className="max-h-40 space-y-1 overflow-y-auto rounded-md border border-border bg-elevated/40 p-2">
              {agents.map((agent) => {
                const checked = validDraftAgentIds.includes(agent.id);
                return (
                  <label
                    key={agent.id}
                    className="flex cursor-pointer items-center justify-between rounded px-2 py-1 text-xs hover:bg-elevated"
                  >
                    <span className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleAgent(agent.id)}
                        className="rounded border-border bg-canvas text-accent focus:ring-accent"
                      />
                      <span className="text-text">{agent.name}</span>
                    </span>
                    <span className="text-[11px] text-muted">{agent.role}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <details className="rounded-md border border-border bg-elevated/30 p-2.5 text-xs">
            <summary className="cursor-pointer font-medium text-text">Gelişmiş İzinler</summary>
            <div className="mt-3 space-y-2.5">
              {mode === 'manual' && (
                <label className="flex items-center gap-2 text-muted">
                  <input
                    type="checkbox"
                    checked={allowConsult}
                    onChange={(e) => setAllowConsult(e.target.checked)}
                  />
                  Ajanlar arası danışmaya izin ver
                </label>
              )}

              <label className="flex items-center gap-2 text-muted">
                <input
                  type="checkbox"
                  checked={confirmLive}
                  onChange={(e) => setConfirmLive(e.target.checked)}
                />
                Canlı Model Onayı (confirmLive)
              </label>

              <label
                className={cn(
                  'flex items-center gap-2',
                  canExport ? 'text-muted' : 'cursor-not-allowed text-muted/50'
                )}
              >
                <input
                  type="checkbox"
                  disabled={!canExport}
                  checked={exportFile}
                  onChange={(e) => setExportFile(e.target.checked)}
                />
                TXT Dışa Aktarım
              </label>

              {memoryOptions.length > 0 && (
                <div className="space-y-1 border-t border-border pt-2">
                  <span className="block text-[11px] font-medium text-muted">
                    Hafıza (en fazla 3)
                  </span>
                  <div className="max-h-24 space-y-1 overflow-y-auto">
                    {memoryOptions.map((m) => (
                      <label key={m.id} className="flex items-center gap-2 text-muted">
                        <input
                          type="checkbox"
                          checked={selectedMemoryIds.includes(m.id)}
                          onChange={(e) => {
                            setMemoryConfirm(false);
                            setSelectedMemoryIds((prev) =>
                              e.target.checked ? [...prev, m.id] : prev.filter((x) => x !== m.id)
                            );
                          }}
                        />
                        <span className="truncate">{m.title ?? m.id}</span>
                      </label>
                    ))}
                  </div>
                  {selectedMemoryIds.length > 0 && (
                    <label className="flex items-center gap-2 text-warn">
                      <input
                        type="checkbox"
                        checked={memoryConfirm}
                        onChange={(e) => setMemoryConfirm(e.target.checked)}
                      />
                      Hafıza kullanımını onayla
                    </label>
                  )}
                </div>
              )}

              {mcpOptions.length > 0 && (
                <div className="space-y-1 border-t border-border pt-2">
                  <Select
                    label="MCP Aracı"
                    value={mcpId}
                    onChange={(e) => {
                      setMcpId(e.target.value);
                      setMcpConfirm(false);
                    }}
                    options={[{ value: '', label: 'Kullanma' }, ...mcpOptions]}
                  />
                  {mcpId && (
                    <label className="flex items-center gap-2 text-warn">
                      <input
                        type="checkbox"
                        checked={mcpConfirm}
                        onChange={(e) => setMcpConfirm(e.target.checked)}
                      />
                      MCP aracı erişimini onayla
                    </label>
                  )}
                </div>
              )}

              {researchOptions.length > 0 && (
                <div className="space-y-1 border-t border-border pt-2">
                  <Select
                    label="GitHub Kaynak"
                    value={researchKey}
                    onChange={(e) => {
                      setResearchKey(e.target.value);
                      setResearchConfirm(false);
                    }}
                    options={[{ value: '', label: 'Kaynak kullanma' }, ...researchOptions]}
                  />
                  {researchKey && (
                    <label className="flex items-center gap-2 text-warn">
                      <input
                        type="checkbox"
                        checked={researchConfirm}
                        onChange={(e) => setResearchConfirm(e.target.checked)}
                      />
                      GitHub kaynak okumasını onayla
                    </label>
                  )}
                </div>
              )}
            </div>
          </details>

          <Button
            type="submit"
            className="w-full"
            disabled={!canSubmit}
            isLoading={createJobMutation.isPending}
          >
            <Play className="mr-1.5 h-4 w-4" />
            Görevi Başlat
          </Button>
        </form>
      </Card>

      {/* Right Panel: Kanban / Table + Search & Filter */}
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3 py-2.5">
          <div className="relative flex-1 min-w-[180px] max-w-xs">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Görev ara..."
              className="h-8 w-full rounded-md border border-border bg-elevated pl-8 pr-3 text-xs text-text placeholder:text-muted focus:outline-none focus:ring-1 focus:ring-accent"
            />
          </div>

          <div className="flex items-center gap-1 rounded-md border border-border bg-elevated p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              className={cn(
                'inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors',
                viewMode === 'kanban' ? 'bg-accent/20 text-accent' : 'text-muted hover:text-text'
              )}
            >
              <Columns3 className="h-3.5 w-3.5" />
              Kanban
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={cn(
                'inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors',
                viewMode === 'table' ? 'bg-accent/20 text-accent' : 'text-muted hover:text-text'
              )}
            >
              <Table2 className="h-3.5 w-3.5" />
              Tablo
            </button>
          </div>
        </div>

        {viewMode === 'kanban' ? (
          <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
            {KANBAN_COLUMNS.map((col) => {
              const colJobs = filteredJobs.filter((j) => col.statuses.includes(j.status));
              return (
                <div
                  key={col.key}
                  className="flex min-h-0 flex-col rounded-lg border border-border bg-surface"
                >
                  <div className="flex items-center justify-between border-b border-border px-3 py-2">
                    <span className="text-xs font-semibold text-text">{col.title}</span>
                    <Badge size="sm">{colJobs.length}</Badge>
                  </div>
                  <div className="flex-1 space-y-2 overflow-y-auto p-2.5">
                    {colJobs.length === 0 ? (
                      <p className="py-6 text-center text-xs text-muted">Kayıt yok</p>
                    ) : (
                      colJobs.map((job: JobRecord) => (
                        <button
                          key={job.id}
                          type="button"
                          onClick={() => setDetailJobId(job.id)}
                          className="w-full rounded-md border border-border bg-elevated/60 p-2.5 text-left transition-colors hover:border-accent/50 hover:bg-elevated"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="line-clamp-2 text-xs font-medium text-text">
                              {job.title}
                            </span>
                            <Badge variant={jobStatusVariant(job.status)} size="sm">
                              {jobStatusLabel(job.status)}
                            </Badge>
                          </div>
                          <div className="mt-2 flex items-center justify-between text-[11px] text-muted">
                            <span>{job.mode === 'autonomous' ? 'Otonom' : 'Manuel'}</span>
                            <span>{formatTimeTr(job.created)}</span>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col gap-2">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['all', 'Tümü'],
                  ['running', 'Çalışıyor'],
                  ['queued', 'Kuyrukta'],
                  ['completed', 'Tamamlanan'],
                ] as const
              ).map(([tabKey, label]) => (
                <button
                  key={tabKey}
                  type="button"
                  onClick={() => setTableTab(tabKey)}
                  className={cn(
                    'rounded-md border px-2.5 py-1 text-xs font-medium transition-colors',
                    tableTab === tabKey
                      ? 'border-accent bg-accent/15 text-accent'
                      : 'border-border bg-surface text-muted hover:text-text'
                  )}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="min-h-0 flex-1 overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Başlık</TableHead>
                    <TableHead>Durum</TableHead>
                    <TableHead>Mod</TableHead>
                    <TableHead>Zaman</TableHead>
                    <TableHead className="text-right">İşlem</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredJobs.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center text-xs text-muted">
                        Görev bulunamadı.
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredJobs.map((job) => {
                      const canCancel =
                        user?.role !== 'VIEWER' &&
                        (job.status === 'queued' || job.status === 'running');
                      return (
                        <TableRow key={job.id}>
                          <TableCell className="font-medium">{job.title}</TableCell>
                          <TableCell>
                            <Badge variant={jobStatusVariant(job.status)} size="sm">
                              {jobStatusLabel(job.status)}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-xs text-muted">
                            {job.mode === 'autonomous' ? 'Otonom' : 'Manuel'}
                          </TableCell>
                          <TableCell className="text-xs text-muted">
                            {formatTimeTr(job.created)}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="inline-flex gap-1.5">
                              <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => setDetailJobId(job.id)}
                              >
                                Detay
                              </Button>
                              {canCancel && (
                                <Button
                                  variant="danger"
                                  size="sm"
                                  disabled={cancelJobMutation.isPending}
                                  onClick={() => void cancelJobMutation.mutateAsync(job.id)}
                                >
                                  İptal
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        )}
      </div>

      <JobDetailModal jobId={detailJobId} onClose={() => setDetailJobId(null)} />
    </div>
  );
};
