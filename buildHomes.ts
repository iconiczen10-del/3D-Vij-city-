// buildHomes.ts — Multi-part semi-realistic residential house builder for all 14 homes
import * as THREE from 'three';
import { createRng } from './rng';
import { addDoorAssembly, addRoof, addWindow } from './buildRoofs';
import type { MaterialLib } from './materialLib';
import type { BuildingData } from './types';

export function buildHomeMesh(b: BuildingData, mats: MaterialLib): THREE.Group {
  const rng = createRng(b.windowSeed);
  const g = new THREE.Group();
  g.position.set(b.x, 0, b.z);
  g.rotation.y = b.rotY;

  const { w, d, wallHeight, floors, floorHeight, palette } = b;
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.28, 0.36, d + 0.28), mats.concrete);
  plinth.position.y = 0.18;
  plinth.receiveShadow = true;
  g.add(plinth);

  const body = new THREE.Mesh(new THREE.BoxGeometry(w, wallHeight, d), mats.wall(b.wallStyle, palette.wall));
  body.position.y = wallHeight / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Subtle horizontal belt trim between floors
  for (let f = 1; f < floors; f++) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, 0.16, d + 0.12), mats.solid(palette.trim, 0.72, 0.04));
    band.position.y = f * floorHeight;
    g.add(band);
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

  // Front door with porch canopy & twin warm porch light fixture
  addDoorAssembly(g, d, 1.15, 2.2, palette.door, palette.trim, mats, true, palette.accent);
  const porchLight = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.18), mats.lampBulb);
  porchLight.position.set(0.95, 2.15, d / 2 + 0.16);
  g.add(porchLight);

  // Crisp exterior nameplate beside the door
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.52, 0.08),
    mats.sign(b.name, palette.accent, '#f7f4ec'),
  );
  sign.position.set(0, 2.95, d / 2 + 0.12);
  g.add(sign);

  // Front windows (leave center bay clear on ground floor for door)
  const cols = Math.max(2, Math.floor((w - 1.2) / 2.5));
  for (let f = 0; f < floors; f++) {
    const wy = f * floorHeight + floorHeight * 0.52;
    for (let c = 0; c < cols; c++) {
      const wx = -((cols - 1) * 2.4) / 2 + c * 2.4;
      if (f === 0 && Math.abs(wx) < 1.35) continue;
      const lit = rng.chance(0.58) ? 'warm' : 'off';
      addWindow(g, wx, wy, d / 2 + 0.01, 0, 1.12, 1.28, mats, lit, palette.trim);
    }
    // Back windows
    for (let c = 0; c < Math.max(2, cols - 1); c++) {
      const wx = -((Math.max(2, cols - 1) - 1) * 2.6) / 2 + c * 2.6;
      addWindow(g, wx, wy, -d / 2 - 0.01, Math.PI, 1.1, 1.25, mats, rng.chance(0.45) ? 'warm' : 'off', palette.trim);
    }
    // Side windows
    addWindow(g, w / 2 + 0.01, wy, 0, Math.PI / 2, 1.0, 1.2, mats, rng.chance(0.4) ? 'warm' : 'off', palette.trim);
    addWindow(g, -w / 2 - 0.01, wy, 0, -Math.PI / 2, 1.0, 1.2, mats, rng.chance(0.4) ? 'warm' : 'off', palette.trim);
  }

  // Subtle decorative shrubs flanking front step
  const hedgeMat = mats.solid('#496a39', 0.92, 0.0);
  const bushL = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.65, 0.7), hedgeMat);
  bushL.position.set(-1.6, 0.32, d / 2 + 0.42);
  const bushR = bushL.clone();
  bushR.position.x = 1.6;
  g.add(bushL, bushR);

  return g;
}
