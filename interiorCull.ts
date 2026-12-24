// interiorCull.ts — Distance, door-state, and facing culling for building interiors
import type { BuildingCullEntry } from './buildInteriorMesh';
import type { BuildingData } from './types';

const MAX_NEAR_CLOSED = 2;
const MAX_OPEN_OUTDOORS = 3;
const OPEN_VIEW_DIST_SQ = 26 * 26;
const NEAR_CLOSED_DIST = 12.0;

function distToFootprint(b: BuildingData, px: number, pz: number): number {
  const dx = Math.max(b.minX - px, 0, px - b.maxX);
  const dz = Math.max(b.minZ - pz, 0, pz - b.maxZ);
  return Math.hypot(dx, dz);
}

const _candidates: Array<{ entry: BuildingCullEntry; dist: number; open: boolean }> = [];

/** Shows only the building the player is inside, nearby open-door buildings, or the closest 2 near the player. */
export function updateInteriorVisibility(
  entries: BuildingCullEntry[],
  activeBuilding: BuildingData | null,
  px: number,
  pz: number,
  yaw: number,
): number {
  if (entries.length === 0) return 0;
  const fwdX = -Math.sin(yaw);
  const fwdZ = -Math.cos(yaw);

  // Inside a building: show its interior, plus at most 1 nearby open-door building if our own door is open
  if (activeBuilding) {
    const ownEntry = entries.find((e) => e.building.id === activeBuilding.id);
    const ownOpen = !ownEntry?.exteriorDoor || ownEntry.exteriorDoor.isOpen || ownEntry.exteriorDoor.openProgress > 0.02;
    let extraShown = 0;
    let visibleCount = 0;
    for (const e of entries) {
      if (e.building.collapsed) { e.interiorGroup.visible = false; continue; }
      if (e.building.id === activeBuilding.id) {
        e.interiorGroup.visible = true;
        visibleCount++;
        continue;
      }
      let show = false;
      if (ownOpen && extraShown < 1) {
        const dOpen = !e.exteriorDoor || e.exteriorDoor.isOpen || e.exteriorDoor.openProgress > 0.02;
        if (dOpen) {
          const dist = distToFootprint(e.building, px, pz);
          if (dist <= 22) { show = true; extraShown++; }
        }
      }
      e.interiorGroup.visible = show;
      if (show) visibleCount++;
    }
    return visibleCount;
  }

  // Outdoors: hide all interiors except nearby open-door buildings (up to 3) or closest 2 within 12m in view
  _candidates.length = 0;
  for (const e of entries) {
    e.interiorGroup.visible = false;
    if (e.building.collapsed) continue;
    const d = distToFootprint(e.building, px, pz);
    const open = !!e.exteriorDoor && (e.exteriorDoor.isOpen || e.exteriorDoor.openProgress > 0.02);
    if (open && d * d <= OPEN_VIEW_DIST_SQ) {
      _candidates.push({ entry: e, dist: d, open: true });
      continue;
    }
    if (d <= NEAR_CLOSED_DIST) {
      const toX = e.building.x - px;
      const toZ = e.building.z - pz;
      const invLen = 1 / Math.max(0.01, Math.hypot(toX, toZ));
      if (d <= 2.5 || (toX * invLen) * fwdX + (toZ * invLen) * fwdZ >= -0.15) {
        _candidates.push({ entry: e, dist: d, open: false });
      }
    }
  }

  if (_candidates.length === 0) return 0;
  _candidates.sort((a, b) => (a.open === b.open ? a.dist - b.dist : a.open ? -1 : 1));

  let openCount = 0;
  let closedCount = 0;
  let totalVisible = 0;
  for (const c of _candidates) {
    if (c.open && openCount < MAX_OPEN_OUTDOORS) {
      c.entry.interiorGroup.visible = true;
      openCount++; totalVisible++;
    } else if (!c.open && closedCount < MAX_NEAR_CLOSED && totalVisible < MAX_OPEN_OUTDOORS) {
      c.entry.interiorGroup.visible = true;
      closedCount++; totalVisible++;
    }
  }
  return totalVisible;
}
