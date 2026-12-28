// headlessApi.ts — Exposes window.game when ?headless is active for automated AI testing
import { PLAYER_RADIUS, resolveCollision } from './collision';
import type { TownEngine } from './engine';
import { findContainingBuilding } from './floorHeight';
import { createHeadlessActions } from './headlessActions';
import type { ToolMode } from './breakableTypes';
import type { BuildingGeometryReport } from './buildingGeometryCheck';
import { createHeadlessBreakable } from './headlessBreakable';
import { runCricketMatchChecks } from './cricketMatchChecks';
import { findBuildingByQuery, runTownCheck } from './headlessChecks';
import { createHeadlessCricket } from './headlessCricket';
import { runVijMegaCheck } from './vijCheck';
import { runExpansionCheck } from './headlessExpansion';
import { runImperialCheck } from './imperialCheck';
import { buildNavGrid, findPath } from './pathfinder';
import { getNearestDoor } from './playerController';
import type { QualityLevel } from './types';
import { APP_VERSION } from './version';
import { WEATHER_CONDITIONS, type WeatherCondition } from './weatherSystem';

export interface WalkTargetObj { x: number; z: number }

declare global {
  interface Window {
    game?: {
      observe(): Record<string, unknown>;
      date(): Record<string, unknown>;
      weather(): Record<string, unknown>;
      supply(): Record<string, unknown>;
      vmc(): Record<string, unknown>;
      expansionCheck(): Record<string, unknown>;
      imperialCheck(): Record<string, unknown>;
      stadium(): Record<string, unknown>;
      cricketWorldCheck(): Record<string, unknown>;
      cricket(): Record<string, unknown>;
      cricketFixtures(): Record<string, unknown>;
      cricketLive(): Record<string, unknown>;
      cricketRecords(): Record<string, unknown>;
      skipToMatch(): Record<string, unknown>;
      simulateMatch(): Record<string, unknown>;
      simulateYear(): Record<string, unknown>;
      playBall(input: { mode: 'bat' | 'bowl'; timing?: number; shotDir?: 'straight' | 'off' | 'leg' | 'loft'; line?: 'off' | 'stumps' | 'leg'; length?: 'yorker' | 'good' | 'short' }): Record<string, unknown>;
      setSpeed(speed: number): Record<string, unknown>;
      skipDays(days: number): Record<string, unknown>;
      setWeather(condition: string | null): Record<string, unknown>;
      forceWeather(condition: string | null): Record<string, unknown>;
      walkTo(target: string | WalkTargetObj): Record<string, unknown>;
      enter(building: string): Record<string, unknown>;
      exit(): Record<string, unknown>;
      openDoor(target?: string): Record<string, unknown>;
      closeDoor(target?: string): Record<string, unknown>;
      switchLight(room?: string, state?: boolean): Record<string, unknown>;
      step(seconds: number): Record<string, unknown>;
      check(): Record<string, unknown>;
      renderStats(): Record<string, unknown>;
      benchmark(): Promise<Record<string, unknown>>;
      npcs(): Array<Record<string, unknown>>;
      npc(id: string): Record<string, unknown> | null;
      npcStats(): Record<string, unknown>;
      setTool(mode: ToolMode): Record<string, unknown>;
      breakAt(x: number, z: number, radius?: number, dmg?: number): Record<string, unknown>;
      damageBuilding(id: string, amount?: number): Record<string, unknown>;
      pushNpc(id: string, vx: number, vz: number): Record<string, unknown>;
      geometryCheck(): BuildingGeometryReport;
      breakableStats(): Record<string, unknown>;
      setQuality(q: QualityLevel): Record<string, unknown>;
      setFpsCap(cap: 30 | 60): Record<string, unknown>;
      setShadows(enabled: boolean): Record<string, unknown>;
      screenshot(): string;
    };
  }
}

export function attachHeadlessApi(engine: TownEngine): () => void {
  const runtimeErrors: string[] = [];
  const onErr = (e: ErrorEvent) => runtimeErrors.push(e.message || 'Unknown error');
  const onRej = (e: PromiseRejectionEvent) => runtimeErrors.push(String(e.reason));
  window.addEventListener('error', onErr);
  window.addEventListener('unhandledrejection', onRej);

  const visitedDoors = new Set<string>();
  let cachedSeed = engine.plan.seed;
  let nav = buildNavGrid(engine.plan);
  const ensureNav = () => {
    if (cachedSeed !== engine.plan.seed) {
      cachedSeed = engine.plan.seed;
      nav = buildNavGrid(engine.plan);
      visitedDoors.clear();
    }
  };

  const getDateObj = () => {
    const d = engine.getDate();
    return {
      ...d,
      moon: { ...d.moon },
      solar: { ...d.solar },
    };
  };

  const getWeatherObj = () => {
    const w = engine.weather.state;
    return {
      ...w,
      temperatureC: Number(w.temperatureC.toFixed(1)),
      humidity: Math.round(w.humidity),
      windKmh: Number(w.windKmh.toFixed(1)),
      cloudCover: Number(w.cloudCover.toFixed(3)),
      rainIntensity: Number(w.rainIntensity.toFixed(3)),
      fogDensity: Number(w.fogDensity.toFixed(3)),
      stormIntensity: Number(w.stormIntensity.toFixed(3)),
      wetness: Number(w.wetness.toFixed(3)),
      forecast: w.forecast.map((f) => ({ ...f })),
    };
  };

  const setWeatherImpl = (raw: string | null) => {
    if (!raw || raw.trim().toLowerCase() === 'auto') {
      engine.forceWeather(null);
      return { ok: true, weather: getWeatherObj() };
    }
    const q = raw.trim().toLowerCase();
    const match = WEATHER_CONDITIONS.find((c) => c.toLowerCase() === q) as WeatherCondition | undefined;
    if (!match) {
      return { ok: false, reason: `Unknown weather: ${raw}`, allowed: ['auto', ...WEATHER_CONDITIONS] };
    }
    engine.forceWeather(match);
    return { ok: true, weather: getWeatherObj() };
  };

  const observe = () => {
    const hud = engine.getHud();
    const p = engine.player;
    const nearby = engine.plan.buildings
      .map((b) => ({
        id: b.id, name: b.name, category: b.category,
        dist: Number(Math.hypot(p.x - b.door.x, p.z - b.door.z).toFixed(2)),
        door: { x: b.door.x, z: b.door.z },
      }))
      .sort((a, b) => a.dist - b.dist).slice(0, 5);
    return {
      version: APP_VERSION, seed: engine.plan.seed,
      citizens: engine.npcSim.metrics.totalNpcs,
      time: { seconds: Number(engine.timeSeconds.toFixed(2)), formatted: hud.timeText, phase: hud.phase, day: hud.day, speed: hud.speed, paused: hud.paused },
      date: getDateObj(),
      weather: getWeatherObj(),
      visibleInteriors: engine.interior.visibleInteriors,
      activeRoomLights: engine.interior.activeLightCount,
      player: { x: Number(p.x.toFixed(2)), y: Number(p.y.toFixed(2)), z: Number(p.z.toFixed(2)), floor: p.floor, yaw: Number(p.yaw.toFixed(3)), pitch: Number(p.pitch.toFixed(3)) },
      insideBuilding: hud.insideRoom,
      actionDoor: hud.actionDoor,
      actionSwitch: hud.actionSwitch,
      nearDoor: getNearestDoor(engine.plan, p.x, p.z, 6.5),
      nearby,
      visitedDoors: Array.from(visitedDoors),
      buildings: engine.plan.buildings.map((b) => ({
        id: b.id, name: b.name, category: b.category, floors: b.floors, residentCapacity: b.residentCapacity,
        rooms: b.interiorData?.rooms.map((r) => ({ id: r.id, name: r.name, floor: r.floor, lightOn: r.lightOn })) ?? [],
        door: { x: Number(b.door.x.toFixed(2)), z: Number(b.door.z.toFixed(2)) },
      })),
      possibleActions: ['date', 'weather', 'supply', 'vmc', 'expansionCheck', 'setSpeed', 'skipDays', 'setWeather', 'walkTo', 'enter', 'exit', 'openDoor', 'closeDoor', 'switchLight', 'step', 'check', 'screenshot'],
    };
  };

  const walkTo = (target: string | WalkTargetObj) => {
    ensureNav();
    const plan = engine.plan; const p = engine.player;
    let tx = p.x; let tz = p.z; let label = ''; let face: { x: number; z: number } | null = null;
    if (typeof target === 'string') {
      const k = target.trim().toLowerCase();
      if (k === 'square') { tx = 0; tz = 6.2; label = 'square'; face = { x: 0, z: 0 }; }
      else if (k === 'park') { tx = 51.5; tz = -46.5; label = 'park'; face = { x: plan.park.pondX, z: plan.park.pondZ }; }
      else if (k === 'yard' || k === 'gas yard') { tx = plan.yard.gateX; tz = plan.yard.gateZ + 4; label = 'yard'; face = { x: -61.5, z: 45 }; }
      else {
        const b = findBuildingByQuery(plan.buildings, target);
        if (!b) return { ok: false, arrived: false, blocked: true, reason: `Unknown target: ${target}` };
        tx = b.door.approachX; tz = b.door.approachZ; label = b.id; face = { x: b.door.x, z: b.door.z };
      }
    } else { tx = target.x; tz = target.z; label = `${tx},${tz}`; }

    const path = findPath(nav, p.x, p.z, tx, tz);
    if (!path) return { ok: false, arrived: false, blocked: true, reason: 'No walkable path', target: label, position: { x: p.x, z: p.z } };

    let steps = 0; let blocked = false;
    for (const wp of path) {
      let guard = 0;
      while (guard++ < 40) {
        const dx = wp.x - p.x; const dz = wp.z - p.z; const dist = Math.hypot(dx, dz);
        if (dist < 0.45) break;
        const move = Math.min(dist, 0.75);
        const res = resolveCollision(plan, p.x + (dx / dist) * move, p.z + (dz / dist) * move, PLAYER_RADIUS, p.floor);
        const stepped = Math.hypot(res.x - p.x, res.z - p.z);
        p.x = res.x; p.z = res.z; steps++;
        if (res.collided && stepped < 0.05) { blocked = true; break; }
      }
      if (blocked) break;
    }
    if (face) { p.yaw = Math.atan2(-(face.x - p.x), -(face.z - p.z)); p.pitch = -0.02; }
    const finalDist = Math.hypot(tx - p.x, tz - p.z);
    const arrived = finalDist < 1.6 && !blocked;
    if (arrived && label && plan.buildings.some((b) => b.id === label)) visitedDoors.add(label);
    engine.renderNow();
    return {
      ok: arrived, arrived, blocked, target: label, distance: Number(finalDist.toFixed(2)),
      steps, position: { x: Number(p.x.toFixed(2)), z: Number(p.z.toFixed(2)) }, visitedDoors: visitedDoors.size,
    };
  };

  const actions = createHeadlessActions(engine, walkTo);
  const brk = createHeadlessBreakable(engine);
  const ckt = createHeadlessCricket(engine);
  window.game = {
    observe,
    date: getDateObj,
    weather: getWeatherObj,
    supply: () => engine.npcSim.supply.snapshot(engine.timeSeconds) as unknown as Record<string, unknown>,
    vmc: () => engine.npcSim.vmc.snapshot() as unknown as Record<string, unknown>,
    expansionCheck: () => { ensureNav(); return runExpansionCheck(engine, nav); },
    imperialCheck: () => { ensureNav(); return runImperialCheck(engine.plan, nav) as unknown as Record<string, unknown>; },
    ...ckt,
    setSpeed: (s: number) => {
      engine.setSpeed(s);
      return { ok: true, speed: engine.speed, paused: engine.paused };
    },
    skipDays: (days: number) => {
      engine.skipDays(days);
      return { ok: true, date: getDateObj(), weather: getWeatherObj() };
    },
    setWeather: setWeatherImpl,
    forceWeather: setWeatherImpl,
    walkTo, ...actions, ...brk,
    step: (seconds: number) => { engine.advanceTime(seconds); return observe(); },
    check: () => {
      ensureNav();
      engine.renderNow();
      const activeB = findContainingBuilding(engine.plan, engine.player.x, engine.player.z);
      const cricketReport = runCricketMatchChecks(
        engine.npcSim.npcs,
        engine.getStadium(),
        engine.npcSim.cricket.getAuditData(),
      );
      const vijReport = runVijMegaCheck(engine);
      return runTownCheck(engine.plan, nav, runtimeErrors, engine.interior, activeB?.id ?? null, cricketReport, vijReport);
    },
    renderStats: () => ({ ...engine.renderEngine.getStats() }),
    benchmark: async () => (await engine.runBenchmark()) as unknown as Record<string, unknown>,
    setQuality: (q: QualityLevel) => {
      engine.setQuality(q);
      return { ok: true, quality: engine.quality, renderStats: { ...engine.renderEngine.getStats() } };
    },
    setFpsCap: (cap: 30 | 60) => {
      engine.setFpsCap(cap);
      return { ok: true, fpsCap: engine.fpsCap };
    },
    setShadows: (enabled: boolean) => {
      engine.setShadows(enabled);
      return { ok: true, shadowsEnabled: engine.shadowsEnabled, renderStats: { ...engine.renderEngine.getStats() } };
    },
    npcs: () => engine.npcSim.listSummaries(),
    npc: (id: string) => { const s = engine.npcSim.getSnapshot(id); return s ? { ...s } : null; },
    npcStats: () => ({ ...engine.npcSim.metrics, renderedNpcs: engine.npcRenderer.visibleCount, culledNpcs: engine.npcRenderer.culledCount }),
    screenshot: () => engine.screenshot(),
  };

  return () => {
    window.removeEventListener('error', onErr);
    window.removeEventListener('unhandledrejection', onRej);
    delete window.game;
  };
}
