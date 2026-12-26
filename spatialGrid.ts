// spatialGrid.ts — 2D XZ 32m spatial grid bucket index for zero-GC frustum queries
import * as THREE from 'three';

export interface SpatialItem {
  box: THREE.Box3;
  lastVisitedFrame: number;
}

const CELL_SIZE = 32;
const _corner = new THREE.Vector3();

export class SpatialGrid2D<T extends SpatialItem> {
  private readonly buckets = new Map<number, T[]>();
  private minCellX = 0;
  private maxCellX = 0;
  private minCellZ = 0;
  private maxCellZ = 0;
  private hasBounds = false;

  public get cellCount(): number {
    return this.buckets.size;
  }

  private key(cx: number, cz: number): number {
    return ((cx + 512) << 12) | ((cz + 512) & 0xfff);
  }

  public insert(item: T): void {
    const x0 = Math.floor(item.box.min.x / CELL_SIZE);
    const x1 = Math.floor(item.box.max.x / CELL_SIZE);
    const z0 = Math.floor(item.box.min.z / CELL_SIZE);
    const z1 = Math.floor(item.box.max.z / CELL_SIZE);
    if (!this.hasBounds) {
      this.minCellX = x0;
      this.maxCellX = x1;
      this.minCellZ = z0;
      this.maxCellZ = z1;
      this.hasBounds = true;
    } else {
      if (x0 < this.minCellX) this.minCellX = x0;
      if (x1 > this.maxCellX) this.maxCellX = x1;
      if (z0 < this.minCellZ) this.minCellZ = z0;
      if (z1 > this.maxCellZ) this.maxCellZ = z1;
    }
    for (let cx = x0; cx <= x1; cx++) {
      for (let cz = z0; cz <= z1; cz++) {
        const k = this.key(cx, cz);
        let list = this.buckets.get(k);
        if (!list) {
          list = [];
          this.buckets.set(k, list);
        }
        list.push(item);
      }
    }
  }

  /** Visits every unique item whose cells intersect the projected frustum XZ AABB. */
  public queryFrustum(
    camPos: THREE.Vector3,
    invProjScreen: THREE.Matrix4,
    frameId: number,
    visit: (item: T) => void,
  ): number {
    if (!this.hasBounds) return 0;
    let minX = camPos.x;
    let maxX = camPos.x;
    let minZ = camPos.z;
    let maxZ = camPos.z;
    for (let ix = -1; ix <= 1; ix += 2) {
      for (let iy = -1; iy <= 1; iy += 2) {
        for (let iz = -1; iz <= 1; iz += 2) {
          _corner.set(ix, iy, iz).applyMatrix4(invProjScreen);
          if (_corner.x < minX) minX = _corner.x;
          if (_corner.x > maxX) maxX = _corner.x;
          if (_corner.z < minZ) minZ = _corner.z;
          if (_corner.z > maxZ) maxZ = _corner.z;
        }
      }
    }

    const gx0 = Math.max(this.minCellX, Math.floor(minX / CELL_SIZE));
    const gx1 = Math.min(this.maxCellX, Math.floor(maxX / CELL_SIZE));
    const gz0 = Math.max(this.minCellZ, Math.floor(minZ / CELL_SIZE));
    const gz1 = Math.min(this.maxCellZ, Math.floor(maxZ / CELL_SIZE));
    let queried = 0;
    for (let cx = gx0; cx <= gx1; cx++) {
      for (let cz = gz0; cz <= gz1; cz++) {
        const list = this.buckets.get(this.key(cx, cz));
        if (!list) continue;
        queried++;
        for (let i = 0; i < list.length; i++) {
          const item = list[i];
          if (item.lastVisitedFrame === frameId) continue;
          item.lastVisitedFrame = frameId;
          visit(item);
        }
      }
    }
    return queried;
  }

  public clear(): void {
    this.buckets.clear();
    this.hasBounds = false;
  }
}
