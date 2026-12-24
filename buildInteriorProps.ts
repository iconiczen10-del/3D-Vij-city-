// buildInteriorProps.ts — Builds hinged interactive doors and shared-material ceiling lights/wall switches
import * as THREE from 'three';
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

  const knobGeo = new THREE.SphereGeometry(0.05, 7, 5);
  for (const d of data.doors) {
    if (d.isExterior) exteriorDoor = d;
    const hinge = new THREE.Group();
    hinge.position.set(d.hingeLocalX, d.floor * b.floorHeight + 0.04, d.hingeLocalZ);
    hinge.rotation.y = d.localRotY;
    const leafMat = d.label.includes('Vault') ? mats.darkMetal : mats.solid(d.color, 0.55, 0.14);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(d.width, d.height - 0.04, 0.07), leafMat);
    leaf.position.set(d.width / 2, d.height / 2, 0);
    leaf.castShadow = d.isExterior;
    leaf.userData = { interactType: 'door', doorId: d.id };
    const knob = new THREE.Mesh(knobGeo, mats.galvMetal);
    knob.position.set(d.width * 0.84, 1.0, 0.06);
    const knob2 = new THREE.Mesh(knobGeo, mats.galvMetal);
    knob2.position.set(d.width * 0.84, 1.0, -0.06);
    hinge.add(leaf, knob, knob2);
    (d.isExterior ? shellGroup : interiorGroup).add(hinge);
    doors.push({ data: d, buildingId: b.id, hinge, hitMesh: leaf });
  }

  const fixGeo = new THREE.CylinderGeometry(0.26, 0.3, 0.08, 10);
  const plateGeo = new THREE.BoxGeometry(0.22, 0.3, 0.06);
  const leverGeo = new THREE.BoxGeometry(0.08, 0.11, 0.05);
  for (const rm of data.rooms) {
    const fixture = new THREE.Mesh(fixGeo, rm.lightOn ? mats.bulbOn : mats.bulbOff);
    fixture.position.set(rm.centerX, (rm.floor + 1) * b.floorHeight - 0.14, rm.centerZ);
    const plate = new THREE.Mesh(plateGeo, mats.switchPlate);
    plate.position.set(rm.switchLocalX, rm.floor * b.floorHeight + 1.25, rm.switchLocalZ);
    plate.userData = { interactType: 'switch', roomId: rm.id };
    const lever = new THREE.Mesh(leverGeo, rm.lightOn ? mats.switchLeverOn : mats.switchLeverOff);
    lever.position.set(rm.switchLocalX, rm.floor * b.floorHeight + (rm.lightOn ? 1.28 : 1.22), rm.switchLocalZ + 0.04);
    lever.userData = { interactType: 'switch', roomId: rm.id };
    interiorGroup.add(fixture, plate, lever);
    switches.push({ data: rm, buildingId: b.id, fixture, lever, hitMesh: plate });
  }

  return { doors, switches, exteriorDoor };
}
