// blockMergePrep.ts — Static exterior mesh extraction helper for break-safe street-block merging
import * as THREE from 'three';

function isInsideSubtree(obj: THREE.Object3D, stop: THREE.Object3D, blockedRoots: Set<THREE.Object3D>): boolean {
  let cur: THREE.Object3D | null = obj;
  while (cur && cur !== stop) {
    if (blockedRoots.has(cur)) return true;
    cur = cur.parent;
  }
  return false;
}

export function collectStaticExteriorGeos(
  rootGroup: THREE.Group,
  blockedRoots: Set<THREE.Object3D>,
  byMat: Map<string, { mat: THREE.Material; geos: THREE.BufferGeometry[] }>,
  suppressedMap: Map<THREE.Mesh, boolean>,
): void {
  rootGroup.updateMatrixWorld(true);
  const mat4 = new THREE.Matrix4();
  rootGroup.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh) || obj instanceof THREE.InstancedMesh) return;
    if (!obj.visible || Array.isArray(obj.material)) return;
    if (isInsideSubtree(obj, rootGroup, blockedRoots)) return;
    const mat = obj.material as THREE.MeshStandardMaterial;
    if (mat.transparent || obj.userData.dynamic || obj.userData.isDoor) return;

    const src = obj.geometry;
    if (!src.getAttribute('position')) return;
    const g = src.index ? src.toNonIndexed() : src.clone();
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    if (!g.getAttribute('uv')) {
      const n = g.getAttribute('position').count;
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    }
    for (const k of Object.keys(g.attributes)) {
      if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k);
    }
    mat4.copy(obj.matrixWorld);
    g.applyMatrix4(mat4);

    const rec = byMat.get(mat.uuid) ?? { mat, geos: [] };
    rec.geos.push(g);
    byMat.set(mat.uuid, rec);
    suppressedMap.set(obj, obj.visible);
    obj.visible = false;
  });
}
