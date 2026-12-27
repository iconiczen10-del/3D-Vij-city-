// App.tsx — Full-viewport 3D host, safe-area HUD, map route state, driving overlay hook, and camera-isolated controls
import React, { useEffect, useRef, useState } from 'react';
import { createTownEngine, type TownEngine } from './engine';
import { CricketPlayBar } from './CricketPlayBar';
import { attachHeadlessApi } from './headlessApi';
import { ContextLostNotice, HudBottomCenter } from './HudOverlays';
import { blockCameraEvents } from './hudPanelStyle';
import { hudOpacityFromPrefs, hudScaleFromSize, loadHudPrefs, saveHudPrefs, type HudPrefs } from './hudPrefs';
import { HudTopBar } from './HudTopBar';
import { Joystick } from './Joystick';
import type { ActiveMapRoute } from './mapRoutePlanner';
import { drawMinimap } from './minimap';
import { NpcInspector } from './NpcInspector';
import { applyLookDelta } from './playerController';
import type { BenchmarkProgress, BenchmarkResult } from './renderBenchmark';
import { RenderDebugOverlay } from './RenderDebugOverlay';
import { FullscreenRestoreButton, requestFullscreenLandscape, RotateOverlay, StartOverlay } from './StartOverlay';
import { ToolBar } from './ToolBar';
import type { AudioSettings } from './townAudio';
import { TownMapModal } from './TownMapModal';
import type { HudSnapshot, QualityLevel } from './types';
import { useViewportState } from './useViewportState';
import { APP_NAME, DEFAULT_SEED } from './version';

function parseUrlConfig() {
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
  const routeRef = useRef<ActiveMapRoute | null>(null);
  const lookPtr = useRef<{ id: number; x: number; y: number; moved: number } | null>(null);

  const [cfg] = useState(parseUrlConfig);
  const [started, setStarted] = useState(cfg.headless);
  const [fsAllowed, setFsAllowed] = useState(false);
  const { isPortrait, fsLost, setFsLost } = useViewportState(cfg.headless, engineRef);
  const [seed, setSeed] = useState(cfg.seed);
  const [quality, setQuality] = useState<QualityLevel>(defaultQuality);
  const [fpsCap, setFpsCap] = useState<30 | 60>(60);
  const [shadowsEnabled, setShadowsEnabled] = useState(true);
  const [renderDebug, setRenderDebug] = useState(cfg.debug);
  const [hudPrefs, setHudPrefs] = useState<HudPrefs>(loadHudPrefs);
  const [mapOpen, setMapOpen] = useState(false);
  const [route, setRoute] = useState<ActiveMapRoute | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INIT_HUD);
  const [contextLost, setContextLost] = useState(false);
  const [showLookHint, setShowLookHint] = useState(true);
  const [audioSettings, setAudioSettings] = useState<AudioSettings>({ muted: false, master: 0.75, ambience: 0.7, weather: 0.8, sfx: 0.8 });
  const [benchProgress, setBenchProgress] = useState<BenchmarkProgress>({ running: false, phase: 'idle', pct: 0 });
  const [benchResult, setBenchResult] = useState<BenchmarkResult | null>(null);
  routeRef.current = route;
  const updateHudPrefs = (partial: Partial<HudPrefs>) => setHudPrefs((prev) => { const next = { ...prev, ...partial }; saveHudPrefs(next); return next; });

  useEffect(() => {
    const mount = mountRef.current; if (!mount) return;
    const engine = createTownEngine(mount, cfg.seed, quality, setContextLost);
    engineRef.current = engine;
    setFpsCap(engine.fpsCap); setShadowsEnabled(engine.shadowsEnabled); setAudioSettings(engine.getAudioSettings());
    const detachHeadless = cfg.headless ? attachHeadlessApi(engine) : undefined;
    const onDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'F3') { e.preventDefault(); setRenderDebug((v) => !v); return; }
      if (e.code === 'KeyM') { e.preventDefault(); setMapOpen((v) => !v); return; }
      if (e.code === 'Escape') { setMapOpen(false); return; }
      engine.player.keys.add(e.code);
    };
    const onUp = (e: KeyboardEvent) => engine.player.keys.delete(e.code);
    window.addEventListener('keydown', onDown); window.addEventListener('keyup', onUp);
    const timer = window.setInterval(() => {
      const tu0 = performance.now(); const snap = engine.getHud(); setHud(snap);
      if (mapRef.current) drawMinimap(mapRef.current, engine.plan, snap.playerX, snap.playerZ, snap.yaw, engine.npcSim.npcs, engine.getVehicles(), engine.getBusStops(), routeRef.current);
      engine.recordUiMs(performance.now() - tu0);
    }, 150);
    return () => {
      window.clearInterval(timer); window.removeEventListener('keydown', onDown); window.removeEventListener('keyup', onUp);
      detachHeadless?.(); engine.dispose(); engineRef.current = null;
    };
  }, [cfg.headless, cfg.seed]);

  const handleStart = async () => {
    engineRef.current?.unlockAudio();
    const ok = await requestFullscreenLandscape();
    setFsAllowed(ok); setFsLost(!ok ? false : !document.fullscreenElement); setStarted(true);
  };
  const onLookDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!started || isPortrait || mapOpen || lookPtr.current) return;
    lookPtr.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
    if (showLookHint) setShowLookHint(false);
  };
  const onLookMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const lp = lookPtr.current; if (!lp || lp.id !== e.pointerId) return;
    if (engineRef.current) applyLookDelta(engineRef.current.player, e.clientX - lp.x, e.clientY - lp.y);
    lp.moved += Math.hypot(e.clientX - lp.x, e.clientY - lp.y); lp.x = e.clientX; lp.y = e.clientY;
  };
  const onLookEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const lp = lookPtr.current; if (!lp || lp.id !== e.pointerId) return;
    lookPtr.current = null;
    if (lp.moved < 9 && engineRef.current?.tapAt((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1)) setHud(engineRef.current.getHud());
  };

  const hudStyle = { opacity: hudOpacityFromPrefs(hudPrefs), transform: `scale(${hudScaleFromSize(hudPrefs.size, hudPrefs.scalePct)})` };

  return (
    <div className="relative h-[100dvh] w-screen overflow-hidden bg-[#1b242c] select-none touch-none">
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />
      <div className="absolute inset-0 z-10 touch-none" onPointerDown={onLookDown} onPointerMove={onLookMove} onPointerUp={onLookEnd} onPointerCancel={onLookEnd} />
      {started && (
        <div className="hud-safe pointer-events-none absolute inset-0 z-20 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            {hudPrefs.visible ? (
              <div style={hudStyle} className="origin-top-left flex flex-col gap-1">
                <button {...blockCameraEvents} type="button" onClick={() => setMapOpen(true)} aria-label="Open full town map" className="pointer-events-auto overflow-hidden rounded-lg border border-black/15 bg-[#f1f3f4] shadow-md active:scale-[0.98]">
                  <canvas ref={mapRef} width={116} height={96} className="block" />
                </button>
                <span className="px-0.5 text-[10px] font-medium tracking-wide text-white/90 drop-shadow">{APP_NAME} · Map (M)</span>
                <RenderDebugOverlay visible={renderDebug} stats={hud.renderStats} />
                <NpcInspector npc={hud.selectedNpc ?? null} onClose={() => { engineRef.current?.clearSelectedNpc(); if (engineRef.current) setHud(engineRef.current.getHud()); }} />
              </div>
            ) : <div />}
            <div className="flex flex-col items-end gap-1.5">
              <HudTopBar
                hud={hud} quality={quality} fpsCap={fpsCap} shadowsEnabled={shadowsEnabled} seed={seed}
                renderDebug={renderDebug} onToggleDebug={() => setRenderDebug((v) => !v)} hudPrefs={hudPrefs} onHudPrefsChange={updateHudPrefs}
                audioSettings={audioSettings} onAudioChange={(partial) => { const e = engineRef.current; if (!e) return; e.unlockAudio(); e.setAudioSettings(partial); setAudioSettings(e.getAudioSettings()); }}
                onSpeed={(s) => { engineRef.current?.setSpeed(s); engineRef.current?.setPaused(false); if (engineRef.current) setHud(engineRef.current.getHud()); }}
                onTogglePause={() => { if (!engineRef.current) return; engineRef.current.setPaused(!engineRef.current.paused); setHud(engineRef.current.getHud()); }}
                onQuality={(q) => { setQuality(q); engineRef.current?.setQuality(q); if (engineRef.current) setHud(engineRef.current.getHud()); }}
                onFpsCap={(cap) => { setFpsCap(cap); engineRef.current?.setFpsCap(cap); if (engineRef.current) setHud(engineRef.current.getHud()); }}
                onShadows={(en) => { setShadowsEnabled(en); engineRef.current?.setShadows(en); if (engineRef.current) setHud(engineRef.current.getHud()); }}
                onRegenerate={(next) => { setSeed(next); setRoute(null); engineRef.current?.regenerate(next); if (engineRef.current) setHud(engineRef.current.getHud()); }}
                onForceWeather={(c) => { engineRef.current?.forceWeather(c); if (engineRef.current) setHud(engineRef.current.getHud()); }}
                benchmarkProgress={benchProgress} benchmarkResult={benchResult}
                onRunBenchmark={() => { const e = engineRef.current; if (!e || benchProgress.running) return; e.runBenchmark((p) => setBenchProgress(p)).then((r) => setBenchResult(r)); }}
                onCancelBenchmark={() => engineRef.current?.cancelBenchmark()}
              />
              {hudPrefs.visible && <FullscreenRestoreButton visible={fsAllowed && fsLost && !cfg.headless} onRestore={handleStart} />}
            </div>
          </div>
          {hudPrefs.visible && (
            <div className="flex items-end justify-between gap-2">
              <div {...blockCameraEvents} style={hudStyle} className="origin-bottom-left">
                <Joystick onMove={(x, y) => { if (engineRef.current) { engineRef.current.player.joyX = x; engineRef.current.player.joyY = y; } }} />
              </div>
              <div {...blockCameraEvents} style={hudStyle} className="origin-bottom flex flex-col items-center gap-1.5">
                <CricketPlayBar state={hud.liveCricket} onMode={(m) => { engineRef.current?.npcSim.cricket.setPlayMode(m); if (engineRef.current) setHud(engineRef.current.getHud()); }} onPlayBall={(i) => { engineRef.current?.npcSim.cricket.playManualBall(i); if (engineRef.current) setHud(engineRef.current.getHud()); }} onSkipResult={() => { const e = engineRef.current; if (!e) return; const d = e.getDate(); e.npcSim.cricket.simulateNextMatch(d.totalDayIndex, d.weekdayIndex, d.year); setHud(e.getHud()); }} />
                <HudBottomCenter hud={hud} onToggleDoor={(id) => { engineRef.current?.interior.toggleDoor(id); if (engineRef.current) setHud(engineRef.current.getHud()); }} onToggleLight={(id) => { engineRef.current?.interior.toggleLight(id); if (engineRef.current) setHud(engineRef.current.getHud()); }} onEnterVehicle={() => { engineRef.current?.enterNearestVehicle(); if (engineRef.current) setHud(engineRef.current.getHud()); }} onHorn={() => engineRef.current?.honkHorn()} onLights={() => { engineRef.current?.toggleHeadlights(); if (engineRef.current) setHud(engineRef.current.getHud()); }} onExitVehicle={() => { engineRef.current?.exitVehicle(); if (engineRef.current) setHud(engineRef.current.getHud()); }} />
              </div>
              <div {...blockCameraEvents} style={hudStyle} className="origin-bottom-right flex flex-col items-end gap-1">
                {showLookHint && !cfg.headless && <span className="text-right text-[10px] text-white/70 drop-shadow">Drag to look · tap to use</span>}
                <ToolBar tool={hud.toolMode ?? 'hand'} onSelect={(t) => { engineRef.current?.setTool(t); if (engineRef.current) setHud(engineRef.current.getHud()); }} />
              </div>
            </div>
          )}
        </div>
      )}
      <TownMapModal open={mapOpen && started && !isPortrait} engine={engineRef.current} route={route} onRouteChange={setRoute} onClose={() => setMapOpen(false)} />
      <StartOverlay visible={!started && !isPortrait} onStart={handleStart} />
      <RotateOverlay visible={isPortrait} />
      <ContextLostNotice visible={contextLost} />
    </div>
  );
}
