import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/api/client';
import type { OfficeSummary } from '@/types/common';

// --- Workflows & DAG ---
export interface DagNode {
  id: string;
  agentId?: string;
  role?: string;
  task: string;
  dependsOn: string[];
}

export interface SavedWorkflow {
  id: string;
  name: string;
  nodes: DagNode[];
  created?: number;
}

export interface DagRunNodeResult {
  id: string;
  agentId: string | null;
  role: string | null;
  provider: string;
  status: string;
  upstreamCount: number;
  output: string;
}

export function useWorkflows(officeId: string) {
  return useQuery({
    queryKey: ['workflows', officeId],
    queryFn: () =>
      apiRequest<SavedWorkflow[]>(`/api/workflows?officeId=${encodeURIComponent(officeId)}`, 'GET'),
  });
}

export function useSaveWorkflow(officeId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: { name: string; nodes: DagNode[] }) =>
      apiRequest<SavedWorkflow>(
        `/api/workflows?officeId=${encodeURIComponent(officeId)}`,
        'POST',
        payload as unknown as Record<string, unknown>
      ),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['workflows', officeId] }),
  });
}

export function useValidateDag(officeId: string) {
  return useMutation({
    mutationFn: (nodes: DagNode[]) =>
      apiRequest<{ valid: boolean; layers: string[][] }>(
        `/api/workflows/dag/validate?officeId=${encodeURIComponent(officeId)}`,
        'POST',
        { nodes }
      ),
  });
}

export function useRunDag(officeId: string) {
  return useMutation({
    mutationFn: (payload: { nodes: DagNode[]; concurrency?: number; confirmLive?: boolean }) =>
      apiRequest<{ results?: Record<string, DagRunNodeResult> }>(
        `/api/workflows/dag/run?officeId=${encodeURIComponent(officeId)}`,
        'POST',
        payload as unknown as Record<string, unknown>
      ),
  });
}

// --- Agents & Prototypes ---
export interface AgentMutationPayload {
  name: string;
  department: string;
  role: 'planner' | 'maker' | 'reviewer';
  provider: string;
  desk: string;
}

export interface PrototypeSummary {
  id: string;
  name: string;
  role: string;
  department?: string;
  latest_version?: number;
  archived?: number | boolean;
}

export function useSaveAgent(officeId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id?: string; data: AgentMutationPayload }) =>
      apiRequest<{ id: string }>(
        id
          ? `/api/admin/agents/${encodeURIComponent(id)}?officeId=${encodeURIComponent(officeId)}`
          : `/api/admin/agents?officeId=${encodeURIComponent(officeId)}`,
        id ? 'PUT' : 'POST',
        data as unknown as Record<string, unknown>
      ),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['office-state', officeId] }),
  });
}

export function useDeleteAgent(officeId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiRequest<{ id: string }>(
        `/api/admin/agents/${encodeURIComponent(id)}?officeId=${encodeURIComponent(officeId)}`,
        'DELETE',
        {}
      ),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['office-state', officeId] }),
  });
}

export function usePrototypes(enabled: boolean) {
  return useQuery({
    queryKey: ['admin-prototypes'],
    queryFn: () => apiRequest<PrototypeSummary[]>('/api/admin/prototypes', 'GET'),
    enabled,
  });
}

// --- Model Hub ---
export interface ModelScoreMetric {
  score: number | null;
  sampleCount: number;
}

export interface ModelCatalogItem {
  id: string;
  label: string;
  modelName?: string;
  accessType: 'local' | 'free_cloud' | string;
  costLabel: string;
  enabled: boolean;
  configured: boolean;
  measuredCount: number;
  requiresConsent?: boolean;
  dataWarning?: string;
  dataWarningAck?: boolean;
  cloudConsent?: boolean;
  scores?: {
    planner?: ModelScoreMetric;
    maker?: ModelScoreMetric;
    reviewer?: ModelScoreMetric;
  };
  usage?: {
    calls: number;
    inputTokens: number | null;
    outputTokens: number | null;
  };
}

export interface ModelCatalogResponse {
  quota: { liveCallsToday: number; dailyLiveLimit: number };
  models: ModelCatalogItem[];
}

export interface ModelRecommendResponse {
  recommended: { id: string; label: string } | null;
  reason: string;
}

export function useModelCatalog(officeId: string) {
  return useQuery({
    queryKey: ['model-catalog', officeId],
    queryFn: () =>
      apiRequest<ModelCatalogResponse>(
        `/api/models/catalog?officeId=${encodeURIComponent(officeId)}`,
        'GET'
      ),
  });
}

export function useSyncModels(officeId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () =>
      apiRequest<{ source: string; added: unknown[]; changed: unknown[]; removed: unknown[] }>(
        `/api/models/sync?officeId=${encodeURIComponent(officeId)}`,
        'POST',
        { source: 'local-catalog' }
      ),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['model-catalog', officeId] }),
  });
}

export function recommendModel(role: string, officeId: string) {
  return apiRequest<ModelRecommendResponse>(
    `/api/models/recommend?role=${encodeURIComponent(role)}&officeId=${encodeURIComponent(officeId)}`,
    'GET'
  );
}

export function useSetModelPolicy(officeId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      modelId: string;
      enabled: boolean;
      cloudConsent?: boolean;
      dataWarningAck?: boolean;
    }) =>
      apiRequest<Record<string, unknown>>(
        `/api/admin/models/policy?officeId=${encodeURIComponent(officeId)}`,
        'PUT',
        payload as unknown as Record<string, unknown>
      ),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['model-catalog', officeId] }),
  });
}

// --- Organizations & Company Wizard ---
export interface CompanyTemplate {
  id: string;
  name: string;
  description: string;
  example?: string;
  team: Array<{ role: string; title: string; department?: string; brief?: string }>;
}

export interface CompanyPreviewPlan {
  name: string;
  templateId: string;
  fingerprint: string;
  room: { name: string; x: number; z: number; width: number; depth: number; doorSide: string; doorOffset: number };
  decor: { x: number; z: number; rotation: number };
  desks: Array<{ name: string; x: number; z: number; rotation: number }>;
  team: Array<{ role: string; title: string; department?: string; brief?: string }>;
}

export function useOfficesCatalog() {
  return useQuery({
    queryKey: ['offices-catalog'],
    queryFn: () => apiRequest<OfficeSummary[]>('/api/offices', 'GET'),
  });
}

export function useProjectsList(officeId: string) {
  return useQuery({
    queryKey: ['projects-list', officeId],
    queryFn: () =>
      apiRequest<Array<{ id: string; title: string }>>(
        `/api/projects?officeId=${encodeURIComponent(officeId)}`,
        'GET'
      ),
  });
}

export function useCompanyTemplates(enabled: boolean) {
  return useQuery({
    queryKey: ['company-templates'],
    queryFn: () => apiRequest<CompanyTemplate[]>('/api/admin/company/templates', 'GET'),
    enabled,
  });
}

export function usePreviewCompany(officeId: string) {
  return useMutation({
    mutationFn: (payload: { templateId: string; name: string }) =>
      apiRequest<CompanyPreviewPlan>(
        `/api/admin/company/preview?officeId=${encodeURIComponent(officeId)}`,
        'POST',
        payload as unknown as Record<string, unknown>
      ),
  });
}

export function useInstallCompany(officeId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      name: string;
      templateId: string;
      fingerprint: string;
      confirm: true;
      provider?: 'demo' | 'ollama';
    }) =>
      apiRequest<{ name: string; agentCount: number; roomCount: number }>(
        `/api/admin/company/install?officeId=${encodeURIComponent(officeId)}`,
        'POST',
        payload as unknown as Record<string, unknown>
      ),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['office-state', officeId] }),
  });
}


export function createIsolatedOffice(name: string) {
  return apiRequest<{ id: string }>('/api/admin/offices', 'POST', { name });
}

export function createOfficeObject(
  officeId: string,
  payload: { name: string; type: string; x: number; z: number; rotation: number }
) {
  return apiRequest<{ id: string }>(
    `/api/admin/objects?officeId=${encodeURIComponent(officeId)}`,
    'POST',
    payload as unknown as Record<string, unknown>
  );
}

export function previewCompanyForOffice(
  officeId: string,
  payload: { templateId: string; name: string }
) {
  return apiRequest<CompanyPreviewPlan>(
    `/api/admin/company/preview?officeId=${encodeURIComponent(officeId)}`,
    'POST',
    payload as unknown as Record<string, unknown>
  );
}

export function installCompanyForOffice(
  officeId: string,
  payload: { name: string; templateId: string; fingerprint: string; confirm: true; provider?: 'demo' | 'ollama' }
) {
  return apiRequest<{ name: string; agentCount: number; roomCount: number }>(
    `/api/admin/company/install?officeId=${encodeURIComponent(officeId)}`,
    'POST',
    payload as unknown as Record<string, unknown>
  );
}
