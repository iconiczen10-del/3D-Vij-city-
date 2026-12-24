// buildCommercial.ts — Exterior trim, solar panels, pilasters, crown, and loading bay over hollow shells
import * as THREE from 'three';
import { addRoof } from './buildRoofs';
import type { MaterialLib } from './materialLib';
import type { BuildingData } from './types';

export function buildCommercialMesh(b: BuildingData, mats: MaterialLib): THREE.Group {
  const g = new THREE.Group();
  g.position.set(b.x, 0, b.z);
  g.rotation.y = b.rotY;
  const { w, d, wallHeight, palette } = b;
  addRoof(g, b, mats);

  const step = new THREE.Mesh(new THREE.BoxGeometry(b.door.width + 1.2, 0.06, 0.65), mats.concrete);
  step.position.set(0, 0.03, d / 2 + 0.3);
  g.add(step);

  if (b.kind === 'vijtech') {
    for (let f = 0; f < 3; f++) {
      const fy = (f + 1) * b.floorHeight - 0.18;
      const fb = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.22, 0.1), mats.solid(palette.accent, 0.35, 0.55));
      fb.position.set(0, fy, d / 2 + 0.04);
      const bb = fb.clone(); bb.position.z = -d / 2 - 0.04;
      g.add(fb, bb);
    }
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.18, 1.35), mats.solid(palette.accent, 0.4, 0.5));
    canopy.position.set(0, 2.95, d / 2 + 0.68);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.15, 0.18), mats.sign('VIJTECH', '#1e2c36', '#7fd4e6'));
    sign.position.set(0, wallHeight - 0.75, d / 2 + 0.18);
    g.add(canopy, sign);
    const solarMat = mats.solid('#203852', 0.2, 0.75);
    for (let i = -1; i <= 1; i++) {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.08, 1.7), solarMat);
      sp.position.set(i * 3.4, wallHeight + 0.95, 0);
      sp.rotation.x = 0.28;
      g.add(sp);
    }
    return g;
  }

  if (b.kind === 'vij_capital') {
    const pMat = mats.solid(palette.trim, 0.52, 0.35);
    for (const px of [-5.8, -2.9, 2.9, 5.8]) {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.42, wallHeight, 0.28), pMat);
      pil.position.set(px, wallHeight / 2, d / 2 + 0.12);
      g.add(pil);
    }
    const crown = new THREE.Mesh(new THREE.BoxGeometry(w - 2.6, 2.1, d - 2.8), mats.wall('stone', '#b8b0a1'));
    crown.position.y = wallHeight + 1.3;
    crown.castShadow = true;
    const crownCap = new THREE.Mesh(new THREE.BoxGeometry(w - 2.2, 0.3, d - 2.4), mats.solid(palette.accent, 0.36, 0.68));
    crownCap.position.y = wallHeight + 2.45;
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.22, 1.4), mats.solid('#3a332a', 0.45, 0.3));
    canopy.position.set(0, 3.0, d / 2 + 0.68);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(6.4, 1.15, 0.18), mats.sign('VIJ CAPITAL', '#2c2924', '#e0be75'));
    sign.position.set(0, 3.85, d / 2 + 0.2);
    g.add(crown, crownCap, canopy, sign);
    return g;
  }

  // Vij Industries: accent band, loading canopy, steel exhaust duct, fascia sign
  const fStripe = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 0.46, 0.08), mats.solid(palette.accent, 0.62, 0.18));
  fStripe.position.set(0, 4.15, d / 2 + 0.04);
  const bay = new THREE.Mesh(new THREE.BoxGeometry(3.4, 3.2, 0.12), mats.galvMetal);
  bay.position.set(5.4, 1.6, d / 2 + 0.08);
  const bayCanopy = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.2, 1.8), mats.darkMetal);
  bayCanopy.position.set(5.4, 3.35, d / 2 + 0.9);
  const duct = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, wallHeight + 2.4, 12), mats.galvMetal);
  duct.position.set(-w / 2 - 0.55, (wallHeight + 2.4) / 2, -2.5);
  duct.castShadow = true;
  const sign = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.25, 0.2), mats.sign('VIJ INDUSTRIES', '#2e3439', '#e6a847'));
  sign.position.set(-1.5, 6.4, d / 2 + 0.16);
  g.add(fStripe, bay, bayCanopy, duct, sign);
  return g;
}
