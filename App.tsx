// App.tsx — Full-viewport 3D canvas host, fullscreen start, portrait pause, tap raycast, and safe-area HUD
import React, { useEffect, useRef, useState } from 'react';
import { createTownEngine, type TownEngine } from './engine';
import { attachHeadlessApi } from './headlessApi';
import { ContextLostNotice, HudBottomCenter } from './HudOverlays';
import { HudTopBar } from './HudTopBar';
import { Joystick } from './Joystick';
import { drawMinimap } from './minimap';
import { NpcInspector } from './NpcInspector';
import { applyLookDelta } from './playerController';
import { RenderDebugOverlay } from './RenderDebugOverlay';
import { FullscreenRestoreButton, requestFullscreenLandscape, RotateOverlay, StartOverlay } from './StartOverlay';
import { ToolBar } from './ToolBar';
import type { AudioSettings } from './townAudio';
import type { HudSnapshot, QualityLevel } from './types';
import { useViewportState } from './useViewportState';
import { APP_NAME, DEFAULT_SEED } from './version';

function parseUrlConfig(): { seed: number; headless: boolean; debug: boolean } {
  const params = new URLSearchParams(window.location.search);
  const parsed = Number.parseInt(params.get('seed') ?? '', 10);
  return { seed: Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_SEED, headless: params.has('headless'), debug: params.has('renderDebug') };
}
function defaultQuality(): QualityLevel {
  const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  return isTouch && Math.min(window.innerWidth, window.innerHeight) < 600 ? 'low' : 'medium';
}
const INIT_HUD: HudSnapshot = {
  timeText: '06:00', phase: 'Dawn', day: 1, speed: 1, paused: false, fps: 30,
  playerX: 0, playerZ: 12.5, playerY: 0, floor: 0, yaw: 0,
  insideRoom: null, actionDoor: null, actionSwitch: null, nearBuilding: null,
};

export default function App() {
  const mountRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<TownEngine | null>(null);
  const lookPtr = useRef<{ id: number; x: number; y: number; moved: number } | null>(null);

  const [cfg] = useState(parseUrlConfig);
  const [started, setStarted] = useState(cfg.headless);
  const [fsAllowed, setFsAllowed] = useState(false);
  const { isPortrait, fsLost, setFsLost } = useViewportState(cfg.headless, engineRef);
  const [seed, setSeed] = useState(cfg.seed);
  const [quality, setQuality] = useState<QualityLevel>(defaultQuality);
  const [renderDebug, setRenderDebug] = useState(cfg.debug);
  const [hud, setHud] = useState<HudSnapshot>(INIT_HUD);
  const [contextLost, setContextLost] = useState(false);
  const [showLookHint, setShowLookHint] = useState(true);
  const [audioSettings, setAudioSettings] = useState<AudioSettings>({
    muted: false, master: 0.75, ambience: 0.7, weather: 0.8, sfx: 0.8,
  });

  useEffect(() => {
    const mount = mountRef.current; if (!mount) return;
    const engine = createTownEngine(mount, cfg.seed, quality, setContextLost);
    engineRef.current = engine;
    setAudioSettings(engine.getAudioSettings());
    const detachHeadless = cfg.headless ? attachHeadlessApi(engine) : undefined;
    const onDown = (e: KeyboardEvent) => {
      if (e.code === 'F3') { e.preventDefault(); setRenderDebug((v) => !v); return; }
      if (!(e.target instanceof HTMLInputElement)) engine.player.keys.add(e.code);
    };
    const onUp = (e: KeyboardEvent) => engine.player.keys.delete(e.code);
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    const timer = window.setInterval(() => {
      const snap = engine.getHud();
      setHud(snap);
      if (mapRef.current) drawMinimap(mapRef.current, engine.plan, snap.playerX, snap.playerZ, snap.yaw, engine.npcSim.npcs);
    }, 150);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
      detachHeadless?.(); engine.dispose(); engineRef.current = null;
    };
  }, [cfg.headless, cfg.seed]);

  const handleStart = async () => {
    engineRef.current?.unlockAudio();
    const ok = await requestFullscreenLandscape();
    setFsAllowed(ok);
    setFsLost(!ok ? false : !document.fullscreenElement);
    setStarted(true);
  };
  const onLookDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!started || isPortrait || lookPtr.current) return;
    lookPtr.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
    if (showLookHint) setShowLookHint(false);
  };
  const onLookMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const lp = lookPtr.current; if (!lp || lp.id !== e.pointerId) return;
    const dx = e.clientX - lp.x, dy = e.clientY - lp.y;
    lp.moved += Math.hypot(dx, dy);
    if (engineRef.current) applyLookDelta(engineRef.current.player, dx, dy);
    lp.x = e.clientX; lp.y = e.clientY;
  };
  const onLookEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const lp = lookPtr.current; if (!lp || lp.id !== e.pointerId) return;
    lookPtr.current = null;
    if (lp.moved < 9 && engineRef.current?.tapAt((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1)) {
      setHud(engineRef.current.getHud());
    }
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#1b242c] select-none touch-none">
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />
      <div className="absolute inset-0 z-10 touch-none" onPointerDown={onLookDown} onPointerMove={onLookMove} onPointerUp={onLookEnd} onPointerCancel={onLookEnd} />
      {started && (
        <div className="hud-safe pointer-events-none absolute inset-0 z-20 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-col gap-1">
              <canvas ref={mapRef} width={116} height={96} aria-label="Town minimap" className="rounded-lg border border-white/20 bg-[#1c2520] shadow-md" />
              <span className="px-0.5 text-[11px] font-medium tracking-wide text-white/85 drop-shadow">{APP_NAME}</span>
              <RenderDebugOverlay visible={renderDebug} stats={hud.renderStats} />
              <NpcInspector npc={hud.selectedNpc ?? null} onClose={() => { engineRef.current?.clearSelectedNpc(); if (engineRef.current) setHud(engineRef.current.getHud()); }} />
            </div>
            <div className="flex flex-col items-end gap-1.5">
              <HudTopBar
                hud={hud} quality={quality} seed={seed}
                renderDebug={renderDebug} onToggleDebug={() => setRenderDebug((v) => !v)}
                audioSettings={audioSettings}
                onAudioChange={(partial) => {
                  const eng = engineRef.current;
                  if (!eng) return;
                  eng.unlockAudio();
                  eng.setAudioSettings(partial);
                  setAudioSettings(eng.getAudioSettings());
                }}
                onSpeed={(s) => { engineRef.current?.setSpeed(s); engineRef.current?.setPaused(false); if (engineRef.current) setHud(engineRef.current.getHud()); }}
                onTogglePause={() => { if (!engineRef.current) return; engineRef.current.setPaused(!engineRef.current.paused); setHud(engineRef.current.getHud()); }}
                onQuality={(q) => { setQuality(q); engineRef.current?.setQuality(q); }}
                onRegenerate={(next) => { setSeed(next); engineRef.current?.regenerate(next); if (engineRef.current) setHud(engineRef.current.getHud()); }}
                onForceWeather={(c) => { engineRef.current?.forceWeather(c); if (engineRef.current) setHud(engineRef.current.getHud()); }}
              />
              <FullscreenRestoreButton visible={fsAllowed && fsLost && !cfg.headless} onRestore={handleStart} />
            </div>
          </div>
          <div className="flex items-end justify-between gap-3">
            <Joystick onMove={(x, y) => { if (engineRef.current) { engineRef.current.player.joyX = x; engineRef.current.player.joyY = y; } }} />
            <HudBottomCenter
              hud={hud}
              onToggleDoor={(id) => { engineRef.current?.interior.toggleDoor(id); if (engineRef.current) setHud(engineRef.current.getHud()); }}
              onToggleLight={(id) => { engineRef.current?.interior.toggleLight(id); if (engineRef.current) setHud(engineRef.current.getHud()); }}
            />
            <div className="flex flex-col items-end gap-1">
              {showLookHint && !cfg.headless && <span className="text-right text-[11px] text-white/70 drop-shadow">Drag to look · tap to use</span>}
              <ToolBar tool={hud.toolMode ?? 'hand'} onSelect={(t) => { engineRef.current?.setTool(t); if (engineRef.current) setHud(engineRef.current.getHud()); }} />
            </div>
          </div>
        </div>
      )}
      <StartOverlay visible={!started && !isPortrait} onStart={handleStart} />
      <RotateOverlay visible={isPortrait} />
      <ContextLostNotice visible={contextLost} />
    </div>
  );
}
