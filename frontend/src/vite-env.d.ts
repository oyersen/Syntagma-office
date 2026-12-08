/// <reference types="vite/client" />

declare module '/v2/scene.js' {
  export function createScene(
    container: HTMLElement,
    labels: HTMLElement,
    onSelect: (id: string) => void,
    onCameraMode?: (mode: 'overview' | 'top' | 'focus') => void,
    onPerformance?: (sample: unknown) => void
  ): {
    sync: (state: unknown) => void;
    event: (ev: unknown) => void;
    select: (id: string | null) => void;
    setView: (mode: 'overview' | 'top' | 'focus') => boolean;
    setLighting: (mode: 'day' | 'evening') => boolean;
    setQuality: (mode: 'balanced' | 'high' | 'eco') => boolean;
    setPerformance: (enabled: boolean) => void;
    setVisible: (visible: boolean) => void;
    setActive: (active: boolean) => void;
    reset: () => void;
    destroy: () => void;
  };
}
