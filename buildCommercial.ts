// buildCommercial.ts — Multi-part office and industrial builders for Vijtech, Vij Capital, and Vij Industries
import * as THREE from 'three';
import { addDoorAssembly, addRoof, addWindow } from './buildRoofs';
import type { MaterialLib } from './materialLib';
import type { BuildingData } from './types';

export function buildCommercialMesh(b: BuildingData, mats: MaterialLib): THREE.Group {
  const g = new THREE.Group();
  g.position.set(b.x, 0, b.z);
  g.rotation.y = b.rotY;
  const { w, d, wallHeight, palette } = b;

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.36, 0.38, d + 0.36), mats.concrete);
  plinth.position.y = 0.19;
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, wallHeight, d), mats.wall(b.wallStyle, palette.wall));
  body.position.y = wallHeight / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(plinth, body);
  addRoof(g, b, mats);

  if (b.kind === 'vijtech') {
    // Sleek modern glass-and-charcoal office with horizontal louvers & rooftop solar panels
    for (let f = 0; f < 3; f++) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, 0.24, d + 0.18), mats.solid(palette.accent, 0.35, 0.55));
      strip.position.y = (f + 1) * b.floorHeight - 0.18;
      g.add(strip);
      for (const wx of [-4.2, -1.4, 1.4, 4.2]) {
        if (f === 0 && Math.abs(wx) < 1.8) continue;
        addWindow(g, wx, f * b.floorHeight + 1.8, d / 2 + 0.02, 0, 2.1, 1.85, mats, 'cool', '#27313a');
        addWindow(g, wx, f * b.floorHeight + 1.8, -d / 2 - 0.02, Math.PI, 2.1, 1.85, mats, 'cool', '#27313a');
      }
      addWindow(g, w / 2 + 0.02, f * b.floorHeight + 1.8, 0, Math.PI / 2, 4.2, 1.85, mats, 'cool', '#27313a');
      addWindow(g, -w / 2 - 0.02, f * b.floorHeight + 1.8, 0, -Math.PI / 2, 4.2, 1.85, mats, 'cool', '#27313a');
    }
    addDoorAssembly(g, d, 2.4, 2.7, palette.door, palette.trim, mats, true, palette.accent);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.15, 0.18), mats.sign('VIJTECH', '#1e2c36', '#7fd4e6'));
    sign.position.set(0, wallHeight - 0.75, d / 2 + 0.22);
    g.add(sign);
    // Rooftop solar panel arrays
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
    // 4-story limestone & bronze headquarters with vertical pilasters & penthouse setback crown
    const pMat = mats.solid(palette.trim, 0.52, 0.35);
    for (const px of [-5.8, -2.9, 0, 2.9, 5.8]) {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.42, wallHeight, 0.36), pMat);
      pil.position.set(px, wallHeight / 2, d / 2 + 0.14);
      g.add(pil);
    }
    const crown = new THREE.Mesh(new THREE.BoxGeometry(w - 2.6, 2.1, d - 2.8), mats.wall('stone', '#b8b0a1'));
    crown.position.y = wallHeight + 1.3;
    crown.castShadow = true;
    const crownCap = new THREE.Mesh(new THREE.BoxGeometry(w - 2.2, 0.3, d - 2.4), mats.solid(palette.accent, 0.36, 0.68));
    crownCap.position.y = wallHeight + 2.45;
    g.add(crown, crownCap);
    for (let f = 0; f < 4; f++) {
      for (const wx of [-4.35, -1.45, 1.45, 4.35]) {
        if (f === 0 && Math.abs(wx) < 1.8) continue;
        addWindow(g, wx, f * b.floorHeight + 1.9, d / 2 + 0.02, 0, 1.6, 1.8, mats, f % 2 === 0 ? 'warm' : 'cool', '#575046');
      }
      for (const wx of [-3.8, 0, 3.8]) {
        addWindow(g, wx, f * b.floorHeight + 1.9, -d / 2 - 0.02, Math.PI, 1.8, 1.8, mats, 'warm', '#575046');
      }
    }
    addDoorAssembly(g, d, 2.4, 2.8, palette.door, palette.accent, mats, true, '#3a332a');
    const sign = new THREE.Mesh(new THREE.BoxGeometry(6.4, 1.15, 0.18), mats.sign('VIJ CAPITAL', '#2c2924', '#e0be75'));
    sign.position.set(0, 3.85, d / 2 + 0.25);
    g.add(sign);
    return g;
  }

  // Vij Industries: concrete-and-steel office + sawtooth roof + loading canopy + side steel duct
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.52, d + 0.16), mats.solid(palette.accent, 0.62, 0.18));
  stripe.position.y = 4.15;
  g.add(stripe);
  addDoorAssembly(g, d, 2.4, 2.6, palette.door, palette.trim, mats, true, palette.trim);
  const bay = new THREE.Mesh(new THREE.BoxGeometry(3.4, 3.2, 0.16), mats.galvMetal);
  bay.position.set(5.4, 1.6, d / 2 + 0.05);
  const bayCanopy = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.2, 1.8), mats.darkMetal);
  bayCanopy.position.set(5.4, 3.35, d / 2 + 0.9);
  g.add(bay, bayCanopy);
  const duct = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, wallHeight + 2.4, 12), mats.galvMetal);
  duct.position.set(-w / 2 - 0.55, (wallHeight + 2.4) / 2, -2.5);
  duct.castShadow = true;
  g.add(duct);
  const sign = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.25, 0.2), mats.sign('VIJ INDUSTRIES', '#2e3439', '#e6a847'));
  sign.position.set(-1.5, 6.4, d / 2 + 0.2);
  g.add(sign);
  for (const wx of [-6.2, -3.4, -0.6, 2.2]) {
    addWindow(g, wx, 5.9, d / 2 + 0.02, 0, 1.9, 1.4, mats, 'warm', '#434a50');
  }
  for (const wx of [-6.2, -3.4]) {
    addWindow(g, wx, 2.1, d / 2 + 0.02, 0, 1.9, 1.4, mats, 'warm', '#434a50');
  }
  return g;
}
