// buildRoofs.ts — Reusable roof geometries (gable, hip, flat-parapet, sawtooth)
import * as THREE from 'three';
import type { MaterialLib } from './materialLib';
import type { BuildingData } from './types';

export { addDoorAssembly, addWindow } from './buildOpenings';

export function addRoof(group: THREE.Group, b: BuildingData, mats: MaterialLib): void {
  const { w, d, wallHeight, roofType, palette } = b;
  const rMat = mats.roof(palette.roof);
  const trimMat = mats.solid(palette.trim, 0.72, 0.06);
  const oh = 0.45;

  if (roofType === 'gable') {
    const peak = Math.min(2.8, d * 0.34);
    const shape = new THREE.Shape();
    shape.moveTo(-d / 2 - oh, 0);
    shape.lineTo(0, peak);
    shape.lineTo(d / 2 + oh, 0);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: w + oh * 2, bevelEnabled: false });
    geo.rotateY(Math.PI / 2);
    geo.translate(-(w + oh * 2) / 2, wallHeight, 0);
    const mesh = new THREE.Mesh(geo, rMat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(w + oh * 2, 0.22, d + oh * 2), trimMat);
    fascia.position.y = wallHeight + 0.04;
    group.add(mesh, fascia);
    return;
  }

  if (roofType === 'hip') {
    const peak = Math.min(2.6, Math.min(w, d) * 0.32);
    const base = new THREE.Mesh(new THREE.BoxGeometry(w + oh * 2, 0.24, d + oh * 2), trimMat);
    base.position.y = wallHeight + 0.05;
    group.add(base);
    const hw = w / 2 + oh; const hd = d / 2 + oh;
    const ridge = Math.max(0.4, (w - d) * 0.48);
    const verts = new Float32Array([
      -hw, 0, hd, hw, 0, hd, ridge, peak, 0,
      -hw, 0, hd, ridge, peak, 0, -ridge, peak, 0,
      hw, 0, -hd, -hw, 0, -hd, -ridge, peak, 0,
      hw, 0, -hd, -ridge, peak, 0, ridge, peak, 0,
      -hw, 0, -hd, -hw, 0, hd, -ridge, peak, 0,
      hw, 0, hd, hw, 0, -hd, ridge, peak, 0,
    ]);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
    const uvs = new Float32Array(verts.length / 3 * 2);
    for (let i = 0; i < verts.length / 3; i++) {
      uvs[i * 2] = (verts[i * 3] + hw) / 5;
      uvs[i * 2 + 1] = (verts[i * 3 + 2] + hd) / 5;
    }
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.computeVertexNormals();
    const hip = new THREE.Mesh(geo, rMat);
    hip.position.y = wallHeight + 0.14;
    hip.castShadow = true;
    hip.receiveShadow = true;
    group.add(hip);
    return;
  }

  if (roofType === 'sawtooth') {
    const bays = 3;
    const bayW = w / bays;
    for (let i = 0; i < bays; i++) {
      const x0 = -w / 2 + i * bayW;
      const shape = new THREE.Shape();
      shape.moveTo(0, 0); shape.lineTo(bayW, 0); shape.lineTo(bayW, 1.9); shape.closePath();
      const geo = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false });
      geo.translate(x0, wallHeight, -d / 2);
      const m = new THREE.Mesh(geo, rMat);
      m.castShadow = true;
      const glass = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.65, d - 0.5), mats.winCool);
      glass.position.set(x0 + bayW - 0.04, wallHeight + 0.9, 0);
      group.add(m, glass);
    }
    return;
  }

  const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.34, d + 0.4), trimMat);
  cap.position.y = wallHeight + 0.17;
  cap.castShadow = true;
  const deck = new THREE.Mesh(new THREE.BoxGeometry(w - 0.2, 0.18, d - 0.2), rMat);
  deck.position.y = wallHeight + 0.28;
  const pH = 0.55; const pT = 0.26;
  const pMat = mats.wall(b.wallStyle, palette.wall);
  const frontP = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, pH, pT), pMat);
  frontP.position.set(0, wallHeight + 0.34 + pH / 2, d / 2 - pT / 2 + 0.1);
  const backP = frontP.clone(); backP.position.z = -d / 2 + pT / 2 - 0.1;
  const leftP = new THREE.Mesh(new THREE.BoxGeometry(pT, pH, d + 0.2), pMat);
  leftP.position.set(-w / 2 + pT / 2 - 0.1, wallHeight + 0.34 + pH / 2, 0);
  const rightP = leftP.clone(); rightP.position.x = w / 2 - pT / 2 + 0.1;
  group.add(cap, deck, frontP, backP, leftP, rightP);
}
