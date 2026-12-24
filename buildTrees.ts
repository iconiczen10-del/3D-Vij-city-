// buildTrees.ts — Instanced broadleaf and pine tree meshes registered with Render Engine v1.0
import * as THREE from 'three';
import type { InstancedRenderingManager, InstanceTransform } from './instancedRenderingManager';
import type { MaterialLib } from './materialLib';
import type { TreeData } from './types';

export function buildTrees(
  trees: TreeData[],
  mats: MaterialLib,
  target: THREE.Group,
  instancing?: InstancedRenderingManager,
): void {
  const broad = trees.filter((t) => t.species === 'broadleaf');
  const pines = trees.filter((t) => t.species === 'pine');

  const trunkMat = mats.solid('#5b4331', 0.92, 0.0);
  const leafMat = new THREE.MeshStandardMaterial({ roughness: 0.88, metalness: 0.0 });
  mats.materials.push(leafMat);

  const makeBatch = (
    id: string,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    items: InstanceTransform[],
    castShadow: boolean,
  ) => {
    if (items.length === 0) return;
    if (instancing) {
      instancing.createBatch(id, geo, mat, items, target, { castShadow, receiveShadow: false, ownsGeometry: true });
      return;
    }
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    const mesh = new THREE.InstancedMesh(geo, mat, items.length);
    mesh.castShadow = castShadow;
    let hasColor = false;
    items.forEach((it, i) => {
      dummy.position.set(it.x, it.y, it.z);
      dummy.rotation.set(0, it.ry ?? 0, 0);
      dummy.scale.set(it.sx ?? 1, it.sy ?? 1, it.sz ?? 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      if (it.color) {
        color.set(it.color).multiplyScalar(it.colorScale ?? 1);
        mesh.setColorAt(i, color);
        hasColor = true;
      }
    });
    mesh.computeBoundingSphere();
    if (hasColor && mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    target.add(mesh);
  };

  if (broad.length > 0) {
    const tGeo = new THREE.CylinderGeometry(0.22, 0.34, 3.0, 7);
    tGeo.translate(0, 1.5, 0);
    const cGeo = new THREE.IcosahedronGeometry(2.1, 1);
    cGeo.scale(1.0, 0.92, 1.0);
    cGeo.translate(0, 4.1, 0);
    const trunkItems = broad.map((t) => ({ x: t.x, y: 0, z: t.z, ry: t.rotY, sx: t.scale, sy: t.scale, sz: t.scale }));
    const crownItems = broad.map((t) => ({ x: t.x, y: 0, z: t.z, ry: t.rotY, sx: t.scale, sy: t.scale, sz: t.scale, color: t.tint }));
    makeBatch('trees_broad_trunks', tGeo, trunkMat, trunkItems, false);
    makeBatch('trees_broad_crowns', cGeo, leafMat, crownItems, true);
  }

  if (pines.length > 0) {
    const ptGeo = new THREE.CylinderGeometry(0.18, 0.28, 2.5, 6);
    ptGeo.translate(0, 1.25, 0);
    const pc1Geo = new THREE.ConeGeometry(1.9, 3.8, 7);
    pc1Geo.translate(0, 3.6, 0);
    const pc2Geo = new THREE.ConeGeometry(1.3, 3.2, 7);
    pc2Geo.translate(0, 5.5, 0);
    const trunkItems = pines.map((t) => ({ x: t.x, y: 0, z: t.z, ry: t.rotY, sx: t.scale, sy: t.scale, sz: t.scale }));
    const crownItems = pines.map((t) => ({ x: t.x, y: 0, z: t.z, ry: t.rotY, sx: t.scale, sy: t.scale, sz: t.scale, color: t.tint, colorScale: 0.86 }));
    makeBatch('trees_pine_trunks', ptGeo, trunkMat, trunkItems, false);
    makeBatch('trees_pine_low', pc1Geo, leafMat, crownItems, true);
    makeBatch('trees_pine_top', pc2Geo, leafMat, crownItems, false);
  }
}
