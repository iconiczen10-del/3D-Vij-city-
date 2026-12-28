// highwayFarms.ts — Farm fields, plowed soil rows, swaying crops, hay bales, split-rail fences, and roadside stall
import * as THREE from 'three';
import type { SeasonName } from './calendarSystem';
import { buildMergedMesh, prepGeo } from './geoMerge';
import type { MaterialLib } from './materialLib';

export interface HighwayFarmHandles {
  group: THREE.Group;
  crops: THREE.InstancedMesh;
  setSeason(season: SeasonName): void;
  setLowMode(low: boolean): void;
}

export function buildHighwayFarms(
  mats: MaterialLib,
  unitBox: THREE.BufferGeometry,
  unitPlane: THREE.BufferGeometry,
): HighwayFarmHandles {
  const group = new THREE.Group();
  group.name = 'highway_farms';

  // Plowed soil plots flanking the Vij-side highway (z = -90 .. -128), outside the +-12 corridor
  const soilGeos: THREE.BufferGeometry[] = [];
  const fields: Array<{ x1: number; x2: number; z1: number; z2: number; tint: string }> = [
    { x1: -44, x2: -14.2, z1: -124, z2: -92, tint: '#6f5336' },
    { x1: 14.5, x2: 46, z1: -126, z2: -112, tint: '#7a5d3e' },
    { x1: 20.5, x2: 46, z1: -108, z2: -92, tint: '#684e34' },
  ];
  for (const f of fields) {
    soilGeos.push(prepGeo(unitPlane, (f.x1 + f.x2) / 2, 0.04, (f.z1 + f.z2) / 2, -Math.PI / 2, 0, 0, f.x2 - f.x1, f.z2 - f.z1, 1));
    for (let z = f.z1 + 1.5; z < f.z2 - 1; z += 2.6) {
      soilGeos.push(prepGeo(unitBox, (f.x1 + f.x2) / 2, 0.08, z, 0, 0, 0, f.x2 - f.x1 - 1.2, 0.14, 0.85));
    }
  }
  const soilMesh = buildMergedMesh(soilGeos, mats.solid('#6d5236', 0.96, 0), false, true);
  if (soilMesh) group.add(soilMesh);

  // Instanced swaying crop rows
  const cropItems: Array<{ x: number; z: number; sx: number; sy: number; sz: number; col: string }> = [];
  for (let fi = 0; fi < fields.length; fi++) {
    const f = fields[fi];
    for (let z = f.z1 + 1.6; z < f.z2 - 1.2; z += 2.6) {
      for (let x = f.x1 + 1.8; x < f.x2 - 1.4; x += 2.4) {
        const h = 0.65 + (Math.abs(Math.sin(x * 0.7 + z * 0.4)) * 0.35);
        const col = fi === 0 ? '#789b44' : fi === 1 ? '#bfa349' : '#658c3f';
        cropItems.push({ x, z, sx: 1.9, sy: h, sz: 0.62, col });
      }
    }
  }
  const cropGeo = new THREE.BoxGeometry(1, 1, 1);
  cropGeo.translate(0, 0.5, 0);
  const cropMat = new THREE.MeshStandardMaterial({ color: '#d7e0b8', roughness: 0.92, metalness: 0 });
  mats.attachWindSway(cropMat, 0.55);
  mats.materials.push(cropMat);
  const crops = new THREE.InstancedMesh(cropGeo, cropMat, cropItems.length);
  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();
  cropItems.forEach((it, i) => {
    dummy.position.set(it.x, 0.08, it.z);
    dummy.rotation.set(0, ((i * 7) % 5 - 2) * 0.03, 0);
    dummy.scale.set(it.sx, it.sy, it.sz);
    dummy.updateMatrix();
    crops.setMatrixAt(i, dummy.matrix);
    cTmp.set(it.col);
    crops.setColorAt(i, cTmp);
  });
  crops.instanceMatrix.needsUpdate = true;
  if (crops.instanceColor) crops.instanceColor.needsUpdate = true;
  crops.computeBoundingSphere();
  group.add(crops);

  // Split-rail wooden fences bordering the farm fields
  const fenceGeos: THREE.BufferGeometry[] = [];
  const addFenceLine = (x1: number, z1: number, x2: number, z2: number) => {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const ry = Math.atan2(x2 - x1, z2 - z1);
    const steps = Math.max(2, Math.round(len / 3.8));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      fenceGeos.push(prepGeo(unitBox, x1 + (x2 - x1) * t, 0.55, z1 + (z2 - z1) * t, 0, ry, 0, 0.16, 1.1, 0.16));
    }
    const mx = (x1 + x2) / 2; const mz = (z1 + z2) / 2;
    fenceGeos.push(prepGeo(unitBox, mx, 0.88, mz, 0, ry, 0, 0.09, 0.1, len));
    fenceGeos.push(prepGeo(unitBox, mx, 0.48, mz, 0, ry, 0, 0.09, 0.1, len));
  };
  addFenceLine(-14.0, -91.5, -14.0, -124.5);
  addFenceLine(-44.5, -91.5, -14.0, -91.5);
  addFenceLine(-44.5, -124.5, -14.0, -124.5);
  addFenceLine(14.3, -126.5, 14.3, -111.5);
  addFenceLine(14.3, -92.0, 46.5, -92.0);
  const fenceMesh = buildMergedMesh(fenceGeos, mats.solid('#7c6044', 0.9, 0), false, true);
  if (fenceMesh) group.add(fenceMesh);

  // Hay bales grouped near field edges (merged cylinder batch)
  const baleGeo = new THREE.CylinderGeometry(0.62, 0.62, 1.15, 8);
  const baleSpots: Array<[number, number, number]> = [
    [-17.2, -94.2, 0.3], [-18.5, -95.1, 0.1], [-17.8, -96.5, 0.5],
    [24.5, -114.2, 0.2], [26.0, -114.8, -0.3], [22.8, -110.2, 0.8],
  ];
  const baleGeos = baleSpots.map(([bx, bz, ry]) => prepGeo(baleGeo, bx, 0.62, bz, 0, ry, Math.PI / 2, 1, 1, 1));
  baleGeo.dispose();
  const baleMesh = buildMergedMesh(baleGeos, mats.solid('#c8a958', 0.94, 0), false, true);
  if (baleMesh) group.add(baleMesh);

  // Small covered roadside produce stall outside the east guardrail (x = 15.6, z = -101.5)
  const sx = 15.6; const sz = -101.5;
  const stallWood: THREE.BufferGeometry[] = [
    prepGeo(unitBox, sx, 0.45, sz, 0, 0, 0, 2.2, 0.9, 4.6), // counter
    prepGeo(unitBox, sx - 0.95, 1.35, sz - 2.15, 0, 0, 0, 0.15, 2.7, 0.15),
    prepGeo(unitBox, sx - 0.95, 1.35, sz + 2.15, 0, 0, 0, 0.15, 2.7, 0.15),
    prepGeo(unitBox, sx + 0.95, 1.25, sz - 2.15, 0, 0, 0, 0.15, 2.5, 0.15),
    prepGeo(unitBox, sx + 0.95, 1.25, sz + 2.15, 0, 0, 0, 0.15, 2.5, 0.15),
    prepGeo(unitBox, sx - 1.3, 0.28, sz - 1.4, 0, 0, 0, 0.65, 0.56, 0.8), // crate
    prepGeo(unitBox, sx - 1.3, 0.28, sz + 1.3, 0, 0, 0, 0.65, 0.56, 0.8), // crate
  ];
  const stallWoodMesh = buildMergedMesh(stallWood, mats.wood, false, true);
  if (stallWoodMesh) group.add(stallWoodMesh);

  const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.14, 5.2), mats.solid('#b84434', 0.86, 0));
  canopy.position.set(sx, 2.72, sz); canopy.rotation.z = -0.14; canopy.receiveShadow = true;
  group.add(canopy);

  const produceGeos: THREE.BufferGeometry[] = [
    prepGeo(unitBox, sx - 0.35, 1.0, sz - 1.2, 0, 0, 0, 0.72, 0.22, 1.0),
    prepGeo(unitBox, sx - 0.35, 1.0, sz + 0.1, 0, 0, 0, 0.72, 0.22, 1.0),
    prepGeo(unitBox, sx - 0.35, 1.0, sz + 1.35, 0, 0, 0, 0.72, 0.22, 1.0),
  ];
  const prodMesh = buildMergedMesh(produceGeos, mats.solid('#e08a34', 0.78, 0), false, false);
  if (prodMesh) group.add(prodMesh);

  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.65, 2.8), mats.sign('FARM FRESH', '#2e5932', '#f7f1de'));
  signBoard.position.set(sx - 1.28, 2.42, sz);
  group.add(signBoard);

  return {
    group,
    crops,
    setSeason: (season) => {
      if (season === 'Spring') cropMat.color.set('#dce8be');
      else if (season === 'Summer') cropMat.color.set('#ecd896');
      else if (season === 'Rainy') cropMat.color.set('#a8cc8c');
      else cropMat.color.set('#b8ae8e');
      crops.visible = season !== 'Winter';
    },
    setLowMode: (low) => { crops.count = low ? Math.floor(cropItems.length * 0.45) : cropItems.length; },
  };
}
