// buildPowerPlant.ts — GJ Electricity exterior trim and merged fenced gas plant yard over hollow shell
import * as THREE from 'three';
import { addRoof } from './buildRoofs';
import { buildMergedMesh, prepGeo } from './geoMerge';
import type { MaterialLib } from './materialLib';
import type { BuildingData, TownPlan } from './types';

export function buildPowerPlantMesh(b: BuildingData, plan: TownPlan, mats: MaterialLib): THREE.Group {
  const root = new THREE.Group();

  const office = new THREE.Group();
  office.position.set(b.x, 0, b.z);
  office.rotation.y = b.rotY;
  const { w, d, palette } = b;
  addRoof(office, b, mats);
  const fBand = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, 0.36, 0.08), mats.solid(palette.accent, 0.52, 0.15));
  fBand.position.set(0, 3.55, d / 2 + 0.04);
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.16, 1.25), mats.solid(palette.accent, 0.55, 0.12));
  canopy.position.set(0, 2.85, d / 2 + 0.62);
  const sign = new THREE.Mesh(new THREE.BoxGeometry(6.2, 1.15, 0.18), mats.sign('GJ ELECTRICITY', '#282e33', '#f2c144'));
  sign.position.set(0, 3.9, d / 2 + 0.16);
  const step = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.06, 0.6), mats.concrete);
  step.position.set(0, 0.03, d / 2 + 0.3);
  office.add(fBand, canopy, sign, step);
  root.add(office);

  // Merged fenced gas plant yard (1 draw call for rails/posts, 1 for mesh panels)
  const yd = plan.yard;
  const fH = 2.4;
  const fenceMat = mats.solid('#5d676f', 0.48, 0.65);
  const meshMat = new THREE.MeshStandardMaterial({
    color: '#78828a', roughness: 0.55, metalness: 0.65, transparent: true, opacity: 0.48, side: THREE.DoubleSide,
  });
  mats.materials.push(meshMat);

  const unitPlane = new THREE.PlaneGeometry(1, 1);
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const postBase = new THREE.CylinderGeometry(0.06, 0.06, fH, 6);
  const panelGeos: THREE.BufferGeometry[] = [];
  const frameGeos: THREE.BufferGeometry[] = [];

  const addFenceSeg = (x1: number, z1: number, x2: number, z2: number) => {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const angle = Math.atan2(x2 - x1, z2 - z1);
    const mx = (x1 + x2) / 2; const mz = (z1 + z2) / 2;
    const s = Math.sin(angle); const c = Math.cos(angle);
    panelGeos.push(prepGeo(unitPlane, mx, fH / 2, mz, 0, angle + Math.PI / 2, 0, len, fH - 0.3, 1));
    frameGeos.push(
      prepGeo(unitBox, mx, fH - 0.08, mz, 0, angle, 0, 0.08, 0.08, len),
      prepGeo(unitBox, mx, fH * 0.5, mz, 0, angle, 0, 0.08, 0.08, len),
    );
    const posts = Math.max(2, Math.floor(len / 3.8));
    for (let i = 0; i <= posts; i++) {
      const off = -len / 2 + (len * i) / posts;
      frameGeos.push(prepGeo(postBase, mx + s * off, fH / 2, mz + c * off));
    }
  };

  const gHalf = yd.gateW / 2;
  addFenceSeg(yd.minX, yd.minZ, yd.gateX - gHalf, yd.minZ);
  addFenceSeg(yd.gateX + gHalf, yd.minZ, yd.maxX, yd.minZ);
  addFenceSeg(yd.minX, yd.minZ, yd.minX, yd.maxZ);
  addFenceSeg(yd.maxX, yd.minZ, yd.maxX, yd.maxZ);
  addFenceSeg(yd.minX, yd.maxZ, yd.maxX, yd.maxZ);
  unitPlane.dispose(); unitBox.dispose(); postBase.dispose();

  const framesM = buildMergedMesh(frameGeos, fenceMat);
  const panelsM = buildMergedMesh(panelGeos, meshMat);
  if (framesM) root.add(framesM);
  if (panelsM) root.add(panelsM);

  const gateSign = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.72, 0.14), mats.sign('GAS PLANT YARD', '#d49d27', '#1e2226'));
  gateSign.position.set(yd.gateX, 3.1, yd.minZ);
  const postL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.3, 0.18), mats.darkMetal);
  postL.position.set(yd.gateX - gHalf, 1.65, yd.minZ);
  const postR = postL.clone(); postR.position.x = yd.gateX + gHalf;
  root.add(gateSign, postL, postR);

  const bollBase = new THREE.CylinderGeometry(0.14, 0.14, 0.95, 8);
  const tankBandBase = new THREE.CylinderGeometry(2.94, 2.94, 0.45, 18);
  const hazardGeos: THREE.BufferGeometry[] = [
    prepGeo(bollBase, yd.gateX - 2.2, 0.475, yd.minZ - 0.8),
    prepGeo(bollBase, yd.gateX + 2.2, 0.475, yd.minZ - 0.8),
    prepGeo(tankBandBase, -61.5, 1.8, 42.5),
    prepGeo(tankBandBase, -61.5, 1.8, 51.5),
  ];
  bollBase.dispose(); tankBandBase.dispose();
  const hazardM = buildMergedMesh(hazardGeos, mats.hazard);
  if (hazardM) root.add(hazardM);

  // Twin vertical gas storage tanks merged
  const tankMat = mats.solid('#cfd5d9', 0.34, 0.58);
  const tankGeos: THREE.BufferGeometry[] = [];
  const baseGeos: THREE.BufferGeometry[] = [];
  const tankCyl = new THREE.CylinderGeometry(2.9, 2.9, 7.2, 18);
  const tankDome = new THREE.SphereGeometry(2.9, 16, 9, 0, Math.PI * 2, 0, Math.PI / 2);
  const tankBase = new THREE.CylinderGeometry(3.2, 3.3, 0.5, 16);
  for (const tz of [42.5, 51.5]) {
    baseGeos.push(prepGeo(tankBase, -61.5, 0.25, tz));
    tankGeos.push(prepGeo(tankCyl, -61.5, 4.1, tz), prepGeo(tankDome, -61.5, 7.7, tz, 0, 0, 0, 1, 0.42, 1));
  }
  tankCyl.dispose(); tankDome.dispose(); tankBase.dispose();
  const tanksM = buildMergedMesh(tankGeos, tankMat, true, true);
  if (tanksM) root.add(tanksM);

  // Stack merged with tank concrete bases
  const stackGeo = new THREE.CylinderGeometry(0.82, 1.25, 19.5, 14);
  baseGeos.push(prepGeo(stackGeo, -50.5, 9.75, 53.5));
  stackGeo.dispose();
  const concM = buildMergedMesh(baseGeos, mats.concrete, true, true);
  if (concM) root.add(concM);

  // Manifold pipes, turbine shed & beacon
  const pipeGeos = [
    prepGeo(new THREE.CylinderGeometry(0.22, 0.22, 9.2, 9), -61.5, 4.6, 47, Math.PI / 2, 0, 0),
    prepGeo(new THREE.CylinderGeometry(0.22, 0.22, 9.0, 9), -57, 4.6, 44.5, 0, 0, Math.PI / 2),
  ];
  const pipesM = buildMergedMesh(pipeGeos, mats.solid('#d49e2a', 0.4, 0.65));
  if (pipesM) root.add(pipesM);
  const shed = new THREE.Mesh(new THREE.BoxGeometry(6.8, 4.6, 7.6), mats.wall('panel', '#69737b'));
  shed.position.set(-51, 2.3, 44); shed.castShadow = true;
  const shedRoof = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.35, 8.0), mats.darkMetal);
  shedRoof.position.set(-51, 4.7, 44);
  const stackBand = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.94, 1.8, 12), mats.solid('#b83e32', 0.6, 0.1));
  stackBand.position.set(-50.5, 17.5, 53.5);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), mats.beacon);
  beacon.position.set(-50.5, 19.9, 53.5);
  root.add(shed, shedRoof, stackBand, beacon);
  return root;
}
