// buildExpansionWorld.ts — Builds Market Plaza, East Community Park details, PWD maintenance yard, parking, signs, waste bins & work cones
import * as THREE from 'three';
import {
  EAST_PARK_BOUNDS, EXPANSION_SIGNS, MARKET_BOUNDS, PWD_YARD_BOUNDS,
  ROAD_MAINTENANCE_SITES, VMC_PARKING_BOUNDS, WASTE_BIN_SITES,
} from './townExpansionConfig';
import { createAwningTex } from './texDetails';
import type { MaterialLib } from './materialLib';
import type { TownPlan } from './types';

function flatPad(
  g: THREE.Group, bounds: { minX: number; maxX: number; minZ: number; maxZ: number },
  y: number, mat: THREE.Material,
): void {
  const w = bounds.maxX - bounds.minX;
  const d = bounds.maxZ - bounds.minZ;
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, d), mat);
  m.position.set((bounds.minX + bounds.maxX) * 0.5, y, (bounds.minZ + bounds.maxZ) * 0.5);
  m.receiveShadow = true;
  g.add(m);
}

export function buildExpansionWorld(plan: TownPlan, mats: MaterialLib, parent: THREE.Group): THREE.Group {
  const g = new THREE.Group();
  g.name = 'expansion_world';

  // 1) Neighbourhood Market Plaza — cobblestone deck + 4 striped canopy stalls + crates
  flatPad(g, MARKET_BOUNDS, 0.02, mats.solid('#8e8577', 0.92, 0.02));
  const stallColors = ['#b85c38', '#2e6f68', '#9c6e2c', '#3c5a8a'];
  const stallXs = [123.5, 130.0, 136.5, 143.0];
  const poleGeo = new THREE.CylinderGeometry(0.055, 0.055, 2.35, 6);
  const crateGeo = new THREE.BoxGeometry(0.65, 0.45, 0.55);
  stallXs.forEach((sx, i) => {
    const sz = 36.8;
    const t = createAwningTex(stallColors[i], '#f4efe2');
    mats.textures.push(t);
    const canopyMat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.82 });
    mats.materials.push(canopyMat);
    const top = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.14, 2.8), canopyMat);
    top.position.set(sx, 2.42, sz);
    top.rotation.x = 0.08;
    g.add(top);
    const counter = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.88, 1.05), mats.solid('#7b573b', 0.85, 0.04));
    counter.position.set(sx, 0.44, sz + 0.35);
    g.add(counter);
    for (const dx of [-1.95, 1.95]) {
      for (const dz of [-1.15, 1.15]) {
        const p = new THREE.Mesh(poleGeo, mats.galvMetal);
        p.position.set(sx + dx, 1.2, sz + dz);
        g.add(p);
      }
    }
    const crate = new THREE.Mesh(crateGeo, mats.solid(i % 2 === 0 ? '#a87d4b' : '#58824d', 0.88, 0.02));
    crate.position.set(sx - 1.1, 1.1, sz + 0.35);
    const crate2 = new THREE.Mesh(crateGeo, mats.solid(i % 2 === 0 ? '#cf7d46' : '#c9a644', 0.86, 0.02));
    crate2.position.set(sx + 0.85, 1.1, sz + 0.35);
    g.add(crate, crate2);
  });

  // 2) East Community Park — turf base, cross walkways, planter ring
  flatPad(g, EAST_PARK_BOUNDS, 0.015, mats.solid('#4b6f3d', 0.96, 0.0));
  const pathMat = mats.solid('#aba292', 0.92, 0.01);
  const pxMid = (EAST_PARK_BOUNDS.minX + EAST_PARK_BOUNDS.maxX) * 0.5;
  const pzMid = (EAST_PARK_BOUNDS.minZ + EAST_PARK_BOUNDS.maxZ) * 0.5;
  const hPath = new THREE.Mesh(new THREE.BoxGeometry(EAST_PARK_BOUNDS.maxX - EAST_PARK_BOUNDS.minX, 0.07, 2.2), pathMat);
  hPath.position.set(pxMid, 0.025, pzMid);
  const vPath = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.07, EAST_PARK_BOUNDS.maxZ - EAST_PARK_BOUNDS.minZ), pathMat);
  vPath.position.set(pxMid, 0.025, pzMid);
  const planter = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.85, 0.36, 12), mats.concrete);
  planter.position.set(pxMid, 0.18, pzMid);
  const planterSoil = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.38, 12), mats.solid('#49392a', 0.95, 0.0));
  planterSoil.position.set(pxMid, 0.18, pzMid);
  const shrub = new THREE.Mesh(new THREE.SphereGeometry(0.95, 8, 6), mats.solid('#4d7a42', 0.9, 0.0));
  shrub.scale.set(1.1, 0.65, 1.1);
  shrub.position.set(pxMid, 0.68, pzMid);
  g.add(hPath, vPath, planter, planterSoil, shrub);

  // 3) PWD Public Works Yard — gravel apron, parked service utility truck, cones & dumpsters
  flatPad(g, PWD_YARD_BOUNDS, 0.02, mats.solid('#5f6367', 0.94, 0.05));
  const stripeMat = mats.solid('#e2b84a', 0.72, 0.05);
  for (let i = 0; i < 4; i++) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.07, 5.2), stripeMat);
    line.position.set(123 + i * 5.2, 0.028, -36.5);
    g.add(line);
  }
  // Parked yellow VMC maintenance truck in yard
  const truck = new THREE.Group();
  truck.position.set(125.6, 0, -36.5);
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.75, 5.2), mats.darkMetal);
  chassis.position.y = 0.68;
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.25, 1.55, 1.9), mats.solid('#d49a2a', 0.52, 0.15));
  cab.position.set(0, 1.72, 1.45);
  const bed = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.95, 3.05), mats.solid('#626d75', 0.65, 0.22));
  bed.position.set(0, 1.42, -1.0);
  const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.28, 10);
  wheelGeo.rotateZ(Math.PI / 2);
  for (const [wx, wz] of [[-1.12, 1.6], [1.12, 1.6], [-1.12, -1.6], [1.12, -1.6]]) {
    const w = new THREE.Mesh(wheelGeo, mats.darkMetal);
    w.position.set(wx, 0.42, wz);
    truck.add(w);
  }
  truck.add(chassis, cab, bed);
  g.add(truck);

  // VMC HQ side parking bay (painted stalls)
  flatPad(g, VMC_PARKING_BOUNDS, 0.02, mats.solid('#50565c', 0.92, 0.04));
  for (const pz of [2.0, 6.0, 10.0]) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.07, 0.14), mats.solid('#ebe8de', 0.7, 0.0));
    s.position.set(119.5, 0.028, pz);
    g.add(s);
  }

  // 4) Road signs, waste bins, road cones, and crosswalk stripes
  const signPostGeo = new THREE.CylinderGeometry(0.06, 0.07, 2.75, 6);
  for (const s of EXPANSION_SIGNS) {
    const post = new THREE.Mesh(signPostGeo, mats.galvMetal);
    post.position.set(s.x, 1.375, s.z);
    const board = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.62, 0.08), mats.sign(s.title, s.bg, '#f7f4ec'));
    board.position.set(s.x, 2.6, s.z); board.rotation.y = s.ry;
    g.add(post, board);
  }
  const binGeo = new THREE.BoxGeometry(0.62, 0.92, 0.62);
  const binMat = mats.solid('#2f5d4f', 0.62, 0.14);
  for (const bin of WASTE_BIN_SITES) {
    const m = new THREE.Mesh(binGeo, binMat); m.position.set(bin.x, 0.46, bin.z); g.add(m);
  }
  const coneGeo = new THREE.ConeGeometry(0.18, 0.56, 7);
  const coneMat = mats.solid('#df6b24', 0.65, 0.05);
  for (const site of ROAD_MAINTENANCE_SITES) {
    if (site.kind !== 'road') continue;
    const c = new THREE.Mesh(coneGeo, coneMat); c.position.set(site.x + 3.2, 0.28, site.z + (site.x === 158 ? 0 : 3.2)); g.add(c);
  }
  const xwMat = mats.solid('#dedbd0', 0.85, 0.0);
  const xwGeo = new THREE.BoxGeometry(0.55, 0.04, 2.2);
  for (const ix of [108, 158]) for (const iz of [-22, 22]) for (const s of [-1.8, -0.6, 0.6, 1.8]) {
    const m = new THREE.Mesh(xwGeo, xwMat); m.position.set(ix + s, 0.032, iz + 5.1); g.add(m);
  }
  void plan;
  parent.add(g);
  return g;
}
