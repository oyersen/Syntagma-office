import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/api/client';
import type { JobDetailResponse, OfficeState, UsageSummary } from '@/types/common';

export interface CreateJobPayload {
  title: string;
  agents: string[];
  mode: 'manual' | 'autonomous';
  allowConsult?: boolean;
  contract?: Record<string, unknown> | null;
  execution?: { id: string; sha?: string; confirm: boolean } | null;
  mcp?: { id: string; confirm: boolean } | null;
  memory?: { items: Array<Record<string, unknown>>; confirm: boolean } | null;
  research?: { source: Record<string, unknown>; confirm: boolean } | null;
  exportFile?: boolean;
  confirmLive?: boolean;
}

export function fetchOfficeState(officeId: string) {
  return apiRequest<OfficeState>(`/api/state?officeId=${encodeURIComponent(officeId)}`, 'GET');
}

export function fetchJobDetail(jobId: string, officeId: string) {
  return apiRequest<JobDetailResponse>(
    `/api/jobs/${encodeURIComponent(jobId)}?officeId=${encodeURIComponent(officeId)}`,
    'GET'
  );
}

export function createJob(officeId: string, payload: CreateJobPayload) {
  return apiRequest<{ id: string }>(
    `/api/jobs?officeId=${encodeURIComponent(officeId)}`,
    'POST',
    payload as unknown as Record<string, unknown>
  );
}

export function cancelJob(jobId: string, officeId: string) {
  return apiRequest<{ status: string }>(
    `/api/jobs/${encodeURIComponent(jobId)}/cancel?officeId=${encodeURIComponent(officeId)}`,
    'POST',
    {}
  );
}

export function fetchAdminUsage() {
  return apiRequest<UsageSummary>('/api/admin/usage', 'GET');
}

export function useOfficeState(officeId: string) {
  return useQuery({
    queryKey: ['office-state', officeId],
    queryFn: () => fetchOfficeState(officeId),
    refetchInterval: 2500,
  });
}

export function useJobDetail(jobId: string | null, officeId: string) {
  return useQuery({
    queryKey: ['job-detail', officeId, jobId],
    queryFn: () => fetchJobDetail(jobId as string, officeId),
    enabled: Boolean(jobId),
    refetchInterval: 2500,
  });
}

export function useAdminUsage(enabled: boolean) {
  return useQuery({
    queryKey: ['admin-usage'],
    queryFn: fetchAdminUsage,
    enabled,
    refetchInterval: 10000,
  });
}

export function useCreateJob(officeId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateJobPayload) => createJob(officeId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['office-state', officeId] });
    },
  });
}

export function useCancelJob(officeId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (jobId: string) => cancelJob(jobId, officeId),
    onSuccess: (_data, jobId) => {
      void queryClient.invalidateQueries({ queryKey: ['office-state', officeId] });
      void queryClient.invalidateQueries({ queryKey: ['job-detail', officeId, jobId] });
    },
  });
}
