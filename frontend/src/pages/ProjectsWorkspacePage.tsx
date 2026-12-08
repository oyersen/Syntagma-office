import React, { useMemo, useState } from 'react';
import { Download, FolderKanban, HardDrive, Plus } from 'lucide-react';
import { useOfficeState } from '@/api/office';
import {
  useAcceptProjectTask,
  useArtifacts,
  useCreateProject,
  useCreateProjectTask,
  useProjects,
  useRunProjectTask,
} from '@/api/panels';
import { Badge, Button, Card, Input, Select, useToast } from '@/components/ui';
import { formatTimeTr } from '@/lib/events';
import { useOfficeStore } from '@/store/officeStore';

export const ProjectsPage: React.FC = () => {
  const { activeOfficeId, user } = useOfficeStore();
  const { data: state } = useOfficeState(activeOfficeId);
  const { data: projects = [] } = useProjects(activeOfficeId);
  const createProject = useCreateProject(activeOfficeId);
  const createTask = useCreateProjectTask(activeOfficeId);
  const runTask = useRunProjectTask(activeOfficeId);
  const acceptTask = useAcceptProjectTask(activeOfficeId);
  const toast = useToast();

  const isAdmin = user?.role === 'ADMIN';
  const isWriter = user?.role !== 'VIEWER';
  const agents = state?.agents ?? [];

  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [projName, setProjName] = useState('');
  const [projDesc, setProjDesc] = useState('');
  const [projAgents, setProjAgents] = useState<string[]>([]);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskDepends, setTaskDepends] = useState<string[]>([]);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === selectedProjectId) ?? projects[0] ?? null,
    [projects, selectedProjectId]
  );

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await createProject.mutateAsync({
        name: projName.trim(),
        description: projDesc.trim(),
        agents: projAgents,
      });
      setSelectedProjectId(res.id);
      setProjName('');
      setProjDesc('');
      setProjAgents([]);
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <FolderKanban className="h-5 w-5 text-accent" />
          <div>
            <h1 className="text-xl font-semibold text-text">Proje Çalışma Alanı</h1>
            <p className="text-xs text-muted">Bağımlılık zincirli görevler, yürütme ve teslim onayı.</p>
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

      {isAdmin && (
        <Card padding="md">
          <form onSubmit={(e) => void handleCreateProject(e)} className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <Input
              label="Yeni Proje Adı"
              value={projName}
              onChange={(e) => setProjName(e.target.value)}
              required
            />
            <Input
              label="Açıklama"
              value={projDesc}
              onChange={(e) => setProjDesc(e.target.value)}
            />
            <div className="flex flex-col justify-end gap-2">
              <div className="flex flex-wrap gap-1">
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
                      className={`rounded border px-2 py-0.5 text-[11px] ${
                        chosen
                          ? 'border-accent bg-accent/15 text-accent'
                          : 'border-border bg-elevated text-muted'
                      }`}
                    >
                      {a.name}
                    </button>
                  );
                })}
              </div>
              <Button type="submit" size="sm" isLoading={createProject.isPending}>
                <Plus className="mr-1.5 h-3.5 w-3.5" />
                Proje Oluştur
              </Button>
            </div>
          </form>
        </Card>
      )}

      {!activeProject ? (
        <Card padding="md">
          <p className="text-xs text-muted">Henüz proje bulunmuyor.</p>
        </Card>
      ) : (
        <div className="space-y-4">
          <Card padding="md" className="space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-text">{activeProject.name}</h2>
              <Badge variant="primary">
                {activeProject.tasks.filter((t) => t.status === 'done').length} /{' '}
                {activeProject.tasks.length} tamamlandı
              </Badge>
            </div>
            <p className="text-xs text-muted">{activeProject.description || 'Açıklama yok.'}</p>
          </Card>

          {isAdmin && (
            <Card padding="md">
              <form onSubmit={(e) => void handleAddTask(e)} className="grid grid-cols-1 gap-3 md:grid-cols-3">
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

                <div className="flex justify-end gap-2 border-t border-border pt-2.5">
                  {isWriter && ['ready', 'retry', 'review'].includes(task.status) && (
                    <Button
                      size="sm"
                      onClick={() =>
                        void runTask.mutateAsync({
                          taskId: task.id,
                          data: {
                            expectedJob: task.run?.id ?? null,
                            mode: 'manual',
                            confirmLive: false,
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
      )}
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
