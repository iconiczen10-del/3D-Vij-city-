// interiorCull.ts — Strict inside-only culling for building interiors (never shown from outside)
import type { BuildingCullEntry } from './buildInteriorMesh';
import type { BuildingData } from './types';

/** Renders ONLY the interior of the building the player is currently inside; hides every other interior. */
export function updateInteriorVisibility(
  entries: BuildingCullEntry[],
  activeBuilding: BuildingData | null,
  _px: number,
  _pz: number,
  _yaw: number,
): number {
  if (entries.length === 0) return 0;
  if (!activeBuilding || activeBuilding.collapsed) {
    for (let i = 0; i < entries.length; i++) {
      entries[i].interiorGroup.visible = false;
    }
    return 0;
  }

  let visibleCount = 0;
  const activeId = activeBuilding.id;
  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    const show = e.building.id === activeId && !e.building.collapsed;
    e.interiorGroup.visible = show;
    if (show) visibleCount++;
  }
  return visibleCount;
}
