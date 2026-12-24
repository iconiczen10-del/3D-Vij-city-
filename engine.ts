// engine.ts — Three.js town lifecycle, quality presets, world rebuild, day/night loop, and public handle
import * as THREE from 'three';
import { populateWorldGroup } from './buildWorld';
import { createRenderSetup } from './engineRender';
import { createMaterialLib } from './materialLib';
import { createPlayer, EYE_HEIGHT, getNearestDoor, stepPlayer, type PlayerState } from './playerController';
import { createSkySystem } from './skySystem';
import { generateTown } from './townLayout';
import type { HudSnapshot, QualityLevel, TownPlan } from './types';
import { DAY_DURATION_SECONDS } from './version';

export interface TownEngine {
  plan: TownPlan;
  player: PlayerState;
  quality: QualityLevel;
  timeSeconds: number;
  speed: number;
  paused: boolean;
  setQuality(q: QualityLevel): void;
  setSpeed(s: number): void;
  setPaused(p: boolean): void;
  regenerate(seed: number): void;
  advanceTime(seconds: number): void;
  syncCamera(): void;
  renderNow(): void;
  screenshot(): string;
  getHud(): HudSnapshot;
  dispose(): void;
}

export function createTownEngine(
  mount: HTMLElement,
  initialSeed: number,
  initialQuality: QualityLevel,
  onContextLost: (lost: boolean) => void,
): TownEngine {
  const rs = createRenderSetup(mount, onContextLost);
  const { renderer, isSoftGl } = rs;
  const scene = new THREE.Scene();
  scene.environment = rs.envTex;

  const camera = new THREE.PerspectiveCamera(64, Math.max(1, mount.clientWidth) / Math.max(1, mount.clientHeight), 0.15, 320);
  camera.rotation.order = 'YXZ';

  const mats = createMaterialLib(rs.aniso);
  const sky = createSkySystem(scene, !isSoftGl && initialQuality !== 'low');
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  const applyQuality = (q: QualityLevel) => {
    const dprCap = q === 'low' ? 1.0 : q === 'medium' ? 1.25 : 2.0;
    renderer.setPixelRatio(isSoftGl ? 1 : Math.min(window.devicePixelRatio || 1, dprCap));
    renderer.setSize(mount.clientWidth, mount.clientHeight, false);
    const shadows = !isSoftGl && q !== 'low';
    renderer.shadowMap.enabled = shadows;
    sky.setShadowQuality(shadows, q === 'high' ? 2048 : 1024);
    camera.far = q === 'low' ? 190 : q === 'medium' ? 260 : 440;
    camera.updateProjectionMatrix();
  };

  let plan = generateTown(initialSeed);
  let player = createPlayer(plan);
  let timeSeconds = (9.5 / 24) * DAY_DURATION_SECONDS;
  let elapsedSec = 0;
  let speed = 1;
  let paused = false;
  let quality = initialQuality;
  let fps = 30;
  let fpsFrames = 0;
  let fpsTimer = 0;
  let disposed = false;

  const rebuildWorld = (seed: number) => {
    plan = generateTown(seed);
    player = createPlayer(plan);
    populateWorldGroup(worldGroup, plan, mats);
  };

  rebuildWorld(initialSeed);
  applyQuality(initialQuality);

  const syncCamera = () => {
    camera.position.set(player.x, EYE_HEIGHT + Math.sin(player.bobPhase) * 0.04, player.z);
    camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ');
  };
  const renderNow = () => {
    syncCamera();
    sky.update(timeSeconds / DAY_DURATION_SECONDS);
    mats.updateNight(sky.nightFactor, elapsedSec);
    renderer.render(scene, camera);
  };
  if (!isSoftGl) renderer.compile(scene, camera);
  renderNow();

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
    elapsedSec += dt;
    if (!paused) timeSeconds += dt * speed;
    stepPlayer(player, plan, dt);
    fpsFrames += 1;
    fpsTimer += dt;
    if (fpsTimer >= 0.5) { fps = Math.round(fpsFrames / fpsTimer); fpsFrames = 0; fpsTimer = 0; }
    renderNow();
    rs.schedule(tick, () => disposed);
  };
  rs.schedule(tick, () => disposed);

  return {
    get plan() { return plan; }, get player() { return player; }, get quality() { return quality; },
    get timeSeconds() { return timeSeconds; }, get speed() { return speed; }, get paused() { return paused; },
    setQuality: (q) => { quality = q; applyQuality(q); renderNow(); },
    setSpeed: (s) => { speed = s; },
    setPaused: (p) => { paused = p; },
    regenerate: (seed) => { rebuildWorld(seed); renderNow(); },
    advanceTime: (seconds) => { timeSeconds += seconds; elapsedSec += seconds; renderNow(); },
    syncCamera, renderNow,
    screenshot: () => { renderNow(); return renderer.domElement.toDataURL('image/png'); },
    getHud: () => {
      const m = Math.floor((((timeSeconds / DAY_DURATION_SECONDS) % 1) + 1) % 1 * 1440);
      return {
        timeText: `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`,
        phase: sky.phase, day: Math.floor(timeSeconds / DAY_DURATION_SECONDS) + 1,
        speed, paused, fps, playerX: player.x, playerZ: player.z, yaw: player.yaw,
        nearBuilding: getNearestDoor(plan, player.x, player.z, 6.5),
      };
    },
    dispose: () => {
      disposed = true;
      window.removeEventListener('resize', onResize);
      mats.dispose(); sky.dispose(); rs.dispose();
    },
  };
}
