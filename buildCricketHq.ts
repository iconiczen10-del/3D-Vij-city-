// buildCricketHq.ts — Unique Vij Cricket Board HQ: curved glass front, cricket-ball dome with seam, and bat-shaped tower
import * as THREE from 'three';
import type { MaterialLib } from './materialLib';
import type { BuildingData } from './types';

function makeSignTexture(title: string, subtitle: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 96;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#15472c'; ctx.fillRect(0, 0, 512, 96);
  ctx.strokeStyle = '#d4b878'; ctx.lineWidth = 4; ctx.strokeRect(4, 4, 504, 88);
  ctx.fillStyle = '#f5f2ea'; ctx.textAlign = 'center';
  ctx.font = 'bold 29px system-ui, sans-serif'; ctx.fillText(title, 256, 46);
  ctx.font = '600 17px system-ui, sans-serif'; ctx.fillStyle = '#e8d7a8'; ctx.fillText(subtitle, 256, 75);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildCricketHqMesh(b: BuildingData, mats: MaterialLib): THREE.Group {
  const g = new THREE.Group();
  g.name = 'vij_cricket_board_hq';
  g.position.set(b.x, 0, b.z);
  g.rotation.y = b.rotY;

  const accentMat = mats.solid('#15472c', 0.54, 0.14);
  const trimMat = mats.solid('#d9d4c6', 0.6, 0.08);
  const roofMat = mats.solid('#26323a', 0.7, 0.12);
  const ballMat = mats.solid('#9e1b20', 0.34, 0.14); // glossy crimson cricket ball
  const seamMat = mats.solid('#f8fafc', 0.62, 0.05); // raised white seam stitching
  const willowMat = mats.solid('#d8b06d', 0.64, 0.05); // cricket bat willow blade
  const gripMat = mats.solid('#1d4ed8', 0.55, 0.1);
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#8bd0ea', roughness: 0.08, metalness: 0.35, transparent: true, opacity: 0.44,
  });

  // Stepped ground plinth & roof deck
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(b.w + 1.0, 0.28, b.d + 1.2), trimMat);
  plinth.position.set(0, 0.14, 0.2); plinth.receiveShadow = true; g.add(plinth);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.5, 0.38, b.d + 0.5), roofMat);
  roof.position.set(0, b.wallHeight + 0.18, 0); roof.castShadow = true; roof.receiveShadow = true; g.add(roof);

  // Curved glass front atrium facing Stadium Plaza
  const arcR = 5.8;
  const arcGlass = new THREE.Mesh(new THREE.CylinderGeometry(arcR, arcR, b.wallHeight - 0.15, 20, 1, true, -Math.PI * 0.42, Math.PI * 0.84), glassMat);
  arcGlass.position.set(0, b.wallHeight / 2, b.d / 2 - 2.1); g.add(arcGlass);
  const arcBase = new THREE.Mesh(new THREE.CylinderGeometry(arcR + 0.12, arcR + 0.2, 0.4, 20, 1, false, -Math.PI * 0.45, Math.PI * 0.9), accentMat);
  arcBase.position.set(0, 0.35, b.d / 2 - 2.1); g.add(arcBase);
  const arcCap = new THREE.Mesh(new THREE.CylinderGeometry(arcR + 0.24, arcR + 0.14, 0.34, 20, 1, false, -Math.PI * 0.45, Math.PI * 0.9), trimMat);
  arcCap.position.set(0, b.wallHeight + 0.1, b.d / 2 - 2.1); g.add(arcCap);
  for (let i = -3; i <= 3; i++) {
    const ang = i * 0.36;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.16, b.wallHeight, 0.22), accentMat);
    rib.position.set(Math.sin(ang) * arcR, b.wallHeight / 2, b.d / 2 - 2.1 + Math.cos(ang) * arcR);
    rib.rotation.y = ang; g.add(rib);
  }

  // Iconic rooftop Cricket-Ball Dome with tilted raised white seam
  const domeGrp = new THREE.Group();
  domeGrp.position.set(-1.6, b.wallHeight + 0.4, -0.5);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(3.4, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.56), ballMat);
  dome.castShadow = true; domeGrp.add(dome);
  const seam = new THREE.Mesh(new THREE.TorusGeometry(3.43, 0.11, 8, 36, Math.PI * 1.15), seamMat);
  seam.rotation.set(0.35, 0.42, 0.28); domeGrp.add(seam);
  const seam2 = new THREE.Mesh(new THREE.TorusGeometry(3.43, 0.09, 6, 32, Math.PI * 1.12), seamMat);
  seam2.rotation.set(0.45, 0.42, 0.28); domeGrp.add(seam2);
  g.add(domeGrp);

  // Iconic Bat-Shaped Tower rising beside the dome (blade + shoulders + handle + grip)
  const batGrp = new THREE.Group();
  batGrp.position.set(b.w / 2 - 2.1, b.wallHeight + 0.3, -1.6);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(2.35, 8.6, 0.72), willowMat);
  blade.position.y = 4.3; blade.castShadow = true; batGrp.add(blade);
  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.55, 8.2, 0.96), willowMat);
  spine.position.set(0, 4.15, 0.12); batGrp.add(spine);
  const shoulder = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 1.18, 1.3, 4), willowMat);
  shoulder.rotation.y = Math.PI / 4; shoulder.scale.set(1.0, 1.0, 0.42); shoulder.position.y = 9.25; batGrp.add(shoulder);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 3.6, 12), gripMat);
  handle.position.y = 11.4; handle.castShadow = true; batGrp.add(handle);
  for (let i = 0; i < 4; i++) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.05, 6, 16), seamMat);
    band.rotation.x = Math.PI / 2; band.position.y = 10.2 + i * 0.72; batGrp.add(band);
  }
  g.add(batGrp);

  // Roof fascia sign overlooking Stadium Approach
  const signTex = makeSignTexture('VIJ CRICKET BOARD HQ', 'ADMINISTRATION  •  MUSEUM  •  DATA CENTRE');
  const sign = new THREE.Mesh(new THREE.BoxGeometry(8.8, 1.32, 0.22), new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.45 }));
  sign.position.set(0, b.wallHeight + 1.08, b.d / 2 + 0.32); g.add(sign);

  // Mid-floor emerald belt
  const belt = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.2, 0.24, b.d + 0.2), accentMat);
  belt.position.set(0, b.floorHeight, 0); g.add(belt);
  return g;
}
