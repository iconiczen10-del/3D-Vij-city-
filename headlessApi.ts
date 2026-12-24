// headlessApi.ts — Exposes window.game when ?headless is active for automated AI testing
import { PLAYER_RADIUS, resolveCollision } from './collision';
import type { TownEngine } from './engine';
import { findBuildingByQuery, runTownCheck } from './headlessChecks';
import { buildNavGrid, findPath } from './pathfinder';
import { getNearestDoor } from './playerController';
import { APP_VERSION } from './version';

export interface WalkTargetObj { x: number; z: number }

declare global {
  interface Window {
    game?: {
      observe(): Record<string, unknown>;
      walkTo(target: string | WalkTargetObj): Record<string, unknown>;
      step(seconds: number): Record<string, unknown>;
      check(): Record<string, unknown>;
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

  const observe = () => {
    const hud = engine.getHud();
    const p = engine.player;
    const nearby = engine.plan.buildings
      .map((b) => ({
        id: b.id, name: b.name, category: b.category,
        dist: Number(Math.hypot(p.x - b.door.x, p.z - b.door.z).toFixed(2)),
        door: { x: b.door.x, z: b.door.z },
      }))
      .sort((a, b) => a.dist - b.dist)
      .slice(0, 5);
    return {
      version: APP_VERSION,
      seed: engine.plan.seed,
      time: { seconds: Number(engine.timeSeconds.toFixed(2)), formatted: hud.timeText, phase: hud.phase, day: hud.day, speed: hud.speed, paused: hud.paused },
      player: { x: Number(p.x.toFixed(2)), y: 1.68, z: Number(p.z.toFixed(2)), yaw: Number(p.yaw.toFixed(3)), pitch: Number(p.pitch.toFixed(3)) },
      nearDoor: getNearestDoor(engine.plan, p.x, p.z, 6.5),
      nearby,
      visitedDoors: Array.from(visitedDoors),
      buildings: engine.plan.buildings.map((b) => ({
        id: b.id, name: b.name, category: b.category, residentCapacity: b.residentCapacity,
        door: { x: Number(b.door.x.toFixed(2)), z: Number(b.door.z.toFixed(2)) },
      })),
      possibleActions: ['walkTo(<buildingId|name|square|park|{x,z}>)', 'step(<seconds>)', 'check()', 'screenshot()'],
    };
  };

  const walkTo = (target: string | WalkTargetObj) => {
    ensureNav();
    const plan = engine.plan;
    const p = engine.player;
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
        const dx = wp.x - p.x; const dz = wp.z - p.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.45) break;
        const move = Math.min(dist, 0.75);
        const res = resolveCollision(plan, p.x + (dx / dist) * move, p.z + (dz / dist) * move, PLAYER_RADIUS);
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

  window.game = {
    observe,
    walkTo,
    step: (seconds: number) => { engine.advanceTime(seconds); return observe(); },
    check: () => { ensureNav(); return runTownCheck(engine.plan, nav, runtimeErrors); },
    screenshot: () => engine.screenshot(),
  };

  return () => {
    window.removeEventListener('error', onErr);
    window.removeEventListener('unhandledrejection', onRej);
    delete window.game;
  };
}
