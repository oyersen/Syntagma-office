export type UserRole = 'ADMIN' | 'OPERATOR' | 'VIEWER';

export interface AuthUser {
  id: string;
  name: string;
  role: UserRole;
}

export interface OfficeSummary {
  id: string;
  name: string;
  status: string;
}

export interface OfficeState {
  agents: Array<Record<string, unknown>>;
  jobs: Array<Record<string, unknown>>;
  events: Array<Record<string, unknown>>;
  active: string | null;
  queued: number;
  cancelling: string | null;
  [key: string]: unknown;
}
