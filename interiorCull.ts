// interiorCull.ts — Inside-only culling on Low/Medium; optional High-tier see-through interiors for nearest 4 in-view buildings
import type { BuildingCullEntry } from './buildInteriorMesh';
import type { BuildingData } from './types';

/** Shows the active building interior plus optional High-quality-only see-through exterior glass buildings. */
export function updateInteriorVisibility(
  entries: BuildingCullEntry[],
  activeBuilding: BuildingData | null,
  _px: number,
  _pz: number,
  _yaw: number,
  seeThroughIds?: Set<string>,
): number {
  if (entries.length === 0) return 0;
  const activeId = activeBuilding && !activeBuilding.collapsed ? activeBuilding.id : '';
  const hasGlass = !!seeThroughIds && seeThroughIds.size > 0;
  if (!activeId && !hasGlass) {
    for (let i = 0; i < entries.length; i++) entries[i].interiorGroup.visible = false;
    return 0;
  }

  let visibleCount = 0;
  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    const isActive = !!activeId && e.building.id === activeId;
    const isGlass = hasGlass && seeThroughIds!.has(e.building.id);
    const show = !e.building.collapsed && (isActive || isGlass);
    e.interiorGroup.visible = show;
    if (show) visibleCount++;
  }
  return visibleCount;
}
