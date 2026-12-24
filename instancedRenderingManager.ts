// instancedRenderingManager.ts — Shared-geometry THREE.InstancedMesh creation, updates, and visibility control
import * as THREE from 'three';

export interface InstanceTransform {
  x: number;
  y: number;
  z: number;
  rx?: number;
  ry?: number;
  rz?: number;
  sx?: number;
  sy?: number;
  sz?: number;
  color?: string;
  colorScale?: number;
}

export interface ManagedInstancedBatch {
  id: string;
  mesh: THREE.InstancedMesh;
  count: number;
  baseMatrices: Float32Array;
  visible: Uint8Array;
  ownsGeometry: boolean;
}

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();
const _zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);
const _tempMat = new THREE.Matrix4();

export class InstancedRenderingManager {
  private readonly batches = new Map<string, ManagedInstancedBatch>();
  public totalInstances = 0;

  public get meshCount(): number {
    return this.batches.size;
  }

  public getAllBatches(): IterableIterator<ManagedInstancedBatch> {
    return this.batches.values();
  }

  public createBatch(
    id: string,
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    items: InstanceTransform[],
    parent: THREE.Object3D,
    options?: { castShadow?: boolean; receiveShadow?: boolean; ownsGeometry?: boolean },
  ): THREE.InstancedMesh | null {
    if (items.length === 0) return null;
    const mesh = new THREE.InstancedMesh(geometry, material, items.length);
    mesh.castShadow = options?.castShadow ?? false;
    mesh.receiveShadow = options?.receiveShadow ?? false;
    const baseMatrices = new Float32Array(items.length * 16);
    const visible = new Uint8Array(items.length);
    let hasColor = false;

    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      _dummy.position.set(it.x, it.y, it.z);
      _dummy.rotation.set(it.rx ?? 0, it.ry ?? 0, it.rz ?? 0);
      _dummy.scale.set(it.sx ?? 1, it.sy ?? 1, it.sz ?? 1);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
      baseMatrices.set(_dummy.matrix.elements, i * 16);
      visible[i] = 1;
      if (it.color) {
        _color.set(it.color);
        if (it.colorScale !== undefined) _color.multiplyScalar(it.colorScale);
        mesh.setColorAt(i, _color);
        hasColor = true;
      }
    }

    mesh.instanceMatrix.needsUpdate = true;
    if (hasColor && mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
    parent.add(mesh);

    this.batches.set(id, {
      id,
      mesh,
      count: items.length,
      baseMatrices,
      visible,
      ownsGeometry: options?.ownsGeometry ?? true,
    });
    this.totalInstances += items.length;
    return mesh;
  }

  public registerExisting(id: string, mesh: THREE.InstancedMesh, ownsGeometry = true): void {
    const baseMatrices = new Float32Array(mesh.count * 16);
    const visible = new Uint8Array(mesh.count);
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, _tempMat);
      baseMatrices.set(_tempMat.elements, i * 16);
      visible[i] = 1;
    }
    mesh.computeBoundingSphere();
    this.batches.set(id, { id, mesh, count: mesh.count, baseMatrices, visible, ownsGeometry });
    this.totalInstances += mesh.count;
  }

  public updateInstanceTransform(id: string, index: number, t: InstanceTransform): boolean {
    const b = this.batches.get(id);
    if (!b || index < 0 || index >= b.count) return false;
    _dummy.position.set(t.x, t.y, t.z);
    _dummy.rotation.set(t.rx ?? 0, t.ry ?? 0, t.rz ?? 0);
    _dummy.scale.set(t.sx ?? 1, t.sy ?? 1, t.sz ?? 1);
    _dummy.updateMatrix();
    b.baseMatrices.set(_dummy.matrix.elements, index * 16);
    if (b.visible[index]) {
      b.mesh.setMatrixAt(index, _dummy.matrix);
      b.mesh.instanceMatrix.needsUpdate = true;
    }
    return true;
  }

  public setInstanceVisible(id: string, index: number, isVisible: boolean): boolean {
    const b = this.batches.get(id);
    if (!b || index < 0 || index >= b.count) return false;
    const flag = isVisible ? 1 : 0;
    if (b.visible[index] === flag) return false;
    b.visible[index] = flag;
    if (isVisible) {
      _tempMat.fromArray(b.baseMatrices, index * 16);
      b.mesh.setMatrixAt(index, _tempMat);
    } else {
      b.mesh.setMatrixAt(index, _zeroMat);
    }
    b.mesh.instanceMatrix.needsUpdate = true;
    return true;
  }

  public clear(): void {
    for (const b of this.batches.values()) {
      if (b.ownsGeometry) b.mesh.geometry.dispose();
    }
    this.batches.clear();
    this.totalInstances = 0;
  }
}
