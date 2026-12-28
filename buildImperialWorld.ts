// buildImperialWorld.ts — Assembles Imperial highway and walled city layout (roads, square, south gate, plot markers)
import * as THREE from 'three';
import { appendRoadBuckets, buildImperialHighway, type HighwayHandles } from './buildImperialHighway';
import { buildMergedMesh, prepGeo } from './geoMerge';
import {
  IMPERIAL_BOUNDS, IMPERIAL_GATE_WIDTH, IMPERIAL_RESERVED_PLOTS, IMPERIAL_ROADS,
  IMPERIAL_SQUARE, IMPERIAL_WALL_HEIGHT, IMPERIAL_WALL_THICKNESS,
} from './imperialConfig';
import type { MaterialLib } from './materialLib';

export interface ImperialWorldHandles {
  highwayGroup: THREE.Group;
  highway: HighwayHandles;
  imperialGroup: THREE.Group;
}

export function buildImperialWorld(mats: MaterialLib, parent: THREE.Object3D): ImperialWorldHandles {
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const unitPlane = new THREE.PlaneGeometry(1, 1);
  const highway = buildImperialHighway(mats, unitBox, unitPlane);
  const highwayGroup = highway.group;

  const imperialGroup = new THREE.Group();
  imperialGroup.name = 'imperial_city';
  const iSw: THREE.BufferGeometry[] = [];
  const iRd: THREE.BufferGeometry[] = [];
  const iDash: THREE.BufferGeometry[] = [];
  appendRoadBuckets(IMPERIAL_ROADS, unitBox, unitPlane, iSw, iRd, iDash);
  const impSwMesh = buildMergedMesh(iSw, mats.sidewalk, false, true);
  const impRdMesh = buildMergedMesh(iRd, mats.asphalt, false, true);
  const impDashMesh = buildMergedMesh(iDash, mats.solid('#d9ae3b', 0.78, 0), false, false);
  if (impSwMesh) imperialGroup.add(impSwMesh);
  if (impRdMesh) imperialGroup.add(impRdMesh);
  if (impDashMesh) imperialGroup.add(impDashMesh);

  const sqW = IMPERIAL_SQUARE.maxX - IMPERIAL_SQUARE.minX;
  const sqD = IMPERIAL_SQUARE.maxZ - IMPERIAL_SQUARE.minZ;
  const sqMesh = new THREE.Mesh(new THREE.BoxGeometry(sqW, 0.12, sqD), mats.cobble);
  sqMesh.position.set((IMPERIAL_SQUARE.minX + IMPERIAL_SQUARE.maxX) / 2, 0.04, (IMPERIAL_SQUARE.minZ + IMPERIAL_SQUARE.maxZ) / 2);
  sqMesh.receiveShadow = true;
  imperialGroup.add(sqMesh);

  // Stone perimeter walls with one south gate opening at x=0
  const ib = IMPERIAL_BOUNDS;
  const wh = IMPERIAL_WALL_HEIGHT;
  const wt = IMPERIAL_WALL_THICKNESS;
  const gh = IMPERIAL_GATE_WIDTH / 2;
  const wallGeos: THREE.BufferGeometry[] = [];
  const trimGeos: THREE.BufferGeometry[] = [];
  const pushWall = (cx: number, cz: number, sx: number, sz: number) => {
    wallGeos.push(prepGeo(unitBox, cx, wh / 2, cz, 0, 0, 0, sx, wh, sz));
    trimGeos.push(prepGeo(unitBox, cx, wh + 0.35, cz, 0, 0, 0, sx + 0.35, 0.7, sz + 0.35));
  };
  pushWall(ib.minX, (ib.minZ + ib.maxZ) / 2, wt, ib.maxZ - ib.minZ + wt);
  pushWall(ib.maxX, (ib.minZ + ib.maxZ) / 2, wt, ib.maxZ - ib.minZ + wt);
  pushWall((ib.minX + ib.maxX) / 2, ib.minZ, ib.maxX - ib.minX + wt, wt);
  const southSegW = ib.maxX - gh;
  pushWall(ib.minX + southSegW / 2, ib.maxZ, southSegW, wt);
  pushWall(ib.maxX - southSegW / 2, ib.maxZ, southSegW, wt);
  for (const [cx, cz] of [[ib.minX, ib.minZ], [ib.maxX, ib.minZ], [ib.minX, ib.maxZ], [ib.maxX, ib.maxZ]]) {
    wallGeos.push(prepGeo(unitBox, cx, (wh + 2.2) / 2, cz, 0, 0, 0, 3.8, wh + 2.2, 3.8));
    trimGeos.push(prepGeo(unitBox, cx, wh + 2.55, cz, 0, 0, 0, 4.3, 0.75, 4.3));
  }
  for (const sx of [-1, 1]) {
    wallGeos.push(prepGeo(unitBox, sx * (gh + 1.4), (wh + 2.6) / 2, ib.maxZ, 0, 0, 0, 2.8, wh + 2.6, 3.2));
  }
  trimGeos.push(prepGeo(unitBox, 0, wh + 1.4, ib.maxZ, 0, 0, 0, IMPERIAL_GATE_WIDTH + 5.6, 1.8, 3.0));
  const wallsMesh = buildMergedMesh(wallGeos, mats.solid('#a89e8c', 0.9, 0.04), false, true);
  const trimsMesh = buildMergedMesh(trimGeos, mats.solid('#756d60', 0.85, 0.08), false, true);
  if (wallsMesh) imperialGroup.add(wallsMesh);
  if (trimsMesh) imperialGroup.add(trimsMesh);

  const stakeGeos: THREE.BufferGeometry[] = [];
  for (const pl of IMPERIAL_RESERVED_PLOTS) {
    for (const [px, pz] of [[pl.minX, pl.minZ], [pl.maxX, pl.minZ], [pl.minX, pl.maxZ], [pl.maxX, pl.maxZ]]) {
      stakeGeos.push(prepGeo(unitBox, px, 0.35, pz, 0, 0, 0, 0.28, 0.7, 0.28));
    }
  }
  const stakesMesh = buildMergedMesh(stakeGeos, mats.solid('#8a8376', 0.88, 0.05), false, false);
  if (stakesMesh) imperialGroup.add(stakesMesh);

  unitBox.dispose();
  unitPlane.dispose();
  parent.add(highwayGroup, imperialGroup);
  return { highwayGroup, highway, imperialGroup };
}
