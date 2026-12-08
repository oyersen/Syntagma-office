import type { AuthUser, OfficeState, OfficeSummary } from '@/types/common';

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

export async function apiRequest<T>(
  path: string,
  method: HttpMethod = 'GET',
  body?: Record<string, unknown>
): Promise<T> {
  const isMutation = method !== 'GET';
  const headers: Record<string, string> = isMutation
    ? {
        'Content-Type': 'application/json',
        'X-Syntagma-Request': '1',
      }
    : {};

  const response = await fetch(path, {
    method,
    credentials: 'same-origin',
    headers,
    ...(isMutation ? { body: JSON.stringify(body ?? {}) } : {}),
  });

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const message =
      payload && typeof payload === 'object' && 'error' in payload && typeof payload.error === 'string'
        ? payload.error
        : `İstek başarısız oldu (${response.status}).`;
    throw new ApiError(message, response.status);
  }

  return payload as T;
}

export const apiClient = {
  getMe: () => apiRequest<AuthUser>('/api/me', 'GET'),
  login: (name: string, password: string) =>
    apiRequest<AuthUser>('/api/login', 'POST', { name, password }),
  logout: () => apiRequest<{ ok: boolean }>('/api/logout', 'POST', {}),
  getOffices: () => apiRequest<OfficeSummary[]>('/api/offices', 'GET'),
  getState: (officeId: string) =>
    apiRequest<OfficeState>(`/api/state?officeId=${encodeURIComponent(officeId)}`, 'GET'),
};
