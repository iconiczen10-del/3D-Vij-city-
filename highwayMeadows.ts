// highwayMeadows.ts — Swaying roadside grass tufts and colorful wildflower meadows along the Imperial Highway
import * as THREE from 'three';
import type { SeasonName } from './calendarSystem';
import { HIGHWAY_POND } from './imperialConfig';
import type { MaterialLib } from './materialLib';

export interface HighwayMeadowHandles {
  group: THREE.Group;
  setSeason(season: SeasonName): void;
  setLowMode(low: boolean): void;
}

export function buildHighwayMeadows(mats: MaterialLib): HighwayMeadowHandles {
  const group = new THREE.Group();
  group.name = 'highway_meadows';
  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();

  const grassGeo = new THREE.ConeGeometry(0.32, 0.85, 4).translate(0, 0.42, 0);
  const grassMat = new THREE.MeshStandardMaterial({ color: '#7ea24e', roughness: 0.94, metalness: 0 });
  mats.attachWindSway(grassMat, 0.95);
  mats.materials.push(grassMat);

  const grassPts: Array<[number, number, number]> = [];
  for (let i = 0; i < 180; i++) {
    const z = -92 - ((i * 37) % 162);
    const sx = i % 2 === 0 ? -1 : 1;
    const x = sx * (12.8 + ((i * 19) % 24) * 1.15);
    if (Math.hypot(x - HIGHWAY_POND.x, z - HIGHWAY_POND.z) < HIGHWAY_POND.rx + 1.4) continue;
    grassPts.push([x, z, 0.65 + (i % 5) * 0.16]);
  }
  const grassMesh = new THREE.InstancedMesh(grassGeo, grassMat, grassPts.length);
  grassPts.forEach(([x, z, sc], i) => {
    dummy.position.set(x, 0, z);
    dummy.rotation.set(0, i * 1.7, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    grassMesh.setMatrixAt(i, dummy.matrix);
  });
  grassMesh.computeBoundingSphere();

  const flowerGeo = new THREE.SphereGeometry(0.18, 5, 4).translate(0, 0.36, 0);
  const flowerMat = mats.solid('#ffffff', 0.8, 0);
  const fPalette = ['#f2c94c', '#eb7a7a', '#f7f3e3', '#a98be8'];
  const flowerCount = 120;
  const flowers = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerCount);
  for (let i = 0; i < flowerCount; i++) {
    const z = -160 - ((i * 23) % 60);
    const sx = i % 2 === 0 ? -1 : 1;
    const x = sx * (12.9 + ((i * 17) % 18) * 1.15);
    dummy.position.set(x, 0, z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(0.8 + (i % 4) * 0.18);
    dummy.updateMatrix();
    flowers.setMatrixAt(i, dummy.matrix);
    cTmp.set(fPalette[i % fPalette.length]);
    flowers.setColorAt(i, cTmp);
  }
  flowers.computeBoundingSphere();
  if (flowers.instanceColor) flowers.instanceColor.needsUpdate = true;

  group.add(grassMesh, flowers);
  return {
    group,
    setSeason: (season) => {
      grassMat.color.set(season === 'Spring' ? '#84ab52' : season === 'Summer' ? '#baa662' : season === 'Rainy' ? '#5d914e' : '#89866a');
      flowers.visible = season !== 'Winter';
    },
    setLowMode: (low) => {
      grassMesh.count = low ? Math.floor(grassPts.length * 0.35) : grassPts.length;
      flowers.count = low ? Math.floor(flowerCount * 0.25) : flowerCount;
    },
  };
}
