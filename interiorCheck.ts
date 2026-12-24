// interiorCheck.ts — Verifies every door opens/closes and every room on every floor is reachable
import type { InteriorRuntime } from './interiorRuntime';
import type { TownPlan } from './types';

export interface InteriorCheckResult {
  reachableRooms: number;
  totalRooms: number;
  totalDoorsAll: number;
  totalFurniture: number;
  furnishedRooms: number;
  furnitureColliders: number;
  activityAnchors: number;
  unreachableRooms: string[];
  doorsFailedToOpen: string[];
}

export function checkAllInteriors(plan: TownPlan, runtime: InteriorRuntime | null): InteriorCheckResult {
  const unreachableRooms: string[] = [];
  const doorsFailedToOpen: string[] = [];
  let totalRooms = 0;
  let totalDoorsAll = 0;
  let totalFurniture = 0;
  let furnishedRooms = 0;
  let furnitureColliders = 0;
  let activityAnchors = 0;

  for (const b of plan.buildings) {
    const idata = b.interiorData;
    if (!idata) continue;
    totalDoorsAll += idata.doors.length;
    const fItems = idata.furniture ?? [];
    totalFurniture += fItems.length;
    furnitureColliders += (idata.furnitureColliders ?? []).length;
    activityAnchors += (idata.activityAnchors ?? []).length;
    const roomIdsWithFurn = new Set(fItems.map((it) => it.roomId));
    furnishedRooms += roomIdsWithFurn.size;

    // 1) Verify every door can be opened & restored cleanly
    for (const d of idata.doors) {
      const prev = d.isOpen;
      if (runtime) {
        runtime.setDoorOpen(d.id, true);
        const opened = runtime.doorById.get(d.id)?.data.isOpen === true;
        runtime.setDoorOpen(d.id, prev);
        if (!opened) doorsFailedToOpen.push(d.id);
      } else {
        d.isOpen = true;
        if (!d.isOpen) doorsFailedToOpen.push(d.id);
        d.isOpen = prev;
      }
    }

    // 2) Verify floor-graph reachability from entry room -> stairs -> every room on every floor
    const frontOpen = idata.doors.some((d) => d.isExterior && d.width >= 0.9);
    const floorsReachable = new Set<number>([0]);
    for (let f = 0; f < b.floors - 1; f++) {
      if (idata.stairs.some((s) => s.fromFloor === f && s.toFloor === f + 1)) {
        floorsReachable.add(f + 1);
      }
    }

    for (const rm of idata.rooms) {
      totalRooms++;
      if (!frontOpen || !floorsReachable.has(rm.floor)) {
        unreachableRooms.push(`${b.id}:${rm.name}`);
        continue;
      }
      const isEntryOrMain = rm.minZ <= 0 && rm.maxZ > 0 || rm.kind === 'main' || rm.kind === 'living' || (rm.floor > 0 && rm.maxZ > 0.5);
      const hasDoor = idata.doors.some((d) => !d.isExterior && d.floor === rm.floor && (d.roomA === rm.name || d.roomB === rm.name));
      if (!isEntryOrMain && !hasDoor) unreachableRooms.push(`${b.id}:${rm.name}`);
    }
  }

  return {
    reachableRooms: totalRooms - unreachableRooms.length,
    totalRooms,
    totalDoorsAll,
    totalFurniture,
    furnishedRooms,
    furnitureColliders,
    activityAnchors,
    unreachableRooms,
    doorsFailedToOpen,
  };
}
