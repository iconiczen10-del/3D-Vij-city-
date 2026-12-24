// buildCivic.ts — Distinct multi-part builders for Vij Mart, Vij Bank, Vij Town School, and Vij Hospital
import * as THREE from 'three';
import { createAwningTex, createCrossTex } from './texDetails';
import { addDoorAssembly, addRoof, addWindow } from './buildRoofs';
import type { MaterialLib } from './materialLib';
import type { BuildingData } from './types';

function addBaseBody(g: THREE.Group, b: BuildingData, mats: MaterialLib): void {
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.36, 0.4, b.d + 0.36), mats.concrete);
  plinth.position.y = 0.2;
  plinth.receiveShadow = true;
  const body = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.wallHeight, b.d), mats.wall(b.wallStyle, b.palette.wall));
  body.position.y = b.wallHeight / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(plinth, body);
  addRoof(g, b, mats);
}

export function buildCivicMesh(b: BuildingData, mats: MaterialLib): THREE.Group {
  const g = new THREE.Group();
  g.position.set(b.x, 0, b.z);
  g.rotation.y = b.rotY;
  const { w, d, wallHeight, palette } = b;
  addBaseBody(g, b, mats);

  if (b.kind === 'mart') {
    // Vij Mart: wide shopfront glazing, striped awning, big fascia sign, rooftop AC unit
    const awningT = createAwningTex(palette.accent, '#f5efe4');
    mats.textures.push(awningT);
    const awningMat = new THREE.MeshStandardMaterial({ map: awningT, roughness: 0.78 });
    mats.materials.push(awningMat);
    const awning = new THREE.Mesh(new THREE.BoxGeometry(w - 0.8, 0.14, 1.55), awningMat);
    awning.position.set(0, 3.0, d / 2 + 0.74);
    awning.rotation.x = 0.28;
    awning.castShadow = true;
    g.add(awning);
    addDoorAssembly(g, d, 2.2, 2.55, palette.door, palette.trim, mats, false);
    addWindow(g, -4.1, 1.75, d / 2 + 0.02, 0, 3.2, 2.0, mats, 'warm', '#2d3740');
    addWindow(g, 4.1, 1.75, d / 2 + 0.02, 0, 3.2, 2.0, mats, 'warm', '#2d3740');
    const sign = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.25, 0.22), mats.sign('VIJ MART', palette.accent, '#f9f5eb'));
    sign.position.set(0, 4.15, d / 2 + 0.18);
    g.add(sign);
    const ac = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.9, 1.6), mats.galvMetal);
    ac.position.set(-2.5, wallHeight + 0.75, -1.5);
    g.add(ac);
    return g;
  }

  if (b.kind === 'bank') {
    // Vij Bank: neoclassical columns, pediment triangle, gilded fascia sign
    const colMat = mats.solid('#dfd8ca', 0.65, 0.05);
    [-4.8, -2.4, 2.4, 4.8].forEach((cx) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, wallHeight - 0.4, 12), colMat);
      col.position.set(cx, wallHeight / 2, d / 2 + 0.55);
      col.castShadow = true;
      g.add(col);
    });
    const porticoTop = new THREE.Mesh(new THREE.BoxGeometry(w - 0.6, 0.6, 1.5), colMat);
    porticoTop.position.set(0, wallHeight + 0.1, d / 2 + 0.48);
    g.add(porticoTop);
    const pedShape = new THREE.Shape();
    pedShape.moveTo(-w / 2 - 0.1, 0);
    pedShape.lineTo(0, 2.1);
    pedShape.lineTo(w / 2 + 0.1, 0);
    pedShape.closePath();
    const pedGeo = new THREE.ExtrudeGeometry(pedShape, { depth: 1.4, bevelEnabled: false });
    pedGeo.translate(0, wallHeight + 0.4, d / 2 - 0.1);
    const ped = new THREE.Mesh(pedGeo, colMat);
    ped.castShadow = true;
    g.add(ped);
    addDoorAssembly(g, d, 2.1, 2.8, palette.door, palette.accent, mats, false);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(5.8, 1.15, 0.16), mats.sign('VIJ BANK', '#26333d', '#e4c986'));
    sign.position.set(0, 5.4, d / 2 + 0.25);
    g.add(sign);
    [-4.2, -1.6, 1.6, 4.2].forEach((wx) => addWindow(g, wx, 5.6, d / 2 + 0.02, 0, 1.2, 1.6, mats, 'cool', '#b8ad99'));
    [-4.2, 4.2].forEach((wx) => addWindow(g, wx, 2.2, d / 2 + 0.02, 0, 1.2, 1.6, mats, 'cool', '#b8ad99'));
    return g;
  }

  if (b.kind === 'school') {
    // Vij Town School: brick facade, portico, clock gable, flagpole, classroom window grid
    const sign = new THREE.Mesh(new THREE.BoxGeometry(7.8, 1.35, 0.18), mats.sign('VIJ TOWN SCHOOL', palette.accent, '#f4f0e6'));
    sign.position.set(0, 6.2, d / 2 + 0.22);
    g.add(sign);
    addDoorAssembly(g, d, 2.6, 2.7, palette.door, palette.trim, mats, true, palette.accent);
    // School bell/clock turret
    const turret = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.2, 2.6), mats.solid(palette.trim, 0.72, 0.05));
    turret.position.set(0, wallHeight + 2.1, d * 0.1);
    turret.castShadow = true;
    const tCap = new THREE.Mesh(new THREE.ConeGeometry(2.3, 1.5, 4), mats.roof(palette.roof));
    tCap.rotation.y = Math.PI / 4;
    tCap.position.set(0, wallHeight + 3.9, d * 0.1);
    const clockFace = new THREE.Mesh(new THREE.CircleGeometry(0.68, 16), mats.solid('#f5f1e6', 0.4, 0.05));
    clockFace.position.set(0, wallHeight + 2.2, d * 0.1 + 1.32);
    g.add(turret, tCap, clockFace);
    for (let f = 0; f < 2; f++) {
      for (const wx of [-9.2, -6.4, -3.6, 3.6, 6.4, 9.2]) {
        addWindow(g, wx, f * 3.7 + 2.0, d / 2 + 0.02, 0, 1.65, 1.55, mats, f === 1 ? 'cool' : 'warm', palette.trim);
      }
      for (const wx of [-8, -4, 0, 4, 8]) {
        addWindow(g, wx, f * 3.7 + 2.0, -d / 2 - 0.02, Math.PI, 1.65, 1.55, mats, 'cool', palette.trim);
      }
    }
    // Courtyard flagpole in front
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 7.6, 8), mats.galvMetal);
    pole.position.set(0, 3.8, d / 2 + 6.2);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.9, 0.04), mats.solid('#2f6485', 0.85, 0));
    flag.position.set(0.75, 7.0, d / 2 + 6.2);
    g.add(pole, flag);
    return g;
  }

  // Vij Hospital: white medical wing, teal accent band, red cross emblem, emergency canopy
  const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.55, d + 0.16), mats.solid(palette.accent, 0.5, 0.15));
  band.position.y = 3.55;
  g.add(band);
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.35, 3.1), mats.solid('#dde3e7', 0.5, 0.2));
  canopy.position.set(0, 3.4, d / 2 + 1.55);
  canopy.castShadow = true;
  g.add(canopy);
  [-2.8, 2.8].forEach((cx) => {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 3.3, 8), mats.galvMetal);
    pillar.position.set(cx, 1.65, d / 2 + 2.85);
    g.add(pillar);
  });
  addDoorAssembly(g, d, 2.8, 2.7, palette.door, '#dce3e7', mats, false);
  const sign = new THREE.Mesh(new THREE.BoxGeometry(6.6, 1.35, 0.18), mats.sign('VIJ HOSPITAL', palette.accent, '#f5f8fa'));
  sign.position.set(0, 9.1, d / 2 + 0.22);
  g.add(sign);
  const crossT = createCrossTex();
  mats.textures.push(crossT);
  const crossM = new THREE.MeshStandardMaterial({ map: crossT, emissiveMap: crossT, emissive: '#ff5252', emissiveIntensity: 0.25, roughness: 0.35 });
  mats.materials.push(crossM);
  const cross = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.7, 0.16), crossM);
  cross.position.set(4.8, 9.1, d / 2 + 0.22);
  g.add(cross);
  for (let f = 0; f < 3; f++) {
    for (const wx of [-8.2, -5.6, -3.0, 3.0, 5.6, 8.2]) {
      if (f === 0 && Math.abs(wx) < 3.5) continue;
      addWindow(g, wx, f * 3.6 + 1.9, d / 2 + 0.02, 0, 1.55, 1.45, mats, f < 2 ? 'cool' : 'off', '#c3ced4');
    }
    for (const wx of [-7.5, -3.8, 0, 3.8, 7.5]) {
      addWindow(g, wx, f * 3.6 + 1.9, -d / 2 - 0.02, Math.PI, 1.55, 1.45, mats, 'cool', '#c3ced4');
    }
  }
  return g;
}
