// rubbleBuilder.ts — Generates low permanent stone/brick rubble mounds for collapsed buildings
import * as THREE from 'three';
import type { BuildingData } from './types';

export function buildRubbleMound(b: BuildingData, matStone: THREE.Material, matBrick: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  g.position.set(b.x, 0, b.z);
  g.rotation.y = b.rotY;
  const baseGeo = new THREE.BoxGeometry(b.w * 0.94, 0.52, b.d * 0.94);
  const base = new THREE.Mesh(baseGeo, matStone);
  base.position.y = 0.22;
  base.receiveShadow = true;
  g.add(base);

  const count = Math.min(18, Math.max(8, Math.round((b.w * b.d) / 9)));
  const chunkGeo = new THREE.DodecahedronGeometry(0.65, 0);
  for (let i = 0; i < count; i++) {
    const px = (((i * 73) % 100) / 100 - 0.5) * (b.w * 0.82);
    const pz = (((i * 41) % 100) / 100 - 0.5) * (b.d * 0.82);
    const m = new THREE.Mesh(chunkGeo, i % 2 === 0 ? matBrick : matStone);
    const sx = 0.8 + ((i * 19) % 10) * 0.14;
    const sy = 0.45 + ((i * 13) % 7) * 0.12;
    const sz = 0.8 + ((i * 29) % 10) * 0.14;
    m.scale.set(sx, sy, sz);
    m.position.set(px, 0.28 + sy * 0.35, pz);
    m.rotation.set(i * 0.7, i * 1.1, i * 0.4);
    m.receiveShadow = true;
    g.add(m);
  }
  return g;
}
