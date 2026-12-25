// npcPanic.ts — Citizen panic reaction, building collapse eviction, physics knockback, and fleeing steering
import { applyBlastImpulse } from './npcPhysics';
import type { NpcAgent } from './npcTypes';
import type { BuildingData, TownPlan } from './types';

export function applyNpcPanic(
  npcs: NpcAgent[],
  plan: TownPlan,
  buildingMap: Map<string, BuildingData>,
  x: number,
  z: number,
  radius: number,
  reason: string,
  severity: number,
  evictedBuildingId?: string,
): number {
  let affected = 0;
  const bounds = plan.bounds;
  for (let i = 0; i < npcs.length; i++) {
    const npc = npcs[i];
    const evicted = evictedBuildingId !== undefined && npc.buildingId === evictedBuildingId;
    const dist = Math.hypot(npc.x - x, npc.z - z);
    if (!evicted && dist > radius) continue;

    if (evicted) {
      const b = buildingMap.get(evictedBuildingId);
      if (b) { npc.x = b.door.approachX; npc.z = b.door.approachZ; }
      npc.y = 0; npc.floor = 0; npc.locationKind = 'exterior'; npc.buildingId = null;
    } else if (npc.locationKind === 'interior' && severity >= 0.8) {
      const b = npc.buildingId ? buildingMap.get(npc.buildingId) : null;
      if (b) { npc.x = b.door.approachX; npc.z = b.door.approachZ; }
      npc.y = 0; npc.floor = 0; npc.locationKind = 'exterior'; npc.buildingId = null;
    }

    const dx = npc.x - x;
    const dz = npc.z - z;
    const len = Math.max(0.1, Math.hypot(dx, dz));
    const fleeDist = 16 + (i % 5) * 3;
    const tx = Math.max(bounds.minX + 6, Math.min(bounds.maxX - 6, npc.x + (dx / len) * fleeDist));
    const tz = Math.max(bounds.minZ + 6, Math.min(bounds.maxZ - 6, npc.z + (dz / len) * fleeDist));

    applyBlastImpulse(npc, x, z, Math.max(radius, 12), 2.5 + severity * 5.2);
    npc.activity = 'flee';
    npc.intendedActivity = 'flee';
    npc.pose = 'flee';
    npc.seatKey = null;
    npc.fleeTimer = 5.5 + severity * 4.0;
    npc.activityTimer = 0.2;
    npc.needs.happiness = Math.max(0, npc.needs.happiness - (8 + severity * 18));
    npc.socialPartnerId = null;
    npc.targetBuildingId = null;
    npc.targetX = tx;
    npc.targetZ = tz;
    npc.waypoints = [{ x: tx, z: tz, y: 0, floor: 0 }];
    npc.pathIndex = 0;
    npc.needsPath = false;
    npc.isMoving = true;
    npc.lastEvent = reason;
    affected++;
  }
  return affected;
}

export function tickNpcFlee(npc: NpcAgent, dtSec: number): boolean {
  if (!npc.fleeTimer || npc.fleeTimer <= 0) return false;
  npc.fleeTimer -= dtSec;
  if (npc.fleeTimer <= 0) {
    npc.fleeTimer = 0;
    npc.activity = 'idle';
    npc.intendedActivity = 'idle';
    npc.activityTimer = 0;
    return true;
  }
  return false;
}
