// interiorRuntime.ts — Door swing animation, light switch state, PointLight pool, and tap raycasting
import * as THREE from 'three';
import type { DoorMeshBinding, SwitchMeshBinding } from './buildInteriorMesh';
import type { BuildingData } from './types';

export interface InteriorRuntime {
  doors: DoorMeshBinding[];
  switches: SwitchMeshBinding[];
  doorById: Map<string, DoorMeshBinding>;
  switchById: Map<string, SwitchMeshBinding>;
  toggleDoor(id?: string, x?: number, z?: number, floor?: number): DoorMeshBinding | null;
  setDoorOpen(id: string, open: boolean, instant?: boolean): boolean;
  toggleLight(roomId?: string, x?: number, z?: number, floor?: number, forceState?: boolean): SwitchMeshBinding | null;
  nearestDoor(x: number, z: number, floor: number, maxDist?: number): DoorMeshBinding | null;
  nearestSwitch(x: number, z: number, floor: number, maxDist?: number): SwitchMeshBinding | null;
  tapRaycast(ndcX: number, ndcY: number, camera: THREE.Camera, px: number, pz: number, floor: number): string | null;
  update(dt: number, activeBuilding: BuildingData | null, floor: number, nightFactor: number): void;
  dispose(): void;
}

export function createInteriorRuntime(
  scene: THREE.Scene,
  doors: DoorMeshBinding[],
  switches: SwitchMeshBinding[],
): InteriorRuntime {
  const doorById = new Map(doors.map((d) => [d.data.id, d]));
  const switchById = new Map(switches.map((s) => [s.data.id, s]));
  const baseLeverY = new Map(switches.map((s) => [s.data.id, s.lever.position.y - (s.data.lightOn ? 0.03 : -0.03)]));
  const rayTargets: THREE.Object3D[] = [...doors.map((d) => d.hitMesh), ...switches.map((s) => s.hitMesh)];
  // Mobile-friendly PointLight pool (max 4 active room lights in the building player occupies)
  const lights: THREE.PointLight[] = Array.from({ length: 4 }, () => {
    const l = new THREE.PointLight('#ffe2ad', 0, 16, 1.45);
    l.visible = false;
    scene.add(l);
    return l;
  });
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();

  const nearestDoor = (x: number, z: number, floor: number, maxDist = 3.4): DoorMeshBinding | null => {
    let best: DoorMeshBinding | null = null; let bestD = maxDist;
    for (const d of doors) {
      if (d.data.floor !== floor && !(d.data.isExterior && floor === 0)) continue;
      const dist = Math.hypot(x - d.data.worldX, z - d.data.worldZ);
      if (dist <= bestD) { bestD = dist; best = d; }
    }
    return best;
  };
  const nearestSwitch = (x: number, z: number, floor: number, maxDist = 3.5): SwitchMeshBinding | null => {
    let best: SwitchMeshBinding | null = null; let bestD = maxDist;
    for (const s of switches) {
      if (s.data.floor !== floor) continue;
      const dist = Math.hypot(x - s.data.switchWorldX, z - s.data.switchWorldZ);
      if (dist <= bestD) { bestD = dist; best = s; }
    }
    return best;
  };
  const applyDoorVisual = (d: DoorMeshBinding) => {
    d.hinge.rotation.y = d.data.localRotY + d.data.openProgress * 1.48;
  };
  const setDoorOpen = (id: string, open: boolean, instant = false): boolean => {
    const d = doorById.get(id);
    if (!d) return false;
    d.data.isOpen = open;
    if (instant) { d.data.openProgress = open ? 1 : 0; applyDoorVisual(d); }
    return true;
  };
  const toggleDoor = (id?: string, x = 0, z = 0, floor = 0): DoorMeshBinding | null => {
    const d = id ? doorById.get(id) ?? null : nearestDoor(x, z, floor, 4.2);
    if (!d) return null;
    d.data.isOpen = !d.data.isOpen;
    return d;
  };
  const applySwitchVisual = (s: SwitchMeshBinding) => {
    s.bulbMat.emissiveIntensity = s.data.lightOn ? 1.9 : 0.0;
    s.lever.position.y = (baseLeverY.get(s.data.id) ?? s.lever.position.y) + (s.data.lightOn ? 0.03 : -0.03);
    (s.lever.material as THREE.MeshStandardMaterial).color.set(s.data.lightOn ? '#e6c478' : '#3a4248');
  };
  const toggleLight = (roomId?: string, x = 0, z = 0, floor = 0, forceState?: boolean): SwitchMeshBinding | null => {
    const s = roomId ? switchById.get(roomId) ?? null : nearestSwitch(x, z, floor, 5.5);
    if (!s) return null;
    s.data.lightOn = forceState !== undefined ? forceState : !s.data.lightOn;
    applySwitchVisual(s);
    return s;
  };
  const tapRaycast = (ndcX: number, ndcY: number, camera: THREE.Camera, px: number, pz: number, floor: number): string | null => {
    ndc.set(ndcX, ndcY);
    raycaster.setFromCamera(ndc, camera);
    raycaster.far = 6.5;
    const hits = raycaster.intersectObjects(rayTargets, false);
    if (!hits.length) return null;
    const ud = hits[0].object.userData as { interactType?: string; doorId?: string; roomId?: string };
    if (ud.interactType === 'door' && ud.doorId) {
      const d = doorById.get(ud.doorId);
      if (d && Math.hypot(px - d.data.worldX, pz - d.data.worldZ) <= 5.5) {
        d.data.isOpen = !d.data.isOpen;
        return `door:${d.data.id}`;
      }
    }
    if (ud.interactType === 'switch' && ud.roomId) {
      const s = switchById.get(ud.roomId);
      if (s && s.data.floor === floor && Math.hypot(px - s.data.switchWorldX, pz - s.data.switchWorldZ) <= 5.5) {
        toggleLight(s.data.id);
        return `switch:${s.data.id}`;
      }
    }
    return null;
  };

  const update = (dt: number, activeBuilding: BuildingData | null, floor: number, nightFactor: number) => {
    const rate = Math.min(1, dt * 7.0);
    for (const d of doors) {
      const target = d.data.isOpen ? 1 : 0;
      if (Math.abs(d.data.openProgress - target) > 0.002) {
        d.data.openProgress += (target - d.data.openProgress) * rate;
        if (Math.abs(d.data.openProgress - target) < 0.01) d.data.openProgress = target;
        applyDoorVisual(d);
      }
    }
    let li = 0;
    if (activeBuilding?.interiorData) {
      const fh = activeBuilding.floorHeight;
      for (const rm of activeBuilding.interiorData.rooms) {
        if (li >= lights.length) break;
        if (rm.floor === floor && rm.lightOn) {
          const l = lights[li++];
          l.visible = true;
          l.position.set(rm.worldX, (rm.floor + 1) * fh - 0.55, rm.worldZ);
          l.intensity = 6.0 + nightFactor * 14.0;
        }
      }
    }
    for (; li < lights.length; li++) lights[li].visible = false;
  };

  return {
    doors, switches, doorById, switchById,
    toggleDoor, setDoorOpen, toggleLight, nearestDoor, nearestSwitch, tapRaycast, update,
    dispose: () => { lights.forEach((l) => scene.remove(l)); },
  };
}
