// interiorRuntime.ts — Door swing animation, shared-material light switches, culling, PointLight pool, and tap raycasting
import * as THREE from 'three';
import type { BuildingCullEntry, DoorMeshBinding, SwitchMeshBinding } from './buildInteriorMesh';
import { updateInteriorVisibility } from './interiorCull';
import type { MaterialLib } from './materialLib';
import type { BuildingData } from './types';

export interface InteriorRuntime {
  doors: DoorMeshBinding[]; switches: SwitchMeshBinding[];
  doorById: Map<string, DoorMeshBinding>; switchById: Map<string, SwitchMeshBinding>;
  visibleInteriors: number;
  readonly cullEntries: BuildingCullEntry[];
  readonly activeLightCount: number;
  toggleDoor(id?: string, x?: number, z?: number, floor?: number): DoorMeshBinding | null;
  setDoorOpen(id: string, open: boolean, instant?: boolean): boolean;
  toggleLight(roomId?: string, x?: number, z?: number, floor?: number, forceState?: boolean): SwitchMeshBinding | null;
  nearestDoor(x: number, z: number, floor: number, maxDist?: number): DoorMeshBinding | null;
  nearestSwitch(x: number, z: number, floor: number, maxDist?: number): SwitchMeshBinding | null;
  tapRaycast(ndcX: number, ndcY: number, camera: THREE.Camera, px: number, pz: number, floor: number): string | null;
  update(dt: number, activeBuilding: BuildingData | null, px: number, pz: number, yaw: number, floor: number, nightFactor: number, skipCull?: boolean, seeThroughIds?: Set<string>): void;
  setPowerChecker(fn: () => boolean): void;
  setDoorSoundCallback(fn: (isOpen: boolean, x: number, z: number) => void): void;
  dispose(): void;
}

export function createInteriorRuntime(
  scene: THREE.Scene,
  doors: DoorMeshBinding[],
  switches: SwitchMeshBinding[],
  cullEntries: BuildingCullEntry[],
  mats: MaterialLib,
): InteriorRuntime {
  const doorById = new Map(doors.map((d) => [d.data.id, d]));
  const switchById = new Map(switches.map((s) => [s.data.id, s]));
  const entryById = new Map(cullEntries.map((e) => [e.building.id, e]));
  const baseLeverY = new Map(switches.map((s) => [s.data.id, s.lever.position.y - (s.data.lightOn ? 0.03 : -0.03)]));
  const roomLight = new THREE.PointLight('#ffe2ad', 0, 16, 1.4);
  roomLight.visible = false;
  scene.add(roomLight);
  const raycaster = new THREE.Raycaster(); const ndc = new THREE.Vector2(); const _rayTargets: THREE.Object3D[] = [];
  let lightsDirty = true; let lastBuildingId = ''; let lastFloor = -1; let lastNight = -1; let lastWinBuildingId = '__init__';
  let visibleInteriors = 0; let activeLightCount = 0;

  const nearestDoor = (x: number, z: number, floor: number, maxDist = 3.4): DoorMeshBinding | null => {
    let best: DoorMeshBinding | null = null; let bestD = maxDist;
    for (const d of doors) {
      if (d.data.broken || (d.data.floor !== floor && !(d.data.isExterior && floor === 0))) continue;
      const dist = Math.hypot(x - d.data.worldX, z - d.data.worldZ);
      if (dist <= bestD) { bestD = dist; best = d; }
    }
    return best;
  };
  const nearestSwitch = (x: number, z: number, floor: number, maxDist = 3.5): SwitchMeshBinding | null => {
    let best: SwitchMeshBinding | null = null; let bestD = maxDist;
    for (const s of switches) {
      if (s.data.broken || s.data.floor !== floor) continue;
      const dist = Math.hypot(x - s.data.switchWorldX, z - s.data.switchWorldZ);
      if (dist <= bestD) { bestD = dist; best = s; }
    }
    return best;
  };
  const applyDoorVisual = (d: DoorMeshBinding) => { d.hinge.rotation.y = d.data.localRotY + d.data.openProgress * 1.48; };
  const setDoorOpen = (id: string, open: boolean, instant = false): boolean => {
    const d = doorById.get(id); if (!d || d.data.broken) return false;
    d.data.isOpen = open;
    if (instant) { d.data.openProgress = open ? 1 : 0; applyDoorVisual(d); }
    return true;
  };
  let doorSoundFn: ((isOpen: boolean, x: number, z: number) => void) | null = null;
  const toggleDoor = (id?: string, x = 0, z = 0, floor = 0): DoorMeshBinding | null => {
    const d = id ? doorById.get(id) ?? null : nearestDoor(x, z, floor, 4.2);
    if (d && !d.data.broken) {
      d.data.isOpen = !d.data.isOpen;
      doorSoundFn?.(d.data.isOpen, d.data.worldX, d.data.worldZ);
    }
    return d;
  };
  const applySwitchVisual = (s: SwitchMeshBinding) => {
    s.fixture.material = s.data.lightOn ? mats.bulbOn : mats.bulbOff;
    s.lever.material = s.data.lightOn ? mats.switchLeverOn : mats.switchLeverOff;
    s.lever.position.y = (baseLeverY.get(s.data.id) ?? s.lever.position.y) + (s.data.lightOn ? 0.03 : -0.03);
    lightsDirty = true;
  };
  let powerOnlineFn: () => boolean = () => true;
  const toggleLight = (roomId?: string, x = 0, z = 0, floor = 0, forceState?: boolean): SwitchMeshBinding | null => {
    const s = roomId ? switchById.get(roomId) ?? null : nearestSwitch(x, z, floor, 5.5);
    if (!s || s.data.broken) return null;
    if (!powerOnlineFn()) { s.data.lightOn = false; applySwitchVisual(s); return s; }
    s.data.lightOn = forceState !== undefined ? forceState : !s.data.lightOn;
    applySwitchVisual(s);
    return s;
  };
  const tapRaycast = (ndcX: number, ndcY: number, camera: THREE.Camera, px: number, pz: number, floor: number): string | null => {
    _rayTargets.length = 0;
    for (const d of doors) {
      if (!d.data.broken && (d.data.isExterior || entryById.get(d.buildingId)?.interiorGroup.visible) && Math.hypot(px - d.data.worldX, pz - d.data.worldZ) <= 6.5) _rayTargets.push(d.hitMesh);
    }
    for (const s of switches) {
      if (!s.data.broken && s.data.floor === floor && entryById.get(s.buildingId)?.interiorGroup.visible && Math.hypot(px - s.data.switchWorldX, pz - s.data.switchWorldZ) <= 6.5) _rayTargets.push(s.hitMesh);
    }
    if (!_rayTargets.length) return null;
    ndc.set(ndcX, ndcY); raycaster.setFromCamera(ndc, camera); raycaster.far = 6.5;
    const hits = raycaster.intersectObjects(_rayTargets, false);
    if (!hits.length) return null;
    const ud = hits[0].object.userData as { interactType?: string; doorId?: string; roomId?: string };
    if (ud.interactType === 'door' && ud.doorId) {
      const d = doorById.get(ud.doorId);
      if (d && !d.data.broken && Math.hypot(px - d.data.worldX, pz - d.data.worldZ) <= 5.5) {
        d.data.isOpen = !d.data.isOpen;
        doorSoundFn?.(d.data.isOpen, d.data.worldX, d.data.worldZ);
        return `door:${d.data.id}`;
      }
    }
    if (ud.interactType === 'switch' && ud.roomId) {
      const s = switchById.get(ud.roomId);
      if (s && !s.data.broken && s.data.floor === floor && Math.hypot(px - s.data.switchWorldX, pz - s.data.switchWorldZ) <= 5.5) { toggleLight(s.data.id); return `switch:${s.data.id}`; }
    }
    return null;
  };
  const update = (dt: number, activeBuilding: BuildingData | null, px: number, pz: number, yaw: number, floor: number, nightFactor: number, skipCull = false, seeThroughIds?: Set<string>) => {
    const rate = Math.min(1, dt * 7.0);
    for (const d of doors) {
      if (d.data.broken) continue;
      const target = d.data.isOpen ? 1 : 0;
      if (Math.abs(d.data.openProgress - target) > 0.002) {
        d.data.openProgress += (target - d.data.openProgress) * rate;
        if (Math.abs(d.data.openProgress - target) < 0.01) d.data.openProgress = target;
        applyDoorVisual(d);
      }
    }
    if (!skipCull) visibleInteriors = updateInteriorVisibility(cullEntries, activeBuilding, px, pz, yaw, seeThroughIds);
    else {
      let vc = 0;
      for (let i = 0; i < cullEntries.length; i++) if (cullEntries[i].interiorGroup.visible) vc++;
      visibleInteriors = vc;
    }

    const bId = activeBuilding?.id ?? '';
    const glassSig = seeThroughIds && seeThroughIds.size > 0 ? `${bId}|${Array.from(seeThroughIds).sort().join(',')}` : bId;
    // Transparent glass ONLY inside active building or High-tier nearest-4 in-view buildings; opaque reflective elsewhere
    if (glassSig !== lastWinBuildingId) {
      lastWinBuildingId = glassSig;
      for (let i = 0; i < cullEntries.length; i++) {
        const e = cullEntries[i];
        if (!e.windowMesh) continue;
        const isGlass = !!seeThroughIds && seeThroughIds.has(e.building.id);
        if (((bId && e.building.id === bId) || isGlass) && !e.building.collapsed) {
          e.windowMesh.material = mats.glassPane;
        } else {
          const useCool = e.building.category === 'office' || e.building.category === 'hospital' || e.building.category === 'bank' || e.building.category === 'utility';
          e.windowMesh.material = useCool ? mats.extWindowCool : mats.extWindowWarm;
        }
      }
    }

    const pwr = powerOnlineFn();
    if (!lightsDirty && bId === lastBuildingId && floor === lastFloor && Math.abs(nightFactor - lastNight) < 0.01 && pwr) return;
    lightsDirty = false; lastBuildingId = bId; lastFloor = floor; lastNight = nightFactor;

    // At most ONE real room PointLight at a time; all other lit rooms rely on glowing bulb/window materials
    if (pwr && activeBuilding?.interiorData && !activeBuilding.collapsed) {
      const fh = activeBuilding.floorHeight;
      let bestRoom: (typeof activeBuilding.interiorData.rooms)[number] | null = null;
      let bestDistSq = Infinity;
      for (const rm of activeBuilding.interiorData.rooms) {
        if (rm.floor !== floor || !rm.lightOn || rm.broken) continue;
        const dx = px - rm.worldX;
        const dz = pz - rm.worldZ;
        const dSq = dx * dx + dz * dz;
        if (dSq < bestDistSq) { bestDistSq = dSq; bestRoom = rm; }
      }
      if (bestRoom) {
        roomLight.visible = true;
        roomLight.position.set(bestRoom.worldX, (bestRoom.floor + 1) * fh - 0.55, bestRoom.worldZ);
        roomLight.intensity = 7.0 + nightFactor * 15.0;
        activeLightCount = 1;
        return;
      }
    }
    roomLight.visible = false;
    activeLightCount = 0;
  };
  return {
    doors, switches, doorById, switchById, cullEntries,
    get visibleInteriors() { return visibleInteriors; },
    get activeLightCount() { return activeLightCount; },
    toggleDoor, setDoorOpen, toggleLight, nearestDoor, nearestSwitch, tapRaycast, update,
    setPowerChecker: (fn: () => boolean) => { powerOnlineFn = fn; lightsDirty = true; },
    setDoorSoundCallback: (fn: (isOpen: boolean, x: number, z: number) => void) => { doorSoundFn = fn; },
    dispose: () => { scene.remove(roomLight); },
  };
}
