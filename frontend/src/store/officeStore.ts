import { create } from 'zustand';
import { apiClient, ApiError } from '@/api/client';
import type { AuthUser, OfficeState, OfficeSummary } from '@/types/common';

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
  bootstrap: () => Promise<void>;
  login: (name: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  setActiveOffice: (officeId: string) => Promise<void>;
  refreshState: () => Promise<void>;
  toggleSidebar: () => void;
}

export const useOfficeStore = create<OfficeStoreState>((set, get) => ({
  user: null,
  authStatus: 'idle',
  offices: [DEFAULT_OFFICE],
  activeOfficeId: 'default',
  officeState: null,
  isLoadingState: false,
  error: null,
  sidebarCollapsed: false,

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
          activeOfficeId: 'default',
          officeState: null,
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
    set({ user, authStatus: 'authenticated', activeOfficeId: 'default' });
    await get().refreshState();
  },

  logout: async () => {
    try {
      await apiClient.logout();
    } finally {
      set({
        user: null,
        authStatus: 'unauthenticated',
        offices: [DEFAULT_OFFICE],
        activeOfficeId: 'default',
        officeState: null,
        error: null,
      });
    }
  },

  setActiveOffice: async (officeId: string) => {
    if (!officeId || officeId === get().activeOfficeId) return;
    set({ activeOfficeId: officeId, officeState: null });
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
      set({
        offices,
        activeOfficeId: validOffice ? targetOfficeId : 'default',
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
}));
