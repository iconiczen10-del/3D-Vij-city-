// buildInteriorMesh.ts — Builds hollow punched walls, window panes, floors, ceilings, stairs, hinged doors, and switches
import * as THREE from 'three';
import { makePunchedWallGeo, makeSlabWithCutouts } from './buildWallOpening';
import type { BuildingInteriorData, DoorObjectData, RoomData } from './interiorTypes';
import type { MaterialLib } from './materialLib';
import type { BuildingData } from './types';

export interface DoorMeshBinding { data: DoorObjectData; hinge: THREE.Group; hitMesh: THREE.Mesh }
export interface SwitchMeshBinding { data: RoomData; bulbMat: THREE.MeshStandardMaterial; lever: THREE.Mesh; hitMesh: THREE.Mesh }
export interface InteriorRig { group: THREE.Group; doors: DoorMeshBinding[]; switches: SwitchMeshBinding[] }

export function buildInteriorMesh(b: BuildingData, data: BuildingInteriorData, mats: MaterialLib): InteriorRig {
  const root = new THREE.Group();
  root.position.set(b.x, 0, b.z);
  root.rotation.y = b.rotY;
  const doors: DoorMeshBinding[] = [];
  const switches: SwitchMeshBinding[] = [];

  const extWallMat = mats.wall(b.wallStyle, b.palette.wall);
  const inWallMat = mats.solid(data.wallColor, 0.88, 0.02);
  const floorMat = mats.solid(data.floorColor, 0.78, 0.04);
  const ceilMat = mats.solid(data.ceilingColor, 0.9, 0.0);
  const trimMat = mats.solid(b.palette.trim, 0.65, 0.05);
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#9ec0d8', roughness: 0.14, metalness: 0.45, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false,
  });
  mats.materials.push(glassMat);

  // Walls (exterior shell + interior partitions) with punched openings
  for (const w of data.walls) {
    const dx = w.x2 - w.x1;
    const dz = w.z2 - w.z1;
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(-dz, dx);
    const baseY = w.floor < 0 ? 0 : w.floor * b.floorHeight;
    const geo = makePunchedWallGeo(len, w.height, w.thickness, w.openings);
    const mesh = new THREE.Mesh(geo, w.isExterior ? extWallMat : inWallMat);
    mesh.position.set((w.x1 + w.x2) / 2, baseY, (w.z1 + w.z2) / 2);
    mesh.rotation.y = angle;
    mesh.castShadow = w.isExterior;
    mesh.receiveShadow = true;
    root.add(mesh);

    // Subtle tinted interior wall lining on exterior walls so inside looks distinct from outside
    if (w.isExterior) {
      const linerGeo = makePunchedWallGeo(len - 0.16, w.height - 0.06, 0.03, w.openings);
      const liner = new THREE.Mesh(linerGeo, inWallMat);
      liner.position.set((w.x1 + w.x2) / 2 - Math.sin(angle) * (w.thickness / 2 + 0.015), baseY + 0.03, (w.z1 + w.z2) / 2 - Math.cos(angle) * (w.thickness / 2 + 0.015));
      liner.rotation.y = angle;
      liner.receiveShadow = true;
      root.add(liner);
    }

    // Add real translucent glass + crisp frame bars inside window openings
    for (const op of w.openings) {
      if (op.kind !== 'window') continue;
      const wg = new THREE.Group();
      const ox = (w.x1 + w.x2) / 2 + (op.offset * dx) / len;
      const oz = (w.z1 + w.z2) / 2 + (op.offset * dz) / len;
      wg.position.set(ox, baseY + op.bottom + op.height / 2, oz);
      wg.rotation.y = angle;
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(op.width, op.height), glassMat);
      const sill = new THREE.Mesh(new THREE.BoxGeometry(op.width + 0.2, 0.08, w.thickness + 0.12), trimMat);
      sill.position.y = -op.height / 2 - 0.02;
      const mullV = new THREE.Mesh(new THREE.BoxGeometry(0.05, op.height, 0.06), trimMat);
      const mullH = new THREE.Mesh(new THREE.BoxGeometry(op.width, 0.05, 0.06), trimMat);
      wg.add(pane, sill, mullV, mullH);
      root.add(wg);
    }
  }

  // Floor slabs (with stair cutouts) & ceiling under roof
  for (let f = 0; f < b.floors; f++) {
    const cutouts = data.cutoutsByFloor[f] || [];
    const slabGeo = makeSlabWithCutouts(b.w - 0.16, b.d - 0.16, 0.1, cutouts);
    const slab = new THREE.Mesh(slabGeo, floorMat);
    slab.position.y = f === 0 ? -0.04 : f * b.floorHeight - 0.1;
    slab.receiveShadow = true;
    root.add(slab);
    if (f > 0) {
      const underCeil = new THREE.Mesh(makeSlabWithCutouts(b.w - 0.2, b.d - 0.2, 0.04, cutouts), ceilMat);
      underCeil.position.y = f * b.floorHeight - 0.1;
      root.add(underCeil);
    }
  }
  const topCeil = new THREE.Mesh(new THREE.BoxGeometry(b.w - 0.2, 0.08, b.d - 0.2), ceilMat);
  topCeil.position.y = b.wallHeight - 0.04;
  root.add(topCeil);

  // Stair flights (visible steps + stringer base + safety rail)
  for (const st of data.stairs) {
    const steps = 12;
    const sw = st.maxX - st.minX;
    const rise = (st.yTop - st.yBottom) / steps;
    const run = (st.highZ - st.lowZ) / steps;
    for (let i = 0; i < steps; i++) {
      const tread = new THREE.Mesh(new THREE.BoxGeometry(sw, Math.max(0.08, rise), Math.abs(run) + 0.04), mats.wood);
      tread.position.set((st.minX + st.maxX) / 2, st.yBottom + (i + 0.5) * rise, st.lowZ + (i + 0.5) * run);
      tread.receiveShadow = true;
      root.add(tread);
    }
    // Simple diagonal handrail on inner side
    const railLen = Math.hypot(st.highZ - st.lowZ, st.yTop - st.yBottom);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, railLen), mats.darkMetal);
    rail.position.set(st.minX + 0.05, (st.yBottom + st.yTop) / 2 + 0.92, (st.lowZ + st.highZ) / 2);
    rail.rotation.x = Math.atan2(-(st.yTop - st.yBottom), st.highZ - st.lowZ);
    root.add(rail);
  }

  // Hinged interactive doors (swing smoothly inward)
  for (const d of data.doors) {
    const hinge = new THREE.Group();
    hinge.position.set(d.hingeLocalX, d.floor * b.floorHeight + 0.04, d.hingeLocalZ);
    hinge.rotation.y = d.localRotY;
    const leafMat = d.label.includes('Vault') ? mats.darkMetal : mats.solid(d.color, 0.55, 0.14);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(d.width, d.height - 0.04, 0.07), leafMat);
    leaf.position.set(d.width / 2, d.height / 2, 0);
    leaf.castShadow = d.isExterior;
    leaf.userData = { interactType: 'door', doorId: d.id };
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), mats.galvMetal);
    knob.position.set(d.width * 0.84, 1.0, 0.06);
    const knob2 = knob.clone(); knob2.position.z = -0.06;
    hinge.add(leaf, knob, knob2);
    root.add(hinge);
    doors.push({ data: d, hinge, hitMesh: leaf });
  }

  // Per-room ceiling light fixtures & wall switch plates
  for (const rm of data.rooms) {
    const bulbMat = new THREE.MeshStandardMaterial({
      color: '#f2eee4', emissive: '#ffdf9e', emissiveIntensity: rm.lightOn ? 1.8 : 0.0, roughness: 0.28,
    });
    mats.materials.push(bulbMat);
    const fy = (rm.floor + 1) * b.floorHeight - 0.14;
    const fixture = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 0.08, 12), bulbMat);
    fixture.position.set(rm.centerX, fy, rm.centerZ);
    root.add(fixture);

    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 0.06), mats.solid('#f0eee8', 0.45, 0.05));
    plate.position.set(rm.switchLocalX, rm.floor * b.floorHeight + 1.25, rm.switchLocalZ);
    plate.userData = { interactType: 'switch', roomId: rm.id };
    const lever = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.11, 0.05), mats.solid(rm.lightOn ? '#e6c478' : '#3a4248', 0.4, 0.2));
    lever.position.set(rm.switchLocalX, rm.floor * b.floorHeight + (rm.lightOn ? 1.28 : 1.22), rm.switchLocalZ + 0.04);
    lever.userData = { interactType: 'switch', roomId: rm.id };
    root.add(plate, lever);
    switches.push({ data: rm, bulbMat, lever, hitMesh: plate });
  }

  return { group: root, doors, switches };
}
