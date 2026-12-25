// buildVmc.ts — Exterior architecture for Vij Municipal Corp. HQ, Public Works Dept., and expansion shops
import * as THREE from 'three';
import { addRoof } from './buildRoofs';
import { createAwningTex } from './texDetails';
import type { MaterialLib } from './materialLib';
import type { BuildingData } from './types';

function addBox(
  g: THREE.Group, w: number, h: number, d: number, x: number, y: number, z: number,
  mat: THREE.Material, castShadow = false, receiveShadow = false,
): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = castShadow;
  m.receiveShadow = receiveShadow;
  g.add(m);
  return m;
}

export function buildVmcMesh(b: BuildingData, mats: MaterialLib): THREE.Group {
  const g = new THREE.Group();
  g.position.set(b.x, 0, b.z);
  g.rotation.y = b.rotY;
  const { w, d, wallHeight, palette } = b;
  addRoof(g, b, mats);

  // Entry apron step
  addBox(g, b.door.width + 2.2, 0.12, 1.0, 0, 0.06, d / 2 + 0.45, mats.concrete, false, true);

  if (b.kind === 'vmc_hq') {
    const pilMat = mats.solid('#d7d1c3', 0.65, 0.05);
    const tealMat = mats.solid(palette.accent, 0.48, 0.18);
    // Stone pilasters framing facade & doorway
    for (const px of [-w * 0.44, -w * 0.24, -2.1, 2.1, w * 0.24, w * 0.44]) {
      addBox(g, 0.56, wallHeight, 0.34, px, wallHeight * 0.5, d / 2 + 0.14, pilMat, true);
    }
    // Mid-height teal civic band & roof cornice
    addBox(g, w + 0.32, 0.34, 0.22, 0, 3.9, d / 2 + 0.11, tealMat);
    addBox(g, w + 0.32, 0.34, 0.22, 0, 3.9, -d / 2 - 0.11, tealMat);
    addBox(g, w + 0.7, 0.44, d + 0.7, 0, wallHeight + 0.12, 0, pilMat, true);
    // Prominent entrance portico canopy + twin steel pillars
    addBox(g, 7.0, 0.28, 2.55, 0, 3.25, d / 2 + 1.28, mats.solid('#e7e4dc', 0.52, 0.15), true);
    addBox(g, 7.12, 0.14, 2.66, 0, 3.44, d / 2 + 1.28, tealMat);
    for (const cx of [-2.95, 2.95]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 3.18, 10), mats.galvMetal);
      col.position.set(cx, 1.59, d / 2 + 2.25);
      g.add(col);
    }
    // VMC HQ signage & civic crest
    addBox(g, 8.6, 1.25, 0.22, 0, wallHeight - 0.55, d / 2 + 0.2, mats.sign('VIJ MUNICIPAL CORP. HQ', palette.accent, '#f7f4ec'));
    addBox(g, 4.6, 0.62, 0.16, 0, 3.95, d / 2 + 0.2, mats.sign('CIVIC SERVICES', '#243a4d', '#e6c478'));
    // Rooftop parapet trim & side flagpole (off the entry path)
    addBox(g, 2.2, 0.85, 1.5, -w * 0.28, wallHeight + 0.78, -d * 0.18, mats.galvMetal);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, 8.2, 8), mats.galvMetal);
    pole.position.set(w * 0.44, 4.1, d / 2 + 2.1);
    const flag = addBox(g, 1.6, 0.92, 0.04, w * 0.44 + 0.8, 7.45, d / 2 + 2.1, tealMat);
    flag.castShadow = false;
    g.add(pole);
    return g;
  }

  // VMC Public Works Department (vmc_pwd)
  const trimMat = mats.solid(palette.trim, 0.68, 0.2);
  const accentMat = mats.solid(palette.accent, 0.58, 0.15);
  // Service bay roller shutters on flanking sides of main door
  for (const bx of [-5.2, 5.2]) {
    addBox(g, 3.4, 3.05, 0.12, bx, 1.52, d / 2 + 0.06, mats.darkMetal);
    for (let r = 0; r < 5; r++) {
      addBox(g, 3.24, 0.06, 0.05, bx, 0.45 + r * 0.55, d / 2 + 0.13, mats.galvMetal);
    }
    addBox(g, 3.6, 0.24, 0.12, bx, 3.16, d / 2 + 0.09, mats.hazard);
  }
  // Yellow safety band & front canopy
  addBox(g, w + 0.18, 0.3, 0.1, 0, 3.55, d / 2 + 0.05, accentMat);
  addBox(g, 5.2, 0.22, 1.9, 0, 2.95, d / 2 + 0.95, trimMat, true);
  addBox(g, 8.4, 1.08, 0.2, 0, 4.02, d / 2 + 0.16, mats.sign('VMC PUBLIC WORKS DEPT.', '#2e373f', '#f4c868'));
  // Rooftop exhaust vents
  for (const vx of [-4.0, 3.8]) {
    const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.72, 10), mats.galvMetal);
    vent.position.set(vx, wallHeight + 0.55, -1.6);
    g.add(vent);
  }
  return g;
}

export function buildExpansionShopMesh(b: BuildingData, mats: MaterialLib): THREE.Group {
  const g = new THREE.Group();
  g.position.set(b.x, 0, b.z);
  g.rotation.y = b.rotY;
  const { w, d, palette } = b;
  addRoof(g, b, mats);

  addBox(g, b.door.width + 1.4, 0.08, 0.75, 0, 0.04, d / 2 + 0.34, mats.concrete, false, true);

  const label = b.kind === 'bakery' ? 'CORNER BAKERY' : b.kind === 'hardware' ? 'VIJ HARDWARE' : 'EAST PHARMACY';
  const awningT = createAwningTex(palette.accent, '#f6f1e7');
  mats.textures.push(awningT);
  const awningMat = new THREE.MeshStandardMaterial({ map: awningT, roughness: 0.78 });
  mats.materials.push(awningMat);
  const awning = addBox(g, w - 0.9, 0.14, 1.45, 0, 2.85, d / 2 + 0.68, awningMat, true);
  awning.rotation.x = 0.28;
  addBox(g, Math.min(w - 0.8, 6.2), 1.02, 0.2, 0, 3.55, d / 2 + 0.14, mats.sign(label, palette.accent, '#f8f5ee'));
  if (b.kind === 'pharmacy') {
    const crossMat = mats.solid('#2e9e68', 0.45, 0.1);
    addBox(g, 0.72, 0.22, 0.1, w * 0.38, 3.55, d / 2 + 0.22, crossMat);
    addBox(g, 0.22, 0.72, 0.1, w * 0.38, 3.55, d / 2 + 0.22, crossMat);
  }
  return g;
}
