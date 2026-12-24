// breakableActions.ts — Furniture, door, light, and outdoor prop destruction plus furniture mesh refresh
import * as THREE from 'three';
import type { BreakableAudio } from './breakableAudio';
import { hideOutdoorProp, type OutdoorPropRecord } from './breakableProps';
import type { BreakableMaterial, BreakEvent } from './breakableTypes';
import type { BuildingRigRecord } from './buildWorld';
import type { DebrisPool } from './debrisPool';
import { buildBuildingFurnitureMeshes, type FurnitureHitBinding } from './furnitureBuilder';
import type { InteriorRuntime } from './interiorRuntime';
import type { MaterialLib } from './materialLib';
import type { RenderEngine } from './renderEngine';
import type { BuildingData, TownPlan } from './types';

function inferFurnitureMat(kind: string): BreakableMaterial {
  if (['fridge', 'stove', 'filingCabinet', 'vaultRack', 'breakerRack', 'ivStand', 'goldPallet', 'controlConsole'].includes(kind)) return 'metal';
  if (['toilet', 'vanity', 'shower'].includes(kind)) return 'stone';
  if (kind === 'plant') return 'foliage';
  if (kind === 'tvConsole' || kind === 'floorLamp') return 'glass';
  return 'wood';
}

export interface BreakActionsCtx {
  plan: TownPlan;
  rigById: Map<string, BuildingRigRecord>;
  furnHits: FurnitureHitBinding[];
  brokenFurnIds: Set<string>;
  interior: InteriorRuntime;
  mats: MaterialLib;
  renderEngine: RenderEngine;
  debris: DebrisPool;
  audio: BreakableAudio;
  addShake(amp: number): void;
  incBroken(): void;
  triggerBlackout(x: number, z: number, reason: string): void;
  emit(ev: BreakEvent): void;
}

export function rebuildBuildingFurniture(ctx: BreakActionsCtx, bId: string): void {
  const rig = ctx.rigById.get(bId);
  if (!rig?.building.interiorData || !rig.furnitureGroup) return;
  const g = rig.furnitureGroup;
  while (g.children.length > 0) {
    const ch = g.children[0] as THREE.Mesh;
    g.remove(ch);
    if (ch.geometry && ch.userData?.interactType !== 'furniture') ch.geometry.dispose();
  }
  for (let i = ctx.furnHits.length - 1; i >= 0; i--) {
    if (ctx.furnHits[i].buildingId === bId) ctx.furnHits.splice(i, 1);
  }
  ctx.furnHits.push(...buildBuildingFurnitureMeshes(rig.building, rig.building.interiorData, ctx.mats, g, ctx.brokenFurnIds));
}

export function breakFurnitureItem(
  ctx: BreakActionsCtx, b: BuildingData, itemId: string, wx: number, wy: number, wz: number,
): string | null {
  const item = b.interiorData?.furniture?.find((f) => f.id === itemId);
  if (!item || ctx.brokenFurnIds.has(itemId)) return null;
  ctx.brokenFurnIds.add(itemId);
  ctx.incBroken();
  if (b.interiorData?.furnitureColliders) {
    b.interiorData.furnitureColliders = b.interiorData.furnitureColliders.filter((c) => c.id !== itemId);
  }
  const mat = inferFurnitureMat(item.kind);
  ctx.debris.spawnBurst(wx, wy, wz, mat, 10, 0.45, 4.4, item.floor === 0 ? 0.06 : item.floor * b.floorHeight);
  ctx.debris.spawnDust(wx, wy, wz, 2, 0.5, 0.55);
  ctx.audio.playImpact(mat, 0.72);
  ctx.addShake(0.08);
  rebuildBuildingFurniture(ctx, b.id);
  if (b.id === 'gj_electricity' && item.kind === 'controlConsole') {
    const left = b.interiorData?.furniture?.filter((f) => f.kind === 'controlConsole' && !ctx.brokenFurnIds.has(f.id)).length ?? 0;
    if (left === 0) ctx.triggerBlackout(wx, wz, 'Power consoles destroyed! Town blackout!');
  }
  ctx.emit({ x: wx, z: wz, radius: 10, severity: 0.4, reason: `${item.label ?? 'Furniture'} smashed!` });
  return `${item.label ?? 'Furniture'} · Broken`;
}

export function breakDoorItem(ctx: BreakActionsCtx, id: string): string | null {
  const d = ctx.interior.doorById.get(id);
  if (!d || d.data.broken) return null;
  d.data.broken = true; d.data.isOpen = true; d.data.openProgress = 1; d.hinge.visible = false;
  ctx.incBroken();
  ctx.debris.spawnBurst(d.data.worldX, d.data.floor * 3.2 + 1.1, d.data.worldZ, 'wood', 12, 0.5, 5.0, d.data.floor * 3.2);
  ctx.audio.playImpact('wood', 0.85);
  ctx.addShake(0.11);
  ctx.emit({ x: d.data.worldX, z: d.data.worldZ, radius: 14, severity: 0.55, reason: `${d.data.label} kicked off hinges!` });
  return `${d.data.label} · Broken`;
}

export function breakLightItem(ctx: BreakActionsCtx, roomId: string): string | null {
  const sw = ctx.interior.switchById.get(roomId);
  if (!sw || sw.data.broken) return null;
  sw.data.broken = true; sw.data.lightOn = false; sw.fixture.visible = false; sw.lever.visible = false;
  ctx.incBroken();
  ctx.debris.spawnBurst(sw.data.worldX, (sw.data.floor + 1) * 3.2 - 0.3, sw.data.worldZ, 'glass', 10, 0.35, 3.8, sw.data.floor * 3.2);
  ctx.audio.playImpact('glass', 0.8);
  ctx.emit({ x: sw.data.worldX, z: sw.data.worldZ, radius: 9, severity: 0.35, reason: 'Light shattered!' });
  return `${sw.data.name} light · Shattered`;
}

export function damageOutdoorProp(ctx: BreakActionsCtx, p: OutdoorPropRecord, amount: number): string {
  if (p.broken) return `${p.label} · Broken`;
  p.hp = Math.max(0, p.hp - amount);
  ctx.debris.spawnBurst(p.x, p.y, p.z, p.material, p.hp <= 0 ? 14 : 6, 0.7, p.hp <= 0 ? 6.0 : 4.0, 0);
  ctx.audio.playImpact(p.material, p.hp <= 0 ? 0.9 : 0.55);
  if (p.hp <= 0) {
    hideOutdoorProp(p, ctx.plan, ctx.renderEngine.instancing, ctx.renderEngine);
    ctx.incBroken();
    ctx.debris.spawnDust(p.x, 0.7, p.z, 4, 0.9, 0.85);
    ctx.addShake(0.12);
    ctx.emit({ x: p.x, z: p.z, radius: 15, severity: 0.6, reason: `${p.label} destroyed!` });
    return `${p.label} · Broken`;
  }
  return `${p.label} · ${Math.round((p.hp / p.maxHp) * 100)}%`;
}
