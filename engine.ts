// engine.ts — Three.js town lifecycle, Render Engine v1.0 integration, interiors, quality, and public handle
import * as THREE from 'three';
import { populateWorldGroup } from './buildWorld';
import { createRenderSetup } from './engineRender';
import { findContainingBuilding, getActiveRoom, sampleFloorY } from './floorHeight';
import { createInteriorRuntime, type InteriorRuntime } from './interiorRuntime';
import { createMaterialLib } from './materialLib';
import { createPlayer, EYE_HEIGHT, getNearestDoor, stepPlayer, type PlayerState } from './playerController';
import { RenderEngine } from './renderEngine';
import { createSkySystem } from './skySystem';
import { generateTown } from './townLayout';
import type { HudSnapshot, QualityLevel, TownPlan } from './types';
import { DAY_DURATION_SECONDS } from './version';

export interface TownEngine {
  plan: TownPlan; player: PlayerState; interior: InteriorRuntime; renderEngine: RenderEngine;
  quality: QualityLevel; timeSeconds: number; speed: number; paused: boolean; orientationPaused: boolean;
  setQuality(q: QualityLevel): void; setSpeed(s: number): void; setPaused(p: boolean): void;
  setOrientationPaused(p: boolean): void; tapAt(ndcX: number, ndcY: number): string | null;
  regenerate(seed: number): void; advanceTime(seconds: number): void; renderNow(): void;
  screenshot(): string; getHud(): HudSnapshot; dispose(): void;
}

export function createTownEngine(
  mount: HTMLElement, initialSeed: number, initialQuality: QualityLevel, onContextLost: (lost: boolean) => void,
): TownEngine {
  const rs = createRenderSetup(mount, onContextLost);
  const { renderer, isSoftGl } = rs;
  const scene = new THREE.Scene();
  scene.environment = rs.envTex;
  const camera = new THREE.PerspectiveCamera(64, Math.max(1, mount.clientWidth) / Math.max(1, mount.clientHeight), 0.12, 320);
  camera.rotation.order = 'YXZ';

  const mats = createMaterialLib(rs.aniso);
  const sky = createSkySystem(scene, !isSoftGl && initialQuality !== 'low');
  const renderEngine = new RenderEngine();
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  const applyQuality = (q: QualityLevel) => {
    renderer.setPixelRatio(isSoftGl ? 1 : Math.min(window.devicePixelRatio || 1, q === 'low' ? 1.0 : q === 'medium' ? 1.25 : 2.0));
    renderer.setSize(mount.clientWidth, mount.clientHeight, false);
    const shadows = !isSoftGl && q !== 'low';
    renderer.shadowMap.enabled = shadows;
    renderer.shadowMap.needsUpdate = shadows;
    sky.setShadowQuality(shadows, q === 'high' ? 2048 : 1024);
    camera.far = q === 'low' ? 190 : q === 'medium' ? 260 : 440;
    camera.updateProjectionMatrix();
  };
  let plan = generateTown(initialSeed);
  let player = createPlayer(plan);
  let interior = createInteriorRuntime(scene, [], [], [], mats);
  let timeSeconds = (9.5 / 24) * DAY_DURATION_SECONDS;
  let elapsedSec = 0; let speed = 1; let paused = false; let orientationPaused = false;
  let quality = initialQuality; let disposed = false;

  const rebuildWorld = (seed: number) => {
    interior.dispose();
    plan = generateTown(seed);
    player = createPlayer(plan);
    const built = populateWorldGroup(worldGroup, plan, mats, renderEngine);
    interior = createInteriorRuntime(scene, built.doors, built.switches, built.cullEntries, mats);
    renderer.shadowMap.needsUpdate = renderer.shadowMap.enabled;
  };
  rebuildWorld(initialSeed);
  applyQuality(initialQuality);

  const renderNow = (dt = 0.016, forceShadow = false) => {
    camera.position.set(player.x, player.y + EYE_HEIGHT + Math.sin(player.bobPhase) * 0.035, player.z);
    camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ');
    camera.updateMatrixWorld(false);
    const sunMoved = sky.update(timeSeconds / DAY_DURATION_SECONDS);
    if ((sunMoved || forceShadow) && renderer.shadowMap.enabled) renderer.shadowMap.needsUpdate = true;
    mats.updateNight(sky.nightFactor, elapsedSec);
    const activeB = findContainingBuilding(plan, player.x, player.z);
    renderEngine.update(camera, activeB, player.x, player.z, player.yaw);
    interior.update(dt, activeB, player.x, player.z, player.yaw, player.floor, sky.nightFactor, true);
    renderer.render(scene, camera);
    renderEngine.recordRender(Math.max(0.0001, dt), renderer);
  };
  if (!isSoftGl) renderer.compile(scene, camera);
  renderNow(0.016, true);

  const onResize = () => {
    camera.aspect = Math.max(1, mount.clientWidth) / Math.max(1, mount.clientHeight);
    camera.updateProjectionMatrix();
    renderer.setSize(Math.max(1, mount.clientWidth), Math.max(1, mount.clientHeight), false);
  };
  window.addEventListener('resize', onResize);

  let lastTs = performance.now();
  const tick = () => {
    if (disposed) return;
    const now = performance.now();
    const dt = Math.min(0.1, (now - lastTs) / 1000);
    lastTs = now;
    if (!orientationPaused) {
      elapsedSec += dt;
      if (!paused) timeSeconds += dt * speed;
      stepPlayer(player, plan, dt);
    }
    renderNow(orientationPaused ? 0 : dt);
    rs.schedule(tick, () => disposed);
  };
  rs.schedule(tick, () => disposed);

  return {
    get plan() { return plan; }, get player() { return player; }, get interior() { return interior; },
    get renderEngine() { return renderEngine; }, get quality() { return quality; },
    get timeSeconds() { return timeSeconds; }, get speed() { return speed; },
    get paused() { return paused; }, get orientationPaused() { return orientationPaused; },
    setQuality: (q) => { quality = q; applyQuality(q); renderNow(0.016, true); },
    setSpeed: (s) => { speed = s; }, setPaused: (p) => { paused = p; }, setOrientationPaused: (p) => { orientationPaused = p; },
    tapAt: (nx, ny) => interior.tapRaycast(nx, ny, camera, player.x, player.z, player.floor),
    regenerate: (seed) => { rebuildWorld(seed); renderNow(0.016, true); },
    advanceTime: (seconds) => { timeSeconds += seconds; elapsedSec += seconds; renderNow(0.2, true); },
    renderNow: () => renderNow(0.2),
    screenshot: () => { renderNow(0.2); return renderer.domElement.toDataURL('image/png'); },
    getHud: () => {
      const m = Math.floor((((timeSeconds / DAY_DURATION_SECONDS) % 1) + 1) % 1 * 1440);
      const b = sampleFloorY(plan, player.x, player.z, player.y).building;
      const rm = getActiveRoom(b, player.x, player.z, player.floor);
      const nd = interior.nearestDoor(player.x, player.z, player.floor, 3.6);
      const ns = interior.nearestSwitch(player.x, player.z, player.floor, 3.6);
      const stats = renderEngine.getStats();
      return {
        timeText: `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`,
        phase: sky.phase, day: Math.floor(timeSeconds / DAY_DURATION_SECONDS) + 1,
        speed, paused: paused || orientationPaused, fps: stats.fps,
        playerX: player.x, playerZ: player.z, playerY: player.y, floor: player.floor, yaw: player.yaw,
        insideRoom: b && rm ? { buildingId: b.id, buildingName: b.name, roomName: rm.name, roomId: rm.id, floor: rm.floor, lightOn: rm.lightOn } : null,
        actionDoor: nd ? { id: nd.data.id, label: nd.data.label, isOpen: nd.data.isOpen } : null,
        actionSwitch: ns ? { id: ns.data.id, roomName: ns.data.name, lightOn: ns.data.lightOn } : null,
        nearBuilding: b ? null : getNearestDoor(plan, player.x, player.z, 6.5),
        renderStats: { ...stats },
      };
    },
    dispose: () => {
      disposed = true; window.removeEventListener('resize', onResize);
      renderEngine.resetScene(); interior.dispose(); mats.dispose(); sky.dispose(); rs.dispose();
    },
  };
}
