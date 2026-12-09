import { create } from 'zustand';
import { apiClient, ApiError } from '@/api/client';
import type { AuthUser, OfficeState, OfficeSummary } from '@/types/common';

const ACTIVE_OFFICE_KEY = 'syntagma.activeOfficeId';

function readStoredOfficeId(): string {
  try {
    return window.sessionStorage.getItem(ACTIVE_OFFICE_KEY) || 'default';
  } catch {
    return 'default';
  }
}

function writeStoredOfficeId(officeId: string): void {
  try {
    if (officeId === 'default') window.sessionStorage.removeItem(ACTIVE_OFFICE_KEY);
    else window.sessionStorage.setItem(ACTIVE_OFFICE_KEY, officeId);
  } catch {
    // Ignore storage restriction errors
  }
}

const DEFAULT_OFFICE: OfficeSummary = {
  id: 'default',
  name: 'Varsayılan Ofis',
  status: 'active',
};

type AuthStatus = 'idle' | 'loading' | 'authenticated' | 'unauthenticated';

interface OfficeStoreState {
  user: AuthUser | null;
  authStatus: AuthStatus;
  offices: OfficeSummary[];
  activeOfficeId: string;
  officeState: OfficeState | null;
  isLoadingState: boolean;
  error: string | null;
  sidebarCollapsed: boolean;
  selectedAgentId: string | null;
  taskDraftAgentIds: string[];
  bootstrap: () => Promise<void>;
  login: (name: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  setActiveOffice: (officeId: string) => Promise<void>;
  refreshState: () => Promise<void>;
  toggleSidebar: () => void;
  setSelectedAgentId: (agentId: string | null) => void;
  addTaskDraftAgent: (agentId: string) => void;
  setTaskDraftAgents: (agentIds: string[]) => void;
}

export const useOfficeStore = create<OfficeStoreState>((set, get) => ({
  user: null,
  authStatus: 'idle',
  offices: [DEFAULT_OFFICE],
  activeOfficeId: readStoredOfficeId(),
  officeState: null,
  isLoadingState: false,
  error: null,
  sidebarCollapsed: false,
  selectedAgentId: null,
  taskDraftAgentIds: [],

  bootstrap: async () => {
    set({ authStatus: 'loading', error: null });
    try {
      const user = await apiClient.getMe();
      set({ user, authStatus: 'authenticated' });
      await get().refreshState();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        set({
          user: null,
          authStatus: 'unauthenticated',
          offices: [DEFAULT_OFFICE],
          activeOfficeId: readStoredOfficeId(),
          officeState: null,
          selectedAgentId: null,
          taskDraftAgentIds: [],
        });
        return;
      }
      set({
        user: null,
        authStatus: 'unauthenticated',
        error: err instanceof Error ? err.message : 'Oturum doğrulanamadı.',
      });
    }
  },

  login: async (name: string, password: string) => {
    set({ error: null });
    const user = await apiClient.login(name, password);
    set({
      user,
      authStatus: 'authenticated',
      activeOfficeId: readStoredOfficeId(),
      selectedAgentId: null,
      taskDraftAgentIds: [],
    });
    await get().refreshState();
  },

  logout: async () => {
    try {
      await apiClient.logout();
      writeStoredOfficeId('default');
    } finally {
      set({
        user: null,
        authStatus: 'unauthenticated',
        offices: [DEFAULT_OFFICE],
        activeOfficeId: readStoredOfficeId(),
        officeState: null,
        error: null,
        selectedAgentId: null,
        taskDraftAgentIds: [],
      });
    }
  },

  setActiveOffice: async (officeId: string) => {
    if (!officeId || officeId === get().activeOfficeId) return;
    writeStoredOfficeId(officeId);
    set({
      activeOfficeId: officeId,
      officeState: null,
      selectedAgentId: null,
      taskDraftAgentIds: [],
    });
    await get().refreshState();
  },

  refreshState: async () => {
    if (!get().user) return;
    const targetOfficeId = get().activeOfficeId;
    set({ isLoadingState: true, error: null });
    try {
      const [catalog, nextState] = await Promise.all([
        apiClient.getOffices(),
        apiClient.getState(targetOfficeId),
      ]);
      const activeOffices = Array.isArray(catalog)
        ? catalog.filter((o) => o.status === 'active')
        : [];
      const offices = activeOffices.length > 0 ? activeOffices : [DEFAULT_OFFICE];
      const validOffice = offices.some((o) => o.id === targetOfficeId);
      const nextActiveId = validOffice ? targetOfficeId : 'default';
      if (!validOffice) writeStoredOfficeId('default');
      set({
        offices,
        activeOfficeId: nextActiveId,
        officeState: nextState,
        isLoadingState: false,
      });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        set({
          user: null,
          authStatus: 'unauthenticated',
          officeState: null,
          isLoadingState: false,
        });
        return;
      }
      set({
        isLoadingState: false,
        error: err instanceof Error ? err.message : 'Ofis durumu alınamadı.',
      });
    }
  },

  toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),

  setSelectedAgentId: (agentId) => set({ selectedAgentId: agentId }),

  addTaskDraftAgent: (agentId) =>
    set((state) => ({
      taskDraftAgentIds: state.taskDraftAgentIds.includes(agentId)
        ? state.taskDraftAgentIds
        : [...state.taskDraftAgentIds, agentId],
    })),

  setTaskDraftAgents: (agentIds) => set({ taskDraftAgentIds: agentIds }),
}));
