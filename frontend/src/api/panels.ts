import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/api/client';
import type { ToolSummary, UsageSummary } from '@/types/common';

// --- Integrations, Research, Memory, MCP, Execution ---
export interface MemoryEntry {
  id: string;
  title: string;
  content: string;
  agent_id?: string | null;
  version: number;
}

export interface McpRegistryResponse {
  servers?: Array<{ id: string; name?: string; url?: string }>;
  presets?: Array<{ id: string; serverId?: string; toolName?: string; agents?: string[] }>;
}

export interface ExecutionRegistryResponse {
  presets?: Array<{ id: string; label?: string; command?: string; sha?: string; agents?: string[] }>;
}

export function useToggleIntegration(officeId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (enabled: boolean) =>
      apiRequest<ToolSummary[]>(
        `/api/admin/integrations?officeId=${encodeURIComponent(officeId)}`,
        'PUT',
        { enabled }
      ),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['office-state', officeId] }),
  });
}

export function useSaveResearchGrant(officeId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      agentId: string;
      enabled: boolean;
      source?: { repo: string; path: string; ref: string };
    }) =>
      apiRequest<unknown>(
        `/api/admin/research?officeId=${encodeURIComponent(officeId)}`,
        'PUT',
        payload as unknown as Record<string, unknown>
      ),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['office-state', officeId] }),
  });
}

export function useAdminMemory(officeId: string, q = '', enabled = true) {
  return useQuery({
    queryKey: ['admin-memory', officeId, q],
    queryFn: () =>
      apiRequest<MemoryEntry[]>(
        `/api/admin/memory?officeId=${encodeURIComponent(officeId)}&q=${encodeURIComponent(q)}`,
        'GET'
      ),
    enabled,
  });
}

export function useSaveMemory(officeId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: { id?: string; title: string; content: string; agent_id?: string | null; version?: number }) =>
      apiRequest<MemoryEntry>(
        payload.id
          ? `/api/admin/memory/${encodeURIComponent(payload.id)}?officeId=${encodeURIComponent(officeId)}`
          : `/api/admin/memory?officeId=${encodeURIComponent(officeId)}`,
        payload.id ? 'PUT' : 'POST',
        payload as unknown as Record<string, unknown>
      ),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin-memory', officeId] });
      void qc.invalidateQueries({ queryKey: ['office-state', officeId] });
    },
  });
}

export function useDeleteMemory(officeId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, version }: { id: string; version: number }) =>
      apiRequest<{ ok: boolean }>(
        `/api/admin/memory/${encodeURIComponent(id)}?officeId=${encodeURIComponent(officeId)}`,
        'DELETE',
        { version }
      ),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin-memory', officeId] });
      void qc.invalidateQueries({ queryKey: ['office-state', officeId] });
    },
  });
}

export function useAdminMcp(officeId: string, enabled = true) {
  return useQuery({
    queryKey: ['admin-mcp', officeId],
    queryFn: () =>
      apiRequest<McpRegistryResponse>(`/api/admin/mcp?officeId=${encodeURIComponent(officeId)}`, 'GET'),
    enabled,
  });
}

export function useRevokeMcpPreset(officeId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiRequest<{ ok: boolean }>(
        `/api/admin/mcp/presets/${encodeURIComponent(id)}?officeId=${encodeURIComponent(officeId)}`,
        'DELETE',
        {}
      ),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin-mcp', officeId] });
      void qc.invalidateQueries({ queryKey: ['office-state', officeId] });
    },
  });
}

export function useAdminExecution(officeId: string, enabled = true) {
  return useQuery({
    queryKey: ['admin-execution', officeId],
    queryFn: () =>
      apiRequest<ExecutionRegistryResponse>(
        `/api/admin/execution?officeId=${encodeURIComponent(officeId)}`,
        'GET'
      ),
    enabled,
  });
}

export function useRevokeExecutionPreset(officeId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiRequest<{ ok: boolean }>(
        `/api/admin/execution/presets/${encodeURIComponent(id)}?officeId=${encodeURIComponent(officeId)}`,
        'DELETE',
        {}
      ),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin-execution', officeId] });
      void qc.invalidateQueries({ queryKey: ['office-state', officeId] });
    },
  });
}

// --- Projects & Artifacts ---
export interface ProjectTaskRecord {
  id: string;
  title: string;
  description: string;
  milestone?: string;
  status: string;
  unmet: string[];
  accepted_job?: string | null;
  run?: { id: string; status: string; demo?: boolean } | null;
}

export interface ProjectDocumentSummary {
  id: string;
  path: string;
  version: number;
  updated: number;
}

export interface ProjectDocumentDetail extends ProjectDocumentSummary {
  project_id: string;
  content: string;
}

export interface ProjectRecord {
  id: string;
  name: string;
  description: string;
  repo?: string;
  agents: string[];
  tasks: ProjectTaskRecord[];
  documents?: ProjectDocumentSummary[];
}

export interface ArtifactRecord {
  id: string;
  job?: string | null;
  title: string;
  filename: string;
  bytes: number;
  sha256: string;
  created: number;
}

export function useProjects(officeId: string) {
  return useQuery({
    queryKey: ['projects', officeId],
    queryFn: () =>
      apiRequest<ProjectRecord[]>(`/api/projects?officeId=${encodeURIComponent(officeId)}`, 'GET'),
  });
}

export function useCreateProject(officeId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: { name: string; description: string; repo?: string; agents: string[] }) =>
      apiRequest<{ id: string }>(
        `/api/projects?officeId=${encodeURIComponent(officeId)}`,
        'POST',
        payload as unknown as Record<string, unknown>
      ),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['projects', officeId] }),
  });
}

export function useCreateProjectTask(officeId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      projectId,
      data,
    }: {
      projectId: string;
      data: { title: string; description: string; milestone?: string; depends: string[] };
    }) =>
      apiRequest<{ id: string }>(
        `/api/projects/${encodeURIComponent(projectId)}/tasks?officeId=${encodeURIComponent(officeId)}`,
        'POST',
        data as unknown as Record<string, unknown>
      ),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['projects', officeId] }),
  });
}

export function useRunProjectTask(officeId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, data }: { taskId: string; data: Record<string, unknown> }) =>
      apiRequest<{ id: string }>(
        `/api/project-tasks/${encodeURIComponent(taskId)}/run?officeId=${encodeURIComponent(officeId)}`,
        'POST',
        data
      ),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['projects', officeId] }),
  });
}

export function useAcceptProjectTask(officeId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, job, confirmDemo }: { taskId: string; job: string; confirmDemo: boolean }) =>
      apiRequest<unknown>(
        `/api/project-tasks/${encodeURIComponent(taskId)}/accept?officeId=${encodeURIComponent(officeId)}`,
        'POST',
        { job, confirm: true, confirmDemo }
      ),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['projects', officeId] }),
  });
}

export function useArtifacts(officeId: string) {
  return useQuery({
    queryKey: ['artifacts', officeId],
    queryFn: () =>
      apiRequest<ArtifactRecord[]>(`/api/artifacts?officeId=${encodeURIComponent(officeId)}`, 'GET'),
  });
}

// --- Objects & Rooms ---
export function useSaveSceneEntity(officeId: string, type: 'objects' | 'rooms') {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id?: string; data: Record<string, unknown> }) =>
      apiRequest<{ id: string }>(
        id
          ? `/api/admin/${type}/${encodeURIComponent(id)}?officeId=${encodeURIComponent(officeId)}`
          : `/api/admin/${type}?officeId=${encodeURIComponent(officeId)}`,
        id ? 'PUT' : 'POST',
        data
      ),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['office-state', officeId] }),
  });
}

export function useDeleteSceneEntity(officeId: string, type: 'objects' | 'rooms') {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiRequest<{ id: string }>(
        `/api/admin/${type}/${encodeURIComponent(id)}?officeId=${encodeURIComponent(officeId)}`,
        'DELETE',
        {}
      ),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['office-state', officeId] }),
  });
}

// --- Admin Dashboard, Usage, Users, Audit, Provider Health ---
export interface DashboardResponse {
  start: number;
  asOf: number;
  jobs: Array<{ status: string; n: number }>;
  calls: { attempts: number; live: number; demo: number };
  artifacts: number;
  projects: Array<{ name: string; accepted: number; total: number; demoAccepted: number }>;
  departments: Array<{ department: string; agents: number }>;
  agents: Array<{
    name: string;
    department: string;
    provider: string;
    attempts: number;
    completed: number;
    live: number;
    demo: number;
  }>;
}

export function useAdminDashboard(officeId: string, days: 7 | 30, enabled: boolean) {
  return useQuery({
    queryKey: ['admin-dashboard', officeId, days],
    queryFn: () =>
      apiRequest<DashboardResponse>(
        `/api/admin/dashboard?days=${days}&officeId=${encodeURIComponent(officeId)}`,
        'GET'
      ),
    enabled,
  });
}

export function useSetDailyLiveLimit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dailyLiveLimit: number) =>
      apiRequest<UsageSummary>('/api/admin/usage', 'PUT', { dailyLiveLimit }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['admin-usage'] }),
  });
}

export interface AdminUserRecord {
  id: string;
  name: string;
  role: 'ADMIN' | 'OPERATOR' | 'VIEWER';
}

export function useAdminUsers(enabled: boolean) {
  return useQuery({
    queryKey: ['admin-users'],
    queryFn: () => apiRequest<AdminUserRecord[]>('/api/admin/users', 'GET'),
    enabled,
  });
}

export function useSaveAdminUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id?: string; data: Record<string, unknown> }) =>
      apiRequest<{ id: string }>(
        id ? `/api/admin/users/${encodeURIComponent(id)}` : '/api/admin/users',
        id ? 'PUT' : 'POST',
        data
      ),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['admin-users'] }),
  });
}

export function useDeleteAdminUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiRequest<{ id: string }>(`/api/admin/users/${encodeURIComponent(id)}`, 'DELETE', {}),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['admin-users'] }),
  });
}

export interface AuditRecord {
  seq: number;
  created: number;
  actor: string;
  action: string;
}

export function useAdminAudit(enabled: boolean) {
  return useQuery({
    queryKey: ['admin-audit'],
    queryFn: () => apiRequest<AuditRecord[]>('/api/admin/audit', 'GET'),
    enabled,
  });
}

export interface ProviderHealthEntry {
  id: string;
  last?: { status: string; checkedAt: number } | null;
}

export function useProviderHealth(enabled: boolean) {
  return useQuery({
    queryKey: ['admin-provider-health'],
    queryFn: () => apiRequest<ProviderHealthEntry[]>('/api/admin/provider-health', 'GET'),
    enabled,
  });
}

export function useProbeProvider() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (provider: string) =>
      apiRequest<{ id: string; status: string; checkedAt: number }>(
        '/api/admin/provider-health',
        'POST',
        { provider, confirm: true }
      ),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['admin-provider-health'] }),
  });
}


export function useProjectDocument(docId: string | null, officeId: string) {
  return useQuery({
    queryKey: ['project-document', officeId, docId],
    queryFn: () =>
      apiRequest<ProjectDocumentDetail>(
        `/api/project-documents/${encodeURIComponent(docId as string)}?officeId=${encodeURIComponent(officeId)}`,
        'GET'
      ),
    enabled: Boolean(docId),
  });
}

export function useSaveProjectDocument(officeId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      projectId,
      data,
    }: {
      projectId: string;
      data: { path: string; content: string; version: number | null };
    }) =>
      apiRequest<{ id: string }>(
        `/api/projects/${encodeURIComponent(projectId)}/documents?officeId=${encodeURIComponent(officeId)}`,
        'POST',
        data as unknown as Record<string, unknown>
      ),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['projects', officeId] });
      void qc.invalidateQueries({ queryKey: ['project-document', officeId] });
    },
  });
}
