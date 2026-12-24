// App.tsx — Full-viewport 3D canvas host, multi-touch look surface, minimap, joystick, and HUD wiring
import React, { useEffect, useRef, useState } from 'react';
import { createTownEngine, type TownEngine } from './engine';
import { attachHeadlessApi } from './headlessApi';
import { ContextLostNotice, DoorCaption, PortraitBanner } from './HudOverlays';
import { HudTopBar } from './HudTopBar';
import { Joystick } from './Joystick';
import { drawMinimap } from './minimap';
import { applyLookDelta } from './playerController';
import type { HudSnapshot, QualityLevel } from './types';
import { APP_NAME, DEFAULT_SEED } from './version';

function parseUrlConfig(): { seed: number; headless: boolean } {
  const params = new URLSearchParams(window.location.search);
  const parsed = Number.parseInt(params.get('seed') ?? '', 10);
  return { seed: Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_SEED, headless: params.has('headless') };
}

function defaultQuality(): QualityLevel {
  const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  return isTouch && Math.min(window.innerWidth, window.innerHeight) < 600 ? 'low' : 'medium';
}

const INIT_HUD: HudSnapshot = {
  timeText: '09:30', phase: 'Morning', day: 1, speed: 1, paused: false,
  fps: 30, playerX: 0, playerZ: 12.5, yaw: 0, nearBuilding: null,
};

export default function App() {
  const mountRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<TownEngine | null>(null);
  const lookPtr = useRef<{ id: number; x: number; y: number } | null>(null);

  const [cfg] = useState(parseUrlConfig);
  const [seed, setSeed] = useState(cfg.seed);
  const [quality, setQuality] = useState<QualityLevel>(defaultQuality);
  const [hud, setHud] = useState<HudSnapshot>(INIT_HUD);
  const [contextLost, setContextLost] = useState(false);
  const [portraitHint, setPortraitHint] = useState(false);
  const [showLookHint, setShowLookHint] = useState(true);

  useEffect(() => {
    const check = () => setPortraitHint(window.innerHeight > window.innerWidth * 1.1 && window.innerWidth < 700);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const engine = createTownEngine(mount, cfg.seed, quality, setContextLost);
    engineRef.current = engine;
    const detachHeadless = cfg.headless ? attachHeadlessApi(engine) : undefined;
    const onDown = (e: KeyboardEvent) => { if (!(e.target instanceof HTMLInputElement)) engine.player.keys.add(e.code); };
    const onUp = (e: KeyboardEvent) => engine.player.keys.delete(e.code);
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);

    const timer = window.setInterval(() => {
      const snap = engine.getHud();
      setHud(snap);
      if (mapRef.current) drawMinimap(mapRef.current, engine.plan, snap.playerX, snap.playerZ, snap.yaw);
    }, 150);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
      detachHeadless?.();
      engine.dispose();
      engineRef.current = null;
    };
  }, [cfg.headless, cfg.seed]);

  const onLookDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookPtr.current) return;
    lookPtr.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
    if (showLookHint) setShowLookHint(false);
  };
  const onLookMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const lp = lookPtr.current;
    if (!lp || lp.id !== e.pointerId) return;
    if (engineRef.current) applyLookDelta(engineRef.current.player, e.clientX - lp.x, e.clientY - lp.y);
    lp.x = e.clientX; lp.y = e.clientY;
  };
  const onLookEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookPtr.current?.id === e.pointerId) lookPtr.current = null;
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#1b242c] select-none touch-none">
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />
      <div
        className="absolute inset-0 z-10 touch-none"
        onPointerDown={onLookDown} onPointerMove={onLookMove} onPointerUp={onLookEnd} onPointerCancel={onLookEnd}
      />
      <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-3 sm:p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-col gap-1">
            <canvas ref={mapRef} width={116} height={96} aria-label="Town minimap" className="rounded-lg border border-white/20 bg-[#1c2520] shadow-md" />
            <span className="px-0.5 text-[11px] font-medium tracking-wide text-white/85 drop-shadow">{APP_NAME}</span>
          </div>
          <HudTopBar
            hud={hud} quality={quality} seed={seed}
            onSpeed={(s) => { engineRef.current?.setSpeed(s); engineRef.current?.setPaused(false); if (engineRef.current) setHud(engineRef.current.getHud()); }}
            onTogglePause={() => { if (!engineRef.current) return; engineRef.current.setPaused(!engineRef.current.paused); setHud(engineRef.current.getHud()); }}
            onQuality={(q) => { setQuality(q); engineRef.current?.setQuality(q); }}
            onRegenerate={(next) => { setSeed(next); engineRef.current?.regenerate(next); if (engineRef.current) setHud(engineRef.current.getHud()); }}
          />
        </div>
        <div className="flex items-end justify-between gap-3">
          <Joystick onMove={(x, y) => { if (engineRef.current) { engineRef.current.player.joyX = x; engineRef.current.player.joyY = y; } }} />
          <DoorCaption nearBuilding={hud.nearBuilding} />
          <div className="flex w-28 justify-end">
            {showLookHint && !cfg.headless && <span className="text-right text-[11px] text-white/70 drop-shadow">Drag to look</span>}
          </div>
        </div>
      </div>
      <PortraitBanner visible={portraitHint} onDismiss={() => setPortraitHint(false)} />
      <ContextLostNotice visible={contextLost} />
    </div>
  );
}
