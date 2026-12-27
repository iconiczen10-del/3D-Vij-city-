// highGlassManager.ts — High-quality-only transparent window selector (nearest 4 in-view buildings within 45 m, zero extra lights)
import type { BuildingCullEntry } from './buildInteriorMesh';
import type { BuildingData, QualityLevel } from './types';

export const HIGH_GLASS_MAX_BUILDINGS = 4;
export const HIGH_GLASS_RANGE_M = 45;

export function selectHighGlassBuildings(
  entries: BuildingCullEntry[],
  activeBuilding: BuildingData | null,
  px: number,
  pz: number,
  yaw: number,
  quality: QualityLevel,
): Set<string> {
  const out = new Set<string>();
  if (quality !== 'high') return out; // Low and Medium stay strictly inside-only

  const fwdX = -Math.sin(yaw);
  const fwdZ = -Math.cos(yaw);
  const maxDistSq = HIGH_GLASS_RANGE_M * HIGH_GLASS_RANGE_M;
  const candidates: Array<{ id: string; distSq: number }> = [];

  for (let i = 0; i < entries.length; i++) {
    const b = entries[i].building;
    if (b.collapsed) continue;
    if (activeBuilding && b.id === activeBuilding.id) continue;
    const dx = b.x - px;
    const dz = b.z - pz;
    const distSq = dx * dx + dz * dz;
    if (distSq > maxDistSq) continue;
    const dist = Math.sqrt(distSq);
    if (dist > 3.5) {
      const dot = (dx * fwdX + dz * fwdZ) / dist;
      if (dot < 0.15) continue; // Only buildings in view
    }
    candidates.push({ id: b.id, distSq });
  }

  candidates.sort((a, b) => a.distSq - b.distSq);
  const limit = Math.min(HIGH_GLASS_MAX_BUILDINGS, candidates.length);
  for (let i = 0; i < limit; i++) out.add(candidates[i].id);
  return out;
}
