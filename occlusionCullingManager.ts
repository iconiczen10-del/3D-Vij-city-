// occlusionCullingManager.ts — Conservative analytic angular-wedge occlusion culling with hysteresis
import type { CullableEntry } from './frustumCullingManager';
import type { BuildingData } from './types';

interface OccluderBox {
  id: string; minX: number; maxX: number; minZ: number; maxZ: number;
  topY: number; cx: number; cz: number; active: boolean;
}
interface ActiveWedge {
  id: string; midA: number; relMinA: number; relMaxA: number;
  backDist: number; topSlope: number; angSpan: number;
}

const MAX_OCCLUDERS = 8;
const MAX_OCCLUDER_DIST_SQ = 95 * 95;
const SAFETY_MARGIN_RAD = 0.035; // ~2 degrees conservative inset on each edge
const HYSTERESIS_FRAMES = 2; // prevents corner flickering; reveal is always immediate

function wrapDelta(a: number, ref: number): number {
  let d = a - ref;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export class OcclusionCullingManager {
  private readonly occluders: OccluderBox[] = [];
  private readonly activeWedges: ActiveWedge[] = [];

  public get activeCount(): number {
    let n = 0;
    for (let i = 0; i < this.occluders.length; i++) if (this.occluders[i].active) n++;
    return n;
  }

  public setOccluderActive(id: string, active: boolean): boolean {
    for (let i = 0; i < this.occluders.length; i++) {
      if (this.occluders[i].id === id) {
        if (this.occluders[i].active === active) return false;
        this.occluders[i].active = active;
        return true;
      }
    }
    return false;
  }

  public registerBuildingOccluders(buildings: BuildingData[]): void {
    this.occluders.length = 0;
    for (let i = 0; i < buildings.length; i++) {
      const b = buildings[i];
      const inset = Math.min(0.35, (b.maxX - b.minX) * 0.05, (b.maxZ - b.minZ) * 0.05);
      this.occluders.push({
        id: b.id, minX: b.minX + inset, maxX: b.maxX - inset, minZ: b.minZ + inset, maxZ: b.maxZ - inset,
        topY: b.wallHeight, cx: b.x, cz: b.z, active: !b.collapsed,
      });
    }
  }

  private buildWedges(camX: number, camY: number, camZ: number, activeBuildingId: string): void {
    this.activeWedges.length = 0;
    for (let i = 0; i < this.occluders.length; i++) {
      const o = this.occluders[i];
      if (!o.active || o.id === activeBuildingId) continue;
      if (camX >= o.minX && camX <= o.maxX && camZ >= o.minZ && camZ <= o.maxZ) continue;
      const dx = o.cx - camX; const dz = o.cz - camZ;
      if (dx * dx + dz * dz > MAX_OCCLUDER_DIST_SQ) continue;

      const midA = Math.atan2(dx, dz);
      let relMin = Infinity; let relMax = -Infinity; let backDist = 0;
      for (let c = 0; c < 4; c++) {
        const vx = (c & 1 ? o.maxX : o.minX) - camX;
        const vz = (c & 2 ? o.maxZ : o.minZ) - camZ;
        const dist = Math.hypot(vx, vz);
        if (dist > backDist) backDist = dist;
        const dA = wrapDelta(Math.atan2(vx, vz), midA);
        if (dA < relMin) relMin = dA;
        if (dA > relMax) relMax = dA;
      }

      const relMinA = relMin + SAFETY_MARGIN_RAD;
      const relMaxA = relMax - SAFETY_MARGIN_RAD;
      const angSpan = relMaxA - relMinA;
      if (angSpan < 0.08 || backDist < 2.0) continue;

      const topSlope = (o.topY - camY) / backDist;
      this.activeWedges.push({ id: o.id, midA, relMinA, relMaxA, backDist, topSlope, angSpan });
    }
    if (this.activeWedges.length > MAX_OCCLUDERS) {
      this.activeWedges.sort((a, b) => b.angSpan - a.angSpan);
      this.activeWedges.length = MAX_OCCLUDERS;
    }
  }

  private isBoxOccluded(e: CullableEntry, camX: number, camY: number, camZ: number): boolean {
    const { min, max } = e.box;
    for (let w = 0; w < this.activeWedges.length; w++) {
      const occ = this.activeWedges[w];
      if (occ.id === e.id || occ.id === e.occluderId) continue;
      let hidden = true;
      for (let c = 0; c < 4; c++) {
        const vx = (c & 1 ? max.x : min.x) - camX;
        const vz = (c & 2 ? max.z : min.z) - camZ;
        const dist = Math.hypot(vx, vz);
        if (dist <= occ.backDist + 0.5 || dist < 6.0) { hidden = false; break; }
        const relA = wrapDelta(Math.atan2(vx, vz), occ.midA);
        if (relA < occ.relMinA || relA > occ.relMaxA) { hidden = false; break; }
        if ((max.y - camY) / dist > occ.topSlope - 0.02) { hidden = false; break; }
      }
      if (hidden) return true;
    }
    return false;
  }

  public update(
    entries: CullableEntry[], camX: number, camY: number, camZ: number,
    activeBuildingId: string, recompute: boolean,
  ): number {
    if (recompute) this.buildWedges(camX, camY, camZ, activeBuildingId);
    let occludedCount = 0;
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      if (!e.inFrustum || e.alwaysVisible || (e.occluderId && e.occluderId === activeBuildingId)) {
        e.occluded = false; e.occludedFrames = 0; continue;
      }
      if (recompute) {
        if (this.isBoxOccluded(e, camX, camY, camZ)) {
          e.occludedFrames = Math.min(HYSTERESIS_FRAMES, e.occludedFrames + 1);
          e.occluded = e.occludedFrames >= HYSTERESIS_FRAMES;
        } else { e.occludedFrames = 0; e.occluded = false; }
      }
      if (e.occluded) occludedCount++;
    }
    return occludedCount;
  }

  public clear(): void { this.occluders.length = 0; this.activeWedges.length = 0; }
}
