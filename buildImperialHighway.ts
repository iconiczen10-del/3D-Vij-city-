// buildImperialHighway.ts — Bus-friendly S-bend two-lane highway, shoulders, markings, guardrails, and scenic assembly
import * as THREE from 'three';
import type { SeasonName } from './calendarSystem';
import { buildMergedMesh, prepGeo } from './geoMerge';
import { buildHighwayFarms } from './highwayFarms';
import { buildHighwayLife } from './highwayLife';
import { buildHighwayPond } from './highwayPond';
import { buildHighwayProps } from './highwayProps';
import { buildHighwayScenery } from './highwayScenery';
import {
  HIGHWAY_BOUNDS, HIGHWAY_CONNECT_ROAD, HIGHWAY_HALF_CLEAR, HIGHWAY_LANE_WIDTH,
  HIGHWAY_SHOULDER_WIDTH, highwayCenterX, highwayYaw, VIJ_NORTH_GATE_WIDTH,
} from './imperialConfig';
import type { MaterialLib } from './materialLib';
import type { QualityLevel, RoadSegment } from './types';

export interface HighwayHandles {
  group: THREE.Group; setSeason(s: SeasonName): void; setQuality(q: QualityLevel): void;
  update(elapsedSec: number, playerZ: number, raining: boolean): void;
}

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

function buildRibbon(zStart: number, zEnd: number, segs: number, halfW: number, y: number, offsetX = 0): THREE.BufferGeometry {
  const pos = new Float32Array((segs + 1) * 2 * 3);
  const uv = new Float32Array((segs + 1) * 2 * 2);
  const idx: number[] = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const z = zStart + (zEnd - zStart) * t;
    const cx = highwayCenterX(z) + offsetX;
    const v = i * 2;
    pos[v * 3] = cx - halfW; pos[v * 3 + 1] = y; pos[v * 3 + 2] = z;
    pos[(v + 1) * 3] = cx + halfW; pos[(v + 1) * 3 + 1] = y; pos[(v + 1) * 3 + 2] = z;
    uv[v * 2] = 0; uv[v * 2 + 1] = (z - zStart) * 0.12;
    uv[(v + 1) * 2] = halfW * 0.25; uv[(v + 1) * 2 + 1] = (z - zStart) * 0.12;
    if (i < segs) { idx.push(v, v + 2, v + 1, v + 1, v + 2, v + 3); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

export function buildImperialHighway(
  mats: MaterialLib,
  unitBox: THREE.BufferGeometry,
  unitPlane: THREE.BufferGeometry,
): HighwayHandles {
  const group = new THREE.Group();
  group.name = 'imperial_highway';

  const z0 = HIGHWAY_BOUNDS.minZ; // -264
  const z1 = HIGHWAY_BOUNDS.maxZ; // -84
  const halfLane = HIGHWAY_LANE_WIDTH / 2;
  const halfTotal = halfLane + HIGHWAY_SHOULDER_WIDTH;

  // Curved S-bend shoulder & asphalt ribbons (0 offset, 0 slope at both gates)
  const shoulderMesh = new THREE.Mesh(buildRibbon(z0, z1, 48, halfTotal, 0.068), mats.sidewalk);
  shoulderMesh.receiveShadow = true;
  const roadMesh = new THREE.Mesh(buildRibbon(z0, z1, 48, halfLane, 0.088), mats.asphalt);
  roadMesh.receiveShadow = true;
  group.add(shoulderMesh, roadMesh);

  // Straight connector inside Vij from north gate (z=-84) to h:-68 road
  const conn: RoadSegment = { ...HIGHWAY_CONNECT_ROAD, start: -84, end: -68 };
  const hSw: THREE.BufferGeometry[] = []; const hRd: THREE.BufferGeometry[] = []; const hDash: THREE.BufferGeometry[] = [];
  appendRoadBuckets([conn], unitBox, unitPlane, hSw, hRd, hDash);

  // Curved dashed centerline following the S-bend tangent
  for (let z = z0 + 4.5; z <= z1 - 4.5; z += 7.5) {
    hDash.push(prepGeo(unitPlane, highwayCenterX(z), 0.098, z, -Math.PI / 2, highwayYaw(z), 0, 0.18, 3.2, 1));
  }
  const edgeGeos: THREE.BufferGeometry[] = [
    buildRibbon(z0, z1, 48, 0.09, 0.096, -(halfLane - 0.25)),
    buildRibbon(z0, z1, 48, 0.09, 0.096, +(halfLane - 0.25)),
  ];
  const edgeMesh = buildMergedMesh(edgeGeos, mats.solid('#e7e3d4', 0.8, 0), false, false);
  const swMesh = buildMergedMesh(hSw, mats.sidewalk, false, true);
  const rdMesh = buildMergedMesh(hRd, mats.asphalt, false, true);
  const dashMesh = buildMergedMesh(hDash, mats.solid('#e2b84a', 0.78, 0), false, false);
  if (swMesh) group.add(swMesh);
  if (rdMesh) group.add(rdMesh);
  if (dashMesh) group.add(dashMesh);
  if (edgeMesh) group.add(edgeMesh);

  // Guardrails strictly along corridor boundary (+-11.7) + Vij north gate pillars
  const railGeos: THREE.BufferGeometry[] = [];
  const hLen = z1 - z0; const hMidZ = (z0 + z1) / 2;
  for (const sx of [-1, 1]) {
    const rx = sx * (HIGHWAY_HALF_CLEAR + 0.3);
    railGeos.push(prepGeo(unitBox, rx, 0.92, hMidZ, 0, 0, 0, 0.22, 0.18, hLen));
    railGeos.push(prepGeo(unitBox, rx, 0.48, hMidZ, 0, 0, 0, 0.22, 0.14, hLen));
    for (let z = z0; z <= z1; z += 10) railGeos.push(prepGeo(unitBox, rx, 0.62, z, 0, 0, 0, 0.3, 1.24, 0.3));
    railGeos.push(prepGeo(unitBox, sx * (VIJ_NORTH_GATE_WIDTH / 2 + 0.55), 1.5, z1, 0, 0, 0, 1.1, 3.0, 1.1));
  }
  const railMesh = buildMergedMesh(railGeos, mats.solid('#5b6168', 0.72, 0.22), false, true);
  if (railMesh) group.add(railMesh);

  // Scenic countryside modules (ordered Vij -> Imperial)
  const farms = buildHighwayFarms(mats, unitBox, unitPlane);
  const pond = buildHighwayPond(mats, unitBox);
  const scenery = buildHighwayScenery(mats);
  const props = buildHighwayProps(mats, unitBox);
  const life = buildHighwayLife(mats);
  group.add(farms.group, pond.group, scenery.group, props.group, life.group);

  return {
    group,
    setSeason: (s) => { farms.setSeason(s); scenery.setSeason(s); },
    setQuality: (q) => {
      const low = q === 'low';
      farms.setLowMode(low); pond.setLowMode(low); scenery.setLowMode(low);
      props.setLowMode(low); life.setQuality(q);
    },
    update: (elapsedSec, playerZ, raining) => {
      // Distance cull detailed highway scenery when deep inside Vij/Stadium (> 140m away)
      const nearHwy = playerZ <= 58;
      farms.group.visible = nearHwy;
      pond.group.visible = nearHwy;
      props.group.visible = nearHwy;
      scenery.group.visible = true;
      life.update(elapsedSec, playerZ, raining);
    },
  };
}
