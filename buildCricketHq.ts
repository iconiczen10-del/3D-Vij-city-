// buildCricketHq.ts — Exterior architectural shell, chairman glass balcony, parapet, and fascia signage for Vij Cricket Board HQ
import * as THREE from 'three';
import type { MaterialLib } from './materialLib';
import type { BuildingData } from './types';

function makeSignTexture(title: string, subtitle: string, bg: string, fg: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 96;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 512, 96);
  ctx.strokeStyle = '#d4b878'; ctx.lineWidth = 4; ctx.strokeRect(4, 4, 504, 88);
  ctx.fillStyle = fg; ctx.textAlign = 'center';
  ctx.font = 'bold 30px system-ui, sans-serif'; ctx.fillText(title, 256, 46);
  ctx.font = '600 18px system-ui, sans-serif'; ctx.fillStyle = '#e8d7a8'; ctx.fillText(subtitle, 256, 75);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildCricketHqMesh(b: BuildingData, mats: MaterialLib): THREE.Group {
  const g = new THREE.Group();
  g.position.set(b.x, 0, b.z);
  g.rotation.y = b.rotY;

  const accentMat = mats.solid(b.palette.accent, 0.56, 0.14);
  const trimMat = mats.solid(b.palette.trim, 0.62, 0.1);
  const roofMat = mats.solid(b.palette.roof, 0.72, 0.08);
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#b8dce8', roughness: 0.12, metalness: 0.25, transparent: true, opacity: 0.42,
  });

  // Ground plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.6, 0.22, b.d + 0.6), trimMat);
  plinth.position.set(0, 0.11, 0);
  plinth.receiveShadow = true;
  g.add(plinth);

  // Roof deck & parapet
  const roof = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.4, 0.36, b.d + 0.4), roofMat);
  roof.position.set(0, b.wallHeight + 0.16, 0);
  roof.castShadow = true; roof.receiveShadow = true;
  g.add(roof);

  const parapetH = 0.72;
  const px = b.w / 2 + 0.12;
  const pz = b.d / 2 + 0.12;
  for (const [x, z, sx, sz] of [
    [0, pz, b.w + 0.45, 0.28], [0, -pz, b.w + 0.45, 0.28],
    [px, 0, 0.28, b.d + 0.45], [-px, 0, 0.28, b.d + 0.45],
  ] as Array<[number, number, number, number]>) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(sx, parapetH, sz), accentMat);
    p.position.set(x, b.wallHeight + 0.66, z);
    g.add(p);
  }

  // Front entrance canopy & vertical emerald pilasters
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.26, 2.5), accentMat);
  canopy.position.set(0, 3.45, b.d / 2 + 1.25);
  canopy.castShadow = true;
  g.add(canopy);
  for (const cx of [-3.35, 3.35]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.26, 3.45, 0.26), trimMat);
    col.position.set(cx, 1.72, b.d / 2 + 2.3);
    g.add(col);
  }

  // Chairman's first-floor glass balcony overlooking Stadium Plaza
  const balBase = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.22, 1.85), trimMat);
  balBase.position.set(-5.6, b.floorHeight + 0.08, b.d / 2 + 0.92);
  g.add(balBase);
  const balGlass = new THREE.Mesh(new THREE.BoxGeometry(6.7, 1.05, 0.06), glassMat);
  balGlass.position.set(-5.6, b.floorHeight + 0.72, b.d / 2 + 1.8);
  g.add(balGlass);
  const balRail = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.08, 0.12), accentMat);
  balRail.position.set(-5.6, b.floorHeight + 1.26, b.d / 2 + 1.8);
  g.add(balRail);

  // Roof fascia sign facing Stadium Approach plaza
  const signTex = makeSignTexture('VIJ CRICKET BOARD HQ', 'ADMINISTRATION  •  MUSEUM  •  DATA CENTRE', '#15472c', '#f5f2ea');
  const signMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.45, metalness: 0.08 });
  const sign = new THREE.Mesh(new THREE.BoxGeometry(8.8, 1.38, 0.2), signMat);
  sign.position.set(0, b.wallHeight + 1.22, b.d / 2 + 0.18);
  g.add(sign);

  // Green belt accent stripe between floors
  const belt = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.18, 0.22, b.d + 0.18), accentMat);
  belt.position.set(0, b.floorHeight, 0);
  g.add(belt);

  // Rooftop HVAC & cooling unit above Data Centre
  const hvac = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.15, 2.0), mats.galvMetal);
  hvac.position.set(5.5, b.wallHeight + 0.92, -3.2);
  g.add(hvac);

  return g;
}
