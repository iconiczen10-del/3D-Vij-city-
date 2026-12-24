// buildCivic.ts — Exterior landmarks (roofs, awnings, columns, signs, cross, flagpole) over hollow civic shells
import * as THREE from 'three';
import { createAwningTex, createCrossTex } from './texDetails';
import { addRoof } from './buildRoofs';
import type { MaterialLib } from './materialLib';
import type { BuildingData } from './types';

export function buildCivicMesh(b: BuildingData, mats: MaterialLib): THREE.Group {
  const g = new THREE.Group();
  g.position.set(b.x, 0, b.z);
  g.rotation.y = b.rotY;
  const { w, d, wallHeight, palette } = b;
  addRoof(g, b, mats);

  const step = new THREE.Mesh(new THREE.BoxGeometry(b.door.width + 1.4, 0.06, 0.7), mats.concrete);
  step.position.set(0, 0.03, d / 2 + 0.32);
  step.receiveShadow = true;
  g.add(step);

  if (b.kind === 'mart') {
    const awningT = createAwningTex(palette.accent, '#f5efe4');
    mats.textures.push(awningT);
    const awningMat = new THREE.MeshStandardMaterial({ map: awningT, roughness: 0.78 });
    mats.materials.push(awningMat);
    const awning = new THREE.Mesh(new THREE.BoxGeometry(w - 0.8, 0.14, 1.55), awningMat);
    awning.position.set(0, 3.0, d / 2 + 0.74);
    awning.rotation.x = 0.28;
    awning.castShadow = true;
    const sign = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.25, 0.22), mats.sign('VIJ MART', palette.accent, '#f9f5eb'));
    sign.position.set(0, 4.15, d / 2 + 0.16);
    const ac = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.9, 1.6), mats.galvMetal);
    ac.position.set(-2.5, wallHeight + 0.75, -1.5);
    g.add(awning, sign, ac);
    return g;
  }

  if (b.kind === 'bank') {
    const colMat = mats.solid('#dfd8ca', 0.65, 0.05);
    [-4.8, -2.4, 2.4, 4.8].forEach((cx) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, wallHeight - 0.4, 12), colMat);
      col.position.set(cx, wallHeight / 2, d / 2 + 0.62);
      col.castShadow = true;
      g.add(col);
    });
    const porticoTop = new THREE.Mesh(new THREE.BoxGeometry(w - 0.6, 0.6, 1.5), colMat);
    porticoTop.position.set(0, wallHeight + 0.1, d / 2 + 0.48);
    const pedShape = new THREE.Shape();
    pedShape.moveTo(-w / 2 - 0.1, 0); pedShape.lineTo(0, 2.1); pedShape.lineTo(w / 2 + 0.1, 0); pedShape.closePath();
    const pedGeo = new THREE.ExtrudeGeometry(pedShape, { depth: 1.4, bevelEnabled: false });
    pedGeo.translate(0, wallHeight + 0.4, d / 2 - 0.1);
    const ped = new THREE.Mesh(pedGeo, colMat);
    ped.castShadow = true;
    const sign = new THREE.Mesh(new THREE.BoxGeometry(5.8, 1.15, 0.16), mats.sign('VIJ BANK', '#26333d', '#e4c986'));
    sign.position.set(0, 3.85, d / 2 + 0.18);
    g.add(porticoTop, ped, sign);
    return g;
  }

  if (b.kind === 'school') {
    const sign = new THREE.Mesh(new THREE.BoxGeometry(7.8, 1.35, 0.18), mats.sign('VIJ TOWN SCHOOL', palette.accent, '#f4f0e6'));
    sign.position.set(0, 3.85, d / 2 + 0.16);
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.18, 1.5), mats.solid(palette.accent, 0.65, 0.1));
    canopy.position.set(0, 2.85, d / 2 + 0.72);
    const turret = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.2, 2.6), mats.solid(palette.trim, 0.72, 0.05));
    turret.position.set(0, wallHeight + 2.1, d * 0.1);
    turret.castShadow = true;
    const tCap = new THREE.Mesh(new THREE.ConeGeometry(2.3, 1.5, 4), mats.roof(palette.roof));
    tCap.rotation.y = Math.PI / 4;
    tCap.position.set(0, wallHeight + 3.9, d * 0.1);
    const clockFace = new THREE.Mesh(new THREE.CircleGeometry(0.68, 16), mats.solid('#f5f1e6', 0.4, 0.05));
    clockFace.position.set(0, wallHeight + 2.2, d * 0.1 + 1.32);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 7.6, 8), mats.galvMetal);
    pole.position.set(0, 3.8, d / 2 + 6.2);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.9, 0.04), mats.solid('#2f6485', 0.85, 0));
    flag.position.set(0.75, 7.0, d / 2 + 6.2);
    g.add(sign, canopy, turret, tCap, clockFace, pole, flag);
    return g;
  }

  // Vij Hospital exterior canopy, teal belt band, sign & glowing cross emblem
  const fBand = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.42, 0.08), mats.solid(palette.accent, 0.5, 0.15));
  fBand.position.set(0, 3.55, d / 2 + 0.04);
  const bBand = fBand.clone(); bBand.position.z = -d / 2 - 0.04;
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.35, 3.1), mats.solid('#dde3e7', 0.5, 0.2));
  canopy.position.set(0, 3.4, d / 2 + 1.55);
  canopy.castShadow = true;
  [-2.8, 2.8].forEach((cx) => {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 3.3, 8), mats.galvMetal);
    pillar.position.set(cx, 1.65, d / 2 + 2.85);
    g.add(pillar);
  });
  const sign = new THREE.Mesh(new THREE.BoxGeometry(6.6, 1.35, 0.18), mats.sign('VIJ HOSPITAL', palette.accent, '#f5f8fa'));
  sign.position.set(0, 9.1, d / 2 + 0.18);
  const crossT = createCrossTex();
  mats.textures.push(crossT);
  const crossM = new THREE.MeshStandardMaterial({ map: crossT, emissiveMap: crossT, emissive: '#ff5252', emissiveIntensity: 0.25, roughness: 0.35 });
  mats.materials.push(crossM);
  const cross = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.7, 0.16), crossM);
  cross.position.set(4.8, 9.1, d / 2 + 0.18);
  g.add(fBand, bBand, canopy, sign, cross);
  return g;
}
