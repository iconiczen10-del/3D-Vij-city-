// buildGround.ts — Terrain skirt, roads, lane markings, crosswalks, sidewalks, square, park pond, and door walkways
import * as THREE from 'three';
import type { MaterialLib } from './materialLib';
import type { TownPlan } from './types';

export function buildGround(plan: TownPlan, mats: MaterialLib, parent: THREE.Object3D): THREE.Group {
  const group = new THREE.Group();
  const add = (m: THREE.Mesh, shadow = false) => {
    m.receiveShadow = true;
    m.castShadow = shadow;
    group.add(m);
    return m;
  };

  // Large meadow ground extending into horizon fog
  const terrain = new THREE.Mesh(new THREE.PlaneGeometry(760, 760), mats.grass);
  terrain.rotation.x = -Math.PI / 2;
  add(terrain);

  // Subtle surrounding hills on the outer rim for natural outdoor horizon
  const hillMat = mats.solid('#526f43', 0.96, 0);
  const hillSpots: Array<[number, number, number, number]> = [
    [-195, -155, 85, 16], [195, -165, 92, 18], [-210, 145, 78, 14], [210, 155, 88, 15],
    [0, -210, 110, 17], [0, 215, 105, 14], [-225, 0, 82, 13], [225, -10, 90, 15],
  ];
  for (const [hx, hz, hr, hh] of hillSpots) {
    const hill = new THREE.Mesh(new THREE.SphereGeometry(hr, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), hillMat);
    hill.scale.set(1, hh / hr, 1);
    hill.position.set(hx, -1.2, hz);
    group.add(hill);
  }

  // Sidewalk slab layer (raised 0.08m above grass) & road asphalt layer (0.04m)
  const stripeMat = mats.solid('#e7e3d4', 0.78, 0);
  const yellowMat = mats.solid('#d9ae3b', 0.78, 0);

  for (const r of plan.roads) {
    const len = r.end - r.start;
    const totalW = r.width + r.sidewalk * 2;
    const center = (r.start + r.end) / 2;
    const swGeo = r.axis === 'h' ? new THREE.BoxGeometry(len + 4, 0.1, totalW) : new THREE.BoxGeometry(totalW, 0.1, len + 4);
    const sw = new THREE.Mesh(swGeo, mats.sidewalk);
    sw.position.set(r.axis === 'h' ? center : r.coord, 0.02, r.axis === 'h' ? r.coord : center);
    add(sw);

    const rdGeo = r.axis === 'h' ? new THREE.PlaneGeometry(len, r.width) : new THREE.PlaneGeometry(r.width, len);
    const rd = new THREE.Mesh(rdGeo, mats.asphalt);
    rd.rotation.x = -Math.PI / 2;
    rd.position.set(r.axis === 'h' ? center : r.coord, 0.082, r.axis === 'h' ? r.coord : center);
    add(rd);

    // Center dashed lane markings
    for (let pos = r.start + 6; pos < r.end - 6; pos += 7.5) {
      const skip = r.axis === 'h'
        ? plan.roads.some((o) => o.axis === 'v' && Math.abs(pos - o.coord) < o.width * 0.7)
        : plan.roads.some((o) => o.axis === 'h' && Math.abs(pos - o.coord) < o.width * 0.7);
      if (skip) continue;
      const dGeo = r.axis === 'h' ? new THREE.PlaneGeometry(3.2, 0.16) : new THREE.PlaneGeometry(0.16, 3.2);
      const dash = new THREE.Mesh(dGeo, yellowMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(r.axis === 'h' ? pos : r.coord, 0.092, r.axis === 'h' ? r.coord : pos);
      group.add(dash);
    }
  }

  // Zebra crosswalks at the 4 central square intersections
  const hCoords = [-24, 24];
  const vCoords = [-24, 24];
  for (const hz of hCoords) {
    for (const vx of vCoords) {
      for (let i = -3; i <= 3; i++) {
        const s1 = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 2.2), stripeMat);
        s1.rotation.x = -Math.PI / 2;
        s1.position.set(vx + i * 0.95, 0.095, hz + 5.3);
        group.add(s1);
        const s2 = s1.clone();
        s2.position.set(vx + i * 0.95, 0.095, hz - 5.3);
        group.add(s2);
      }
    }
  }

  // Central Square cobblestone plaza
  const sq = plan.square;
  const plaza = new THREE.Mesh(new THREE.BoxGeometry(sq.maxX - sq.minX, 0.12, sq.maxZ - sq.minZ), mats.cobble);
  plaza.position.set((sq.minX + sq.maxX) / 2, 0.03, (sq.minZ + sq.maxZ) / 2);
  add(plaza);

  // Decorative stone ring around the fountain
  const sqRing = new THREE.Mesh(new THREE.RingGeometry(4.4, 7.6, 36), mats.sidewalk);
  sqRing.rotation.x = -Math.PI / 2;
  sqRing.position.set(0, 0.098, 0);
  add(sqRing);

  // Town Park gravel paths & duck pond
  const pk = plan.park;
  const pathMat = mats.solid('#b9ac92', 0.93, 0);
  const pCross1 = new THREE.Mesh(new THREE.PlaneGeometry(pk.maxX - pk.minX - 2, 2.6), pathMat);
  pCross1.rotation.x = -Math.PI / 2;
  pCross1.position.set((pk.minX + pk.maxX) / 2, 0.06, -46.5);
  add(pCross1);
  const pCross2 = new THREE.Mesh(new THREE.PlaneGeometry(2.6, pk.maxZ - pk.minZ - 2), pathMat);
  pCross2.rotation.x = -Math.PI / 2;
  pCross2.position.set(51.5, 0.06, (pk.minZ + pk.maxZ) / 2);
  add(pCross2);

  const pondRim = new THREE.Mesh(new THREE.CylinderGeometry(pk.pondR + 0.55, pk.pondR + 0.75, 0.34, 28), mats.concrete);
  pondRim.position.set(pk.pondX, 0.08, pk.pondZ);
  add(pondRim);
  const waterMat = mats.solid('#3a6e7e', 0.12, 0.25);
  const pondWater = new THREE.Mesh(new THREE.CircleGeometry(pk.pondR + 0.05, 28), waterMat);
  pondWater.rotation.x = -Math.PI / 2;
  pondWater.position.set(pk.pondX, 0.21, pk.pondZ);
  group.add(pondWater);

  // Gas plant concrete yard pad
  const yd = plan.yard;
  const ydPad = new THREE.Mesh(new THREE.BoxGeometry(yd.maxX - yd.minX, 0.09, yd.maxZ - yd.minZ), mats.concrete);
  ydPad.position.set((yd.minX + yd.maxX) / 2, 0.025, (yd.minZ + yd.maxZ) / 2);
  add(ydPad);

  // Hospital ambulance arrival apron
  const hospPad = new THREE.Mesh(new THREE.PlaneGeometry(11, 18), mats.asphalt);
  hospPad.rotation.x = -Math.PI / 2;
  hospPad.position.set(35.2, 0.06, 0);
  add(hospPad);

  // Paved walkways connecting every building door outward to its nearest sidewalk
  for (const b of plan.buildings) {
    const walkLen = 5.4;
    const walkW = b.category === 'home' ? 1.8 : 3.2;
    const wx = b.door.x + b.door.normalX * (walkLen / 2);
    const wz = b.door.z + b.door.normalZ * (walkLen / 2);
    const wGeo = Math.abs(b.door.normalX) > 0.5
      ? new THREE.BoxGeometry(walkLen, 0.08, walkW)
      : new THREE.BoxGeometry(walkW, 0.08, walkLen);
    const walk = new THREE.Mesh(wGeo, mats.sidewalk);
    walk.position.set(wx, 0.032, wz);
    add(walk);
  }

  parent.add(group);
  return group;
}
