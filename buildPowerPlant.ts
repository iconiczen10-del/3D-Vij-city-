// buildPowerPlant.ts — GJ Electricity office and fenced gas plant yard with tanks, pipes, turbine shed, and stack
import * as THREE from 'three';
import { addDoorAssembly, addRoof, addWindow } from './buildRoofs';
import type { MaterialLib } from './materialLib';
import type { BuildingData, TownPlan } from './types';

export function buildPowerPlantMesh(b: BuildingData, plan: TownPlan, mats: MaterialLib): THREE.Group {
  const root = new THREE.Group();

  // 1) GJ Electricity Office Building
  const office = new THREE.Group();
  office.position.set(b.x, 0, b.z);
  office.rotation.y = b.rotY;
  const { w, d, wallHeight, palette } = b;
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.36, d + 0.3), mats.concrete);
  plinth.position.y = 0.18;
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, wallHeight, d), mats.wall(b.wallStyle, palette.wall));
  body.position.y = wallHeight / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  office.add(plinth, body);
  addRoof(office, b, mats);
  const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 0.44, d + 0.14), mats.solid(palette.accent, 0.52, 0.15));
  band.position.y = 3.55;
  office.add(band);
  addDoorAssembly(office, d, 2.0, 2.5, palette.door, palette.trim, mats, true, palette.accent);
  const sign = new THREE.Mesh(new THREE.BoxGeometry(6.2, 1.15, 0.18), mats.sign('GJ ELECTRICITY', '#282e33', '#f2c144'));
  sign.position.set(0, 5.5, d / 2 + 0.2);
  office.add(sign);
  for (const wx of [-3.4, 3.4]) {
    addWindow(office, wx, 2.0, d / 2 + 0.02, 0, 1.6, 1.35, mats, 'warm', '#434b52');
    addWindow(office, wx, 5.3, d / 2 + 0.02, 0, 1.6, 1.35, mats, 'cool', '#434b52');
  }
  addWindow(office, 0, 5.3, d / 2 + 0.02, 0, 1.6, 1.35, mats, 'off', '#434b52');
  root.add(office);

  // 2) Fenced Gas Plant Yard (with open North gate for player walk-through)
  const yd = plan.yard;
  const fH = 2.4;
  const fenceMat = mats.solid('#5d676f', 0.48, 0.65);
  const meshMat = new THREE.MeshStandardMaterial({ color: '#78828a', roughness: 0.55, metalness: 0.65, transparent: true, opacity: 0.48, side: THREE.DoubleSide });
  mats.materials.push(meshMat);

  const addFenceSeg = (x1: number, z1: number, x2: number, z2: number) => {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const angle = Math.atan2(x2 - x1, z2 - z1);
    const fg = new THREE.Group();
    fg.position.set((x1 + x2) / 2, 0, (z1 + z2) / 2);
    fg.rotation.y = angle;
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(len, fH - 0.3), meshMat);
    panel.rotation.y = Math.PI / 2;
    panel.position.y = fH / 2;
    const railTop = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, len), fenceMat);
    railTop.position.y = fH - 0.08;
    const railMid = railTop.clone();
    railMid.position.y = fH * 0.5;
    fg.add(panel, railTop, railMid);
    const posts = Math.max(2, Math.floor(len / 3.8));
    for (let i = 0; i <= posts; i++) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, fH, 6), fenceMat);
      p.position.set(0, fH / 2, -len / 2 + (len * i) / posts);
      fg.add(p);
    }
    root.add(fg);
  };

  const gHalf = yd.gateW / 2;
  addFenceSeg(yd.minX, yd.minZ, yd.gateX - gHalf, yd.minZ);
  addFenceSeg(yd.gateX + gHalf, yd.minZ, yd.maxX, yd.minZ);
  addFenceSeg(yd.minX, yd.minZ, yd.minX, yd.maxZ);
  addFenceSeg(yd.maxX, yd.minZ, yd.maxX, yd.maxZ);
  addFenceSeg(yd.minX, yd.maxZ, yd.maxX, yd.maxZ);

  // Hazard entrance gate sign & bollards
  const gateSign = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.72, 0.14), mats.sign('GAS PLANT YARD', '#d49d27', '#1e2226'));
  gateSign.position.set(yd.gateX, 3.1, yd.minZ);
  const postL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.3, 0.18), mats.darkMetal);
  postL.position.set(yd.gateX - gHalf, 1.65, yd.minZ);
  const postR = postL.clone();
  postR.position.x = yd.gateX + gHalf;
  root.add(gateSign, postL, postR);

  [-2.2, 2.2].forEach((ox) => {
    const boll = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.95, 8), mats.hazard);
    boll.position.set(yd.gateX + ox, 0.475, yd.minZ - 0.8);
    root.add(boll);
  });

  // Twin vertical cylindrical gas storage tanks with domed caps & safety bands
  const tankMat = mats.solid('#cfd5d9', 0.34, 0.58);
  [42.5, 51.5].forEach((tz) => {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.3, 0.5, 18), mats.concrete);
    base.position.set(-61.5, 0.25, tz);
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 2.9, 7.2, 20), tankMat);
    cyl.position.set(-61.5, 4.1, tz);
    cyl.castShadow = true;
    cyl.receiveShadow = true;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(2.9, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), tankMat);
    dome.scale.set(1, 0.42, 1);
    dome.position.set(-61.5, 7.7, tz);
    const bandT = new THREE.Mesh(new THREE.CylinderGeometry(2.94, 2.94, 0.45, 20), mats.hazard);
    bandT.position.set(-61.5, 1.8, tz);
    root.add(base, cyl, dome, bandT);
  });

  // Overhead gas manifold pipe linking tanks to turbine shed
  const pipeA = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 9.2, 10), mats.solid('#d49e2a', 0.4, 0.65));
  pipeA.rotation.x = Math.PI / 2;
  pipeA.position.set(-61.5, 4.6, 47);
  const pipeB = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 9.0, 10), mats.solid('#d49e2a', 0.4, 0.65));
  pipeB.rotation.z = Math.PI / 2;
  pipeB.position.set(-57, 4.6, 44.5);
  root.add(pipeA, pipeB);

  // Turbine generator shed
  const shed = new THREE.Mesh(new THREE.BoxGeometry(6.8, 4.6, 7.6), mats.wall('panel', '#69737b'));
  shed.position.set(-51, 2.3, 44);
  shed.castShadow = true;
  const shedRoof = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.35, 8.0), mats.darkMetal);
  shedRoof.position.set(-51, 4.7, 44);
  root.add(shed, shedRoof);

  // Tall exhaust stack with aviation warning stripe & blinking red beacon
  const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 1.25, 19.5, 14), mats.concrete);
  stack.position.set(-50.5, 9.75, 53.5);
  stack.castShadow = true;
  const stackBand = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.94, 1.8, 14), mats.solid('#b83e32', 0.6, 0.1));
  stackBand.position.set(-50.5, 17.5, 53.5);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), mats.beacon);
  beacon.position.set(-50.5, 19.9, 53.5);
  root.add(stack, stackBand, beacon);

  return root;
}
