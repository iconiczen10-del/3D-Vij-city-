// breakableEngine.ts — Central Breakable Engine v1.0 controller for tools, blasts, blackouts, and debris
import type * as THREE from 'three';
import { breakDoorItem, breakFurnitureItem, breakLightItem, damageOutdoorProp, type BreakActionsCtx } from './breakableActions';
import { createBreakableAudio } from './breakableAudio';
import { buildOutdoorPropRecords, type OutdoorPropRecord } from './breakableProps';
import { runBreakAttack } from './breakableRaycast';
import type { BreakableStats, BreakEvent, ToolMode } from './breakableTypes';
import { createCollapseManager } from './buildingCollapse';
import type { BuildingRigRecord, BuiltWorld } from './buildWorld';
import { createDebrisPool } from './debrisPool';
import type { FurnitureHitBinding } from './furnitureBuilder';
import type { InteriorRuntime } from './interiorRuntime';
import type { MaterialLib } from './materialLib';
import type { RenderEngine } from './renderEngine';
import type { TownPlan } from './types';

export interface BreakableEngine {
  readonly tool: ToolMode;
  readonly powerOnline: boolean;
  readonly shakeOffset: { x: number; y: number };
  furnitureHits: FurnitureHitBinding[];
  setTool(t: ToolMode): void;
  unlockAudio(): void;
  attackAt(ndcX: number, ndcY: number, camera: THREE.Camera, px: number, pz: number, floor: number): string | null;
  breakAt(x: number, y: number, z: number, radius?: number, dmg?: number): Record<string, unknown>;
  damageBuilding(id: string, amount: number): Record<string, unknown> | null;
  isPowerAvailable(): boolean;
  update(dt: number): void;
  getStats(): BreakableStats;
  dispose(): void;
}

export function createBreakableEngine(
  scene: THREE.Scene, worldGroup: THREE.Group, plan: TownPlan, built: BuiltWorld,
  interior: InteriorRuntime, mats: MaterialLib, renderEngine: RenderEngine,
  onBreakEvent: (ev: BreakEvent) => void,
  onBuildingDamaged?: (id: string) => void,
): BreakableEngine {
  const audio = createBreakableAudio();
  const debris = createDebrisPool(scene);
  const brokenFurnIds = new Set<string>();
  const rigById = new Map<string, BuildingRigRecord>(built.buildingRigs.map((r) => [r.building.id, r]));
  let tool: ToolMode = 'hand'; let powerOnline = true; let blackoutTriggered = false;
  let brokenCount = 0; let shakeAmp = 0; const shakeOffset = { x: 0, y: 0 };
  const furnHits = [...built.furnitureHits];

  const triggerBlackout = (x: number, z: number, reason: string) => {
    if (!powerOnline) return;
    powerOnline = false; blackoutTriggered = true;
    for (const sw of interior.switches) {
      sw.data.lightOn = false; sw.fixture.material = mats.bulbOff; sw.lever.material = mats.switchLeverOff;
    }
    audio.playBlackout();
    onBreakEvent({ x, z, radius: 95, severity: 1, reason });
  };

  const ctx: BreakActionsCtx = {
    plan, rigById, furnHits, brokenFurnIds, interior, mats, renderEngine, debris, audio,
    addShake: (a) => { shakeAmp = Math.max(shakeAmp, a); },
    incBroken: () => { brokenCount++; },
    triggerBlackout, emit: onBreakEvent,
  };

  const collapse = createCollapseManager(worldGroup, debris, audio, (b) => {
    brokenCount++;
    const e = renderEngine.frustum.entries.find((fe) => fe.id === b.id);
    if (e) e.occluderId = undefined;
    renderEngine.invalidateOccluder(b.id);
    onBuildingDamaged?.(b.id);
    if (b.id === 'gj_electricity') triggerBlackout(b.x, b.z, 'Power plant collapsed! Town blackout!');
    onBreakEvent({ x: b.x, z: b.z, radius: 28, severity: 1, reason: `${b.name} collapsed!`, evictedBuildingId: b.id });
    shakeAmp = Math.max(shakeAmp, 0.36);
  }, onBuildingDamaged);
  for (const r of built.buildingRigs) collapse.register(r.building, r.rootGroup, r.interiorGroup);

  const props: OutdoorPropRecord[] = buildOutdoorPropRecords(plan, built.fountainGroup, built.gazeboGroup);
  const totalTargets = furnHits.length + interior.doors.length + interior.switches.length + props.length + built.buildingRigs.length;

  const breakAt = (x: number, y: number, z: number, radius = 8, dmg = 50) => {
    let hits = 0; let collapsed = 0;
    debris.triggerShockwave(x, Math.max(0.2, y), z, radius);
    debris.spawnDust(x, Math.max(0.6, y), z, 10, radius * 0.35, 1.4);
    audio.playBlast(); shakeAmp = Math.max(shakeAmp, 0.28);
    for (const p of props) if (!p.broken && Math.hypot(p.x - x, p.z - z) <= radius + p.radius * 0.5) { damageOutdoorProp(ctx, p, dmg * 1.4); hits++; }
    for (const d of interior.doors) if (!d.data.broken && Math.hypot(d.data.worldX - x, d.data.worldZ - z) <= radius) { breakDoorItem(ctx, d.data.id); hits++; }
    for (const sw of interior.switches) if (!sw.data.broken && Math.hypot(sw.data.worldX - x, sw.data.worldZ - z) <= radius) { breakLightItem(ctx, sw.data.id); hits++; }
    for (const r of built.buildingRigs) {
      const b = r.building; if (b.collapsed) continue;
      if (Math.hypot(Math.max(b.minX - x, 0, x - b.maxX), Math.max(b.minZ - z, 0, z - b.maxZ)) > radius * 0.9) continue;
      const res = collapse.damage(b.id, dmg, x, Math.max(1.2, y), z);
      if (res) { hits++; if (res.collapsedNow) collapsed++; }
      for (const f of [...(b.interiorData?.furniture ?? [])]) {
        if (brokenFurnIds.has(f.id)) continue;
        const c = Math.cos(b.rotY); const s = Math.sin(b.rotY);
        const wx = b.x + f.x * c + f.z * s; const wz = b.z - f.x * s + f.z * c;
        if (Math.hypot(wx - x, wz - z) <= radius) { breakFurnitureItem(ctx, b, f.id, wx, f.floor * b.floorHeight + 0.8, wz); hits++; }
      }
    }
    onBreakEvent({ x, z, radius: 22, severity: 0.9, reason: 'Shockwave blast! Citizens fleeing!' });
    return { ok: true, hits, collapsed, powerOnline, brokenCount };
  };

  const rayEnv = { plan, ctx, buildingRigs: built.buildingRigs, props, collapse, onBreakEvent };
  return {
    get tool() { return tool; }, get powerOnline() { return powerOnline; }, shakeOffset, furnitureHits: furnHits,
    setTool: (t) => { tool = t; audio.unlock(); }, unlockAudio: () => audio.unlock(),
    attackAt: (nx, ny, cam, px, pz, fl) => { audio.unlock(); return runBreakAttack(rayEnv, tool, nx, ny, cam, px, pz, fl, breakAt); },
    breakAt,
    damageBuilding: (id, amount) => {
      const r = rigById.get(id); if (!r) return null;
      const res = collapse.damage(id, amount, r.building.x, Math.min(3, r.building.wallHeight * 0.5), r.building.z);
      return res ? { ok: true, id, ...res, powerOnline } : null;
    },
    isPowerAvailable: () => powerOnline,
    update: (dt) => {
      debris.update(dt); collapse.update(dt);
      if (shakeAmp > 0.002) {
        shakeAmp = Math.max(0, shakeAmp - dt * 1.45);
        shakeOffset.x = (Math.random() - 0.5) * shakeAmp * 0.6; shakeOffset.y = (Math.random() - 0.5) * shakeAmp * 0.6;
      } else { shakeOffset.x = 0; shakeOffset.y = 0; }
    },
    getStats: () => ({
      tool, powerOnline, totalTargets, brokenCount, damagedBuildings: collapse.damagedCount,
      collapsedBuildings: collapse.collapsedCount, activeDebris: debris.activeDebris, activeDust: debris.activeDust,
      debrisRecycled: debris.recycledCount, blackoutTriggered,
    }),
    dispose: () => { audio.dispose(); debris.dispose(); collapse.dispose(); },
  };
}
