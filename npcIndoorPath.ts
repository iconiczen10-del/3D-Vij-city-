// npcIndoorPath.ts — Multi-floor stair waypoint routing and unique bed/desk/bench slot reservation
import { floorTopY, GROUND_FLOOR_Y } from './buildingMetrics';
import type { NpcAgent, NpcWaypoint } from './npcTypes';
import type { BuildingData } from './types';

export interface IndoorTarget {
  x: number;
  z: number;
  y: number;
  floor: number;
  yaw: number;
  slotKey: string | null;
}

function localToWorld(b: BuildingData, lx: number, lz: number): { x: number; z: number } {
  const c = Math.cos(b.rotY);
  const s = Math.sin(b.rotY);
  return { x: b.x + lx * c + lz * s, z: b.z - lx * s + lz * c };
}

export function releaseNpcSlot(npc: NpcAgent, claimedSlots: Map<string, string>): void {
  if (npc.seatKey && claimedSlots.get(npc.seatKey) === npc.id) {
    claimedSlots.delete(npc.seatKey);
  }
  npc.seatKey = null;
}

export function clearBuildingSlots(buildingId: string, claimedSlots: Map<string, string>): void {
  const prefix = `${buildingId}:`;
  for (const key of claimedSlots.keys()) {
    if (key.startsWith(prefix)) claimedSlots.delete(key);
  }
}

/** Reserves a unique bed (center mattress top), desk, console, counter, or fallback anchor inside a building. */
export function claimIndoorTarget(
  npc: NpcAgent,
  b: BuildingData,
  claimedSlots: Map<string, string>,
): IndoorTarget {
  const idata = b.interiorData;
  const want = npc.intendedActivity;
  const free = (key: string) => {
    const owner = claimedSlots.get(key);
    return !owner || owner === npc.id;
  };

  // Sleep directly centered ON a bed mattress top (blanket top ~0.50m above floorTopY)
  if (want === 'sleep' && idata?.furniture) {
    const beds = idata.furniture.filter((f) => f.kind === 'bed');
    for (let i = 0; i < beds.length; i++) {
      const bed = beds[i];
      const key = `${b.id}:bed:${bed.id}`;
      if (!free(key)) continue;
      claimedSlots.set(key, npc.id);
      const wp = localToWorld(b, bed.x, bed.z);
      return { x: wp.x, z: wp.z, y: floorTopY(bed.floor, b.floorHeight) + 0.50, floor: bed.floor, yaw: b.rotY + bed.rotY, slotKey: key };
    }
  }

  // Prefer role-matched activity anchor (work desk/console, kitchen counter, shop counter)
  const anchors = idata?.activityAnchors ?? [];
  const role = want === 'sleep' ? 'sleep' : want === 'work' ? 'work' : want === 'eat' ? 'eat' : want === 'shop' ? 'shop' : 'leisure';
  const matched = anchors.filter((a) => a.role === role);
  const pool = matched.length > 0 ? matched : anchors;
  for (let i = 0; i < pool.length; i++) {
    const anc = pool[i];
    const key = `${b.id}:anc:${anc.roomId}:${anc.role}:${i}`;
    if (!free(key)) continue;
    claimedSlots.set(key, npc.id);
    const wp = localToWorld(b, anc.x, anc.z);
    return { x: wp.x, z: wp.z, y: floorTopY(anc.floor, b.floorHeight), floor: anc.floor, yaw: b.rotY + anc.yaw, slotKey: key };
  }

  // Slight deterministic spread fallback if every slot in the building is occupied
  let h = 0;
  for (let i = 0; i < npc.id.length; i++) h = (h * 31 + npc.id.charCodeAt(i)) | 0;
  const ox = (((h & 15) / 15) - 0.5) * Math.min(2.0, b.w * 0.25);
  const oz = ((((h >> 4) & 15) / 15) - 0.5) * Math.min(2.0, b.d * 0.22);
  const wp = localToWorld(b, ox, oz);
  return { x: wp.x, z: wp.z, y: GROUND_FLOOR_Y, floor: 0, yaw: Math.atan2(b.door.normalX, b.door.normalZ), slotKey: null };
}

/** Builds 3D waypoints walking through the doorway and climbing/descending stairs step-by-step across floors. */
export function buildIndoorRoute(
  b: BuildingData,
  fromFloor: number,
  target: IndoorTarget,
): NpcWaypoint[] {
  const pts: NpcWaypoint[] = [];
  const baseEntry = localToWorld(b, b.interior.entryLocalX, b.interior.entryLocalZ);
  pts.push({ x: b.door.x, z: b.door.z, y: GROUND_FLOOR_Y, floor: 0 });
  pts.push({ x: baseEntry.x, z: baseEntry.z, y: floorTopY(fromFloor, b.floorHeight), floor: fromFloor });

  const stairs = b.interiorData?.stairs ?? [];
  let curFloor = fromFloor;
  const dir = target.floor > fromFloor ? 1 : -1;

  while (curFloor !== target.floor) {
    const nextFloor = curFloor + dir;
    const st = stairs.find(
      (s) => (s.fromFloor === curFloor && s.toFloor === nextFloor)
        || (s.toFloor === curFloor && s.fromFloor === nextFloor),
    );
    if (!st) break;
    const midX = (st.minX + st.maxX) * 0.5;
    const up = st.fromFloor === curFloor;
    const startZ = up ? st.lowZ : st.highZ;
    const endZ = up ? st.highZ : st.lowZ;
    const yStart = floorTopY(curFloor, b.floorHeight);
    const yEnd = floorTopY(nextFloor, b.floorHeight);
    const steps = 4;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const wp = localToWorld(b, midX, startZ + (endZ - startZ) * t);
      pts.push({ x: wp.x, z: wp.z, y: yStart + (yEnd - yStart) * t, floor: t < 0.5 ? curFloor : nextFloor });
    }
    curFloor = nextFloor;
  }

  pts.push({ x: target.x, z: target.z, y: target.y, floor: target.floor });
  return pts;
}

/** Builds 3D waypoints exiting a building down its stairs and out through the front door. */
export function buildExitRoute(npc: NpcAgent, b: BuildingData): NpcWaypoint[] {
  const pts: NpcWaypoint[] = [];
  const stairs = b.interiorData?.stairs ?? [];
  let curFloor = npc.floor;

  while (curFloor > 0) {
    const st = stairs.find((s) => s.toFloor === curFloor && s.fromFloor === curFloor - 1);
    if (!st) break;
    const midX = (st.minX + st.maxX) * 0.5;
    const yStart = floorTopY(curFloor, b.floorHeight);
    const yEnd = floorTopY(curFloor - 1, b.floorHeight);
    for (let s = 0; s <= 3; s++) {
      const t = s / 3;
      const wp = localToWorld(b, midX, st.highZ + (st.lowZ - st.highZ) * t);
      pts.push({ x: wp.x, z: wp.z, y: yStart + (yEnd - yStart) * t, floor: t < 0.5 ? curFloor : curFloor - 1 });
    }
    curFloor--;
  }

  pts.push({ x: b.door.x, z: b.door.z, y: GROUND_FLOOR_Y, floor: 0 });
  pts.push({ x: b.door.approachX, z: b.door.approachZ, y: 0, floor: 0 });
  return pts;
}
