// highwayScenery.ts — Swaying grass, wildflower meadows, mixed tree groves, gate avenue, switch screen, and distant hills
import * as THREE from 'three';
import type { SeasonName } from './calendarSystem';
import { buildMergedMesh, prepGeo } from './geoMerge';
import { buildHighwayMeadows } from './highwayMeadows';
import { HIGHWAY_BOUNDS, HIGHWAY_POND, ZONE_IMPERIAL_CENTER_Z } from './imperialConfig';
import type { MaterialLib } from './materialLib';

export interface HighwaySceneryHandles {
  group: THREE.Group;
  hillMat: THREE.MeshStandardMaterial;
  setSeason(season: SeasonName): void;
  setLowMode(low: boolean): void;
}

const HILL_COLORS: Record<SeasonName, string> = {
  Spring: '#5a7a49', Summer: '#867e4f', Rainy: '#3f683a', Winter: '#6b6752',
};

export function buildHighwayScenery(mats: MaterialLib): HighwaySceneryHandles {
  const group = new THREE.Group();
  group.name = 'highway_scenery';
  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();

  // Gentle low rolling hills well outside corridor (±12) and Imperial City (z -364..-264)
  const hillBase = new THREE.SphereGeometry(1, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2);
  const hillSpots: Array<[number, number, number, number]> = [
    [-82, -135, 34, 8.5], [88, -142, 38, 9.5],
    [-92, -208, 40, 10.5], [96, -214, 36, 9.2],
    [-112, -295, 42, 11.5], [118, -305, 44, 12.0],
  ];
  const hillGeos = hillSpots.map(([hx, hz, hr, hh]) => prepGeo(hillBase, hx, -0.8, hz, 0, 0, 0, hr, hh, hr * 1.15));
  hillBase.dispose();
  const hillMat = mats.solid(HILL_COLORS.Spring, 0.96, 0);
  const hillsMesh = buildMergedMesh(hillGeos, hillMat, false, false);
  if (hillsMesh) group.add(hillsMesh);

  // Mixed tree groves: broadleaf + pine (switch screen near z=-174, meadow groves, gate avenue)
  const broadPts: Array<[number, number, number, string]> = [];
  const pinePts: Array<[number, number, number, string]> = [];
  const bCols = ['#527d3c', '#5e8742', '#476e35', '#678f48'];
  const pCols = ['#2f5432', '#355c35', '#2a4a2e'];

  // Dense switch-screening groves flanking z=-174 to disguise Town <-> Imperial swap from both directions
  for (let z = ZONE_IMPERIAL_CENTER_Z - 46; z <= ZONE_IMPERIAL_CENTER_Z + 46; z += 9.5) {
    for (const sx of [-1, 1]) {
      const jit = ((Math.abs(z * 13) % 7) - 3) * 0.45;
      const sc1 = 1.15 + ((Math.abs(z) * 5) % 4) * 0.14;
      const sc2 = 1.35 + ((Math.abs(z) * 9) % 4) * 0.15;
      const x1 = sx * (14.6 + jit);
      const x2 = sx * (23.8 + jit * 1.3);
      if (Math.hypot(x1 - HIGHWAY_POND.x, z - HIGHWAY_POND.z) > HIGHWAY_POND.rx + 3) {
        if ((Math.abs(Math.round(z)) + sx) % 2 === 0) broadPts.push([x1, z, sc1, bCols[Math.abs(Math.round(z)) % bCols.length]]);
        else pinePts.push([x1, z, sc1, pCols[Math.abs(Math.round(z)) % pCols.length]]);
      }
      if (Math.hypot(x2 - HIGHWAY_POND.x, z + 4.5 - HIGHWAY_POND.z) > HIGHWAY_POND.rx + 3.5) {
        pinePts.push([x2, z + 4.5, sc2, pCols[Math.abs(Math.round(z * 3)) % pCols.length]]);
      }
      if (Math.abs(z - ZONE_IMPERIAL_CENTER_Z) < 28) broadPts.push([sx * (34 + jit), z + 2, 1.48, bCols[2]]);
    }
  }
  for (let x = -74; x <= 74; x += 14) {
    if (Math.abs(x) < 13.5) continue;
    pinePts.push([x, ZONE_IMPERIAL_CENTER_Z + ((Math.abs(x) * 7) % 10) - 5, 1.45, pCols[0]]);
    broadPts.push([x + 6, ZONE_IMPERIAL_CENTER_Z - 16, 1.55, bCols[1]]);
  }

  // Symmetrical tree-lined approach framing Imperial's south gate (z = -222 .. -258)
  for (let z = -222; z >= HIGHWAY_BOUNDS.minZ + 6; z -= 9.0) {
    for (const sx of [-1, 1]) {
      broadPts.push([sx * 13.8, z, 1.28, bCols[0]]);
      pinePts.push([sx * 21.5, z - 4.0, 1.42, pCols[1]]);
    }
  }

  const trunkMat = mats.solid('#5a4332', 0.92, 0);
  const leafMat = new THREE.MeshStandardMaterial({ color: '#b7d996', roughness: 0.88, metalness: 0 });
  const pineMat = new THREE.MeshStandardMaterial({ color: '#9ec294', roughness: 0.88, metalness: 0 });
  mats.attachWindSway(leafMat, 0.22); mats.attachWindSway(pineMat, 0.16);
  mats.materials.push(leafMat, pineMat);

  const bTrunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.24, 0.36, 3.2, 6).translate(0, 1.6, 0), trunkMat, broadPts.length);
  const bCrown = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.2, 1).translate(0, 4.3, 0), leafMat, broadPts.length);
  const twigGeo = new THREE.CylinderGeometry(0.06, 0.14, 2.3, 5);
  const twigM = buildMergedMesh([
    prepGeo(twigGeo, -0.55, 3.6, 0.1, 0.25, 0, 0.65), prepGeo(twigGeo, 0.58, 3.7, -0.15, -0.22, 0, -0.68),
  ], trunkMat, false, false);
  twigGeo.dispose();
  const bBranches = new THREE.InstancedMesh(twigM?.geometry ?? new THREE.BoxGeometry(0.1, 0.1, 0.1), trunkMat, broadPts.length);
  bBranches.visible = false;
  broadPts.forEach(([x, z, sc, col], i) => {
    dummy.position.set(x, 0, z); dummy.rotation.set(0, i * 1.1, 0); dummy.scale.set(sc, sc, sc); dummy.updateMatrix();
    bTrunk.setMatrixAt(i, dummy.matrix); bCrown.setMatrixAt(i, dummy.matrix); bBranches.setMatrixAt(i, dummy.matrix);
    cTmp.set(col); bCrown.setColorAt(i, cTmp);
  });
  bTrunk.computeBoundingSphere(); bCrown.computeBoundingSphere(); bBranches.computeBoundingSphere();
  if (bCrown.instanceColor) bCrown.instanceColor.needsUpdate = true;

  const pTrunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.32, 2.8, 6).translate(0, 1.4, 0), trunkMat, pinePts.length);
  const pLow = new THREE.InstancedMesh(new THREE.ConeGeometry(2.05, 4.0, 7).translate(0, 3.8, 0), pineMat, pinePts.length);
  const pTop = new THREE.InstancedMesh(new THREE.ConeGeometry(1.4, 3.3, 7).translate(0, 5.8, 0), pineMat, pinePts.length);
  pinePts.forEach(([x, z, sc, col], i) => {
    dummy.position.set(x, 0, z); dummy.rotation.set(0, i * 0.7, 0); dummy.scale.set(sc, sc, sc); dummy.updateMatrix();
    pTrunk.setMatrixAt(i, dummy.matrix); pLow.setMatrixAt(i, dummy.matrix); pTop.setMatrixAt(i, dummy.matrix);
    cTmp.set(col); pLow.setColorAt(i, cTmp); pTop.setColorAt(i, cTmp);
  });
  pTrunk.computeBoundingSphere(); pLow.computeBoundingSphere(); pTop.computeBoundingSphere();
  if (pLow.instanceColor) pLow.instanceColor.needsUpdate = true;
  if (pTop.instanceColor) pTop.instanceColor.needsUpdate = true;

  const meadows = buildHighwayMeadows(mats);
  group.add(bTrunk, bCrown, bBranches, pTrunk, pLow, pTop, meadows.group);
  return {
    group, hillMat,
    setSeason: (season) => {
      hillMat.color.set(HILL_COLORS[season]);
      leafMat.color.set(season === 'Spring' ? '#b7d996' : season === 'Summer' ? '#c4be82' : season === 'Rainy' ? '#82b578' : '#8a7e6e');
      pineMat.color.set(season === 'Spring' ? '#9ec294' : season === 'Summer' ? '#8fa87b' : season === 'Rainy' ? '#6fa06b' : '#7b8c78');
      bCrown.visible = season !== 'Winter'; bBranches.visible = season === 'Winter';
      meadows.setSeason(season);
    },
    setLowMode: (low) => meadows.setLowMode(low),
  };
}
