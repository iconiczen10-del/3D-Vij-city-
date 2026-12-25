// engine.ts — Three.js town lifecycle, Render Engine v1.0, NPE 1.0, Breakable Engine v1.0, and public handle
import * as THREE from 'three';
import { createBreakableEngine, type BreakableEngine } from './breakableEngine';
import type { ToolMode } from './breakableTypes';
import { populateWorldGroup } from './buildWorld';
import { buildHudSnapshot } from './engineHud';
import { createRenderSetup } from './engineRender';
import { findContainingBuilding } from './floorHeight';
import { raycastFurniture } from './furnitureBuilder';
import { createInteriorRuntime, type InteriorRuntime } from './interiorRuntime';
import { createMaterialLib } from './materialLib';
import { createNpcRenderer, type NpcRenderer } from './npcRenderer';
import { createNpcSimulation, type NpcSimulation } from './npcSimulation';
import { createPlayer, EYE_HEIGHT, stepPlayer, type PlayerState } from './playerController';
import { RenderEngine } from './renderEngine';
import { createSkySystem } from './skySystem';
import { generateTown } from './townLayout';
import type { HudSnapshot, QualityLevel, TownPlan } from './types';
import { DAY_DURATION_SECONDS } from './version';

export interface TownEngine {
  plan: TownPlan; player: PlayerState; interior: InteriorRuntime; renderEngine: RenderEngine;
  npcSim: NpcSimulation; npcRenderer: NpcRenderer; breakable: BreakableEngine;
  quality: QualityLevel; timeSeconds: number; speed: number; paused: boolean; orientationPaused: boolean;
  setQuality(q: QualityLevel): void; setSpeed(s: number): void; setPaused(p: boolean): void;
  setOrientationPaused(p: boolean): void; setTool(t: ToolMode): void;
  tapAt(ndcX: number, ndcY: number): string | null;
  clearSelectedNpc(): void; regenerate(seed: number): void; advanceTime(seconds: number): void;
  renderNow(): void; screenshot(): string; getHud(): HudSnapshot; dispose(): void;
}

export function createTownEngine(
  mount: HTMLElement, initialSeed: number, initialQuality: QualityLevel, onContextLost: (lost: boolean) => void,
): TownEngine {
  const rs = createRenderSetup(mount, onContextLost);
  const { renderer, isSoftGl } = rs;
  const scene = new THREE.Scene(); scene.environment = rs.envTex;
  const camera = new THREE.PerspectiveCamera(64, Math.max(1, mount.clientWidth) / Math.max(1, mount.clientHeight), 0.12, 320);
  camera.rotation.order = 'YXZ';
  const mats = createMaterialLib(rs.aniso);
  const sky = createSkySystem(scene, !isSoftGl && initialQuality !== 'low');
  const renderEngine = new RenderEngine();
  const worldGroup = new THREE.Group(); scene.add(worldGroup);

  const applyQuality = (q: QualityLevel) => {
    renderer.setPixelRatio(isSoftGl ? 1 : Math.min(window.devicePixelRatio || 1, q === 'low' ? 1.0 : q === 'medium' ? 1.25 : 2.0));
    renderer.setSize(mount.clientWidth, mount.clientHeight, false);
    const shadows = !isSoftGl && q !== 'low';
    renderer.shadowMap.enabled = shadows; renderer.shadowMap.needsUpdate = shadows;
    sky.setShadowQuality(shadows, q === 'high' ? 2048 : 1024);
    camera.far = q === 'low' ? 190 : q === 'medium' ? 260 : 440; camera.updateProjectionMatrix();
  };

  let plan = generateTown(initialSeed); let player = createPlayer(plan);
  let interior = createInteriorRuntime(scene, [], [], [], mats);
  let npcSim = createNpcSimulation(plan); let npcRenderer = createNpcRenderer(scene, npcSim, renderEngine, []);
  let breakable!: BreakableEngine;
  let inspectedLabel: string | null = null; let inspectTimer = 0; let selectedNpcId: string | null = null;
  let timeSeconds = (9.5 / 24) * DAY_DURATION_SECONDS;
  let elapsedSec = 0; let speed = 1; let paused = false; let orientationPaused = false;
  let quality = initialQuality; let disposed = false;

  const rebuildWorld = (seed: number) => {
    interior.dispose(); npcRenderer.dispose(); breakable?.dispose();
    selectedNpcId = null; inspectedLabel = null; inspectTimer = 0;
    plan = generateTown(seed); player = createPlayer(plan);
    const built = populateWorldGroup(worldGroup, plan, mats, renderEngine);
    interior = createInteriorRuntime(scene, built.doors, built.switches, built.cullEntries, mats);
    npcSim = createNpcSimulation(plan);
    npcRenderer = createNpcRenderer(scene, npcSim, renderEngine, built.cullEntries);
    breakable = createBreakableEngine(scene, worldGroup, plan, built, interior, mats, renderEngine, (ev) => {
      npcSim.triggerPanic(ev.x, ev.z, ev.radius, ev.reason, ev.severity, ev.evictedBuildingId);
    });
    interior.setPowerChecker(() => breakable.isPowerAvailable());
    renderer.shadowMap.needsUpdate = renderer.shadowMap.enabled;
  };
  rebuildWorld(initialSeed); applyQuality(initialQuality);

  const renderNow = (dt = 0.016, forceShadow = false) => {
    const sh = breakable.shakeOffset;
    camera.position.set(player.x + sh.x, player.y + EYE_HEIGHT + Math.sin(player.bobPhase) * 0.035 + sh.y, player.z);
    camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ');
    camera.updateMatrixWorld(false);
    const sunMoved = sky.update(timeSeconds / DAY_DURATION_SECONDS);
    if ((sunMoved || forceShadow) && renderer.shadowMap.enabled) renderer.shadowMap.needsUpdate = true;
    mats.updateNight(breakable.powerOnline ? sky.nightFactor : 0, elapsedSec);
    const activeB = findContainingBuilding(plan, player.x, player.z);
    renderEngine.update(camera, activeB, player.x, player.z, player.yaw);
    interior.update(dt, activeB, player.x, player.z, player.yaw, player.floor, breakable.powerOnline ? sky.nightFactor : 0, true);
    npcRenderer.update(camera, elapsedSec);
    renderer.render(scene, camera);
    renderEngine.recordRender(Math.max(0.0001, dt), renderer);
  };
  if (!isSoftGl) renderer.compile(scene, camera);
  renderNow(0.016, true);
  const onResize = () => {
    camera.aspect = Math.max(1, mount.clientWidth) / Math.max(1, mount.clientHeight);
    camera.updateProjectionMatrix(); renderer.setSize(Math.max(1, mount.clientWidth), Math.max(1, mount.clientHeight), false);
  };
  window.addEventListener('resize', onResize);
  let lastTs = performance.now();
  const tick = () => {
    if (disposed) return;
    const now = performance.now();
    const dt = Math.min(0.1, (now - lastTs) / 1000); lastTs = now;
    if (!orientationPaused) {
      elapsedSec += dt;
      if (inspectTimer > 0) { inspectTimer -= dt; if (inspectTimer <= 0) inspectedLabel = null; }
      const gameDt = paused ? 0 : dt * speed;
      if (!paused) timeSeconds += gameDt;
      stepPlayer(player, plan, dt);
      npcSim.step(gameDt, dt, timeSeconds / DAY_DURATION_SECONDS);
      npcSim.stepPhysics(player, dt); breakable.update(dt);
    }
    renderNow(orientationPaused ? 0 : dt);
    rs.schedule(tick, () => disposed);
  };
  rs.schedule(tick, () => disposed);

  return {
    get plan() { return plan; }, get player() { return player; }, get interior() { return interior; },
    get renderEngine() { return renderEngine; }, get npcSim() { return npcSim; }, get npcRenderer() { return npcRenderer; },
    get breakable() { return breakable; }, get quality() { return quality; }, get timeSeconds() { return timeSeconds; },
    get speed() { return speed; }, get paused() { return paused; }, get orientationPaused() { return orientationPaused; },
    setQuality: (q) => { quality = q; applyQuality(q); renderNow(0.016, true); },
    setSpeed: (s) => { speed = s; }, setPaused: (p) => { paused = p; }, setOrientationPaused: (p) => { orientationPaused = p; },
    setTool: (t) => { breakable.setTool(t); },
    tapAt: (nx, ny) => {
      breakable.unlockAudio();
      if (breakable.tool !== 'hand') {
        const res = breakable.attackAt(nx, ny, camera, player.x, player.z, player.floor);
        if (res) { inspectedLabel = res; inspectTimer = 3.2; }
        return res;
      }
      const hit = interior.tapRaycast(nx, ny, camera, player.x, player.z, player.floor); if (hit) { inspectedLabel = null; return hit; }
      const npcId = npcRenderer.raycastNpc(nx, ny, camera, player.x, player.z); if (npcId) { selectedNpcId = npcId; inspectedLabel = null; return `npc:${npcId}`; }
      const label = raycastFurniture(breakable.furnitureHits, nx, ny, camera, findContainingBuilding(plan, player.x, player.z)?.id ?? null, player.x, player.z, player.floor);
      if (label) { inspectedLabel = label; inspectTimer = 4.0; return `furniture:${label}`; }
      inspectedLabel = null; return null;
    },
    clearSelectedNpc: () => { selectedNpcId = null; },
    regenerate: (seed) => { rebuildWorld(seed); renderNow(0.016, true); },
    advanceTime: (seconds) => { timeSeconds += seconds; elapsedSec += seconds; npcSim.step(seconds, seconds, timeSeconds / DAY_DURATION_SECONDS); breakable.update(Math.min(0.05, seconds)); renderNow(0.2, true); },
    renderNow: () => renderNow(0.2),
    screenshot: () => { renderNow(0.2); return renderer.domElement.toDataURL('image/png'); },
    getHud: () => buildHudSnapshot(plan, player, interior, renderEngine, sky, npcSim, selectedNpcId, timeSeconds, speed, paused || orientationPaused, inspectedLabel, breakable),
    dispose: () => { disposed = true; window.removeEventListener('resize', onResize); renderEngine.resetScene(); npcRenderer.dispose(); breakable.dispose(); interior.dispose(); mats.dispose(); sky.dispose(); rs.dispose(); },
  };
}
