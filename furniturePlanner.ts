// furniturePlanner.ts — Exclusion-zone checker and deterministic furniture placement planner per building
import { furnishCivicRoom } from './furnitureCivic';
import { furnishCricketRoom } from './furnitureCricket';
import { furnishHomeRoom, type PlaceFn } from './furnitureHome';
import type { ExclusionRect, FurnitureCollider, FurnitureItemData, FurniturePlanResult, RoomAnchor } from './furnitureTypes';
import type { DoorObjectData, RoomData, StairFlightData } from './interiorTypes';
import { createRng } from './rng';
import type { BuildingData } from './types';

function rotatedExtents(w: number, d: number, rotY: number): [number, number] {
  const c = Math.abs(Math.cos(rotY));
  const s = Math.abs(Math.sin(rotY));
  return [w * c + d * s, w * s + d * c];
}

function rectsOverlap(aMinX: number, aMaxX: number, aMinZ: number, aMaxZ: number, bMinX: number, bMaxX: number, bMinZ: number, bMaxZ: number): boolean {
  return aMinX < bMaxX && aMaxX > bMinX && aMinZ < bMaxZ && aMaxZ > bMinZ;
}

export function planBuildingFurniture(
  b: BuildingData,
  rooms: RoomData[],
  doors: DoorObjectData[],
  stairs: StairFlightData[],
): FurniturePlanResult {
  const rng = createRng(b.windowSeed + 4241);
  const items: FurnitureItemData[] = [];
  const colliders: FurnitureCollider[] = [];
  const anchors: RoomAnchor[] = [];
  const exclusions: ExclusionRect[] = [];

  // Mandatory clearance zones around every doorway, stair flight/landing, and light switch
  for (const d of doors) {
    const r = Math.max(0.88, d.width * 0.68);
    exclusions.push({ floor: d.floor, minX: d.localX - r, maxX: d.localX + r, minZ: d.localZ - r, maxZ: d.localZ + r });
  }
  for (const st of stairs) {
    exclusions.push({ floor: st.fromFloor, minX: st.minX - 0.3, maxX: st.maxX + 0.3, minZ: st.minZ - 0.9, maxZ: st.maxZ + 0.9 });
    exclusions.push({ floor: st.toFloor, minX: st.minX - 0.3, maxX: st.maxX + 0.3, minZ: st.minZ - 0.9, maxZ: st.maxZ + 0.9 });
  }
  for (const rm of rooms) {
    exclusions.push({ floor: rm.floor, minX: rm.switchLocalX - 0.45, maxX: rm.switchLocalX + 0.45, minZ: rm.switchLocalZ - 0.45, maxZ: rm.switchLocalZ + 0.45 });
  }

  let seq = 0;
  const place: PlaceFn = (rm, kind, x, z, w, d, rotY, solid, label, tint, anchor) => {
    const [ew, ed] = rotatedExtents(w, d, rotY);
    const minX = x - ew / 2; const maxX = x + ew / 2;
    const minZ = z - ed / 2; const maxZ = z + ed / 2;
    if (minX < rm.minX + 0.08 || maxX > rm.maxX - 0.08 || minZ < rm.minZ + 0.08 || maxZ > rm.maxZ - 0.08) return false;
    if (solid) {
      for (const ex of exclusions) {
        if (ex.floor === rm.floor && rectsOverlap(minX, maxX, minZ, maxZ, ex.minX, ex.maxX, ex.minZ, ex.maxZ)) return false;
      }
      for (const col of colliders) {
        if (col.floor === rm.floor && rectsOverlap(minX - 0.06, maxX + 0.06, minZ - 0.06, maxZ + 0.06, col.minX, col.maxX, col.minZ, col.maxZ)) return false;
      }
    }
    const id = `${b.id}_furn_${seq++}`;
    items.push({ id, kind, roomId: rm.id, floor: rm.floor, x, z, w, d, rotY, solid, label, tint });
    if (solid) colliders.push({ id, floor: rm.floor, minX, maxX, minZ, maxZ });
    if (anchor) {
      const c = Math.cos(rotY); const s = Math.sin(rotY);
      const ax = x + anchor.dx * c + anchor.dz * s;
      const az = z - anchor.dx * s + anchor.dz * c;
      if (ax > rm.minX + 0.25 && ax < rm.maxX - 0.25 && az > rm.minZ + 0.25 && az < rm.maxZ - 0.25) {
        anchors.push({ roomId: rm.id, floor: rm.floor, x: ax, z: az, yaw: rotY + anchor.yaw, role: anchor.role });
      }
    }
    return true;
  };

  for (const rm of rooms) {
    if (b.category === 'home') furnishHomeRoom(rm, rng, place);
    else if (b.category === 'cricket') furnishCricketRoom(rm, rng, place);
    else furnishCivicRoom(b.category, rm, rng, place);
  }
  return { items, colliders, anchors };
}
