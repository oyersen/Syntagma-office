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

export interface AgentRecord {
  id: string;
  name: string;
  department: string;
  role: string;
  provider: string;
  desk?: string | null;
  room_id?: string | null;
  prototype_id?: string | null;
  prototype_version?: string | number | null;
}

export interface JobRecord {
  id: string;
  title: string;
  status: string;
  mode?: string;
  created?: number | string;
  finished?: number | string | null;
  deliverable?: string | null;
  output?: string | null;
  error?: string | null;
}

export interface OfficeEvent {
  seq: number;
  job?: string | null;
  kind: string;
  actor?: string | null;
  target?: string | null;
  text?: string;
  created: number;
}

export interface CompanyPreset {
  id: string;
  name: string;
  members: Array<{ agent_id: string }>;
}

export interface ProviderSummary {
  id: string;
  label: string;
  model?: string;
  configured?: boolean;
}

export interface ToolSummary {
  id: string;
  enabled: boolean;
}

export interface ExecutionChoice {
  id: string;
  label?: string;
  sha?: string;
  agents?: string[];
}

export interface McpChoice {
  id: string;
  label?: string;
  agents?: string[];
}

export interface MemoryChoice {
  id: string;
  title?: string;
  agent_id?: string;
  version?: number;
}

export interface ResearchGrant {
  agent_id: string;
  repo: string;
  path: string;
  ref: string;
}

export interface OfficeState {
  agents: AgentRecord[];
  objects?: Array<Record<string, unknown>>;
  rooms?: Array<Record<string, unknown>>;
  jobs: JobRecord[];
  events: OfficeEvent[];
  companies?: CompanyPreset[];
  active: string | null;
  queued: number;
  cancelling: string | null;
  providers?: ProviderSummary[];
  tools?: ToolSummary[];
  researchGrants?: ResearchGrant[];
  memories?: MemoryChoice[];
  mcpChoices?: McpChoice[];
  executionChoices?: ExecutionChoice[];
  [key: string]: unknown;
}

export interface JobDetailResponse {
  job: JobRecord;
  contract: Record<string, unknown> | null;
  events: OfficeEvent[];
  usage: Array<{
    agent: string;
    provider: string;
    status: string;
    input_tokens: number | null;
    output_tokens: number | null;
    created: number;
    finished: number | null;
  }>;
  profiles: Array<{
    position: number;
    agent_id: string;
    name: string;
    role: string;
    provider: string;
    department: string;
    prototype_version?: string | number | null;
  }>;
}

export interface UsageSummary {
  liveCallsToday: number;
  dailyLiveLimit: number;
  providers: Array<{
    provider: string;
    calls: number;
    measured: number;
    input_tokens: number | null;
    output_tokens: number | null;
  }>;
}
