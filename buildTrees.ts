// buildTrees.ts — Wind-swaying instanced broadleaf/pine trees with Winter bare branches and seasonal foliage handles
import * as THREE from 'three';
import { buildMergedMesh, prepGeo } from './geoMerge';
import type { InstancedRenderingManager, InstanceTransform } from './instancedRenderingManager';
import type { MaterialLib } from './materialLib';
import type { SeasonName } from './calendarSystem';
import type { TreeData } from './types';

export interface TreeSeasonHandles {
  broadCrowns: THREE.InstancedMesh | null;
  broadBranches: THREE.InstancedMesh | null;
  leafMat: THREE.MeshStandardMaterial;
  pineLeafMat: THREE.MeshStandardMaterial;
  setSeason(season: SeasonName): void;
}

export function buildTrees(
  trees: TreeData[],
  mats: MaterialLib,
  target: THREE.Group,
  instancing?: InstancedRenderingManager,
): TreeSeasonHandles {
  const broad = trees.filter((t) => t.species === 'broadleaf');
  const pines = trees.filter((t) => t.species === 'pine');

  const trunkMat = mats.solid('#5b4331', 0.92, 0.0);
  const leafMat = new THREE.MeshStandardMaterial({ roughness: 0.88, metalness: 0.0 });
  const pineLeafMat = new THREE.MeshStandardMaterial({ roughness: 0.88, metalness: 0.0 });
  mats.attachWindSway(leafMat, 0.22);
  mats.attachWindSway(pineLeafMat, 0.18);
  mats.materials.push(leafMat, pineLeafMat);

  const makeBatch = (
    id: string,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    items: InstanceTransform[],
  ): THREE.InstancedMesh | null => {
    if (items.length === 0) return null;
    if (instancing) {
      return instancing.createBatch(id, geo, mat, items, target, { castShadow: false, receiveShadow: false, ownsGeometry: true });
    }
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    const mesh = new THREE.InstancedMesh(geo, mat, items.length);
    mesh.castShadow = false;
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
    return mesh;
  };

  let broadCrowns: THREE.InstancedMesh | null = null;
  let broadBranches: THREE.InstancedMesh | null = null;

  if (broad.length > 0) {
    const tGeo = new THREE.CylinderGeometry(0.22, 0.34, 3.0, 7);
    tGeo.translate(0, 1.5, 0);
    const cGeo = new THREE.IcosahedronGeometry(2.1, 1);
    cGeo.scale(1.0, 0.92, 1.0);
    cGeo.translate(0, 4.1, 0);

    // Merged bare winter branches shown when broadleaf trees drop their leaves
    const twig = new THREE.CylinderGeometry(0.05, 0.13, 2.2, 5);
    const branchGeos = [
      prepGeo(twig, -0.55, 3.55, 0.1, 0.25, 0, 0.65, 1, 1.0, 1),
      prepGeo(twig, 0.58, 3.65, -0.15, -0.22, 0, -0.68, 1, 0.95, 1),
      prepGeo(twig, 0.08, 3.7, 0.55, 0.62, 0.2, -0.12, 1, 0.9, 1),
      prepGeo(twig, -0.12, 3.85, -0.48, -0.58, -0.1, 0.18, 0.85, 0.85, 0.85),
    ];
    twig.dispose();
    const mergedBranch = buildMergedMesh(branchGeos, trunkMat, false, false);
    const bGeo = mergedBranch?.geometry ?? new THREE.BoxGeometry(0.1, 0.1, 0.1);

    const trunkItems = broad.map((t) => ({ x: t.x, y: 0, z: t.z, ry: t.rotY, sx: t.scale, sy: t.scale, sz: t.scale }));
    const crownItems = broad.map((t) => ({ x: t.x, y: 0, z: t.z, ry: t.rotY, sx: t.scale, sy: t.scale, sz: t.scale, color: t.tint }));
    makeBatch('trees_broad_trunks', tGeo, trunkMat, trunkItems);
    broadCrowns = makeBatch('trees_broad_crowns', cGeo, leafMat, crownItems);
    broadBranches = makeBatch('trees_broad_branches', bGeo, trunkMat, trunkItems);
    if (broadBranches) broadBranches.visible = false;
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
    makeBatch('trees_pine_trunks', ptGeo, trunkMat, trunkItems);
    makeBatch('trees_pine_low', pc1Geo, pineLeafMat, crownItems);
    makeBatch('trees_pine_top', pc2Geo, pineLeafMat, crownItems);
  }

  let currentSeason = '';
  const setSeason = (season: SeasonName) => {
    if (season === currentSeason) return;
    currentSeason = season;
    if (season === 'Spring') {
      leafMat.color.set('#b7d996');
      pineLeafMat.color.set('#9ec294');
      if (broadCrowns) broadCrowns.visible = true;
      if (broadBranches) broadBranches.visible = false;
    } else if (season === 'Summer') {
      leafMat.color.set('#c4be82');
      pineLeafMat.color.set('#8fa678');
      if (broadCrowns) broadCrowns.visible = true;
      if (broadBranches) broadBranches.visible = false;
    } else if (season === 'Rainy') {
      leafMat.color.set('#6da360');
      pineLeafMat.color.set('#5c8a56');
      if (broadCrowns) broadCrowns.visible = true;
      if (broadBranches) broadBranches.visible = false;
    } else {
      // Winter: bare branches on broadleaf trees, muted evergreens on pines
      leafMat.color.set('#9c8767');
      pineLeafMat.color.set('#6e826e');
      if (broadCrowns) broadCrowns.visible = false;
      if (broadBranches) broadBranches.visible = true;
    }
  };
  setSeason('Spring');

  return { broadCrowns, broadBranches, leafMat, pineLeafMat, setSeason };
}
