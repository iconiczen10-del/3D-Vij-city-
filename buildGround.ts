// buildGround.ts — Terrain skirt, merged roads, markings, crosswalks, sidewalks, square, pond, and walkways
import * as THREE from 'three';
import { buildMergedMesh, prepGeo } from './geoMerge';
import type { MaterialLib } from './materialLib';
import type { TownPlan } from './types';

export function buildGround(plan: TownPlan, mats: MaterialLib, parent: THREE.Object3D): THREE.Group {
  const group = new THREE.Group();
  const add = (m: THREE.Mesh | null, shadow = false) => {
    if (!m) return null;
    m.receiveShadow = true;
    m.castShadow = shadow && false;
    group.add(m);
    return m;
  };

  // Large meadow ground extending into horizon fog (covers expanded south precinct)
  const terrain = new THREE.Mesh(new THREE.PlaneGeometry(1100, 1100), mats.grass);
  terrain.rotation.x = -Math.PI / 2;
  terrain.position.set(35, 0, 75);
  add(terrain);

  // Surrounding horizon hills pushed well outside playable bounds (clear of Cricket Stadium at z=120..215)
  const hillBase = new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  const hillGeos: THREE.BufferGeometry[] = [];
  const hillSpots: Array<[number, number, number, number]> = [
    [-215, -165, 85, 16], [235, -170, 92, 18],
    [-235, 290, 82, 14], [255, 295, 88, 15],
    [20, -225, 115, 17], [10, 365, 120, 16],
    [-240, 60, 82, 13], [295, 50, 92, 15],
  ];
  for (const [hx, hz, hr, hh] of hillSpots) {
    hillGeos.push(prepGeo(hillBase, hx, -1.2, hz, 0, 0, 0, hr, hh, hr));
  }
  hillBase.dispose();
  const hillMat = mats.solid('#526f43', 0.96, 0);
  const hillsMesh = buildMergedMesh(hillGeos, hillMat, false, false);
  if (hillsMesh) { hillsMesh.userData.isSeasonalHill = true; group.add(hillsMesh); }
  group.userData.hillMat = hillMat;

  // Batched geometry buckets for sidewalks, asphalt, dashes, crosswalk stripes, and door walkways
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const unitPlane = new THREE.PlaneGeometry(1, 1);
  const swGeos: THREE.BufferGeometry[] = [];
  const rdGeos: THREE.BufferGeometry[] = [];
  const dashGeos: THREE.BufferGeometry[] = [];
  const stripeGeos: THREE.BufferGeometry[] = [];
  const pathGeos: THREE.BufferGeometry[] = [];

  for (const r of plan.roads) {
    const len = r.end - r.start;
    const totalW = r.width + r.sidewalk * 2;
    const center = (r.start + r.end) / 2;
    const isH = r.axis === 'h';
    swGeos.push(prepGeo(unitBox, isH ? center : r.coord, 0.02, isH ? r.coord : center, 0, 0, 0, isH ? len + 4 : totalW, 0.1, isH ? totalW : len + 4));
    rdGeos.push(prepGeo(unitPlane, isH ? center : r.coord, 0.082, isH ? r.coord : center, -Math.PI / 2, 0, 0, isH ? len : r.width, isH ? r.width : len, 1));

    for (let pos = r.start + 6; pos < r.end - 6; pos += 7.5) {
      const skip = isH
        ? plan.roads.some((o) => o.axis === 'v' && Math.abs(pos - o.coord) < o.width * 0.7)
        : plan.roads.some((o) => o.axis === 'h' && Math.abs(pos - o.coord) < o.width * 0.7);
      if (skip) continue;
      dashGeos.push(prepGeo(unitPlane, isH ? pos : r.coord, 0.092, isH ? r.coord : pos, -Math.PI / 2, 0, 0, isH ? 3.2 : 0.16, isH ? 0.16 : 3.2, 1));
    }
  }

  // Zebra crosswalks at the 4 central square intersections
  for (const hz of [-24, 24]) {
    for (const vx of [-24, 24]) {
      for (let i = -3; i <= 3; i++) {
        stripeGeos.push(
          prepGeo(unitPlane, vx + i * 0.95, 0.095, hz + 5.3, -Math.PI / 2, 0, 0, 0.45, 2.2, 1),
          prepGeo(unitPlane, vx + i * 0.95, 0.095, hz - 5.3, -Math.PI / 2, 0, 0, 0.45, 2.2, 1),
        );
      }
    }
  }

  // Paved walkways connecting every building door outward to its nearest sidewalk
  for (const b of plan.buildings) {
    const walkLen = 5.4;
    const walkW = b.category === 'home' ? 1.8 : 3.2;
    const wx = b.door.x + b.door.normalX * (walkLen / 2);
    const wz = b.door.z + b.door.normalZ * (walkLen / 2);
    const alongX = Math.abs(b.door.normalX) > 0.5;
    swGeos.push(prepGeo(unitBox, wx, 0.032, wz, 0, 0, 0, alongX ? walkLen : walkW, 0.08, alongX ? walkW : walkLen));
  }

  // Square decorative stone ring merged with sidewalk material
  const sqRingGeo = new THREE.RingGeometry(4.4, 7.6, 36);
  swGeos.push(prepGeo(sqRingGeo, 0, 0.098, 0, -Math.PI / 2, 0, 0));
  sqRingGeo.dispose();

  // Hospital ambulance arrival apron merged with asphalt
  rdGeos.push(prepGeo(unitPlane, 35.2, 0.06, 0, -Math.PI / 2, 0, 0, 11, 18, 1));

  // Town Park gravel paths merged into 1 draw call
  const pk = plan.park;
  pathGeos.push(
    prepGeo(unitPlane, (pk.minX + pk.maxX) / 2, 0.06, -46.5, -Math.PI / 2, 0, 0, pk.maxX - pk.minX - 2, 2.6, 1),
    prepGeo(unitPlane, 51.5, 0.06, (pk.minZ + pk.maxZ) / 2, -Math.PI / 2, 0, 0, 2.6, pk.maxZ - pk.minZ - 2, 1),
  );

  // Central Square cobblestone plaza
  const sq = plan.square;
  const plaza = new THREE.Mesh(new THREE.BoxGeometry(sq.maxX - sq.minX, 0.12, sq.maxZ - sq.minZ), mats.cobble);
  plaza.position.set((sq.minX + sq.maxX) / 2, 0.03, (sq.minZ + sq.maxZ) / 2);
  add(plaza);

  // Gas plant concrete yard pad & duck pond rim merged
  const yd = plan.yard;
  const concGeos: THREE.BufferGeometry[] = [
    prepGeo(unitBox, (yd.minX + yd.maxX) / 2, 0.025, (yd.minZ + yd.maxZ) / 2, 0, 0, 0, yd.maxX - yd.minX, 0.09, yd.maxZ - yd.minZ),
  ];
  const pondRimGeo = new THREE.CylinderGeometry(pk.pondR + 0.55, pk.pondR + 0.75, 0.34, 24);
  concGeos.push(prepGeo(pondRimGeo, pk.pondX, 0.08, pk.pondZ));
  pondRimGeo.dispose();

  unitBox.dispose();
  unitPlane.dispose();

  add(buildMergedMesh(swGeos, mats.sidewalk, false, true));
  add(buildMergedMesh(rdGeos, mats.asphalt, false, true));
  add(buildMergedMesh(concGeos, mats.concrete, false, true));
  const dashesMesh = buildMergedMesh(dashGeos, mats.solid('#d9ae3b', 0.78, 0), false, false);
  if (dashesMesh) group.add(dashesMesh);
  const stripesMesh = buildMergedMesh(stripeGeos, mats.solid('#e7e3d4', 0.78, 0), false, false);
  if (stripesMesh) group.add(stripesMesh);
  add(buildMergedMesh(pathGeos, mats.solid('#b9ac92', 0.93, 0), false, true));

  const pondWater = new THREE.Mesh(new THREE.CircleGeometry(pk.pondR + 0.05, 24), mats.solid('#3a6e7e', 0.12, 0.25));
  pondWater.rotation.x = -Math.PI / 2;
  pondWater.position.set(pk.pondX, 0.21, pk.pondZ);
  group.add(pondWater);

  parent.add(group);
  return group;
}
