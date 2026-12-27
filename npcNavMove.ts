// npcNavMove.ts — Continuous 3D citizen waypoint steering, doorway switching, stand step height, and arrival pose
import type { NpcAgent, NpcPose } from './npcTypes';
import { sampleStadiumStandY } from './stadiumElevation';
import type { BuildingData } from './types';

function poseForActivity(activity: NpcAgent['activity']): NpcPose {
  if (activity === 'sleep') return 'sleep';
  if (activity === 'sit_bench' || activity === 'spectate') return 'sit';
  if (activity === 'work') return 'work';
  if (activity === 'cricket_duty') return 'stand';
  if (activity === 'eat') return 'eat';
  if (activity === 'shop') return 'shop';
  if (activity === 'socialize') return 'chat';
  if (activity === 'jog') return 'jog';
  return 'stand';
}

function finishArrival(npc: NpcAgent): boolean {
  if (npc.targetYaw !== undefined) npc.yaw = npc.targetYaw;
  if (npc.targetY !== undefined && (npc.locationKind === 'interior' || npc.targetKind === 'stadium')) npc.y = npc.targetY;
  npc.pose = poseForActivity(npc.intendedActivity);
  npc.isMoving = false;
  return true;
}

function isInsideBuildingFootprint(b: BuildingData, wx: number, wz: number, pad = 1.0): boolean {
  const dx = wx - b.x;
  const dz = wz - b.z;
  const c = Math.cos(b.rotY);
  const s = Math.sin(b.rotY);
  const lx = dx * c - dz * s;
  const lz = dx * s + dz * c;
  return Math.abs(lx) <= b.w * 0.5 * pad && Math.abs(lz) <= b.d * 0.5 * pad;
}

/** Advances a citizen along 3D waypoints, climbing stairs and toggling interior/exterior at doorways. */
export function stepNpcMovement(
  npc: NpcAgent,
  dtSec: number,
  buildingMap: Map<string, BuildingData>,
): boolean {
  if ((npc.activity === 'socialize' && npc.socialPartnerId) || npc.needsPath) {
    npc.isMoving = false;
    return false;
  }
  const destB = npc.targetBuildingId ? buildingMap.get(npc.targetBuildingId) : null;
  if (npc.pathIndex >= npc.waypoints.length) return finishArrival(npc);

  const spdMult = npc.intendedActivity === 'jog' ? 1.85 : npc.intendedActivity === 'park_walk' ? 0.78 : 1.0;
  let remaining = npc.speed * spdMult * dtSec;
  while (remaining > 0 && npc.pathIndex < npc.waypoints.length) {
    const wp = npc.waypoints[npc.pathIndex];
    const dx = wp.x - npc.x;
    const dz = wp.z - npc.z;
    const dist = Math.hypot(dx, dz);
    if (dist <= Math.max(0.32, remaining)) {
      npc.x = wp.x;
      npc.z = wp.z;
      if (wp.y !== undefined) npc.y = wp.y;
      if (wp.floor !== undefined) npc.floor = wp.floor;
      if (dist > 0.01) { npc.yaw = Math.atan2(dx, dz); npc.walkPhase += dist * 5.2; }
      remaining -= dist;
      npc.pathIndex++;
    } else {
      const f = remaining / dist;
      npc.x += dx * f;
      npc.z += dz * f;
      if (wp.y !== undefined) npc.y += (wp.y - npc.y) * Math.min(1, f * 1.4);
      npc.yaw = Math.atan2(dx, dz);
      npc.walkPhase += remaining * 5.2;
      remaining = 0;
    }
    if (npc.locationKind === 'interior' && npc.buildingId) {
      const curB = buildingMap.get(npc.buildingId);
      if (curB && !isInsideBuildingFootprint(curB, npc.x, npc.z, 1.04)) {
        npc.locationKind = 'exterior'; npc.buildingId = null; npc.y = 0; npc.floor = 0;
      }
    }
    if (npc.locationKind === 'exterior' && npc.z > 120) {
      const standY = sampleStadiumStandY(npc.x, npc.z);
      if (standY > 0.05) npc.y = Math.max(standY, wp.y !== undefined ? Math.min(wp.y, standY + 0.25) : standY);
    }
    if (destB && !destB.collapsed && npc.locationKind === 'exterior') {
      if (isInsideBuildingFootprint(destB, npc.x, npc.z, 1.0)) {
        npc.locationKind = 'interior'; npc.buildingId = destB.id;
      }
    }
  }

  if (npc.pathIndex >= npc.waypoints.length) return finishArrival(npc);
  npc.isMoving = true;
  npc.pose = npc.intendedActivity === 'jog' ? 'jog' : 'walk';
  npc.activity = npc.intendedActivity === 'jog' ? 'jog' : npc.intendedActivity === 'park_walk' ? 'park_walk' : 'commute';
  return false;
}
