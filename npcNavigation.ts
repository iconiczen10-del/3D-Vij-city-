// npcNavigation.ts — Grid-pathfinding travel, obstacle-aware steering, and building entry/exit transitions
import { findPath, type NavGrid } from './pathfinder';
import type { NpcAgent } from './npcTypes';
import type { BuildingData, TownPlan } from './types';

function hashOffset(id: string, salt: number): number {
  let h = salt;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return ((h & 0xff) / 255) * 2 - 1;
}

export function resolveDestinationCoords(
  npc: NpcAgent, plan: TownPlan, buildingMap: Map<string, BuildingData>,
): { x: number; z: number; buildingId: string | null } {
  if (npc.targetKind === 'home') { const b = buildingMap.get(npc.homeId); if (b && !b.collapsed) return { x: b.door.approachX, z: b.door.approachZ, buildingId: b.id }; }
  if (npc.targetKind === 'work' && npc.workId) { const b = buildingMap.get(npc.workId); if (b && !b.collapsed) return { x: b.door.approachX, z: b.door.approachZ, buildingId: b.id }; }
  if (npc.targetKind === 'mart') { const b = buildingMap.get('vij_mart'); if (b && !b.collapsed) return { x: b.door.approachX, z: b.door.approachZ, buildingId: b.id }; }
  if (npc.targetKind === 'park') {
    const px = Math.max(plan.park.minX + 3, Math.min(plan.park.maxX - 3, plan.park.gazeboX + hashOffset(npc.id, 13) * 10));
    const pz = Math.max(plan.park.minZ + 3, Math.min(plan.park.maxZ - 3, plan.park.gazeboZ + hashOffset(npc.id, 29) * 8));
    return { x: px, z: pz, buildingId: null };
  }
  const ox = hashOffset(npc.id, 7) * 9.5; const oz = hashOffset(npc.id, 19) * 9.5;
  return { x: Math.abs(ox) < 3.5 ? (ox < 0 ? -5.5 : 5.5) : ox, z: Math.abs(oz) < 3.5 ? (oz < 0 ? -5.5 : 5.5) : oz, buildingId: null };
}

function exitToExterior(npc: NpcAgent, buildingMap: Map<string, BuildingData>): void {
  if (npc.locationKind === 'exterior') return;
  const b = npc.buildingId ? buildingMap.get(npc.buildingId) : null;
  if (b) { npc.x = b.door.approachX; npc.z = b.door.approachZ; }
  npc.y = 0; npc.floor = 0; npc.locationKind = 'exterior'; npc.buildingId = null;
}

function enterBuildingInterior(npc: NpcAgent, b: BuildingData): void {
  if (b.collapsed) return;
  const anchors = b.interiorData?.activityAnchors;
  const role = npc.intendedActivity === 'sleep' ? 'sleep'
    : npc.intendedActivity === 'work' ? 'work'
      : npc.intendedActivity === 'eat' ? 'eat'
        : npc.intendedActivity === 'shop' ? 'shop' : 'leisure';
  const match = anchors?.filter((a) => a.role === role);
  const pool = match && match.length > 0 ? match : anchors;
  npc.locationKind = 'interior'; npc.buildingId = b.id;
  if (pool && pool.length > 0) {
    const anc = pool[Math.abs(Math.round(hashOffset(npc.id, 41) * 100)) % pool.length];
    const c = Math.cos(b.rotY); const s = Math.sin(b.rotY);
    npc.floor = anc.floor; npc.y = anc.floor === 0 ? 0.06 : anc.floor * b.floorHeight;
    npc.x = b.x + anc.x * c + anc.z * s; npc.z = b.z - anc.x * s + anc.z * c;
    npc.yaw = b.rotY + anc.yaw;
  } else {
    npc.floor = 0; npc.y = 0.06;
    npc.x = b.x + hashOffset(npc.id, 41) * Math.min(1.8, b.w * 0.22);
    npc.z = b.z + hashOffset(npc.id, 53) * Math.min(1.6, b.d * 0.2);
    npc.yaw = Math.atan2(b.door.normalX, b.door.normalZ);
  }
  npc.isMoving = false; npc.waypoints.length = 0; npc.pathIndex = 0;
}

export function planNpcPath(npc: NpcAgent, nav: NavGrid, buildingMap: Map<string, BuildingData>): boolean {
  exitToExterior(npc, buildingMap);
  const pts = findPath(nav, npc.x, npc.z, npc.targetX, npc.targetZ);
  npc.needsPath = false;
  if (!pts || pts.length === 0) { npc.waypoints = [{ x: npc.targetX, z: npc.targetZ }]; npc.pathIndex = 0; return false; }
  npc.waypoints = pts; npc.pathIndex = 0;
  return true;
}

export function stepNpcMovement(npc: NpcAgent, dtSec: number, buildingMap: Map<string, BuildingData>, allowEntry: boolean): boolean {
  if ((npc.activity === 'socialize' && npc.socialPartnerId) || npc.needsPath) { npc.isMoving = false; return false; }
  if (npc.pathIndex >= npc.waypoints.length) {
    if (allowEntry && npc.targetBuildingId && npc.locationKind === 'exterior') {
      const b = buildingMap.get(npc.targetBuildingId); if (b) enterBuildingInterior(npc, b);
    }
    npc.isMoving = false; return true;
  }
  let remaining = npc.speed * dtSec;
  while (remaining > 0 && npc.pathIndex < npc.waypoints.length) {
    const wp = npc.waypoints[npc.pathIndex];
    const dx = wp.x - npc.x; const dz = wp.z - npc.z;
    const dist = Math.hypot(dx, dz);
    if (dist <= Math.max(0.45, remaining)) {
      npc.x = wp.x; npc.z = wp.z;
      if (dist > 0.01) { npc.yaw = Math.atan2(dx, dz); npc.walkPhase += dist * 5.2; }
      remaining -= dist; npc.pathIndex++;
      continue;
    }
    npc.x += (dx / dist) * remaining; npc.z += (dz / dist) * remaining;
    npc.yaw = Math.atan2(dx, dz); npc.walkPhase += remaining * 5.2;
    remaining = 0;
  }
  if (npc.pathIndex >= npc.waypoints.length) {
    if (allowEntry && npc.targetBuildingId && npc.locationKind === 'exterior') {
      const b = buildingMap.get(npc.targetBuildingId); if (b) enterBuildingInterior(npc, b);
    }
    npc.isMoving = false; return true;
  }
  npc.isMoving = true; npc.activity = 'commute';
  return false;
}
