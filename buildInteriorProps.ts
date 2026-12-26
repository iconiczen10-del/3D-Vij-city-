// buildInteriorProps.ts — Builds hinged interactive doors and shared-material ceiling lights/wall switches
import * as THREE from 'three';
import { floorTopY, SLAB_THICKNESS, TOP_CEIL_THICKNESS, UPPER_CEIL_THICKNESS } from './buildingMetrics';
import type { BuildingInteriorData, DoorObjectData, RoomData } from './interiorTypes';
import type { MaterialLib } from './materialLib';
import type { BuildingData } from './types';

export interface DoorMeshBinding {
  data: DoorObjectData;
  buildingId: string;
  hinge: THREE.Group;
  hitMesh: THREE.Mesh;
}
export interface SwitchMeshBinding {
  data: RoomData;
  buildingId: string;
  fixture: THREE.Mesh;
  lever: THREE.Mesh;
  hitMesh: THREE.Mesh;
}

export function buildDoorsAndSwitches(
  b: BuildingData,
  data: BuildingInteriorData,
  mats: MaterialLib,
  shellGroup: THREE.Group,
  interiorGroup: THREE.Group,
): { doors: DoorMeshBinding[]; switches: SwitchMeshBinding[]; exteriorDoor: DoorObjectData | null } {
  const doors: DoorMeshBinding[] = [];
  const switches: SwitchMeshBinding[] = [];
  let exteriorDoor: DoorObjectData | null = null;

  const hashStr = (s: string) => {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h;
  };
  const knobGeo = new THREE.SphereGeometry(0.05, 7, 5);
  const trimMat = mats.solid(b.palette.trim, 0.62, 0.12);
  for (const d of data.doors) {
    if (d.isExterior) exteriorDoor = d;
    const hinge = new THREE.Group();
    hinge.position.set(d.hingeLocalX, floorTopY(d.floor, b.floorHeight), d.hingeLocalZ);
    hinge.rotation.y = d.localRotY;
    const leafMat = d.label.includes('Vault') ? mats.darkMetal : mats.solid(d.color, 0.55, 0.14);
    const leafH = d.height - 0.04;
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(d.width, leafH, 0.07), leafMat);
    leaf.position.set(d.width / 2, leafH / 2, 0);
    leaf.castShadow = d.isExterior;
    leaf.userData = { interactType: 'door', doorId: d.id };
    const knob = new THREE.Mesh(knobGeo, mats.galvMetal);
    knob.position.set(d.width * 0.84, 1.0, 0.06);
    const knob2 = new THREE.Mesh(knobGeo, mats.galvMetal);
    knob2.position.set(d.width * 0.84, 1.0, -0.06);
    hinge.add(leaf, knob, knob2);

    if (d.isExterior && !d.label.includes('Vault')) {
      const style = hashStr(b.id) % 4;
      const cx = d.width * 0.5;
      if (b.category === 'industrial' || b.category === 'utility' || b.kind === 'vmc_pwd') {
        const barMat = mats.darkMetal;
        for (const ry of [0.55, 1.1, 1.65]) {
          const rib = new THREE.Mesh(new THREE.BoxGeometry(d.width * 0.86, 0.09, 0.03), barMat);
          rib.position.set(cx, ry, 0.042);
          hinge.add(rib);
        }
        const kick = new THREE.Mesh(new THREE.BoxGeometry(d.width - 0.04, 0.24, 0.025), mats.hazard);
        kick.position.set(cx, 0.14, 0.042);
        hinge.add(kick);
      } else if (b.category === 'shop' || b.category === 'office' || b.category === 'bank' || b.category === 'hospital' || b.category === 'municipal' || b.category === 'cricket') {
        const pane = new THREE.Mesh(new THREE.BoxGeometry(d.width * 0.58, leafH * 0.44, 0.025), mats.winDay);
        pane.position.set(cx, leafH * 0.64, 0.042);
        const kick = new THREE.Mesh(new THREE.BoxGeometry(d.width * 0.92, 0.28, 0.022), mats.galvMetal);
        kick.position.set(cx, 0.16, 0.042);
        const pushBar = new THREE.Mesh(new THREE.BoxGeometry(d.width * 0.68, 0.055, 0.055), mats.galvMetal);
        pushBar.position.set(cx, 0.96, 0.06);
        hinge.add(pane, kick, pushBar);
      } else if (style === 0) {
        // Raised twin-panel wood door
        for (const py of [0.56, 1.44]) {
          const panel = new THREE.Mesh(new THREE.BoxGeometry(d.width * 0.68, 0.58, 0.024), trimMat);
          panel.position.set(cx, py, 0.042);
          hinge.add(panel);
        }
      } else if (style === 1) {
        // Glazed upper window + solid lower panel
        const glass = new THREE.Mesh(new THREE.BoxGeometry(d.width * 0.52, 0.56, 0.024), mats.extWindowWarm);
        glass.position.set(cx, leafH * 0.68, 0.042);
        const lowP = new THREE.Mesh(new THREE.BoxGeometry(d.width * 0.7, 0.62, 0.022), trimMat);
        lowP.position.set(cx, 0.5, 0.042);
        hinge.add(glass, lowP);
      } else if (style === 2) {
        // Louvered ventilation slats
        for (let s = 0; s < 5; s++) {
          const slat = new THREE.Mesh(new THREE.BoxGeometry(d.width * 0.64, 0.06, 0.025), mats.darkMetal);
          slat.position.set(cx, 0.42 + s * 0.14, 0.042);
          hinge.add(slat);
        }
        const topFrame = new THREE.Mesh(new THREE.BoxGeometry(d.width * 0.64, 0.52, 0.022), trimMat);
        topFrame.position.set(cx, 1.48, 0.042);
        hinge.add(topFrame);
      } else {
        // Recessed vertical-planked door with horizontal braces
        for (const px of [0.28, 0.5, 0.72]) {
          const strip = new THREE.Mesh(new THREE.BoxGeometry(0.04, leafH * 0.88, 0.018), trimMat);
          strip.position.set(d.width * px, leafH * 0.5, 0.042);
          hinge.add(strip);
        }
        const brace = new THREE.Mesh(new THREE.BoxGeometry(d.width * 0.78, 0.08, 0.024), mats.darkMetal);
        brace.position.set(cx, 1.15, 0.044);
        hinge.add(brace);
      }
    }

    (d.isExterior ? shellGroup : interiorGroup).add(hinge);
    doors.push({ data: d, buildingId: b.id, hinge, hitMesh: leaf });
  }

  const fixGeo = new THREE.CylinderGeometry(0.26, 0.3, 0.08, 10);
  const plateGeo = new THREE.BoxGeometry(0.22, 0.3, 0.06);
  const leverGeo = new THREE.BoxGeometry(0.08, 0.11, 0.05);
  for (const rm of data.rooms) {
    const isTop = rm.floor === b.floors - 1;
    const ceilY = isTop ? b.wallHeight - TOP_CEIL_THICKNESS : (rm.floor + 1) * b.floorHeight - SLAB_THICKNESS - UPPER_CEIL_THICKNESS;
    const fixture = new THREE.Mesh(fixGeo, rm.lightOn ? mats.bulbOn : mats.bulbOff);
    fixture.position.set(rm.centerX, ceilY - 0.04, rm.centerZ);
    const swBaseY = floorTopY(rm.floor, b.floorHeight);
    const plate = new THREE.Mesh(plateGeo, mats.switchPlate);
    plate.position.set(rm.switchLocalX, swBaseY + 1.2, rm.switchLocalZ);
    plate.userData = { interactType: 'switch', roomId: rm.id };
    const lever = new THREE.Mesh(leverGeo, rm.lightOn ? mats.switchLeverOn : mats.switchLeverOff);
    lever.position.set(rm.switchLocalX, swBaseY + (rm.lightOn ? 1.23 : 1.17), rm.switchLocalZ + 0.04);
    lever.userData = { interactType: 'switch', roomId: rm.id };
    interiorGroup.add(fixture, plate, lever);
    switches.push({ data: rm, buildingId: b.id, fixture, lever, hitMesh: plate });
  }

  return { doors, switches, exteriorDoor };
}
