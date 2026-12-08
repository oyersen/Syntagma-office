import React, { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useOfficeState } from '@/api/office';
import {
  useAdminExecution,
  useAdminMcp,
  useAdminMemory,
  useDeleteMemory,
  useRevokeExecutionPreset,
  useRevokeMcpPreset,
  useSaveMemory,
  useSaveResearchGrant,
  useToggleIntegration,
} from '@/api/panels';
import { Badge, Button, Card, Input, Select, useToast } from '@/components/ui';
import { useOfficeStore } from '@/store/officeStore';

export type IntegrationSection = 'integrations' | 'memory' | 'mcp' | 'execution';

interface IntegrationsPageProps {
  initialSection?: IntegrationSection;
}

interface ExtendedTool {
  id: string;
  name?: string;
  description?: string;
  implemented?: boolean;
  enabled: boolean;
  perAgent?: boolean;
}

export const IntegrationsPage: React.FC<IntegrationsPageProps> = ({
  initialSection = 'integrations',
}) => {
  const { activeOfficeId, user } = useOfficeStore();
  const isAdmin = user?.role === 'ADMIN';
  const { data: state } = useOfficeState(activeOfficeId);
  const toggleIntegration = useToggleIntegration(activeOfficeId);
  const saveResearch = useSaveResearchGrant(activeOfficeId);
  const { data: memories = [] } = useAdminMemory(activeOfficeId, '', isAdmin);
  const saveMemory = useSaveMemory(activeOfficeId);
  const deleteMemory = useDeleteMemory(activeOfficeId);
  const { data: mcpData } = useAdminMcp(activeOfficeId, isAdmin);
  const revokeMcp = useRevokeMcpPreset(activeOfficeId);
  const { data: execData } = useAdminExecution(activeOfficeId, isAdmin);
  const revokeExec = useRevokeExecutionPreset(activeOfficeId);
  const toast = useToast();

  const [drawerSection, setDrawerSection] = useState<IntegrationSection>(initialSection);

  // GitHub Research form
  const agents = state?.agents ?? [];
  const [researchAgentId, setResearchAgentId] = useState('');
  const [repo, setRepo] = useState('');
  const [filePath, setFilePath] = useState('');
  const [refSha, setRefSha] = useState('');

  // Memory form
  const [memTitle, setMemTitle] = useState('');
  const [memContent, setMemContent] = useState('');

  const tools = (state?.tools ?? []) as ExtendedTool[];
  const grants = state?.researchGrants ?? [];

  const handleToggleTool = async (tool: ExtendedTool) => {
    try {
      await toggleIntegration.mutateAsync(!tool.enabled);
      toast.success('Araç politikası güncellendi.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Araç güncellenemedi.');
    }
  };

  const handleSaveResearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetAgent = researchAgentId || agents[0]?.id;
    if (!targetAgent) return;
    try {
      await saveResearch.mutateAsync({
        agentId: targetAgent,
        enabled: true,
        source: { repo: repo.trim(), path: filePath.trim(), ref: refSha.trim() },
      });
      toast.success('GitHub kaynak izni kaydedildi.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Kaynak izni kaydedilemedi.');
    }
  };

  const handleSaveMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await saveMemory.mutateAsync({ title: memTitle.trim(), content: memContent.trim() });
      setMemTitle('');
      setMemContent('');
      toast.success('Hafıza kaydı eklendi.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Hafıza kaydedilemedi.');
    }
  };

  return (
    <div className="flex flex-col gap-5 lg:flex-row">
      {/* Left: Integration Cards */}
      <div className="min-w-0 flex-1 space-y-4">
        <div>
          <h1 className="text-xl font-semibold text-text">Entegrasyon Merkezi</h1>
          <p className="text-xs text-muted">
            Araçlar varsayılan olarak kapalıdır. İzinler ofis bazlıdır ve sunucuda doğrulanır.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {tools.map((tool) => (
            <Card key={tool.id} padding="md" className="flex flex-col justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-sm text-text">{tool.name ?? tool.id}</strong>
                  <Badge variant={tool.enabled ? 'success' : 'default'} size="sm">
                    {tool.implemented === false ? 'Planlandı' : tool.enabled ? 'Açık' : 'Kapalı'}
                  </Badge>
                </div>
                {tool.description && <p className="text-xs text-muted">{tool.description}</p>}
              </div>

              <div className="flex justify-end border-t border-border pt-2.5">
                <Button
                  variant={tool.enabled ? 'secondary' : 'primary'}
                  size="sm"
                  disabled={tool.implemented === false || Boolean(tool.perAgent) || toggleIntegration.isPending}
                  onClick={() => void handleToggleTool(tool)}
                >
                  {tool.perAgent
                    ? 'Ajan Bazlı İzin'
                    : tool.enabled
                      ? 'Kapat'
                      : 'Etkinleştir'}
                </Button>
              </div>
            </Card>
          ))}
        </div>

        {/* Section Switcher Cards */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {(
            [
              ['integrations', 'GitHub Kaynak'],
              ['memory', `Ajan Hafızası (${memories.length})`],
              ['mcp', `MCP Araçları (${mcpData?.presets?.length ?? 0})`],
              ['execution', `Kod Yürütme (${execData?.presets?.length ?? 0})`],
            ] as const
          ).map(([sec, label]) => (
            <button
              key={sec}
              type="button"
              onClick={() => setDrawerSection(sec)}
              className={`rounded-lg border p-3 text-left text-xs font-medium transition-colors ${
                drawerSection === sec
                  ? 'border-accent bg-accent/10 text-accent'
                  : 'border-border bg-surface text-muted hover:text-text'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Right: Contextual Settings Drawer */}
      <Card padding="md" className="w-full shrink-0 space-y-4 lg:w-[360px]">
        {drawerSection === 'integrations' && (
          <>
            <h2 className="text-sm font-semibold text-text">GitHub Kaynak İzinleri</h2>
            <form onSubmit={(e) => void handleSaveResearch(e)} className="space-y-3">
              <Select
                label="Ajan"
                value={researchAgentId || agents[0]?.id || ''}
                onChange={(e) => setResearchAgentId(e.target.value)}
                options={agents.map((a) => ({ value: a.id, label: a.name }))}
              />
              <Input
                label="Repository"
                placeholder="owner/repository"
                value={repo}
                onChange={(e) => setRepo(e.target.value)}
                required
              />
              <Input
                label="Dosya Yolu"
                placeholder="README.md"
                value={filePath}
                onChange={(e) => setFilePath(e.target.value)}
                required
              />
              <Input
                label="Commit SHA (40 karakter)"
                minLength={40}
                maxLength={40}
                value={refSha}
                onChange={(e) => setRefSha(e.target.value)}
                required
              />
              <Button type="submit" size="sm" className="w-full" isLoading={saveResearch.isPending}>
                İzni Kaydet
              </Button>
            </form>

            <div className="space-y-2 border-t border-border pt-3">
              {grants.map((g) => (
                <div
                  key={g.agent_id}
                  className="flex items-center justify-between rounded border border-border bg-elevated/40 p-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-text">
                      {agents.find((a) => a.id === g.agent_id)?.name ?? g.agent_id}
                    </p>
                    <p className="truncate text-muted">
                      {g.repo}/{g.path}
                    </p>
                  </div>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => void saveResearch.mutateAsync({ agentId: g.agent_id, enabled: false })}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          </>
        )}

        {drawerSection === 'memory' && (
          <>
            <h2 className="text-sm font-semibold text-text">Ajan Hafızası</h2>
            <form onSubmit={(e) => void handleSaveMemory(e)} className="space-y-2.5">
              <Input
                label="Başlık"
                value={memTitle}
                onChange={(e) => setMemTitle(e.target.value)}
                required
              />
              <div className="space-y-1">
                <label className="block text-xs font-medium text-text">İçerik</label>
                <textarea
                  rows={3}
                  required
                  value={memContent}
                  onChange={(e) => setMemContent(e.target.value)}
                  className="w-full rounded-md border border-border bg-elevated p-2 text-xs text-text"
                />
              </div>
              <Button type="submit" size="sm" className="w-full" isLoading={saveMemory.isPending}>
                Hafıza Ekle
              </Button>
            </form>
            <div className="max-h-64 space-y-2 overflow-y-auto border-t border-border pt-3">
              {memories.map((m) => (
                <div
                  key={m.id}
                  className="flex items-start justify-between gap-2 rounded border border-border bg-elevated/40 p-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-text">{m.title}</p>
                    <p className="line-clamp-2 text-muted">{m.content}</p>
                  </div>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => void deleteMemory.mutateAsync({ id: m.id, version: m.version })}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          </>
        )}

        {drawerSection === 'mcp' && (
          <>
            <h2 className="text-sm font-semibold text-text">MCP Araç İzinleri</h2>
            {(mcpData?.presets ?? []).length === 0 ? (
              <p className="text-xs text-muted">Tanımlı MCP ön ayarı bulunmuyor.</p>
            ) : (
              <div className="space-y-2">
                {mcpData?.presets?.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between rounded border border-border bg-elevated/40 p-2.5 text-xs"
                  >
                    <div>
                      <p className="font-medium text-text">{p.toolName ?? p.id}</p>
                      <p className="text-muted">{p.serverId ?? 'MCP'}</p>
                    </div>
                    <Button variant="danger" size="sm" onClick={() => void revokeMcp.mutateAsync(p.id)}>
                      Kaldır
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {drawerSection === 'execution' && (
          <>
            <h2 className="text-sm font-semibold text-text">Güvenli Kod Yürütme</h2>
            {(execData?.presets ?? []).length === 0 ? (
              <p className="text-xs text-muted">Tanımlı yürütme ön ayarı bulunmuyor.</p>
            ) : (
              <div className="space-y-2">
                {execData?.presets?.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between rounded border border-border bg-elevated/40 p-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-text">{p.label ?? p.id}</p>
                      <p className="truncate text-muted">{p.command ?? 'İzole komut'}</p>
                    </div>
                    <Button variant="danger" size="sm" onClick={() => void revokeExec.mutateAsync(p.id)}>
                      Kaldır
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </Card>
    </div>
  );
};
