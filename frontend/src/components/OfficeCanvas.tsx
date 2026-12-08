import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import type { OfficeEvent, OfficeState } from '@/types/common';

type CameraMode = 'overview' | 'top' | 'focus';
type LightingMode = 'day' | 'evening';
type QualityMode = 'balanced' | 'high' | 'eco';

interface SceneController {
  sync: (state: OfficeState) => void;
  event: (ev: OfficeEvent) => void;
  select: (id: string | null) => void;
  setView: (mode: CameraMode) => boolean;
  setLighting: (mode: LightingMode) => boolean;
  setQuality: (mode: QualityMode) => boolean;
  setVisible: (visible: boolean) => void;
  setActive: (active: boolean) => void;
  reset: () => void;
  destroy: () => void;
}

export interface OfficeCanvasHandle {
  focusSelected: () => void;
}

export interface OfficeCanvasProps {
  officeId: string;
  officeState: OfficeState | undefined;
  selectedAgentId: string | null;
  onSelectAgent: (id: string) => void;
}

const loadSceneModule = () =>
  // @ts-expect-error Runtime-served ES module from /v2/scene.js
  import(/* @vite-ignore */ '/v2/scene.js') as Promise<{
    createScene: (
      container: HTMLElement,
      labels: HTMLElement,
      onSelect: (id: string) => void,
      onCameraMode?: (mode: CameraMode) => void
    ) => SceneController;
  }>;

export const OfficeCanvas = React.forwardRef<OfficeCanvasHandle, OfficeCanvasProps>(
  ({ officeId, officeState, selectedAgentId, onSelectAgent }, ref) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const labelsRef = useRef<HTMLDivElement>(null);
    const sceneRef = useRef<SceneController | null>(null);
    const lastSeqRef = useRef<number>(0);
    const onSelectRef = useRef(onSelectAgent);
    onSelectRef.current = onSelectAgent;

    const [cameraMode, setCameraMode] = useState<CameraMode>('overview');
    const [lighting, setLighting] = useState<LightingMode>('day');
    const [quality, setQuality] = useState<QualityMode>('balanced');
    const [sceneReady, setSceneReady] = useState(false);
    const [sceneError, setSceneError] = useState(false);

    useImperativeHandle(ref, () => ({
      focusSelected: () => {
        if (!sceneRef.current || !selectedAgentId) return;
        sceneRef.current.select(selectedAgentId);
        sceneRef.current.setView('focus');
      },
    }));

    useEffect(() => {
      const container = containerRef.current;
      const labels = labelsRef.current;
      if (!container || !labels) return;

      let cancelled = false;
      lastSeqRef.current = 0;
      setSceneReady(false);
      setSceneError(false);
      setCameraMode('overview');

      loadSceneModule()
        .then(({ createScene }) => {
          if (cancelled) return;
          const instance = createScene(
            container,
            labels,
            (id: string) => onSelectRef.current(id),
            (mode: CameraMode) => setCameraMode(mode)
          );
          instance.setVisible(true);
          instance.setLighting('day');
          instance.setQuality('balanced');
          sceneRef.current = instance;
          setSceneReady(true);
        })
        .catch(() => {
          if (!cancelled) setSceneError(true);
        });

      return () => {
        cancelled = true;
        if (sceneRef.current) {
          sceneRef.current.destroy();
          sceneRef.current = null;
        }
        setSceneReady(false);
      };
    }, [officeId]);

    useEffect(() => {
      const scene = sceneRef.current;
      if (!scene || !sceneReady || !officeState) return;
      scene.sync(officeState);
      scene.setActive(Boolean(officeState.active));

      const events = Array.isArray(officeState.events) ? officeState.events : [];
      const fresh = events.filter((ev) => ev.seq > lastSeqRef.current);
      if (lastSeqRef.current === 0) {
        if (officeState.active) {
          fresh.filter((ev) => ev.job === officeState.active).forEach((ev) => scene.event(ev));
        }
      } else {
        fresh.forEach((ev) => scene.event(ev));
      }
      if (events.length > 0) {
        lastSeqRef.current = events[events.length - 1].seq;
      }
    }, [officeState, sceneReady]);

    useEffect(() => {
      if (!sceneRef.current || !sceneReady) return;
      sceneRef.current.select(selectedAgentId);
    }, [selectedAgentId, sceneReady]);

    const handleCamera = (mode: CameraMode) => {
      if (!sceneRef.current) return;
      if (sceneRef.current.setView(mode)) {
        setCameraMode(mode);
      }
    };

    const handleLighting = (mode: LightingMode) => {
      setLighting(mode);
      sceneRef.current?.setLighting(mode);
    };

    const handleQuality = (mode: QualityMode) => {
      setQuality(mode);
      sceneRef.current?.setQuality(mode);
    };

    return (
      <div className="relative h-full w-full overflow-hidden rounded-lg border border-border bg-canvas">
        <div ref={containerRef} className="h-full w-full" />
        <div
          ref={labelsRef}
          className="pointer-events-none absolute inset-0 overflow-hidden"
          aria-hidden="false"
        />

        {/* Floating glassmorphic controls */}
        <div className="absolute left-3 top-3 z-10 flex flex-wrap items-center gap-2 rounded-lg border border-border bg-canvas/80 px-2.5 py-1.5 backdrop-blur-md">
          <div className="flex items-center gap-1" role="group" aria-label="Kamera modu">
            {(
              [
                ['overview', 'Genel'],
                ['top', 'Üstten'],
                ['focus', 'Odak'],
              ] as const
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                disabled={!sceneReady || (mode === 'focus' && !selectedAgentId)}
                onClick={() => handleCamera(mode)}
                className={cn(
                  'rounded px-2 py-1 text-xs font-medium transition-colors disabled:opacity-40',
                  cameraMode === mode
                    ? 'bg-accent/20 text-accent'
                    : 'text-muted hover:bg-elevated hover:text-text'
                )}
              >
                {label}
              </button>
            ))}
          </div>

          <span className="h-4 w-px bg-border" aria-hidden="true" />

          <select
            aria-label="Sahne ışığı"
            disabled={!sceneReady}
            value={lighting}
            onChange={(e) => handleLighting(e.target.value as LightingMode)}
            className="h-7 rounded border border-border bg-surface px-2 text-xs text-text focus:outline-none focus:ring-1 focus:ring-accent"
          >
            <option value="day">Gündüz</option>
            <option value="evening">Akşam</option>
          </select>

          <select
            aria-label="Grafik kalitesi"
            disabled={!sceneReady}
            value={quality}
            onChange={(e) => handleQuality(e.target.value as QualityMode)}
            className="h-7 rounded border border-border bg-surface px-2 text-xs text-text focus:outline-none focus:ring-1 focus:ring-accent"
          >
            <option value="balanced">Dengeli</option>
            <option value="high">Yüksek</option>
            <option value="eco">Eko</option>
          </select>
        </div>

        {sceneError && (
          <div className="absolute inset-0 flex items-center justify-center bg-canvas/90 p-6 text-center">
            <p className="text-sm text-danger">
              3D ofis sahnesi başlatılamadı (WebGL veya /v2/scene.js erişimi engellendi).
            </p>
          </div>
        )}
      </div>
    );
  }
);

OfficeCanvas.displayName = 'OfficeCanvas';
