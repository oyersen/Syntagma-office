import React, { useEffect, useMemo, useState } from 'react';
import { Download, Eye, FileText, FolderKanban, HardDrive, Plus } from 'lucide-react';
import { useOfficeState } from '@/api/office';
import {
  useAcceptProjectTask,
  useArtifacts,
  useCreateProject,
  useCreateProjectTask,
  useProjectDocument,
  useProjects,
  useRunProjectTask,
  useSaveProjectDocument,
} from '@/api/panels';
import { JobDetailModal } from '@/components/JobDetailModal';
import { Badge, Button, Card, Input, Select, useToast } from '@/components/ui';
import { formatTimeTr } from '@/lib/events';
import { cn } from '@/lib/utils';
import { useOfficeStore } from '@/store/officeStore';

type DeliveryTarget = 'ceo' | 'department' | 'single' | 'custom';
type ProjectTab = 'tasks' | 'docs';

export const ProjectsPage: React.FC = () => {
  const { activeOfficeId, user } = useOfficeStore();
  const { data: state } = useOfficeState(activeOfficeId);
  const { data: projects = [] } = useProjects(activeOfficeId);
  const { data: artifacts = [] } = useArtifacts(activeOfficeId);
  const createProject = useCreateProject(activeOfficeId);
  const createTask = useCreateProjectTask(activeOfficeId);
  const runTask = useRunProjectTask(activeOfficeId);
  const acceptTask = useAcceptProjectTask(activeOfficeId);
  const saveDocument = useSaveProjectDocument(activeOfficeId);
  const toast = useToast();

  const isAdmin = user?.role === 'ADMIN';
  const isWriter = user?.role !== 'VIEWER';
  const agents = state?.agents ?? [];
  const companies = state?.companies ?? [];
  const rooms = (state?.rooms ?? []) as Array<{ id: string; name: string }>;

  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [projName, setProjName] = useState('');
  const [projDesc, setProjDesc] = useState('');
  const [deliveryTarget, setDeliveryTarget] = useState<DeliveryTarget>('ceo');
  const [selectedDeptOrRoom, setSelectedDeptOrRoom] = useState('');
  const [selectedSingleAgent, setSelectedSingleAgent] = useState('');
  const [projAgents, setProjAgents] = useState<string[]>([]);

  const [activeTab, setActiveTab] = useState<ProjectTab>('tasks');
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskDepends, setTaskDepends] = useState<string[]>([]);
  const [detailJobId, setDetailJobId] = useState<string | null>(null);

  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const { data: docDetail } = useProjectDocument(selectedDocId, activeOfficeId);
  const [docPath, setDocPath] = useState('');
  const [docContent, setDocContent] = useState('');
  const [docVersion, setDocVersion] = useState<number | null>(null);
  const [confirmLive, setConfirmLive] = useState(false);

  const departmentChoices = useMemo(() => {
    const items: Array<{ value: string; label: string; agentIds: string[] }> = [];
    for (const r of rooms) {
      const matched = agents.filter((a) => a.room_id === r.id).map((a) => a.id);
      if (matched.length > 0) {
        items.push({ value: `room:${r.id}`, label: `Oda: ${r.name} (${matched.length})`, agentIds: matched });
      }
    }
    const depts = Array.from(new Set(agents.map((a) => a.department).filter(Boolean)));
    for (const dept of depts) {
      const matched = agents.filter((a) => a.department === dept).map((a) => a.id);
      items.push({ value: `dept:${dept}`, label: `Departman: ${dept} (${matched.length})`, agentIds: matched });
    }
    return items;
  }, [rooms, agents]);

  const ceoTeamIds = useMemo(() => {
    const preset = companies[0];
    if (preset?.members?.length) {
      return preset.members.map((m) => m.agent_id).filter((id) => agents.some((a) => a.id === id));
    }
    const planner = agents.find((a) => a.role === 'planner');
    const makers = agents.filter((a) => a.role === 'maker').slice(0, 6);
    const reviewer = agents.find((a) => a.role === 'reviewer');
    if (planner && makers.length > 0 && reviewer) {
      return [planner.id, ...makers.map((m) => m.id), reviewer.id];
    }
    return agents.slice(0, 8).map((a) => a.id);
  }, [companies, agents]);

  useEffect(() => {
    if (deliveryTarget === 'ceo') {
      setProjAgents(ceoTeamIds);
    } else if (deliveryTarget === 'department') {
      const choice =
        departmentChoices.find((c) => c.value === selectedDeptOrRoom) ?? departmentChoices[0];
      if (choice) {
        if (!selectedDeptOrRoom) setSelectedDeptOrRoom(choice.value);
        setProjAgents(choice.agentIds.slice(0, 8));
      } else {
        setProjAgents([]);
      }
    } else if (deliveryTarget === 'single') {
      const agentId = selectedSingleAgent || agents[0]?.id || '';
      if (!selectedSingleAgent && agentId) setSelectedSingleAgent(agentId);
      setProjAgents(agentId ? [agentId] : []);
    }
  }, [deliveryTarget, ceoTeamIds, departmentChoices, selectedDeptOrRoom, selectedSingleAgent, agents]);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === selectedProjectId) ?? projects[0] ?? null,
    [projects, selectedProjectId]
  );

  useEffect(() => {
    setSelectedDocId(null);
    setDocPath('');
    setDocContent('');
    setDocVersion(null);
  }, [activeProject?.id]);

  useEffect(() => {
    if (docDetail && docDetail.id === selectedDocId) {
      setDocPath(docDetail.path);
      setDocContent(docDetail.content);
      setDocVersion(docDetail.version);
    }
  }, [docDetail, selectedDocId]);

  const projectProgress = useMemo(() => {
    if (!activeProject) {
      return { done: 0, total: 0, pct: 0, statusLabel: 'Hazır', variant: 'default' as const };
    }
    const total = activeProject.tasks.length;
    const done = activeProject.tasks.filter((t) => t.status === 'done').length;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    const hasRunning = activeProject.tasks.some((t) => t.status === 'running');
    const hasReview = activeProject.tasks.some((t) => t.status === 'review');

    if (total > 0 && done === total) {
      return { done, total, pct, statusLabel: 'Tamamlandı', variant: 'success' as const };
    }
    if (hasRunning) {
      return { done, total, pct, statusLabel: 'Devam Ediyor', variant: 'primary' as const };
    }
    if (hasReview) {
      return { done, total, pct, statusLabel: 'İncelemede', variant: 'warning' as const };
    }
    return { done, total, pct, statusLabel: 'Hazır', variant: 'default' as const };
  }, [activeProject]);

  const defaultRunMode = useMemo<'autonomous' | 'manual'>(() => {
    if (!activeProject) return 'manual';
    const team = activeProject.agents
      .map((id) => agents.find((a) => a.id === id))
      .filter((a): a is NonNullable<typeof a> => Boolean(a));
    const isAutonomousTeam =
      team.length >= 3 &&
      team.length <= 8 &&
      team[0]?.role === 'planner' &&
      team[team.length - 1]?.role === 'reviewer' &&
      team.slice(1, -1).every((a) => a.role === 'maker');
    return isAutonomousTeam ? 'autonomous' : 'manual';
  }, [activeProject, agents]);

  const projectArtifacts = useMemo(() => {
    if (!activeProject) return [];
    const jobIds = new Set<string>();
    for (const t of activeProject.tasks) {
      if (t.run?.id) jobIds.add(t.run.id);
      if (t.accepted_job) jobIds.add(t.accepted_job);
    }
    return artifacts.filter((a) => a.job && jobIds.has(a.job));
  }, [activeProject, artifacts]);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (projAgents.length === 0) {
      toast.warning('En az 1 ajan seçmelisiniz.');
      return;
    }
    try {
      const res = await createProject.mutateAsync({
        name: projName.trim(),
        description: projDesc.trim(),
        agents: projAgents,
      });
      setSelectedProjectId(res.id);
      setProjName('');
      setProjDesc('');
      toast.success('Proje oluşturuldu.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Proje oluşturulamadı.');
    }
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject) return;
    try {
      await createTask.mutateAsync({
        projectId: activeProject.id,
        data: { title: taskTitle.trim(), description: taskDesc.trim(), depends: taskDepends },
      });
      setTaskTitle('');
      setTaskDesc('');
      setTaskDepends([]);
      toast.success('Proje görevi eklendi.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Görev eklenemedi.');
    }
  };

  const handleSaveDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject) return;
    try {
      const res = await saveDocument.mutateAsync({
        projectId: activeProject.id,
        data: { path: docPath.trim(), content: docContent, version: docVersion },
      });
      setSelectedDocId(res.id);
      toast.success('Proje belgesi kaydedildi.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Belge kaydedilemedi.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <FolderKanban className="h-5 w-5 text-accent" />
          <div>
            <h1 className="text-xl font-semibold text-text">Proje Çalışma Alanı & Takip Merkezi</h1>
            <p className="text-xs text-muted">
              Hibrit proje teslimi (Şirket CEO / Oda-Departman / Tek Ajan), görev ilerleyişi ve belgeler.
            </p>
          </div>
        </div>
        {projects.length > 0 && (
          <div className="w-64">
            <Select
              aria-label="Proje Seç"
              value={activeProject?.id ?? ''}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              options={projects.map((p) => ({ value: p.id, label: p.name }))}
            />
          </div>
        )}
      </div>

      {/* Hybrid Project Creation Form */}
      {isAdmin && (
        <Card padding="md" className="space-y-4">
          <h2 className="text-sm font-semibold text-text">Yeni Proje (Hibrit Teslim)</h2>
          <form onSubmit={(e) => void handleCreateProject(e)} className="space-y-3">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <Input
                label="Proje Adı"
                value={projName}
                onChange={(e) => setProjName(e.target.value)}
                required
              />
              <Input
                label="Açıklama"
                value={projDesc}
                onChange={(e) => setProjDesc(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {(
                [
                  ['ceo', "Şirket / CEO'ya Ver"],
                  ['department', 'Oda / Departmana Ver'],
                  ['single', 'Tek Ajana Ver'],
                  ['custom', 'Özel Çoklu Seçim'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setDeliveryTarget(key)}
                  className={cn(
                    'rounded-md border px-3 py-2 text-xs font-medium transition-colors',
                    deliveryTarget === key
                      ? 'border-accent bg-accent/15 text-accent'
                      : 'border-border bg-elevated/40 text-muted hover:text-text'
                  )}
                >
                  {label}
                </button>
              ))}
            </div>

            {deliveryTarget === 'department' && (
              <Select
                label="Oda / Departman Seç"
                value={selectedDeptOrRoom}
                onChange={(e) => setSelectedDeptOrRoom(e.target.value)}
                options={
                  departmentChoices.length > 0
                    ? departmentChoices.map((c) => ({ value: c.value, label: c.label }))
                    : [{ value: '', label: 'Tanımlı oda/departman yok' }]
                }
              />
            )}

            {deliveryTarget === 'single' && (
              <Select
                label="Ajan Seç"
                value={selectedSingleAgent}
                onChange={(e) => setSelectedSingleAgent(e.target.value)}
                options={agents.map((a) => ({ value: a.id, label: `${a.name} (${a.role})` }))}
              />
            )}

            {deliveryTarget === 'custom' && (
              <div className="flex flex-wrap gap-1.5">
                {agents.map((a) => {
                  const chosen = projAgents.includes(a.id);
                  return (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() =>
                        setProjAgents((prev) =>
                          chosen ? prev.filter((x) => x !== a.id) : [...prev, a.id]
                        )
                      }
                      className={cn(
                        'rounded border px-2.5 py-1 text-xs',
                        chosen
                          ? 'border-accent bg-accent/15 text-accent'
                          : 'border-border bg-elevated text-muted'
                      )}
                    >
                      {a.name} ({a.role})
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted">
                <span>Seçili Ekip ({projAgents.length}):</span>
                {projAgents.map((id) => (
                  <Badge key={id} variant="outline" size="sm">
                    {agents.find((a) => a.id === id)?.name ?? id}
                  </Badge>
                ))}
              </div>
              <Button type="submit" size="sm" isLoading={createProject.isPending}>
                <Plus className="mr-1.5 h-3.5 w-3.5" />
                Proje Oluştur
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Project Tracking Center */}
      {!activeProject ? (
        <Card padding="md">
          <p className="text-xs text-muted">Henüz proje bulunmuyor.</p>
        </Card>
      ) : (
        <div className="space-y-4">
          {/* Summary & Progress Card */}
          <Card padding="md" className="space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-semibold text-text">{activeProject.name}</h2>
                  <Badge variant={projectProgress.variant} size="sm">
                    {projectProgress.statusLabel}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-muted">
                  {activeProject.description || 'Açıklama yok.'}
                </p>
              </div>
              <div className="text-right text-xs">
                <span className="font-semibold text-accent">%{projectProgress.pct}</span>
                <span className="ml-1.5 text-muted">
                  ({projectProgress.done} / {projectProgress.total} görev)
                </span>
              </div>
            </div>

            <div className="h-2 w-full overflow-hidden rounded-full bg-elevated">
              <div
                className="h-full rounded-full bg-accent transition-all duration-300"
                style={{ width: `${projectProgress.pct}%` }}
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-muted">Atanan Ekip:</span>
              {activeProject.agents.map((id) => (
                <Badge key={id} variant="outline" size="sm">
                  {agents.find((a) => a.id === id)?.name ?? id}
                </Badge>
              ))}
              <Badge variant="default" size="sm">
                Varsayılan Mod: {defaultRunMode === 'autonomous' ? 'Otonom (AQE)' : 'Manuel'}
              </Badge>
            </div>
          </Card>

          {/* Tabs */}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('tasks')}
              className={cn(
                'rounded-md border px-3 py-1.5 text-xs font-medium transition-colors',
                activeTab === 'tasks'
                  ? 'border-accent bg-accent/15 text-accent'
                  : 'border-border bg-surface text-muted hover:text-text'
              )}
            >
              Görevler & İlerleyiş ({activeProject.tasks.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('docs')}
              className={cn(
                'rounded-md border px-3 py-1.5 text-xs font-medium transition-colors',
                activeTab === 'docs'
                  ? 'border-accent bg-accent/15 text-accent'
                  : 'border-border bg-surface text-muted hover:text-text'
              )}
            >
              İlgili Dokümanlar ({(activeProject.documents?.length ?? 0) + projectArtifacts.length})
            </button>
          </div>

          {activeTab === 'tasks' ? (
            <div className="space-y-4">
              {isAdmin && (
                <Card padding="md">
                  <form
                    onSubmit={(e) => void handleAddTask(e)}
                    className="grid grid-cols-1 gap-3 md:grid-cols-3"
                  >
                    <Input
                      label="Yeni Görev Başlığı"
                      value={taskTitle}
                      onChange={(e) => setTaskTitle(e.target.value)}
                      required
                    />
                    <Input
                      label="Görev Tanımı"
                      value={taskDesc}
                      onChange={(e) => setTaskDesc(e.target.value)}
                    />
                    <div className="flex flex-col justify-end gap-2">
                      {activeProject.tasks.length > 0 && (
                        <select
                          multiple
                          aria-label="Bağımlılıklar"
                          value={taskDepends}
                          onChange={(e) =>
                            setTaskDepends(Array.from(e.target.selectedOptions, (o) => o.value))
                          }
                          className="h-16 rounded border border-border bg-elevated p-1 text-xs text-text"
                        >
                          {activeProject.tasks.map((t) => (
                            <option key={t.id} value={t.id}>
                              Bağımlılık: {t.title}
                            </option>
                          ))}
                        </select>
                      )}
                      <Button type="submit" size="sm" isLoading={createTask.isPending}>
                        Görev Ekle
                      </Button>
                    </div>
                  </form>
                </Card>
              )}

              <div className="flex items-center justify-between gap-2 rounded-md border border-border bg-surface/60 px-3 py-2 text-xs">
                <label className="flex items-center gap-2 text-text">
                  <input
                    type="checkbox"
                    checked={confirmLive}
                    onChange={(e) => setConfirmLive(e.target.checked)}
                  />
                  Canlı model çağrısını onaylıyorum (Ollama / canlı sağlayıcılar için gerekli)
                </label>
              </div>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                {activeProject.tasks.map((task) => (
                  <Card key={task.id} padding="md" className="flex flex-col justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <strong className="text-sm text-text">{task.title}</strong>
                        <Badge variant={task.status === 'done' ? 'success' : 'default'} size="sm">
                          {task.status}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted">{task.description}</p>
                      {task.unmet.length > 0 && (
                        <p className="text-[11px] text-warn">
                          Bekleyen bağımlılık: {task.unmet.length} görev
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-2.5">
                      {task.run?.id && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setDetailJobId(task.run!.id)}
                        >
                          <Eye className="mr-1 h-3.5 w-3.5" />
                          Çıktıyı İncele
                        </Button>
                      )}
                      {isWriter && ['ready', 'retry', 'review'].includes(task.status) && (
                        <Button
                          size="sm"
                          onClick={() =>
                            void runTask.mutateAsync({
                              taskId: task.id,
                              data: {
                                expectedJob: task.run?.id ?? null,
                                mode: defaultRunMode,
                                confirmLive,
                                retryCompleted: task.run?.status === 'completed',
                              },
                            })
                          }
                        >
                          {task.run ? 'Yeniden Çalıştır' : 'Başlat'}
                        </Button>
                      )}
                      {isAdmin && task.status === 'review' && task.run?.status === 'completed' && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() =>
                            void acceptTask.mutateAsync({
                              taskId: task.id,
                              job: task.run!.id,
                              confirmDemo: Boolean(task.run?.demo),
                            })
                          }
                        >
                          Teslimi Kabul Et
                        </Button>
                      )}
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {/* Virtual Project Documents */}
              <Card padding="md" className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-accent" />
                    <h3 className="text-sm font-semibold text-text">Proje Sanal Belgeleri</h3>
                  </div>
                  {isAdmin && selectedDocId && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setSelectedDocId(null);
                        setDocPath('');
                        setDocContent('');
                        setDocVersion(null);
                      }}
                    >
                      Yeni Belge
                    </Button>
                  )}
                </div>

                {(activeProject.documents ?? []).length === 0 ? (
                  <p className="text-xs text-muted">Bu projede henüz sanal belge yok.</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {(activeProject.documents ?? []).map((doc) => (
                      <button
                        key={doc.id}
                        type="button"
                        onClick={() => setSelectedDocId(doc.id)}
                        className={cn(
                          'rounded border px-2.5 py-1 text-xs',
                          selectedDocId === doc.id
                            ? 'border-accent bg-accent/15 text-accent'
                            : 'border-border bg-elevated text-text hover:border-accent/40'
                        )}
                      >
                        {doc.path} · v{doc.version}
                      </button>
                    ))}
                  </div>
                )}

                {docDetail && selectedDocId === docDetail.id && (
                  <pre className="max-h-48 overflow-auto rounded-md border border-border bg-canvas p-3 text-xs text-text">
                    {docDetail.content}
                  </pre>
                )}

                {isAdmin && (
                  <form onSubmit={(e) => void handleSaveDoc(e)} className="space-y-2.5 border-t border-border pt-3">
                    <Input
                      label="Belge Yolu (.md / .txt)"
                      placeholder="docs/README.md"
                      value={docPath}
                      readOnly={Boolean(selectedDocId)}
                      onChange={(e) => setDocPath(e.target.value)}
                      required
                    />
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-text">Belge İçeriği</label>
                      <textarea
                        rows={4}
                        required
                        value={docContent}
                        onChange={(e) => setDocContent(e.target.value)}
                        className="w-full rounded-md border border-border bg-elevated p-2 text-xs text-text"
                      />
                    </div>
                    <Button type="submit" size="sm" isLoading={saveDocument.isPending}>
                      {selectedDocId ? 'Belgeyi Güncelle' : 'Belge Ekle'}
                    </Button>
                  </form>
                )}
              </Card>

              {/* Project-Linked Artifacts */}
              <Card padding="md" className="space-y-3">
                <div className="flex items-center gap-2">
                  <HardDrive className="h-4 w-4 text-accent" />
                  <h3 className="text-sm font-semibold text-text">Proje Çıktı Dosyaları (Artifacts)</h3>
                </div>
                {projectArtifacts.length === 0 ? (
                  <p className="text-xs text-muted">
                    Bu projenin görevleriyle eşleşen üretilmiş dosya bulunmuyor.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {projectArtifacts.map((f) => {
                      const href = `/api/artifacts/${encodeURIComponent(f.id)}${
                        activeOfficeId !== 'default'
                          ? `?officeId=${encodeURIComponent(activeOfficeId)}`
                          : ''
                      }`;
                      return (
                        <div
                          key={f.id}
                          className="flex items-center justify-between gap-2 rounded border border-border bg-elevated/40 p-2.5 text-xs"
                        >
                          <div className="min-w-0">
                            <strong className="block truncate text-text">{f.title}</strong>
                            <p className="text-[11px] text-muted">
                              {f.filename} · {f.bytes} bayt · {formatTimeTr(f.created)}
                            </p>
                          </div>
                          <a
                            href={href}
                            download={f.filename}
                            className="inline-flex shrink-0 items-center gap-1 rounded border border-border bg-surface px-2.5 py-1 text-xs font-medium text-accent hover:bg-elevated"
                          >
                            <Download className="h-3.5 w-3.5" />
                            İndir
                          </a>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card>
            </div>
          )}
        </div>
      )}

      <JobDetailModal jobId={detailJobId} onClose={() => setDetailJobId(null)} />
    </div>
  );
};

export const WorkspaceFilesPage: React.FC = () => {
  const { activeOfficeId } = useOfficeStore();
  const { data: artifacts = [], isLoading } = useArtifacts(activeOfficeId);

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2.5">
        <HardDrive className="h-5 w-5 text-accent" />
        <div>
          <h1 className="text-xl font-semibold text-text">Dosya Çalışma Alanı</h1>
          <p className="text-xs text-muted">
            Tamamlanmış görevlerden üretilen metin teslimleri ve SHA-256 doğrulama özetleri.
          </p>
        </div>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted">Dosyalar yükleniyor...</p>
      ) : artifacts.length === 0 ? (
        <Card padding="md">
          <p className="text-xs text-muted">Henüz üretilmiş dosya bulunmuyor.</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {artifacts.map((f) => {
            const href = `/api/artifacts/${encodeURIComponent(f.id)}${
              activeOfficeId !== 'default' ? `?officeId=${encodeURIComponent(activeOfficeId)}` : ''
            }`;
            return (
              <Card key={f.id} padding="md" className="flex items-center justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <strong className="block truncate text-sm text-text">{f.title}</strong>
                  <p className="text-xs text-muted">
                    {f.filename} · {f.bytes} bayt · {formatTimeTr(f.created)}
                  </p>
                  <p className="truncate text-[11px] text-muted">SHA-256: {f.sha256}</p>
                </div>
                <a
                  href={href}
                  download={f.filename}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-border bg-elevated px-3 py-1.5 text-xs font-medium text-accent hover:bg-elevated/80"
                >
                  <Download className="h-3.5 w-3.5" />
                  İndir
                </a>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};
