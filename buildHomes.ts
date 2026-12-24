// buildHomes.ts — Exterior architectural details (roof, chimney, porch canopy, sign, hedges) over hollow home shell
import * as THREE from 'three';
import { addRoof } from './buildRoofs';
import type { MaterialLib } from './materialLib';
import type { BuildingData } from './types';

export function buildHomeMesh(b: BuildingData, mats: MaterialLib): THREE.Group {
  const g = new THREE.Group();
  g.position.set(b.x, 0, b.z);
  g.rotation.y = b.rotY;

  const { w, d, wallHeight, floors, floorHeight, palette } = b;

  // Low perimeter trim step below doorway level so player enters smoothly
  const step = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.06, 0.65), mats.concrete);
  step.position.set(0, 0.03, d / 2 + 0.3);
  step.receiveShadow = true;
  g.add(step);

  // Subtle horizontal belt trim between floors (on exterior face only)
  for (let f = 1; f < floors; f++) {
    const fy = f * floorHeight;
    const t = 0.09;
    const fBand = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 0.15, t), mats.solid(palette.trim, 0.72, 0.04));
    fBand.position.set(0, fy, d / 2 + 0.03);
    const bBand = fBand.clone(); bBand.position.z = -d / 2 - 0.03;
    const lBand = new THREE.Mesh(new THREE.BoxGeometry(t, 0.15, d + 0.14), mats.solid(palette.trim, 0.72, 0.04));
    lBand.position.set(-w / 2 - 0.03, fy, 0);
    const rBand = lBand.clone(); rBand.position.x = w / 2 + 0.03;
    g.add(fBand, bBand, lBand, rBand);
  }

  addRoof(g, b, mats);

  // Chimney on pitched homes
  if (b.roofType === 'gable' || b.roofType === 'hip') {
    const chim = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.9, 0.75), mats.wall('brick', '#7d4a3c'));
    chim.position.set(w * 0.28, wallHeight + 1.45, -d * 0.18);
    chim.castShadow = true;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.16, 0.92), mats.concrete);
    cap.position.set(w * 0.28, wallHeight + 2.46, -d * 0.18);
    g.add(chim, cap);
  }

  // Front porch canopy & exterior porch light
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.11, 0.95), mats.solid(palette.accent, 0.7, 0.1));
  canopy.position.set(0, 2.45, d / 2 + 0.46);
  canopy.rotation.x = 0.18;
  canopy.castShadow = true;
  const porchLight = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.18), mats.lampBulb);
  porchLight.position.set(0.98, 2.15, d / 2 + 0.12);
  g.add(canopy, porchLight);

  // Exterior nameplate above porch
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.5, 0.08),
    mats.sign(b.name, palette.accent, '#f7f4ec'),
  );
  sign.position.set(0, 2.86, d / 2 + 0.08);
  g.add(sign);

  // Decorative low shrubs flanking front step
  const hedgeMat = mats.solid('#496a39', 0.92, 0.0);
  const bushL = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.62, 0.65), hedgeMat);
  bushL.position.set(-1.65, 0.31, d / 2 + 0.4);
  const bushR = bushL.clone();
  bushR.position.x = 1.65;
  g.add(bushL, bushR);

  return g;
}
