// highwayPond.ts — Roadside pond with bank, weather-reactive water, rim stones, reeds, lily pads, and arched timber bridge
import * as THREE from 'three';
import { buildMergedMesh, prepGeo } from './geoMerge';
import { HIGHWAY_POND } from './imperialConfig';
import type { MaterialLib } from './materialLib';

export interface HighwayPondHandles {
  group: THREE.Group;
  waterMesh: THREE.Mesh;
  reeds: THREE.InstancedMesh;
  setLowMode(low: boolean): void;
}

export function buildHighwayPond(
  mats: MaterialLib,
  unitBox: THREE.BufferGeometry,
): HighwayPondHandles {
  const group = new THREE.Group();
  group.name = 'highway_pond';
  const { x: px, z: pz, rx, rz } = HIGHWAY_POND;

  // Sandy earthen bank ring around the pond
  const bankGeo = new THREE.CylinderGeometry(1, 1.08, 0.24, 24);
  bankGeo.scale(rx + 1.2, 1, rz + 1.2);
  const bank = new THREE.Mesh(bankGeo, mats.solid('#9d8f6e', 0.96, 0));
  bank.position.set(px, -0.02, pz);
  bank.receiveShadow = true;
  group.add(bank);

  // Glossy weather/lighting-reactive pond water surface
  const waterGeo = new THREE.CircleGeometry(1, 24);
  waterGeo.rotateX(-Math.PI / 2);
  waterGeo.scale(rx, 1, rz);
  const waterMat = mats.solid('#3a7384', 0.14, 0.32);
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.set(px, 0.13, pz);
  waterMesh.receiveShadow = true;
  group.add(waterMesh);

  // Instanced smooth rim pebbles/boulders
  const stoneGeo = new THREE.DodecahedronGeometry(0.45, 0);
  const stoneCount = 24;
  const stones = new THREE.InstancedMesh(stoneGeo, mats.solid('#7c7d78', 0.92, 0.04), stoneCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < stoneCount; i++) {
    const a = (i / stoneCount) * Math.PI * 2 + 0.15;
    const radMul = 0.98 + ((i * 7) % 5) * 0.03;
    const sc = 0.65 + ((i * 11) % 6) * 0.18;
    dummy.position.set(px + Math.cos(a) * rx * radMul, 0.14 * sc, pz + Math.sin(a) * rz * radMul);
    dummy.rotation.set(i * 0.4, i * 0.9, 0);
    dummy.scale.set(sc * 1.25, sc * 0.65, sc);
    dummy.updateMatrix();
    stones.setMatrixAt(i, dummy.matrix);
  }
  stones.computeBoundingSphere();
  group.add(stones);

  // Instanced swaying reed clusters along the banks
  const reedGeo = new THREE.CylinderGeometry(0.03, 0.065, 1.35, 5);
  reedGeo.translate(0, 0.675, 0);
  const reedMat = new THREE.MeshStandardMaterial({ color: '#5c7c41', roughness: 0.9, metalness: 0 });
  mats.attachWindSway(reedMat, 0.72);
  mats.materials.push(reedMat);
  const reedCount = 46;
  const reeds = new THREE.InstancedMesh(reedGeo, reedMat, reedCount);
  for (let i = 0; i < reedCount; i++) {
    const side = i < 24 ? (i * 0.12 - 1.45) : (i * 0.12 - 1.45 + Math.PI);
    const rr = 0.9 + ((i * 5) % 4) * 0.04;
    const sy = 0.75 + ((i * 13) % 5) * 0.16;
    dummy.position.set(px + Math.cos(side) * rx * rr, 0.08, pz + Math.sin(side) * rz * rr);
    dummy.rotation.set(((i % 3) - 1) * 0.08, i * 1.1, ((i % 4) - 1.5) * 0.06);
    dummy.scale.set(1, sy, 1);
    dummy.updateMatrix();
    reeds.setMatrixAt(i, dummy.matrix);
  }
  reeds.computeBoundingSphere();
  group.add(reeds);

  // Instanced lily pads floating softly on the water
  const padGeo = new THREE.CircleGeometry(0.45, 9, 0.25, Math.PI * 1.85);
  padGeo.rotateX(-Math.PI / 2);
  const padCount = 12;
  const pads = new THREE.InstancedMesh(padGeo, mats.solid('#4b7d42', 0.68, 0), padCount);
  for (let i = 0; i < padCount; i++) {
    const a = i * 2.1;
    const d = 0.28 + ((i * 3) % 5) * 0.12;
    const sc = 0.75 + (i % 4) * 0.22;
    dummy.position.set(px + Math.cos(a) * rx * d, 0.155, pz + Math.sin(a) * rz * d);
    dummy.rotation.set(0, a * 1.3, 0);
    dummy.scale.set(sc, 1, sc);
    dummy.updateMatrix();
    pads.setMatrixAt(i, dummy.matrix);
  }
  pads.computeBoundingSphere();
  group.add(pads);

  // Little arched timber footbridge crossing the eastern edge of the pond in clear view from the highway
  const bx = px + rx * 0.56;
  const bridgeGeos: THREE.BufferGeometry[] = [];
  const segs = 9;
  const spanZ = 9.4;
  for (let i = 0; i < segs; i++) {
    const t = (i / (segs - 1)) - 0.5;
    const zz = pz + t * spanZ;
    const archY = 0.22 + (1 - (t * 2) ** 2) * 1.05;
    const slope = -4 * t * 1.05 / (spanZ * 0.5);
    bridgeGeos.push(prepGeo(unitBox, bx, archY, zz, slope, 0, 0, 1.95, 0.14, spanZ / segs + 0.12));
    if (i % 2 === 0) {
      for (const sx of [-0.88, 0.88]) {
        bridgeGeos.push(prepGeo(unitBox, bx + sx, archY + 0.48, zz, 0, 0, 0, 0.12, 0.96, 0.12));
        if (archY > 0.35) bridgeGeos.push(prepGeo(unitBox, bx + sx, archY * 0.5, zz, 0, 0, 0, 0.14, archY, 0.14));
      }
    }
    if (i < segs - 1) {
      const nt = ((i + 1) / (segs - 1)) - 0.5;
      const ny = 0.22 + (1 - (nt * 2) ** 2) * 1.05;
      const nz = pz + nt * spanZ;
      for (const sx of [-0.88, 0.88]) {
        bridgeGeos.push(prepGeo(unitBox, bx + sx, (archY + ny) * 0.5 + 0.88, (zz + nz) * 0.5, Math.atan2(-(ny - archY), nz - zz), 0, 0, 0.1, 0.09, spanZ / (segs - 1) + 0.08));
      }
    }
  }
  const bridgeMesh = buildMergedMesh(bridgeGeos, mats.solid('#7b5739', 0.86, 0), false, true);
  if (bridgeMesh) group.add(bridgeMesh);

  return {
    group,
    waterMesh,
    reeds,
    setLowMode: (low) => {
      reeds.count = low ? 18 : reedCount;
      pads.visible = !low;
    },
  };
}
