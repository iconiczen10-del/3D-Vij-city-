// engine.ts — Three.js town lifecycle, Render Engine v2.0, NPE 1.0, Breakable Engine v1.0, Calendar & Weather, 30/60 FPS pacing
import * as THREE from 'three';
import { createBlockMerger, type BlockMerger } from './blockMerger';
import { createBreakableEngine, type BreakableEngine } from './breakableEngine';
import type { ToolMode } from './breakableTypes';
import { createWeatheringMaterials } from './buildingWeathering';
import { populateWorldGroup, type BuiltWorld } from './buildWorld';
import { getCalendarSnapshot, type CalendarSnapshot, type SeasonName } from './calendarSystem';
import { findNearestCricketInteractable, updateStadiumRuntime } from './cricketInteractables';
import { createCricketMatchVisuals, type CricketMatchVisuals } from './cricketMatchVisuals';
import type { StadiumRuntime } from './cricketTypes';
import { buildHudSnapshot } from './engineHud';
import { createRenderSetup } from './engineRender';
import { createFarBuildingShells, type FarBuildingShells } from './farBuildingShells';
import { createHighwayAudio } from './highwayAudio';
import { findContainingBuilding } from './floorHeight';
import { raycastFurniture } from './furnitureBuilder';
import { createInteriorRuntime, type InteriorRuntime } from './interiorRuntime';
import { buildLivedInWorld, type BusStop, type LivedInWorld } from './livedInWorld';
import { createMaterialLib } from './materialLib';
import { createNpcRenderer, type NpcRenderer } from './npcRenderer';
import { createNpcSimulation, type NpcSimulation } from './npcSimulation';
import { createPlayer, EYE_HEIGHT, stepPlayer, type PlayerState } from './playerController';
import { RenderBenchmarkRunner, type BenchmarkHost, type BenchmarkProgress, type BenchmarkResult } from './renderBenchmark';
import { RenderEngine } from './renderEngine';
import { createSkySystem } from './skySystem';
import { resolveSupplyAnchors } from './supplyAnchors';
import { createSupplyVisuals, type SupplyVisuals } from './supplyVisuals';
import { createTownAudio, type AudioSettings } from './townAudio';
import { isOnRoadOrSidewalk, SQUARE_BOUNDS } from './townConfig';
import { generateTown } from './townLayout';
import { createFleetTrafficRenderer, type FleetTrafficRenderer } from './fleetTrafficSync';
import { enterNearestVehicle, exitDrivenVehicle, getDrivenVehicle, playVehicleHorn, stepDrivenVehicle, toggleDrivenHeadlights } from './playerDriving';
import { createTownLife } from './townLife';
import type { VehicleMapSnapshot } from './trafficSystem';
import type { HudSnapshot, QualityLevel, TownPlan } from './types';
import { DAY_DURATION_SECONDS, START_TIME_SECONDS } from './version';
import { createWeatherSystem, type WeatherCondition, type WeatherSystem } from './weatherSystem';
import { createWeatherVisuals } from './weatherVisuals';
import { createZoneManager, type ZoneManager } from './zoneManager';

export interface TownEngine {
  plan: TownPlan; player: PlayerState; interior: InteriorRuntime; renderEngine: RenderEngine;
  npcSim: NpcSimulation; npcRenderer: NpcRenderer; breakable: BreakableEngine;
  weather: WeatherSystem;
  quality: QualityLevel; fpsCap: 30 | 60; shadowsEnabled: boolean;
  timeSeconds: number; speed: number; paused: boolean; orientationPaused: boolean;
  getDate(): CalendarSnapshot;
  setQuality(q: QualityLevel): void; setFpsCap(cap: 30 | 60): void; setShadows(enabled: boolean): void;
  setSpeed(s: number): void; setPaused(p: boolean): void;
  setOrientationPaused(p: boolean): void; setTool(t: ToolMode): void;
  forceWeather(c: WeatherCondition | null): void;
  unlockAudio(): void;
  getAudioSettings(): AudioSettings;
  setAudioSettings(partial: Partial<AudioSettings>): void;
  getVehicles(): VehicleMapSnapshot[];
  getBusStops(): BusStop[];
  getStadium(): StadiumRuntime | null;
  tapAt(ndcX: number, ndcY: number): string | null;
  clearSelectedNpc(): void; regenerate(seed: number): void;
  advanceTime(seconds: number): void; skipDays(days: number): void;
  renderNow(): void; screenshot(): string; getHud(): HudSnapshot;
  runBenchmark(onProgress?: (p: BenchmarkProgress) => void): Promise<BenchmarkResult>;
  cancelBenchmark(): void;
  recordUiMs(ms: number): void;
  enterNearestVehicle(): boolean;
  exitVehicle(): boolean;
  toggleHeadlights(): boolean;
  honkHorn(): void;
  dispose(): void;
}

export function createTownEngine(
  mount: HTMLElement, initialSeed: number, initialQuality: QualityLevel, onContextLost: (lost: boolean) => void,
): TownEngine {
  const isTouchNarrow = ('ontouchstart' in window || navigator.maxTouchPoints > 0) && Math.min(window.innerWidth, window.innerHeight) < 600;
  let fpsCap: 30 | 60 = isTouchNarrow ? 30 : 60;
  const rs = createRenderSetup(mount, onContextLost, fpsCap);
  const { renderer, isSoftGl } = rs;
  let shadowsEnabled = !isSoftGl && initialQuality !== 'low';
  let shadowDirty = true;
  const scene = new THREE.Scene(); scene.environment = rs.envTex;
  const camera = new THREE.PerspectiveCamera(64, Math.max(1, mount.clientWidth) / Math.max(1, mount.clientHeight), 0.12, 650);
  camera.rotation.order = 'YXZ';
  const mats = createMaterialLib(rs.aniso);
  const sky = createSkySystem(scene, shadowsEnabled);
  const renderEngine = new RenderEngine();
  const worldGroup = new THREE.Group(); scene.add(worldGroup);
  const weather = createWeatherSystem(initialSeed);
  const weathering = createWeatheringMaterials();
  const townAudio = createTownAudio();
  const highwayAudio = createHighwayAudio();
  const weatherVisuals = createWeatherVisuals(scene, initialQuality);
  const townLife = createTownLife(scene, initialQuality, [], [], mats);

  let plan = generateTown(initialSeed); let player = createPlayer(plan);
  let interior = createInteriorRuntime(scene, [], [], [], mats);
  let npcSim = createNpcSimulation(plan); let npcRenderer = createNpcRenderer(scene, npcSim, renderEngine, []);
  let breakable!: BreakableEngine;
  let builtWorld: BuiltWorld | null = null;
  let livedIn: LivedInWorld | null = null;
  let traffic: FleetTrafficRenderer | null = null;
  let supplyVisuals: SupplyVisuals | null = null;
  let matchVisuals: CricketMatchVisuals | null = null;
  let zoneMgr: ZoneManager | null = null;
  let farShells: FarBuildingShells | null = null;
  let blockMerger: BlockMerger | null = null;
  const benchmark = new RenderBenchmarkRunner();
  const shellHiddenSet = new Set<string>();
  let citizenSimMs = 0;
  let inspectedLabel: string | null = null; let inspectTimer = 0; let selectedNpcId: string | null = null;
  let timeSeconds = START_TIME_SECONDS;
  let elapsedSec = 0; let speed = 1; let paused = false; let orientationPaused = false;
  let quality = initialQuality; let disposed = false;
  let lastSeason: SeasonName | '' = '';
  let lastActiveBId = '';
  let lastStepX = player.x; let lastStepZ = player.z; let stepAccum = 0;
  let forcedWeatherName: WeatherCondition | null = null;

  const enableBuildingShadowCasters = (built: BuiltWorld | null, enable: boolean) => {
    if (!built) return;
    for (const rig of built.buildingRigs) {
      const intGrp = rig.interiorGroup;
      rig.rootGroup.traverse((obj) => {
        if (obj === intGrp || !(obj instanceof THREE.Mesh)) return;
        let cur: THREE.Object3D | null = obj.parent;
        while (cur && cur !== rig.rootGroup) {
          if (cur === intGrp) return;
          cur = cur.parent;
        }
        obj.castShadow = enable;
      });
    }
  };

  const applyQuality = (q: QualityLevel) => {
    // Crisp native DPR per tier — no adaptive resolution scaling
    renderer.setPixelRatio(isSoftGl ? 1 : Math.min(window.devicePixelRatio || 1, q === 'low' ? 1.0 : q === 'medium' ? 1.5 : 2.0));
    renderer.setSize(mount.clientWidth, mount.clientHeight, false);
    const effectiveShadows = !isSoftGl && shadowsEnabled && q !== 'low';
    const shadowSize = q === 'high' ? 2048 : 1024;
    renderer.shadowMap.enabled = effectiveShadows;
    renderer.shadowMap.autoUpdate = false;
    sky.setShadowQuality(effectiveShadows, shadowSize);
    enableBuildingShadowCasters(builtWorld, effectiveShadows);
    shadowDirty = true;
    renderEngine.setQuality(q);
    renderEngine.setConfig(fpsCap, effectiveShadows);
    weatherVisuals.setQuality(q);
    townLife.setQuality(q);
    builtWorld?.highway.setQuality(q);
    traffic?.setQuality(q);
    // Keep camera.far at 650 so the radius-420 sky dome never clips; LodManager enforces per-quality draw distance!
    camera.far = 650; camera.updateProjectionMatrix();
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
    builtWorld?.highway.setSeason(season);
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
    matchVisuals?.dispose(); matchVisuals = null;
    traffic?.dispose(); traffic = null;
    builtWorld?.fuelStation.dispose();
    supplyVisuals?.dispose(); supplyVisuals = null;
    blockMerger?.dispose(); blockMerger = null;
    farShells?.dispose(); farShells = null;
    zoneMgr?.dispose(); zoneMgr = null;
    shellHiddenSet.clear();
    selectedNpcId = null; inspectedLabel = null; inspectTimer = 0;
    lastSeason = ''; lastActiveBId = '';
    plan = generateTown(seed); player = createPlayer(plan);
    lastStepX = player.x; lastStepZ = player.z; stepAccum = 0;
    const built = populateWorldGroup(worldGroup, plan, mats, renderEngine, weathering);
    builtWorld = built;
    zoneMgr = createZoneManager(scene, plan);
    const skipByB = new Map<string, Set<THREE.Object3D>>();
    for (const dh of built.detailHandles) {
      const s = new Set<THREE.Object3D>([dh.secondaryGroup]);
      skipByB.set(dh.building.id, s);
    }
    farShells = createFarBuildingShells(scene, built.buildingRigs);
    blockMerger = createBlockMerger(scene, built.buildingRigs, skipByB);
    interior = createInteriorRuntime(scene, built.doors, built.switches, built.cullEntries, mats);
    npcSim = createNpcSimulation(plan);
    matchVisuals = createCricketMatchVisuals(built.stadium.group);
    npcSim.cricket.attachStadium(
      built.stadium,
      (ev) => { if (ev.physics) matchVisuals?.triggerDelivery(ev.physics); },
      () => matchVisuals?.getPhase() ?? 'idle',
    );
    const ticketBooth = built.stadium.interactables.find((it) => it.kind === 'ticket_counter');
    if (ticketBooth) ticketBooth.onUse = () => npcSim.cricket.buyPlayerTicket().message;
    npcSim.setStadiumSeats?.(built.stadium.seats);
    npcRenderer = createNpcRenderer(scene, npcSim, renderEngine, built.cullEntries);
    livedIn = buildLivedInWorld(plan, mats, worldGroup, npcSim.npcs);
    townLife.rebuild(livedIn.wirePerches, livedIn.chimneyTops);
    traffic = createFleetTrafficRenderer(scene, quality, mats);
    built.fuelStation.updatePrice(npcSim.vij.fleet.economy.fuelPricePerL);
    supplyVisuals = createSupplyVisuals(scene, resolveSupplyAnchors(plan));
    breakable = createBreakableEngine(scene, worldGroup, plan, built, interior, mats, renderEngine, (ev) => {
      npcSim.triggerPanic(ev.x, ev.z, ev.radius, ev.reason, ev.severity, ev.evictedBuildingId);
    }, (damagedId) => {
      blockMerger?.excludeBuilding(damagedId);
      farShells?.setCollapsed(damagedId);
    });
    interior.setPowerChecker(() => breakable.isPowerAvailable());
    interior.setDoorSoundCallback((isOpen, dx, dz) => {
      townAudio.playDoor(isOpen, Math.hypot(player.x - dx, player.z - dz));
    });
    weather.setSeed(seed);
    weather.snapToTime(timeSeconds);
    weatherVisuals.rebuildPuddles(plan);
    applySeasonVisuals(getCalendarSnapshot(timeSeconds).season);
    built.highway.setQuality(quality);
    enableBuildingShadowCasters(built, !isSoftGl && shadowsEnabled && quality !== 'low');
    shadowDirty = true;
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

    const nowMs = () => renderEngine.stats.nowMs();
    const tw0 = nowMs();
    const flash = weatherVisuals.update(
      dt, player.x, player.z, isInside, weather.state, sky.nightFactor,
      (intensity) => townAudio.playThunder(intensity),
    );
    const skyDirty = sky.update(cal.timeOfDay01, cal.solar, cal.moon, {
      cloudCover: weather.state.cloudCover,
      rainIntensity: weather.state.rainIntensity,
      fogDensity: weather.state.fogDensity,
      season: cal.season,
      lightningFlash: flash,
    }, player.x, player.z);
    if (renderer.shadowMap.enabled && (skyDirty || shadowDirty)) {
      renderer.shadowMap.needsUpdate = true;
      shadowDirty = false;
    }
    mats.updateNight(breakable.powerOnline ? sky.nightFactor : 0, elapsedSec);
    mats.updateWetness(weather.state.wetness);
    mats.updateWind(elapsedSec, weather.state.windKmh);
    weathering.update(Math.max(0, (timeSeconds - START_TIME_SECONDS) / DAY_DURATION_SECONDS), weather.state.wetness, cal.season);
    const weatherMs = nowMs() - tw0;

    const zone = zoneMgr?.update(camX, camZ) ?? 'town';
    const clutterTier = renderEngine.clutter.update(dt, renderer.info.render.calls, {
      setFlowersAndClutterVisible: (vis) => {
        if (builtWorld) {
          for (const fm of builtWorld.flowerMeshes) fm.visible = vis && zone === 'town';
        }
        livedIn?.setClutterVisible(vis && zone === 'town');
      },
      setSmokeAndBirdsVisible: (vis) => townLife.setLowShed(!vis || zone !== 'town'),
      setLampsAndWiresVisible: (vis) => {
        if (builtWorld) {
          for (const lm of builtWorld.lampMeshes) lm.visible = vis && zone === 'town';
        }
        livedIn?.setWiresVisible(vis && zone === 'town');
      },
      setFarRainAndPuddlesReduced: (reduced) => weatherVisuals.setLowShed(reduced),
    });

    const td0 = nowMs();
    renderEngine.beginFrame(camera);
    if (farShells) {
      farShells.update(camX, camZ, quality, activeB?.id ?? null, zone);
      shellHiddenSet.clear();
      for (const fe of farShells.entries) {
        if (fe.isFar) shellHiddenSet.add(fe.building.id);
        blockMerger?.setBuildingShellHidden(fe.building.id, fe.isFar);
      }
    }
    blockMerger?.setActiveBuilding(activeB?.id ?? null);
    blockMerger?.update(quality, zone);
    const drawPreMs = nowMs() - td0;

    const tc0 = nowMs();
    if (builtWorld) {
      builtWorld.stadium.group.visible = zone === 'stadium';
      builtWorld.propsGroup.visible = zone === 'town';
      builtWorld.imperialGroup.visible = zone === 'imperial';
      builtWorld.highwayGroup.visible = true;
      builtWorld.highway.update(elapsedSec, player.z, weather.state.rainIntensity > 0.35);
      builtWorld.expansionGroup.visible = zone === 'town';
      builtWorld.vijMotorsGroup.visible = zone === 'town';
      builtWorld.fuelStation.group.visible = zone === 'town';
      for (const dh of builtWorld.detailHandles) {
        if (zone !== 'town' || dh.building.collapsed || quality === 'low' || shellHiddenSet.has(dh.building.id)) {
          dh.secondaryGroup.visible = false; continue;
        }
        const dx = dh.building.x - camX;
        const dz = dh.building.z - camZ;
        const tier = renderEngine.lod.classify(dx * dx + dz * dz, true);
        dh.secondaryGroup.visible = quality === 'high' ? tier <= 1 : tier === 0;
      }
      if (zone === 'stadium') {
        updateStadiumRuntime(builtWorld.stadium, dt, elapsedSec, breakable.powerOnline, quality, player.x, player.z);
        matchVisuals?.update(dt, quality);
      }
    }
    const cricketMs = nowMs() - tc0;

    townLife.update(dt, elapsedSec, player.x, player.z, isInside, weather.state, cal.season, sky.nightFactor, camX, camY, camZ);
    const ttr0 = nowMs();
    const trafficStats = traffic?.update(
      dt, npcSim.vij.fleet, player.x, player.z, sky.nightFactor,
      {
        isSphereVisible: (x, y, z, r) => renderEngine.isSphereVisible(x, y, z, r),
        classifyLod: (distSq) => renderEngine.lod.classify(distSq, true),
      },
    ) ?? { visible: 0, culled: 0 };
    builtWorld?.fuelStation.updatePrice(npcSim.vij.fleet.economy.fuelPricePerL);
    const trafficMs = nowMs() - ttr0;

    // Distance-based footsteps and spatial sound update
    const ta0 = nowMs();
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
      highwayAudio.update(dt, player.x, player.z, cal.hour, weather.state, townAudio.getSettings());
    }
    const audioMs = nowMs() - ta0;

    const td1 = nowMs();
    renderEngine.update(camera, activeB, player.x, player.z, player.yaw, zone, shellHiddenSet);
    interior.update(dt, activeB, player.x, player.z, player.yaw, player.floor, breakable.powerOnline ? sky.nightFactor : 0, true, renderEngine.glassBuildings);
    const drawCullMs = nowMs() - td1;

    const tci0 = nowMs();
    npcRenderer.update(camera, elapsedSec, activeB?.id ?? null);
    const citizensMs = citizenSimMs + (nowMs() - tci0);
    citizenSimMs = 0;

    renderEngine.reportActors(trafficStats.visible, trafficStats.culled, npcRenderer.visibleCount, npcRenderer.culledCount);
    supplyVisuals?.update(
      activeB?.id ?? null, npcSim.npcs, npcSim.supply, camX, camZ,
      (x, y, z, r) => renderEngine.isSphereVisible(x, y, z, r),
    );
    const td2 = nowMs();
    renderer.render(scene, camera);
    const drawingMs = drawPreMs + drawCullMs + (nowMs() - td2);

    renderEngine.stats.recordSplits(drawingMs, citizensMs, trafficMs, weatherMs, audioMs, cricketMs);
    renderEngine.stats.setEngineExtras(
      zone, clutterTier, npcRenderer.instancedSeatedCount,
      blockMerger?.mergedMeshCount ?? 0, farShells?.activeShellCount ?? 0,
    );
    renderEngine.recordRender(Math.max(0.0001, dt), renderer);
  };
  if (!isSoftGl) renderer.compile(scene, camera);
  renderNow(0.033);

  const onResize = () => {
    camera.aspect = Math.max(1, mount.clientWidth) / Math.max(1, mount.clientHeight);
    camera.updateProjectionMatrix(); renderer.setSize(Math.max(1, mount.clientWidth), Math.max(1, mount.clientHeight), false);
  };
  window.addEventListener('resize', onResize);

  const benchmarkHost: BenchmarkHost = {
    getState: () => ({
      x: player.x, y: player.y, z: player.z, yaw: player.yaw, pitch: player.pitch, floor: player.floor,
      paused, quality, weather: forcedWeatherName, width: mount.clientWidth, height: mount.clientHeight,
    }),
    setCamera: (x, z, yaw, pitch) => { player.x = x; player.y = 0; player.floor = 0; player.z = z; player.yaw = yaw; player.pitch = pitch; },
    setWeather: (c) => { forcedWeatherName = c; weather.forceWeather(c); weather.update(timeSeconds, 1.5, 0); if (c) weather.snapToTime(timeSeconds); shadowDirty = true; },
    setPaused: (p) => { paused = p; },
    restoreState: (s) => {
      player.x = s.x; player.y = s.y; player.z = s.z; player.yaw = s.yaw; player.pitch = s.pitch; player.floor = s.floor;
      paused = s.paused; forcedWeatherName = s.weather;
      weather.forceWeather(s.weather); weather.update(timeSeconds, 1.5, 0); shadowDirty = true;
    },
    getStats: () => renderEngine.getStats(),
  };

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

      const substeps = dt > 0.05 ? Math.min(5, Math.ceil(dt / 0.04)) : 1;
      const subDt = dt / substeps;
      const tcSim0 = renderEngine.stats.nowMs();
      for (let i = 0; i < substeps; i++) {
        if (getDrivenVehicle(npcSim.vij.fleet)) {
          stepDrivenVehicle(player, npcSim.vij.fleet, plan, subDt);
        } else {
          stepPlayer(player, plan, subDt);
          npcSim.stepPhysics(player, subDt);
        }
      }
      npcSim.setPowerOnline(breakable.powerOnline);
      npcSim.step(gameDt, dt, cal.timeOfDay01, {
        isSunday: cal.isSunday, isRaining: weather.state.isRaining, rainIntensity: weather.state.rainIntensity,
        weekdayIndex: cal.weekdayIndex, dayIndex: cal.totalDayIndex, year: cal.year, powerOnline: breakable.powerOnline,
      }, timeSeconds);
      citizenSimMs += renderEngine.stats.nowMs() - tcSim0;
      breakable.update(dt);
    }
    if (benchmark.running) benchmark.step(benchmarkHost, now);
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
      npcSim.step(stepSec, stepSec, cal.timeOfDay01, {
        isSunday: cal.isSunday, isRaining: weather.state.isRaining, rainIntensity: weather.state.rainIntensity,
        weekdayIndex: cal.weekdayIndex, dayIndex: cal.totalDayIndex, year: cal.year, powerOnline: breakable.powerOnline,
      }, timeSeconds);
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
    get quality() { return quality; }, get fpsCap() { return fpsCap; }, get shadowsEnabled() { return shadowsEnabled; },
    get timeSeconds() { return timeSeconds; },
    get speed() { return speed; }, get paused() { return paused; }, get orientationPaused() { return orientationPaused; },
    getDate: () => getCalendarSnapshot(timeSeconds),
    setQuality: (q) => { quality = q; applyQuality(q); renderNow(0.033); },
    setFpsCap: (cap) => { fpsCap = cap === 30 ? 30 : 60; rs.setFpsCap(fpsCap); renderEngine.setConfig(fpsCap, renderer.shadowMap.enabled); },
    setShadows: (enabled) => { shadowsEnabled = !!enabled; applyQuality(quality); renderNow(0.033); },
    setSpeed: (s) => {
      if (s === 0) { paused = true; return; }
      const allowed = [1, 5, 20, 50];
      speed = allowed.includes(s) ? s : allowed.reduce((a, b) => (Math.abs(b - s) < Math.abs(a - s) ? b : a));
      paused = false;
    },
    setPaused: (p) => { paused = p; }, setOrientationPaused: (p) => { orientationPaused = p; },
    setTool: (t) => { breakable.setTool(t); },
    forceWeather: (c) => {
      forcedWeatherName = c;
      weather.forceWeather(c);
      weather.update(timeSeconds, 1.5, 0);
      if (c) weather.snapToTime(timeSeconds);
      shadowDirty = true;
      renderNow(0.033);
    },
    unlockAudio: () => { breakable.unlockAudio(); townAudio.unlock(); highwayAudio.unlock(); },
    getAudioSettings: () => townAudio.getSettings(),
    setAudioSettings: (partial) => townAudio.setSettings(partial),
    getVehicles: () => traffic?.getSnapshots() ?? [],
    getBusStops: () => livedIn?.busStops ?? [],
    getStadium: () => builtWorld?.stadium ?? null,
    tapAt: (nx, ny) => {
      breakable.unlockAudio(); townAudio.unlock(); highwayAudio.unlock();
      if (breakable.tool !== 'hand') {
        const res = breakable.attackAt(nx, ny, camera, player.x, player.z, player.floor);
        if (res) { inspectedLabel = res; inspectTimer = 3.2; }
        return res;
      }
      const hit = interior.tapRaycast(nx, ny, camera, player.x, player.z, player.floor); if (hit) { inspectedLabel = null; return hit; }
      const npcId = npcRenderer.raycastNpc(nx, ny, camera, player.x, player.z); if (npcId) { selectedNpcId = npcId; inspectedLabel = null; return `npc:${npcId}`; }
      const activeBId = findContainingBuilding(plan, player.x, player.z)?.id ?? null;
      const label = raycastFurniture(breakable.furnitureHits, nx, ny, camera, activeBId, player.x, player.z, player.floor);
      if (label) { inspectedLabel = label; inspectTimer = 4.0; return `furniture:${label}`; }
      const ci = findNearestCricketInteractable(builtWorld?.stadium ?? null, player.x, player.z, player.floor, activeBId, 4.0);
      if (ci) {
        const msg = ci.onUse ? ci.onUse() : ci.story;
        inspectedLabel = `${ci.label}: ${msg}`; inspectTimer = 4.8; return `cricket:${ci.id}`;
      }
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
    runBenchmark: (onProgress) => benchmark.start(benchmarkHost, onProgress),
    cancelBenchmark: () => benchmark.cancel(benchmarkHost),
    recordUiMs: (ms) => renderEngine.stats.recordUiMs(ms),
    enterNearestVehicle: () => { const v = enterNearestVehicle(player, npcSim.vij.fleet, 5.5); if (v) { inspectedLabel = `Driving ${v.kind}`; inspectTimer = 2.0; } return !!v; },
    exitVehicle: () => exitDrivenVehicle(player, npcSim.vij.fleet),
    toggleHeadlights: () => toggleDrivenHeadlights(npcSim.vij.fleet),
    honkHorn: () => { const v = getDrivenVehicle(npcSim.vij.fleet); if (v) playVehicleHorn(v.kind); },
    dispose: () => {
      disposed = true; window.removeEventListener('resize', onResize);
      benchmark.cancel(benchmarkHost);
      zoneMgr?.dispose(); farShells?.dispose(); blockMerger?.dispose();
      builtWorld?.fuelStation.dispose();
      renderEngine.resetScene(); npcRenderer.dispose(); breakable.dispose(); interior.dispose();
      livedIn?.dispose(); matchVisuals?.dispose(); townLife.dispose(); traffic?.dispose(); supplyVisuals?.dispose();
      weatherVisuals.dispose(); weathering.dispose(); highwayAudio.dispose(); townAudio.dispose(); mats.dispose(); sky.dispose(); rs.dispose();
    },
  };
}
