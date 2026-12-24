// frustumCullingManager.ts — Custom 6-plane frustum culling with spatial bucketing and zero-GC updates
import * as THREE from 'three';

export interface CullableEntry {
  id: string; object: THREE.Object3D;
  kind: 'building' | 'prop' | 'vegetation' | 'vehicle' | 'pedestrian' | 'structure';
  box: THREE.Box3; sphere: THREE.Sphere;
  isDynamic: boolean; alwaysVisible?: boolean; canOcclude?: boolean; occluderId?: string;
  inFrustum: boolean; occluded: boolean; occludedFrames: number;
}

const CELL_SIZE = 32;
const _frustum = new THREE.Frustum();
const _projScreen = new THREE.Matrix4();
const _camPos = new THREE.Vector3();
const _camQuat = new THREE.Quaternion();
const _lastPos = new THREE.Vector3(1e9, 1e9, 1e9);
const _lastQuat = new THREE.Quaternion(1e9, 0, 0, 0);

export class FrustumCullingManager {
  public readonly entries: CullableEntry[] = [];
  private readonly grid = new Map<number, CullableEntry[]>();
  private lastAspect = -1;
  private lastFar = -1;
  private forceDirty = true;

  public register(
    id: string, object: THREE.Object3D, kind: CullableEntry['kind'], box: THREE.Box3,
    options?: { isDynamic?: boolean; alwaysVisible?: boolean; occluderId?: string },
  ): CullableEntry {
    const padded = box.clone().expandByScalar(0.5);
    const sphere = new THREE.Sphere();
    padded.getBoundingSphere(sphere);
    const entry: CullableEntry = {
      id, object, kind, box: padded, sphere,
      isDynamic: options?.isDynamic ?? false, alwaysVisible: options?.alwaysVisible ?? false,
      occluderId: options?.occluderId, inFrustum: true, occluded: false, occludedFrames: 0,
    };
    this.entries.push(entry);
    this.insertIntoGrid(entry);
    this.forceDirty = true;
    return entry;
  }

  public registerObject(
    id: string,
    object: THREE.Object3D,
    kind: CullableEntry['kind'],
    options?: { isDynamic?: boolean; alwaysVisible?: boolean; occluderId?: string },
  ): CullableEntry {
    object.updateWorldMatrix(true, true);
    const box = new THREE.Box3().setFromObject(object);
    if (box.isEmpty()) box.setFromCenterAndSize(object.position, new THREE.Vector3(1, 1, 1));
    return this.register(id, object, kind, box, options);
  }

  public updateDynamicBounds(entry: CullableEntry): void {
    entry.object.updateWorldMatrix(true, true);
    entry.box.setFromObject(entry.object).expandByScalar(0.4);
    entry.box.getBoundingSphere(entry.sphere);
    this.forceDirty = true;
  }

  private cellKey(cx: number, cz: number): number {
    return ((cx + 512) << 11) ^ (cz + 512);
  }

  private insertIntoGrid(entry: CullableEntry): void {
    if (entry.isDynamic) return;
    const x0 = Math.floor(entry.box.min.x / CELL_SIZE);
    const x1 = Math.floor(entry.box.max.x / CELL_SIZE);
    const z0 = Math.floor(entry.box.min.z / CELL_SIZE);
    const z1 = Math.floor(entry.box.max.z / CELL_SIZE);
    for (let cx = x0; cx <= x1; cx++) {
      for (let cz = z0; cz <= z1; cz++) {
        const k = this.cellKey(cx, cz);
        let bucket = this.grid.get(k);
        if (!bucket) { bucket = []; this.grid.set(k, bucket); }
        bucket.push(entry);
      }
    }
  }

  /** Returns true if frustum visibility states were recomputed this frame. */
  public update(camera: THREE.PerspectiveCamera, activeBuildingId: string): { changed: boolean; culledCount: number } {
    _camPos.copy(camera.position);
    _camQuat.copy(camera.quaternion);
    const moved =
      this.forceDirty ||
      _camPos.distanceToSquared(_lastPos) > 0.0025 ||
      1 - Math.abs(_camQuat.dot(_lastQuat)) > 0.0001 ||
      camera.aspect !== this.lastAspect ||
      camera.far !== this.lastFar;

    if (!moved) {
      let culled = 0;
      for (let i = 0; i < this.entries.length; i++) if (!this.entries[i].inFrustum) culled++;
      return { changed: false, culledCount: culled };
    }

    this.forceDirty = false;
    _lastPos.copy(_camPos);
    _lastQuat.copy(_camQuat);
    this.lastAspect = camera.aspect;
    this.lastFar = camera.far;

    camera.updateMatrixWorld(false);
    _projScreen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    _frustum.setFromProjectionMatrix(_projScreen);

    let culledCount = 0;
    for (let i = 0; i < this.entries.length; i++) {
      const e = this.entries[i];
      if (e.isDynamic) {
        e.box.setFromObject(e.object).expandByScalar(0.4);
        e.box.getBoundingSphere(e.sphere);
      }
      if (e.alwaysVisible || (e.occluderId && e.occluderId === activeBuildingId)) {
        e.inFrustum = true;
        continue;
      }
      const inView = _frustum.intersectsSphere(e.sphere) && _frustum.intersectsBox(e.box);
      e.inFrustum = inView;
      if (!inView) culledCount++;
    }
    return { changed: true, culledCount };
  }

  public clear(): void {
    this.entries.length = 0;
    this.grid.clear();
    this.forceDirty = true;
    this.lastAspect = -1;
    this.lastFar = -1;
  }
}
