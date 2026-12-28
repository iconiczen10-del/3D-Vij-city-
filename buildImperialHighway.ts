// buildImperialHighway.ts — Highway road, guardrails, Vij north gate pillars, and tree screen near the zone switch
import * as THREE from 'three';
import { buildMergedMesh, prepGeo } from './geoMerge';
import {
  HIGHWAY_BOUNDS, HIGHWAY_CONNECT_ROAD, HIGHWAY_HALF_CLEAR,
  VIJ_NORTH_GATE_WIDTH, ZONE_IMPERIAL_CENTER_Z,
} from './imperialConfig';
import type { MaterialLib } from './materialLib';
import type { RoadSegment } from './types';

export function appendRoadBuckets(
  roads: RoadSegment[],
  unitBox: THREE.BufferGeometry,
  unitPlane: THREE.BufferGeometry,
  swGeos: THREE.BufferGeometry[],
  rdGeos: THREE.BufferGeometry[],
  dashGeos: THREE.BufferGeometry[],
): void {
  for (const r of roads) {
    const len = r.end - r.start;
    const totalW = r.width + r.sidewalk * 2;
    const center = (r.start + r.end) / 2;
    const isH = r.axis === 'h';
    swGeos.push(prepGeo(unitBox, isH ? center : r.coord, 0.025, isH ? r.coord : center, 0, 0, 0, isH ? len : totalW, 0.09, isH ? totalW : len));
    rdGeos.push(prepGeo(unitPlane, isH ? center : r.coord, 0.086, isH ? r.coord : center, -Math.PI / 2, 0, 0, isH ? len : r.width, isH ? r.width : len, 1));
    for (let p = r.start + 5; p < r.end - 5; p += 8) {
      if (isH && Math.abs(p) < 6) continue;
      if (!isH && Math.abs(p - -314) < 5.5) continue;
      dashGeos.push(prepGeo(unitPlane, isH ? p : r.coord, 0.095, isH ? r.coord : p, -Math.PI / 2, 0, 0, isH ? 3.2 : 0.16, isH ? 0.16 : 3.2, 1));
    }
  }
}

export function buildImperialHighway(
  mats: MaterialLib,
  unitBox: THREE.BufferGeometry,
  unitPlane: THREE.BufferGeometry,
): THREE.Group {
  const highwayGroup = new THREE.Group();
  highwayGroup.name = 'imperial_highway';
  const hSw: THREE.BufferGeometry[] = [];
  const hRd: THREE.BufferGeometry[] = [];
  const hDash: THREE.BufferGeometry[] = [];
  appendRoadBuckets([HIGHWAY_CONNECT_ROAD], unitBox, unitPlane, hSw, hRd, hDash);

  const railGeos: THREE.BufferGeometry[] = [];
  const hLen = HIGHWAY_BOUNDS.maxZ - HIGHWAY_BOUNDS.minZ;
  const hMidZ = (HIGHWAY_BOUNDS.minZ + HIGHWAY_BOUNDS.maxZ) / 2;
  for (const sx of [-1, 1]) {
    const rx = sx * (HIGHWAY_HALF_CLEAR + 0.3);
    railGeos.push(prepGeo(unitBox, rx, 0.92, hMidZ, 0, 0, 0, 0.22, 0.18, hLen));
    railGeos.push(prepGeo(unitBox, rx, 0.48, hMidZ, 0, 0, 0, 0.22, 0.14, hLen));
    for (let z = HIGHWAY_BOUNDS.minZ; z <= HIGHWAY_BOUNDS.maxZ; z += 10) {
      railGeos.push(prepGeo(unitBox, rx, 0.62, z, 0, 0, 0, 0.3, 1.24, 0.3));
    }
    railGeos.push(prepGeo(unitBox, sx * (VIJ_NORTH_GATE_WIDTH / 2 + 0.55), 1.5, HIGHWAY_BOUNDS.maxZ, 0, 0, 0, 1.1, 3.0, 1.1));
  }
  const hwySwMesh = buildMergedMesh(hSw, mats.sidewalk, false, true);
  const hwyRdMesh = buildMergedMesh(hRd, mats.asphalt, false, true);
  const hwyDashMesh = buildMergedMesh(hDash, mats.solid('#d9ae3b', 0.78, 0), false, false);
  const railMesh = buildMergedMesh(railGeos, mats.solid('#5b6168', 0.72, 0.22), false, true);
  if (hwySwMesh) highwayGroup.add(hwySwMesh);
  if (hwyRdMesh) highwayGroup.add(hwyRdMesh);
  if (hwyDashMesh) highwayGroup.add(hwyDashMesh);
  if (railMesh) highwayGroup.add(railMesh);

  // Tree screening groves flanking the highway near z = -174 to disguise Town <-> Imperial swap
  const treePts: Array<[number, number, number]> = [];
  for (let z = ZONE_IMPERIAL_CENTER_Z - 48; z <= ZONE_IMPERIAL_CENTER_Z + 48; z += 9.5) {
    for (const sx of [-1, 1]) {
      const jitter = ((Math.abs(z * 13) % 7) - 3) * 0.45;
      treePts.push([sx * (14.5 + jitter), z, 1.15 + ((Math.abs(z) * 5) % 4) * 0.14]);
      treePts.push([sx * (23.5 + jitter * 1.4), z + 4.5, 1.35 + ((Math.abs(z) * 9) % 4) * 0.15]);
      if (Math.abs(z - ZONE_IMPERIAL_CENTER_Z) < 28) treePts.push([sx * (34 + jitter), z + 2, 1.5]);
    }
  }
  for (let x = -78; x <= 78; x += 14) {
    if (Math.abs(x) < 13) continue;
    treePts.push([x, ZONE_IMPERIAL_CENTER_Z + ((Math.abs(x) * 7) % 10) - 5, 1.45]);
    treePts.push([x + 6, ZONE_IMPERIAL_CENTER_Z - 16, 1.6]);
  }
  const dummy = new THREE.Object3D();
  const trunkMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.32, 0.44, 4.0, 6), mats.solid('#5a4332', 0.92, 0), treePts.length);
  const crownMesh = new THREE.InstancedMesh(new THREE.ConeGeometry(3.4, 7.2, 7), mats.solid('#3a5d34', 0.9, 0), treePts.length);
  treePts.forEach(([x, z, sc], i) => {
    dummy.position.set(x, 2.0 * sc, z); dummy.rotation.set(0, 0, 0); dummy.scale.set(sc, sc, sc); dummy.updateMatrix();
    trunkMesh.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x, 6.4 * sc, z); dummy.scale.set(sc, sc, sc); dummy.updateMatrix();
    crownMesh.setMatrixAt(i, dummy.matrix);
  });
  trunkMesh.computeBoundingSphere(); crownMesh.computeBoundingSphere();
  highwayGroup.add(trunkMesh, crownMesh);
  return highwayGroup;
}
