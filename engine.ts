// engine.ts — Three.js town lifecycle, Render Engine v1.0, NPE 1.0, Breakable Engine v1.0, Calendar & Weather, 30 FPS cap
import * as THREE from 'three';
import { createBreakableEngine, type BreakableEngine } from './breakableEngine';
import type { ToolMode } from './breakableTypes';
import { createWeatheringMaterials } from './buildingWeathering';
import { populateWorldGroup, type BuiltWorld } from './buildWorld';
import { getCalendarSnapshot, type CalendarSnapshot, type SeasonName } from './calendarSystem';
import { buildHudSnapshot } from './engineHud';
import { createRenderSetup } from './engineRender';
import { findContainingBuilding } from './floorHeight';
import { raycastFurniture } from './furnitureBuilder';
import { createInteriorRuntime, type InteriorRuntime } from './interiorRuntime';
import { buildLivedInWorld, type LivedInWorld } from './livedInWorld';
import { createMaterialLib } from './materialLib';
import { createNpcRenderer, type NpcRenderer } from './npcRenderer';
import { createNpcSimulation, type NpcSimulation } from './npcSimulation';
import { createPlayer, EYE_HEIGHT, stepPlayer, type PlayerState } from './playerController';
import { RenderEngine } from './renderEngine';
import { createSkySystem } from './skySystem';
import { resolveSupplyAnchors } from './supplyAnchors';
import { createSupplyVisuals, type SupplyVisuals } from './supplyVisuals';
import { createTownAudio, type AudioSettings } from './townAudio';
import { isOnRoadOrSidewalk, SQUARE_BOUNDS } from './townConfig';
import { generateTown } from './townLayout';
import { createTownLife } from './townLife';
import { createTrafficSystem, type TrafficSystem } from './trafficSystem';
import type { HudSnapshot, QualityLevel, TownPlan } from './types';
import { DAY_DURATION_SECONDS, START_TIME_SECONDS } from './version';
import { createWeatherSystem, type WeatherCondition, type WeatherSystem } from './weatherSystem';
import { createWeatherVisuals } from './weatherVisuals';

export interface TownEngine {
  plan: TownPlan; player: PlayerState; interior: InteriorRuntime; renderEngine: RenderEngine;
  npcSim: NpcSimulation; npcRenderer: NpcRenderer; breakable: BreakableEngine;
  weather: WeatherSystem;
  quality: QualityLevel; timeSeconds: number; speed: number; paused: boolean; orientationPaused: boolean;
  getDate(): CalendarSnapshot;
  setQuality(q: QualityLevel): void; setSpeed(s: number): void; setPaused(p: boolean): void;
  setOrientationPaused(p: boolean): void; setTool(t: ToolMode): void;
  forceWeather(c: WeatherCondition | null): void;
  unlockAudio(): void;
  getAudioSettings(): AudioSettings;
  setAudioSettings(partial: Partial<AudioSettings>): void;
  tapAt(ndcX: number, ndcY: number): string | null;
  clearSelectedNpc(): void; regenerate(seed: number): void;
  advanceTime(seconds: number): void; skipDays(days: number): void;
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
  const sky = createSkySystem(scene, false);
  const renderEngine = new RenderEngine();
  const worldGroup = new THREE.Group(); scene.add(worldGroup);
  const weather = createWeatherSystem(initialSeed);
  const weathering = createWeatheringMaterials();
  const townAudio = createTownAudio();
  const weatherVisuals = createWeatherVisuals(scene, initialQuality);
  const townLife = createTownLife(scene, initialQuality, [], [], mats);

  let plan = generateTown(initialSeed); let player = createPlayer(plan);
  let interior = createInteriorRuntime(scene, [], [], [], mats);
  let npcSim = createNpcSimulation(plan); let npcRenderer = createNpcRenderer(scene, npcSim, renderEngine, []);
  let breakable!: BreakableEngine;
  let builtWorld: BuiltWorld | null = null;
  let livedIn: LivedInWorld | null = null;
  let traffic: TrafficSystem | null = null;
  let supplyVisuals: SupplyVisuals | null = null;
  let inspectedLabel: string | null = null; let inspectTimer = 0; let selectedNpcId: string | null = null;
  let timeSeconds = START_TIME_SECONDS;
  let elapsedSec = 0; let speed = 1; let paused = false; let orientationPaused = false;
  let quality = initialQuality; let disposed = false;
  let lastSeason: SeasonName | '' = '';
  let lastActiveBId = '';
  let lastStepX = player.x; let lastStepZ = player.z; let stepAccum = 0;

  const applyQuality = (q: QualityLevel) => {
    renderer.setPixelRatio(isSoftGl ? 1 : Math.min(window.devicePixelRatio || 1, q === 'low' ? 1.0 : q === 'medium' ? 1.25 : 2.0));
    renderer.setSize(mount.clientWidth, mount.clientHeight, false);
    // Real-time shadows stay off on all tiers; soft painted contact shadows handle grounding
    renderer.shadowMap.enabled = false; renderer.shadowMap.autoUpdate = false;
    sky.setShadowQuality(false, 512);
    weatherVisuals.setQuality(q);
    townLife.setQuality(q);
    traffic?.setQuality(q);
    camera.far = q === 'low' ? 190 : q === 'medium' ? 260 : 440; camera.updateProjectionMatrix();
  };

  const hillColors: Record<SeasonName, string> = {
    Spring: '#597848',
    Summer: '#837b4b',
    Rainy: '#3e6638',
    Winter: '#68644f',
  };

  const applySeasonVisuals = (season: SeasonName) => {
    if (season === lastSeason) return;
    lastSeason = season;
    mats.updateSeason(season);
    builtWorld?.treeHandles.setSeason(season);
    livedIn?.setSeason(season);
    if (builtWorld?.hillMat) builtWorld.hillMat.color.set(hillColors[season]);
    if (builtWorld?.bloomMesh) {
      builtWorld.bloomMesh.visible = season !== 'Winter';
      builtWorld.bloomMesh.scale.y = season === 'Spring' ? 1.0 : season === 'Rainy' ? 0.78 : 0.52;
    }
  };

  const rebuildWorld = (seed: number) => {
    interior.dispose(); npcRenderer.dispose(); breakable?.dispose();
    livedIn?.dispose(); livedIn = null;
    traffic?.dispose(); traffic = null;
    supplyVisuals?.dispose(); supplyVisuals = null;
    selectedNpcId = null; inspectedLabel = null; inspectTimer = 0;
    lastSeason = ''; lastActiveBId = '';
    plan = generateTown(seed); player = createPlayer(plan);
    lastStepX = player.x; lastStepZ = player.z; stepAccum = 0;
    const built = populateWorldGroup(worldGroup, plan, mats, renderEngine, weathering);
    builtWorld = built;
    interior = createInteriorRuntime(scene, built.doors, built.switches, built.cullEntries, mats);
    npcSim = createNpcSimulation(plan);
    npcRenderer = createNpcRenderer(scene, npcSim, renderEngine, built.cullEntries);
    livedIn = buildLivedInWorld(plan, mats, worldGroup, npcSim.npcs);
    townLife.rebuild(livedIn.wirePerches, livedIn.chimneyTops);
    traffic = createTrafficSystem(scene, quality, livedIn.busStops, mats);
    supplyVisuals = createSupplyVisuals(scene, resolveSupplyAnchors(plan));
    breakable = createBreakableEngine(scene, worldGroup, plan, built, interior, mats, renderEngine, (ev) => {
      npcSim.triggerPanic(ev.x, ev.z, ev.radius, ev.reason, ev.severity, ev.evictedBuildingId);
    });
    interior.setPowerChecker(() => breakable.isPowerAvailable());
    interior.setDoorSoundCallback((isOpen, dx, dz) => {
      townAudio.playDoor(isOpen, Math.hypot(player.x - dx, player.z - dz));
    });
    weather.setSeed(seed);
    weather.snapToTime(timeSeconds);
    weatherVisuals.rebuildPuddles(plan);
    applySeasonVisuals(getCalendarSnapshot(timeSeconds).season);
  };
  rebuildWorld(initialSeed); applyQuality(initialQuality);

  const renderNow = (dt = 0.033) => {
    const sh = breakable.shakeOffset;
    const camX = player.x + sh.x;
    const camY = player.y + EYE_HEIGHT + Math.sin(player.bobPhase) * 0.035 + sh.y;
    const camZ = player.z;
    camera.position.set(camX, camY, camZ);
    camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ');
    camera.updateMatrixWorld(false);

    const cal = getCalendarSnapshot(timeSeconds);
    applySeasonVisuals(cal.season);
    const activeB = findContainingBuilding(plan, player.x, player.z);
    const isInside = !!activeB;

    // Shop doorbell chime when walking into a shop
    const activeId = activeB?.id ?? '';
    if (activeId !== lastActiveBId) {
      if (activeB && activeB.category === 'shop') townAudio.playShopBell();
      lastActiveBId = activeId;
    }

    const flash = weatherVisuals.update(
      dt, player.x, player.z, isInside, weather.state, sky.nightFactor,
      (intensity) => townAudio.playThunder(intensity),
    );
    sky.update(cal.timeOfDay01, cal.solar, cal.moon, {
      cloudCover: weather.state.cloudCover,
      rainIntensity: weather.state.rainIntensity,
      fogDensity: weather.state.fogDensity,
      season: cal.season,
      lightningFlash: flash,
    });
    mats.updateNight(breakable.powerOnline ? sky.nightFactor : 0, elapsedSec);
    mats.updateWetness(weather.state.wetness);
    mats.updateWind(elapsedSec, weather.state.windKmh);
    weathering.update(Math.max(0, (timeSeconds - START_TIME_SECONDS) / DAY_DURATION_SECONDS), weather.state.wetness, cal.season);
    if (builtWorld) {
      const secMaxDistSq = quality === 'low' ? 0 : quality === 'medium' ? 58 * 58 : 95 * 95;
      for (const dh of builtWorld.detailHandles) {
        if (dh.building.collapsed || secMaxDistSq === 0) { dh.secondaryGroup.visible = false; continue; }
        const dx = dh.building.x - camX;
        const dz = dh.building.z - camZ;
        dh.secondaryGroup.visible = dx * dx + dz * dz <= secMaxDistSq;
      }
    }

    townLife.update(dt, elapsedSec, player.x, player.z, isInside, weather.state, cal.season, sky.nightFactor, camX, camY, camZ);
    traffic?.update(dt, player.x, player.z, isInside, npcSim.npcs, weather.state, sky.nightFactor);

    // Distance-based footsteps on road, grass, or indoor floor
    if (!orientationPaused) {
      const moved = Math.hypot(player.x - lastStepX, player.z - lastStepZ);
      lastStepX = player.x; lastStepZ = player.z;
      if (moved > 0 && moved < 2.5) {
        stepAccum += moved;
        if (stepAccum >= 1.55) {
          stepAccum = 0;
          const inSq = player.x >= SQUARE_BOUNDS.minX && player.x <= SQUARE_BOUNDS.maxX && player.z >= SQUARE_BOUNDS.minZ && player.z <= SQUARE_BOUNDS.maxZ;
          const surface = isInside ? 'indoor' : (isOnRoadOrSidewalk(player.x, player.z, 0.2) || inSq) ? 'road' : 'grass';
          townAudio.playFootstep(surface);
        }
      }
      // Count nearby outdoor citizens for crowd murmur
      let nearbyNpcCount = 0;
      let nearestNpcDist = 999;
      const npcs = npcSim.npcs;
      for (let i = 0; i < npcs.length; i++) {
        const n = npcs[i];
        if (n.locationKind === 'interior') continue;
        const d = Math.hypot(n.x - player.x, n.z - player.z);
        if (d < 16) {
          nearbyNpcCount++;
          if (d < nearestNpcDist) nearestNpcDist = d;
        }
      }
      townAudio.update(dt, {
        insideBuilding: isInside,
        topFloor: isInside && activeB ? player.floor >= Math.max(0, activeB.floors - 1) : false,
        hour: cal.hour,
        nightFactor: sky.nightFactor,
        weather: weather.state,
        nearbyNpcCount,
        nearestNpcDist,
        nearestVehicle: traffic?.nearestVehicle(player.x, player.z) ?? null,
      });
    }

    renderEngine.update(camera, activeB, player.x, player.z, player.yaw);
    interior.update(dt, activeB, player.x, player.z, player.yaw, player.floor, breakable.powerOnline ? sky.nightFactor : 0, true);
    npcRenderer.update(camera, elapsedSec, activeB?.id ?? null);
    supplyVisuals?.update(activeB?.id ?? null, npcSim.npcs, npcSim.supply);
    renderer.render(scene, camera);
    renderEngine.recordRender(Math.max(0.0001, dt), renderer);
  };
  if (!isSoftGl) renderer.compile(scene, camera);
  renderNow(0.033);

  const onResize = () => {
    camera.aspect = Math.max(1, mount.clientWidth) / Math.max(1, mount.clientHeight);
    camera.updateProjectionMatrix(); renderer.setSize(Math.max(1, mount.clientWidth), Math.max(1, mount.clientHeight), false);
  };
  window.addEventListener('resize', onResize);

  let lastTs = performance.now();
  const tick = () => {
    if (disposed) return;
    const now = performance.now();
    // Cap dt at 0.25s while remaining fully frame-rate independent (30fps or slower)
    const dt = Math.min(0.25, Math.max(0.001, (now - lastTs) / 1000)); lastTs = now;
    if (!orientationPaused) {
      elapsedSec += dt;
      if (inspectTimer > 0) { inspectTimer -= dt; if (inspectTimer <= 0) inspectedLabel = null; }
      const gameDt = paused ? 0 : dt * speed;
      if (!paused) timeSeconds += gameDt;
      weather.update(timeSeconds, dt, gameDt);
      const cal = getCalendarSnapshot(timeSeconds);

      // Substep movement & physics if frame dt > 0.05s so walking/collisions never tunnel
      const substeps = dt > 0.05 ? Math.min(5, Math.ceil(dt / 0.04)) : 1;
      const subDt = dt / substeps;
      for (let i = 0; i < substeps; i++) {
        stepPlayer(player, plan, subDt);
        npcSim.stepPhysics(player, subDt);
      }
      npcSim.setPowerOnline(breakable.powerOnline);
      npcSim.step(gameDt, dt, cal.timeOfDay01, { isSunday: cal.isSunday, isRaining: weather.state.isRaining }, timeSeconds);
      breakable.update(dt);
    }
    renderNow(orientationPaused ? 0 : dt);
    rs.schedule(tick, () => disposed);
  };
  rs.schedule(tick, () => disposed);

  const advanceTime = (seconds: number) => {
    const safeSec = Math.max(0, seconds);
    const chunkSec = 0.05;
    let rem = safeSec;
    while (rem > 0) {
      const stepSec = Math.min(rem, chunkSec);
      timeSeconds += stepSec;
      elapsedSec += stepSec;
      weather.update(timeSeconds, stepSec, stepSec);
      const cal = getCalendarSnapshot(timeSeconds);
      npcSim.setPowerOnline(breakable.powerOnline);
      npcSim.step(stepSec, stepSec, cal.timeOfDay01, { isSunday: cal.isSunday, isRaining: weather.state.isRaining }, timeSeconds);
      npcSim.stepPhysics(null, stepSec);
      rem -= stepSec;
    }
    breakable.update(Math.min(0.05, safeSec));
    renderNow(0.033);
  };

  return {
    get plan() { return plan; }, get player() { return player; }, get interior() { return interior; },
    get renderEngine() { return renderEngine; }, get npcSim() { return npcSim; }, get npcRenderer() { return npcRenderer; },
    get breakable() { return breakable; }, get weather() { return weather; },
    get quality() { return quality; }, get timeSeconds() { return timeSeconds; },
    get speed() { return speed; }, get paused() { return paused; }, get orientationPaused() { return orientationPaused; },
    getDate: () => getCalendarSnapshot(timeSeconds),
    setQuality: (q) => { quality = q; applyQuality(q); renderNow(0.033); },
    setSpeed: (s) => {
      if (s === 0) { paused = true; return; }
      const allowed = [1, 5, 20, 50];
      speed = allowed.includes(s) ? s : allowed.reduce((a, b) => (Math.abs(b - s) < Math.abs(a - s) ? b : a));
      paused = false;
    },
    setPaused: (p) => { paused = p; }, setOrientationPaused: (p) => { orientationPaused = p; },
    setTool: (t) => { breakable.setTool(t); },
    forceWeather: (c) => {
      weather.forceWeather(c);
      weather.update(timeSeconds, 1.5, 0);
      if (c) weather.snapToTime(timeSeconds);
      renderNow(0.033);
    },
    unlockAudio: () => { breakable.unlockAudio(); townAudio.unlock(); },
    getAudioSettings: () => townAudio.getSettings(),
    setAudioSettings: (partial) => townAudio.setSettings(partial),
    tapAt: (nx, ny) => {
      breakable.unlockAudio(); townAudio.unlock();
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
    regenerate: (seed) => { rebuildWorld(seed); renderNow(0.033); },
    advanceTime,
    skipDays: (days) => advanceTime(Math.max(0, days) * DAY_DURATION_SECONDS),
    renderNow: () => renderNow(0.033),
    screenshot: () => { renderNow(0.033); return renderer.domElement.toDataURL('image/png'); },
    getHud: () => buildHudSnapshot(
      plan, player, interior, renderEngine, sky, npcSim, selectedNpcId, timeSeconds, speed,
      paused || orientationPaused, inspectedLabel, breakable, getCalendarSnapshot(timeSeconds), weather.state,
    ),
    dispose: () => {
      disposed = true; window.removeEventListener('resize', onResize);
      renderEngine.resetScene(); npcRenderer.dispose(); breakable.dispose(); interior.dispose();
      livedIn?.dispose(); townLife.dispose(); traffic?.dispose(); supplyVisuals?.dispose();
      weatherVisuals.dispose(); weathering.dispose(); townAudio.dispose(); mats.dispose(); sky.dispose(); rs.dispose();
    },
  };
}
