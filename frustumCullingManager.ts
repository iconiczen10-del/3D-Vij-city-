// frustumCullingManager.ts — Custom 6-plane frustum culling using SpatialGrid2D and zero-GC updates
import * as THREE from 'three';
import { SpatialGrid2D } from './spatialGrid';

export interface CullableEntry {
  id: string; object: THREE.Object3D;
  kind: 'building' | 'prop' | 'vegetation' | 'vehicle' | 'pedestrian' | 'structure';
  box: THREE.Box3; sphere: THREE.Sphere;
  isDynamic: boolean; alwaysVisible?: boolean; canOcclude?: boolean; occluderId?: string;
  inFrustum: boolean; occluded: boolean; occludedFrames: number; lastVisitedFrame: number;
}

const _frustum = new THREE.Frustum();
const _projScreen = new THREE.Matrix4();
const _invProjScreen = new THREE.Matrix4();
const _camPos = new THREE.Vector3();
const _camQuat = new THREE.Quaternion();
const _lastPos = new THREE.Vector3(1e9, 1e9, 1e9);
const _lastQuat = new THREE.Quaternion(1e9, 0, 0, 0);

export class FrustumCullingManager {
  public readonly entries: CullableEntry[] = [];
  private readonly dynamicEntries: CullableEntry[] = [];
  private readonly alwaysEntries: CullableEntry[] = [];
  private readonly grid = new SpatialGrid2D<CullableEntry>();
  private queryFrame = 1;
  private lastAspect = -1;
  private lastFar = -1;
  private forceDirty = true;
  public gridCellsQueried = 0;

  public get gridCellsTotal(): number {
    return this.grid.cellCount;
  }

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
      occluderId: options?.occluderId, inFrustum: true, occluded: false, occludedFrames: 0, lastVisitedFrame: 0,
    };
    this.entries.push(entry);
    if (entry.alwaysVisible) this.alwaysEntries.push(entry);
    else if (entry.isDynamic) this.dynamicEntries.push(entry);
    else this.grid.insert(entry);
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

  public markDirty(): void {
    this.forceDirty = true;
  }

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
    _invProjScreen.copy(_projScreen).invert();

    for (let i = 0; i < this.entries.length; i++) this.entries[i].inFrustum = false;
    const frameId = ++this.queryFrame;
    this.gridCellsQueried = this.grid.queryFrustum(_camPos, _invProjScreen, frameId, (e) => {
      if (e.occluderId && e.occluderId === activeBuildingId) e.inFrustum = true;
      else e.inFrustum = _frustum.intersectsSphere(e.sphere) && _frustum.intersectsBox(e.box);
    });

    for (let i = 0; i < this.alwaysEntries.length; i++) this.alwaysEntries[i].inFrustum = true;
    for (let i = 0; i < this.dynamicEntries.length; i++) {
      const e = this.dynamicEntries[i];
      e.box.setFromObject(e.object).expandByScalar(0.4);
      e.box.getBoundingSphere(e.sphere);
      e.inFrustum = (e.occluderId && e.occluderId === activeBuildingId)
        ? true
        : _frustum.intersectsSphere(e.sphere) && _frustum.intersectsBox(e.box);
    }

    let culledCount = 0;
    for (let i = 0; i < this.entries.length; i++) if (!this.entries[i].inFrustum) culledCount++;
    return { changed: true, culledCount };
  }

  public clear(): void {
    this.entries.length = 0;
    this.dynamicEntries.length = 0;
    this.alwaysEntries.length = 0;
    this.grid.clear();
    this.gridCellsQueried = 0;
    this.forceDirty = true;
    this.lastAspect = -1;
    this.lastFar = -1;
  }
}
