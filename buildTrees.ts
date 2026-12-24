// buildTrees.ts — Instanced broadleaf and pine tree meshes with tint and scale variation
import * as THREE from 'three';
import type { MaterialLib } from './materialLib';
import type { TreeData } from './types';

export function buildTrees(trees: TreeData[], mats: MaterialLib, target: THREE.Group): void {
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const broad = trees.filter((t) => t.species === 'broadleaf');
  const pines = trees.filter((t) => t.species === 'pine');

  const trunkMat = mats.solid('#5b4331', 0.92, 0.0);
  const leafMat = new THREE.MeshStandardMaterial({ roughness: 0.88, metalness: 0.0 });
  mats.materials.push(leafMat);

  if (broad.length > 0) {
    const tGeo = new THREE.CylinderGeometry(0.22, 0.34, 3.0, 7);
    tGeo.translate(0, 1.5, 0);
    const cGeo = new THREE.IcosahedronGeometry(2.1, 1);
    cGeo.scale(1.0, 0.92, 1.0);
    cGeo.translate(0, 4.1, 0);
    const trunks = new THREE.InstancedMesh(tGeo, trunkMat, broad.length);
    const crowns = new THREE.InstancedMesh(cGeo, leafMat, broad.length);
    crowns.castShadow = true;
    broad.forEach((t, i) => {
      dummy.position.set(t.x, 0, t.z);
      dummy.rotation.set(0, t.rotY, 0);
      dummy.scale.setScalar(t.scale);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);
      crowns.setMatrixAt(i, dummy.matrix);
      color.set(t.tint);
      crowns.setColorAt(i, color);
    });
    trunks.computeBoundingSphere();
    crowns.computeBoundingSphere();
    if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
    target.add(trunks, crowns);
  }

  if (pines.length > 0) {
    const ptGeo = new THREE.CylinderGeometry(0.18, 0.28, 2.5, 6);
    ptGeo.translate(0, 1.25, 0);
    const pc1Geo = new THREE.ConeGeometry(1.9, 3.8, 7);
    pc1Geo.translate(0, 3.6, 0);
    const pc2Geo = new THREE.ConeGeometry(1.3, 3.2, 7);
    pc2Geo.translate(0, 5.5, 0);
    const trunks = new THREE.InstancedMesh(ptGeo, trunkMat, pines.length);
    const low = new THREE.InstancedMesh(pc1Geo, leafMat, pines.length);
    const top = new THREE.InstancedMesh(pc2Geo, leafMat, pines.length);
    low.castShadow = true;
    pines.forEach((t, i) => {
      dummy.position.set(t.x, 0, t.z);
      dummy.rotation.set(0, t.rotY, 0);
      dummy.scale.setScalar(t.scale);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);
      low.setMatrixAt(i, dummy.matrix);
      top.setMatrixAt(i, dummy.matrix);
      color.set(t.tint).multiplyScalar(0.86);
      low.setColorAt(i, color);
      top.setColorAt(i, color);
    });
    trunks.computeBoundingSphere();
    low.computeBoundingSphere();
    top.computeBoundingSphere();
    if (low.instanceColor) low.instanceColor.needsUpdate = true;
    if (top.instanceColor) top.instanceColor.needsUpdate = true;
    target.add(trunks, low, top);
  }
}
