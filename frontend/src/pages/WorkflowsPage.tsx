import React, { useMemo, useState } from 'react';
import { CheckCircle2, Play, Plus, Save, Trash2 } from 'lucide-react';
import {
  type DagNode,
  type DagRunNodeResult,
  useRunDag,
  useSaveWorkflow,
  useValidateDag,
  useWorkflows,
} from '@/api/admin';
import { useOfficeState } from '@/api/office';
import { Badge, Button, Card, Input, Select, useToast } from '@/components/ui';
import { cn } from '@/lib/utils';
import { useOfficeStore } from '@/store/officeStore';

const INITIAL_NODES: DagNode[] = [
  { id: 'analiz', role: 'planner', task: 'Gereksinimleri çıkar', dependsOn: [] },
  { id: 'tasarim', role: 'maker', task: 'Veri şemasını tasarla', dependsOn: [] },
  { id: 'denetim', role: 'reviewer', task: 'Modülü birleştir ve denetle', dependsOn: ['analiz', 'tasarim'] },
];

export const WorkflowsPage: React.FC = () => {
  const { activeOfficeId, user } = useOfficeStore();
  const { data: state } = useOfficeState(activeOfficeId);
  const { data: savedWorkflows = [] } = useWorkflows(activeOfficeId);
  const saveMutation = useSaveWorkflow(activeOfficeId);
  const validateMutation = useValidateDag(activeOfficeId);
  const runMutation = useRunDag(activeOfficeId);
  const toast = useToast();

  const [nodes, setNodes] = useState<DagNode[]>(INITIAL_NODES);
  const [selectedNodeId, setSelectedNodeId] = useState<string>(INITIAL_NODES[0].id);
  const [templateName, setTemplateName] = useState('');
  const [selectedSavedId, setSelectedSavedId] = useState('');
  const [confirmLive, setConfirmLive] = useState(false);
  const [layers, setLayers] = useState<string[][]>([]);
  const [results, setResults] = useState<Record<string, DagRunNodeResult> | null>(null);

  const agents = state?.agents ?? [];
  const isViewer = user?.role === 'VIEWER';

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId) ?? nodes[0] ?? null,
    [nodes, selectedNodeId]
  );

  const displayLayers = useMemo(() => {
    if (layers.length > 0) return layers;
    return [nodes.filter((n) => n.dependsOn.length === 0).map((n) => n.id), nodes.filter((n) => n.dependsOn.length > 0).map((n) => n.id)].filter((l) => l.length > 0);
  }, [layers, nodes]);

  const handleLoadSaved = (id: string) => {
    setSelectedSavedId(id);
    const found = savedWorkflows.find((w) => w.id === id);
    if (found && Array.isArray(found.nodes) && found.nodes.length > 0) {
      setNodes(found.nodes);
      setSelectedNodeId(found.nodes[0].id);
      setLayers([]);
      setResults(null);
    }
  };

  const handleValidate = async () => {
    try {
      const res = await validateMutation.mutateAsync(nodes);
      setLayers(res.layers);
      toast.success('DAG yapısı geçerli.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'DAG doğrulama başarısız.');
    }
  };

  const handleRun = async () => {
    try {
      const res = await runMutation.mutateAsync({ nodes, concurrency: 4, confirmLive });
      if (res.results) setResults(res.results);
      toast.success('DAG çalıştırıldı.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'DAG çalıştırma başarısız.');
    }
  };

  const handleSaveTemplate = async () => {
    const clean = templateName.trim();
    if (!clean) {
      toast.warning('Şablon adı girin.');
      return;
    }
    try {
      const saved = await saveMutation.mutateAsync({ name: clean, nodes });
      setTemplateName('');
      setSelectedSavedId(saved.id);
      toast.success(`"${saved.name}" şablonu kaydedildi.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Şablon kaydedilemedi.');
    }
  };

  const updateSelectedNode = (patch: Partial<DagNode>) => {
    if (!selectedNode) return;
    setNodes((prev) =>
      prev.map((n) => {
        if (n.id !== selectedNode.id) return n;
        const updated = { ...n, ...patch };
        if (patch.id && patch.id !== selectedNode.id) {
          setSelectedNodeId(patch.id);
        }
        return updated;
      })
    );
  };

  const addNode = () => {
    const nextId = `adim-${nodes.length + 1}`;
    const newNode: DagNode = { id: nextId, role: 'maker', task: 'Yeni görev adımı', dependsOn: [] };
    setNodes((prev) => [...prev, newNode]);
    setSelectedNodeId(nextId);
  };

  const removeNode = (id: string) => {
    if (nodes.length <= 1) return;
    const next = nodes
      .filter((n) => n.id !== id)
      .map((n) => ({ ...n, dependsOn: n.dependsOn.filter((d) => d !== id) }));
    setNodes(next);
    if (selectedNodeId === id && next[0]) setSelectedNodeId(next[0].id);
  };

  return (
    <div className="flex h-full min-h-0 flex-col gap-4">
      {/* Top Toolbar */}
      <Card padding="sm" className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Kayıtlı şablon seç"
            value={selectedSavedId}
            onChange={(e) => handleLoadSaved(e.target.value)}
            className="h-8 rounded-md border border-border bg-elevated px-2.5 text-xs text-text focus:outline-none focus:ring-1 focus:ring-accent"
          >
            <option value="">Kayıtlı şablon seç...</option>
            {savedWorkflows.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name} ({w.nodes.length} düğüm)
              </option>
            ))}
          </select>

          <input
            type="text"
            value={templateName}
            onChange={(e) => setTemplateName(e.target.value)}
            placeholder="Yeni şablon adı"
            className="h-8 w-40 rounded-md border border-border bg-elevated px-2.5 text-xs text-text placeholder:text-muted focus:outline-none focus:ring-1 focus:ring-accent"
          />

          <Button
            variant="secondary"
            size="sm"
            disabled={isViewer}
            isLoading={saveMutation.isPending}
            onClick={() => void handleSaveTemplate()}
          >
            <Save className="mr-1.5 h-3.5 w-3.5" />
            Şablonu Kaydet
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-1.5 text-xs text-muted">
            <input
              type="checkbox"
              checked={confirmLive}
              onChange={(e) => setConfirmLive(e.target.checked)}
            />
            Canlı Model Onayı (confirmLive)
          </label>

          <Button
            variant="secondary"
            size="sm"
            isLoading={validateMutation.isPending}
            onClick={() => void handleValidate()}
          >
            <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
            Doğrula
          </Button>

          <Button
            variant="primary"
            size="sm"
            disabled={isViewer}
            isLoading={runMutation.isPending}
            onClick={() => void handleRun()}
          >
            <Play className="mr-1.5 h-3.5 w-3.5" />
            Akışı Çalıştır
          </Button>
        </div>
      </Card>

      {/* Split Layout: Parallel DAG Layers (Left) + Node Editor (Right) */}
      <div className="flex min-h-0 flex-1 flex-col gap-4 lg:flex-row">
        <Card padding="md" className="flex min-w-0 flex-1 flex-col gap-3 overflow-y-auto">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-base font-semibold text-text">Paralel DAG Katmanları</h1>
              <p className="text-xs text-muted">Katmanlar sırayla, aynı katmandaki düğümler paralel yürütülür.</p>
            </div>
            <Button variant="secondary" size="sm" onClick={addNode}>
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              Düğüm Ekle
            </Button>
          </div>

          <div className="flex flex-wrap items-start gap-4">
            {displayLayers.map((layerIds, idx) => (
              <div
                key={`layer-${idx}`}
                className="min-w-[220px] flex-1 space-y-2 rounded-lg border border-border bg-elevated/30 p-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-accent">
                    Katman {idx + 1}
                  </span>
                  <Badge size="sm">{layerIds.length} düğüm</Badge>
                </div>

                {layerIds.map((id) => {
                  const node = nodes.find((n) => n.id === id);
                  if (!node) return null;
                  const result = results?.[id];
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setSelectedNodeId(id)}
                      className={cn(
                        'w-full rounded-md border p-2.5 text-left transition-colors',
                        selectedNode?.id === id
                          ? 'border-accent bg-accent/10'
                          : 'border-border bg-surface hover:border-accent/40'
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-text">{node.id}</span>
                        <Badge variant={result ? 'success' : 'default'} size="sm">
                          {result ? result.status : node.agentId || node.role || 'genel'}
                        </Badge>
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs text-muted">{node.task}</p>
                      {node.dependsOn.length > 0 && (
                        <p className="mt-1.5 text-[11px] text-muted">
                          Bağımlılık: {node.dependsOn.join(', ')}
                        </p>
                      )}
                      {result?.output && (
                        <pre className="mt-2 max-h-24 overflow-auto rounded bg-canvas p-2 text-[11px] text-ok">
                          {result.output}
                        </pre>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </Card>

        {/* Right Node Editor */}
        <Card padding="md" className="w-full shrink-0 space-y-3 lg:w-[340px]">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-text">Düğüm Düzenleyici</h2>
            {selectedNode && nodes.length > 1 && (
              <Button
                variant="danger"
                size="sm"
                onClick={() => removeNode(selectedNode.id)}
                aria-label="Düğümü sil"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>

          {selectedNode ? (
            <div className="space-y-3">
              <Input
                label="Düğüm ID"
                value={selectedNode.id}
                onChange={(e) => updateSelectedNode({ id: e.target.value })}
              />

              <Select
                label="Atanan Ajan (Opsiyonel)"
                value={selectedNode.agentId ?? ''}
                onChange={(e) => updateSelectedNode({ agentId: e.target.value || undefined })}
                options={[
                  { value: '', label: 'Rol ile eşleştir' },
                  ...agents.map((a) => ({ value: a.id, label: `${a.name} (${a.role})` })),
                ]}
              />

              <Select
                label="Rol"
                value={selectedNode.role ?? 'maker'}
                onChange={(e) => updateSelectedNode({ role: e.target.value })}
                options={[
                  { value: 'planner', label: 'Planlama (planner)' },
                  { value: 'maker', label: 'Üretim (maker)' },
                  { value: 'reviewer', label: 'Denetim (reviewer)' },
                ]}
              />

              <Input
                label="Bağımlılıklar (virgülle ayırın)"
                value={selectedNode.dependsOn.join(', ')}
                onChange={(e) =>
                  updateSelectedNode({
                    dependsOn: e.target.value
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
                placeholder="analiz, tasarim"
              />

              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-text">Görev Tanımı</label>
                <textarea
                  rows={4}
                  value={selectedNode.task}
                  onChange={(e) => updateSelectedNode({ task: e.target.value })}
                  className="w-full rounded-md border border-border bg-elevated p-2.5 text-xs text-text focus:outline-none focus:ring-2 focus:ring-accent/60"
                />
              </div>
            </div>
          ) : (
            <p className="text-xs text-muted">Düzenlemek için bir düğüm seçin.</p>
          )}
        </Card>
      </div>
    </div>
  );
};
