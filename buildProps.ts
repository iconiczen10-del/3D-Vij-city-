// buildProps.ts — Instanced lamps, glow pools, benches, flowers, plus cullable fountain and gazebo
import * as THREE from 'three';
import { buildTrees } from './buildTrees';
import { buildMergedMesh, prepGeo } from './geoMerge';
import type { InstanceTransform } from './instancedRenderingManager';
import type { MaterialLib } from './materialLib';
import type { RenderEngine } from './renderEngine';
import type { TownPlan } from './types';

export interface BuiltProps {
  group: THREE.Group;
  fountainGroup: THREE.Group;
  gazeboGroup: THREE.Group;
  treeHandles: import('./buildTrees').TreeSeasonHandles;
  bloomMesh: THREE.InstancedMesh | null;
  flowerMeshes: THREE.InstancedMesh[];
  lampMeshes: THREE.InstancedMesh[];
}

export function buildProps(
  plan: TownPlan,
  mats: MaterialLib,
  parent: THREE.Object3D,
  renderEngine?: RenderEngine,
): BuiltProps {
  const group = new THREE.Group();
  const inst = renderEngine?.instancing;
  const treeHandles = buildTrees(plan.trees, mats, group, inst);
  const flowerMeshes: THREE.InstancedMesh[] = [];
  const lampMeshes: THREE.InstancedMesh[] = [];

  const addBatch = (id: string, geo: THREE.BufferGeometry, mat: THREE.Material, items: InstanceTransform[], _castShadow = false): THREE.InstancedMesh | null => {
    if (items.length === 0) return null;
    if (inst) { return inst.createBatch(id, geo, mat, items, group, { castShadow: false, ownsGeometry: true }); }
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    const mesh = new THREE.InstancedMesh(geo, mat, items.length);
    mesh.castShadow = false;
    let hasColor = false;
    items.forEach((it, i) => {
      dummy.position.set(it.x, it.y, it.z);
      dummy.rotation.set(it.rx ?? 0, it.ry ?? 0, it.rz ?? 0);
      dummy.scale.set(it.sx ?? 1, it.sy ?? 1, it.sz ?? 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      if (it.color) { color.set(it.color); mesh.setColorAt(i, color); hasColor = true; }
    });
    mesh.computeBoundingSphere();
    if (hasColor && mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    group.add(mesh);
    return mesh;
  };

  // True instanced street & park lamps (shared geometries & materials)
  const street = plan.lamps.filter((l) => l.style === 'street');
  const parkL = plan.lamps.filter((l) => l.style === 'park');
  const poleItems: InstanceTransform[] = plan.lamps.map((l) => ({ x: l.x, y: l.height / 2, z: l.z, ry: l.rotY, sy: l.height }));
  const sArmItems: InstanceTransform[] = []; const sHoodItems: InstanceTransform[] = [];
  const sBulbItems: InstanceTransform[] = []; const poolItems: InstanceTransform[] = [];
  for (const l of street) {
    const s = Math.sin(l.rotY); const c = Math.cos(l.rotY);
    sArmItems.push({ x: l.x + s * 0.6, y: l.height - 0.1, z: l.z + c * 0.6, ry: l.rotY });
    sHoodItems.push({ x: l.x + s * 1.15, y: l.height - 0.16, z: l.z + c * 1.15, ry: l.rotY });
    sBulbItems.push({ x: l.x + s * 1.15, y: l.height - 0.24, z: l.z + c * 1.15, ry: l.rotY });
    poolItems.push({ x: l.x + s * 1.1, y: 0.115, z: l.z + c * 1.1, rx: -Math.PI / 2 });
  }
  const pGlobeItems: InstanceTransform[] = parkL.map((l) => ({ x: l.x, y: l.height + 0.15, z: l.z }));
  const pCapItems: InstanceTransform[] = parkL.map((l) => ({ x: l.x, y: l.height + 0.42, z: l.z }));
  for (const l of parkL) poolItems.push({ x: l.x, y: 0.115, z: l.z, rx: -Math.PI / 2 });
  const pushLamp = (m: THREE.InstancedMesh | null) => { if (m) lampMeshes.push(m); };
  pushLamp(addBatch('lamps_poles', new THREE.CylinderGeometry(0.06, 0.1, 1, 7), mats.lampPole, poleItems));
  pushLamp(addBatch('lamps_street_arms', new THREE.BoxGeometry(0.1, 0.1, 1.35), mats.lampPole, sArmItems));
  pushLamp(addBatch('lamps_street_hoods', new THREE.BoxGeometry(0.36, 0.14, 0.64), mats.lampPole, sHoodItems));
  pushLamp(addBatch('lamps_street_bulbs', new THREE.BoxGeometry(0.28, 0.08, 0.5), mats.lampBulb, sBulbItems));
  pushLamp(addBatch('lamps_park_globes', new THREE.SphereGeometry(0.26, 9, 7), mats.lampBulb, pGlobeItems));
  pushLamp(addBatch('lamps_park_caps', new THREE.ConeGeometry(0.32, 0.2, 8), mats.lampPole, pCapItems));
  pushLamp(addBatch('lamps_glow_pools', new THREE.PlaneGeometry(8.5, 8.5), mats.glowPool, poolItems));

  // True instanced wooden benches (seat, backrest, metal legs)
  const bSeatItems: InstanceTransform[] = []; const bBackItems: InstanceTransform[] = []; const bLegItems: InstanceTransform[] = [];
  for (const bn of plan.benches) {
    const s = Math.sin(bn.rotY); const c = Math.cos(bn.rotY);
    bSeatItems.push({ x: bn.x, y: 0.46, z: bn.z, ry: bn.rotY });
    bBackItems.push({ x: bn.x - s * 0.22, y: 0.78, z: bn.z - c * 0.22, rx: -0.15, ry: bn.rotY });
    bLegItems.push({ x: bn.x + c * -0.75, y: 0.23, z: bn.z - s * -0.75, ry: bn.rotY });
    bLegItems.push({ x: bn.x + c * 0.75, y: 0.23, z: bn.z - s * 0.75, ry: bn.rotY });
  }
  addBatch('benches_seats', new THREE.BoxGeometry(1.85, 0.09, 0.52), mats.wood, bSeatItems);
  addBatch('benches_backs', new THREE.BoxGeometry(1.85, 0.46, 0.08), mats.wood, bBackItems);
  addBatch('benches_legs', new THREE.BoxGeometry(0.1, 0.46, 0.48), mats.darkMetal, bLegItems);

  // Instanced flower beds and blooms
  let bloomMesh: THREE.InstancedMesh | null = null;
  if (plan.flowers.length > 0) {
    const bloomMat = new THREE.MeshStandardMaterial({ roughness: 0.78, metalness: 0.0 });
    mats.materials.push(bloomMat);
    const bed = addBatch('flower_beds', new THREE.CylinderGeometry(1, 1.08, 0.18, 9), mats.solid('#486336', 0.94, 0),
      plan.flowers.map((fl) => ({ x: fl.x, y: 0.09, z: fl.z, sx: fl.r, sz: fl.r })));
    if (bed) flowerMeshes.push(bed);
    bloomMesh = addBatch('flower_blooms', new THREE.DodecahedronGeometry(0.52, 0), bloomMat,
      plan.flowers.map((fl) => ({ x: fl.x, y: 0.26, z: fl.z, sx: fl.r * 1.2, sy: fl.r * 0.55, sz: fl.r * 1.2, color: fl.color })));
    if (bloomMesh) flowerMeshes.push(bloomMesh);
  }

  // Central Square tiered stone fountain (registered for custom frustum & occlusion culling)
  const fountain = new THREE.Group();
  const fConc = buildMergedMesh([
    prepGeo(new THREE.CylinderGeometry(plan.square.fountainR, plan.square.fountainR + 0.25, 0.65, 20), 0, 0.32, 0),
    prepGeo(new THREE.CylinderGeometry(0.45, 0.65, 2.3, 12), 0, 1.25, 0),
    prepGeo(new THREE.CylinderGeometry(1.45, 0.65, 0.55, 16), 0, 2.05, 0),
  ], mats.concrete);
  if (fConc) fountain.add(fConc);
  const fWater = new THREE.Mesh(new THREE.CircleGeometry(plan.square.fountainR - 0.28, 20), mats.solid('#3f8ea3', 0.1, 0.3));
  fWater.rotation.x = -Math.PI / 2; fWater.position.y = 0.58;
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), mats.solid('#c8b896', 0.45, 0.3));
  finial.position.y = 2.65;
  fountain.add(fWater, finial);
  group.add(fountain);
  renderEngine?.frustum.registerObject('square_fountain', fountain, 'structure');

  // Town Park octagonal gazebo pavilion (registered for custom frustum & occlusion culling)
  const gz = new THREE.Group();
  gz.position.set(plan.park.gazeboX, 0, plan.park.gazeboZ);
  const gDeck = new THREE.Mesh(new THREE.CylinderGeometry(3.3, 3.5, 0.45, 8), mats.wood);
  gDeck.position.y = 0.22;
  const gRoof = new THREE.Mesh(new THREE.ConeGeometry(3.9, 2.1, 8), mats.roof('#4f575f'));
  gRoof.position.y = 4.1; gRoof.castShadow = false;
  const postBase = new THREE.CylinderGeometry(0.1, 0.1, 3.0, 6);
  const postGeos = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2;
    return prepGeo(postBase, Math.cos(a) * 2.85, 1.9, Math.sin(a) * 2.85);
  });
  postBase.dispose();
  const postsM = buildMergedMesh(postGeos, mats.solid('#ece6da', 0.7, 0.05));
  gz.add(gDeck, gRoof);
  if (postsM) gz.add(postsM);
  group.add(gz);
  renderEngine?.frustum.registerObject('park_gazebo', gz, 'structure');

  parent.add(group);
  return { group, fountainGroup: fountain, gazeboGroup: gz, treeHandles, bloomMesh, flowerMeshes, lampMeshes };
}
