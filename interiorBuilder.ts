// interiorBuilder.ts — Generates complete wall, window, door, stair, slab cutout, and room data per building
import { floorTopY } from './buildingMetrics';
import { planBuildingFurniture } from './furniturePlanner';
import { createRng } from './rng';
import { planRoomsForFloor } from './interiorRooms';
import type { BuildingInteriorData, DoorObjectData, OpeningSpec, RoomData, SlabCutout, StairFlightData, WallSegData } from './interiorTypes';
import type { BuildingData } from './types';

const INNER_WALLS = ['#ebe6dc', '#e3e0d8', '#dde4e2', '#e8dfd4', '#dde1e6', '#e6e2d5'];
const INNER_FLOORS = ['#8f6a48', '#a37f5a', '#7c6248', '#968f83', '#80888f', '#9c8669'];
const INNER_CEILS = ['#f3f0ea', '#efede8', '#ebeff0'];

function localToWorld(b: BuildingData, lx: number, lz: number): [number, number] {
  const c = Math.cos(b.rotY);
  const s = Math.sin(b.rotY);
  return [b.x + lx * c + lz * s, b.z - lx * s + lz * c];
}

function windowOpeningsForWall(b: BuildingData, length: number, skipCenterDoor: boolean): OpeningSpec[] {
  const ops: OpeningSpec[] = [];
  for (let f = 0; f < b.floors; f++) {
    const yBase = f * b.floorHeight + 0.92;
    const h = Math.min(1.38, b.floorHeight - 1.4);
    const cols = Math.max(2, Math.floor((length - 2.0) / 3.0));
    const step = (length - 2.2) / Math.max(1, cols);
    for (let i = 0; i < cols; i++) {
      const off = -((cols - 1) * step) / 2 + i * step;
      if (skipCenterDoor && f === 0 && Math.abs(off) < b.door.width / 2 + 1.0) continue;
      if (Math.abs(off) > length / 2 - 1.0) continue;
      ops.push({ offset: off, bottom: yBase, width: b.category === 'office' ? 1.7 : 1.15, height: h, kind: 'window' });
    }
  }
  return ops;
}

export function generateBuildingInterior(b: BuildingData): BuildingInteriorData {
  const rng = createRng(b.windowSeed + 7919);
  const hw = b.w / 2;
  const hd = b.d / 2;
  const t = 0.2;
  const wallColor = b.category === 'hospital' ? '#eef2f3' : b.category === 'office' ? '#e3e7ea' : rng.pick(INNER_WALLS);
  const floorColor = b.category === 'hospital' ? '#c6cfd1' : b.category === 'shop' ? '#bfb9ad' : rng.pick(INNER_FLOORS);
  const ceilingColor = rng.pick(INNER_CEILS);

  const walls: WallSegData[] = [];
  const doors: DoorObjectData[] = [];
  const rooms: RoomData[] = [];
  const stairs: StairFlightData[] = [];
  const cutoutsByFloor: Record<number, SlabCutout[]> = {};

  // Exterior shell walls with real front door opening + real punched window holes
  const frontOps: OpeningSpec[] = [
    { offset: 0, bottom: 0, width: b.door.width, height: b.door.height, kind: 'door' },
    ...windowOpeningsForWall(b, b.w, true),
  ];
  walls.push(
    { id: `${b.id}_w_f`, floor: -1, x1: -hw, z1: hd - t / 2, x2: hw, z2: hd - t / 2, height: b.wallHeight, thickness: t, openings: frontOps, isExterior: true },
    { id: `${b.id}_w_b`, floor: -1, x1: hw, z1: -hd + t / 2, x2: -hw, z2: -hd + t / 2, height: b.wallHeight, thickness: t, openings: windowOpeningsForWall(b, b.w, false), isExterior: true },
    { id: `${b.id}_w_r`, floor: -1, x1: hw - t / 2, z1: hd, x2: hw - t / 2, z2: -hd, height: b.wallHeight, thickness: t, openings: windowOpeningsForWall(b, b.d, false), isExterior: true },
    { id: `${b.id}_w_l`, floor: -1, x1: -hw + t / 2, z1: -hd, x2: -hw + t / 2, z2: hd, height: b.wallHeight, thickness: t, openings: windowOpeningsForWall(b, b.d, false), isExterior: true },
  );

  // Exterior front door object (hinged on local left edge of opening)
  const [dwx, dwz] = localToWorld(b, 0, hd - t / 2);
  doors.push({
    id: `${b.id}_door_front`, buildingId: b.id, label: `${b.name} Front Door`,
    floor: 0, isExterior: true, localX: 0, localZ: hd - t / 2, localRotY: 0,
    hingeLocalX: -b.door.width / 2, hingeLocalZ: hd - t / 2,
    worldX: dwx, worldZ: dwz, normalX: b.door.normalX, normalZ: b.door.normalZ,
    width: b.door.width, height: b.door.height, color: b.palette.door,
    isOpen: false, openProgress: 0, swingDir: -1,
  });

  // Alternating twin-lane stair shafts for multi-floor buildings
  const hasStairs = b.floors > 1;
  const laneW = 1.48;
  const usableMaxX = hasStairs ? hw - (b.floors > 2 ? laneW * 2 + 0.55 : laneW + 0.42) : hw - 0.16;

  for (let f = 0; f < b.floors - 1; f++) {
    const lane = f % 2;
    const lxMax = hw - 0.22 - lane * (laneW + 0.12);
    const lxMin = lxMax - laneW;
    const zPad = 1.55;
    const halfRun = Math.min(2.45, Math.max(1.85, (b.d - zPad * 2) / 2));
    const lowZ = lane === 0 ? halfRun : -halfRun;
    const highZ = lane === 0 ? -halfRun : halfRun;
    const cutout: SlabCutout = { minX: lxMin - 0.06, maxX: lxMax + 0.06, minZ: -halfRun - 0.06, maxZ: halfRun + 0.06 };
    stairs.push({
      id: `${b.id}_stair_${f}`, buildingId: b.id, fromFloor: f, toFloor: f + 1,
      minX: lxMin, maxX: lxMax, minZ: -halfRun, maxZ: halfRun,
      lowZ, highZ, yBottom: floorTopY(f, b.floorHeight), yTop: floorTopY(f + 1, b.floorHeight),
    });
    cutoutsByFloor[f + 1] = [...(cutoutsByFloor[f + 1] || []), cutout];
  }

  // Per-floor rooms, interior partitions, interior doors, and wall light switches
  for (let f = 0; f < b.floors; f++) {
    const spec = planRoomsForFloor(b, f, usableMaxX);
    spec.rooms.forEach((rb, ri) => {
      const cx = (rb.minX + rb.maxX) / 2;
      const cz = (rb.minZ + rb.maxZ) / 2;
      const [wx, wz] = localToWorld(b, cx, cz);
      const swx = rb.minX + 0.35;
      const swz = rb.maxZ - 0.35;
      const [swwx, swwz] = localToWorld(b, swx, swz);
      rooms.push({
        id: `${b.id}_f${f}_r${ri}`, buildingId: b.id, name: rb.name, kind: rb.kind, floor: f,
        minX: rb.minX, maxX: rb.maxX, minZ: rb.minZ, maxZ: rb.maxZ,
        centerX: cx, centerZ: cz, worldX: wx, worldZ: wz,
        floorColor, wallColor, ceilingColor,
        switchLocalX: swx, switchLocalZ: swz, switchWorldX: swwx, switchWorldZ: swwz,
        switchRotY: 0, lightOn: f === 0 && ri === 0,
      });
    });

    spec.partitions.forEach((pt, pi) => {
      const len = Math.hypot(pt.x2 - pt.x1, pt.z2 - pt.z1);
      const cx = (pt.x1 + pt.x2) / 2;
      const cz = (pt.z1 + pt.z2) / 2;
      const angle = Math.atan2(-(pt.z2 - pt.z1), pt.x2 - pt.x1);
      const ops: OpeningSpec[] = pt.doorOffsets.map((d) => ({ offset: d.offset, bottom: 0, width: d.width, height: 2.2, kind: 'door' }));
      walls.push({
        id: `${b.id}_f${f}_p${pi}`, floor: f, x1: pt.x1, z1: pt.z1, x2: pt.x2, z2: pt.z2,
        height: b.floorHeight - 0.08, thickness: 0.16, openings: ops, isExterior: false,
      });
      pt.doorOffsets.forEach((d, di) => {
        const dx = cx + (d.offset * (pt.x2 - pt.x1)) / len;
        const dz = cz + (d.offset * (pt.z2 - pt.z1)) / len;
        const [dwx2, dwz2] = localToWorld(b, dx, dz);
        const hX = dx - ((d.width / 2) * (pt.x2 - pt.x1)) / len;
        const hZ = dz - ((d.width / 2) * (pt.z2 - pt.z1)) / len;
        doors.push({
          id: `${b.id}_f${f}_door_${pi}_${di}`, buildingId: b.id, label: d.label,
          floor: f, isExterior: false, localX: dx, localZ: dz, localRotY: angle,
          hingeLocalX: hX, hingeLocalZ: hZ, worldX: dwx2, worldZ: dwz2,
          normalX: Math.sin(b.rotY + angle), normalZ: Math.cos(b.rotY + angle),
          width: d.width, height: 2.2, color: b.palette.door,
          isOpen: false, openProgress: 0, swingDir: -1, roomA: d.roomA, roomB: d.roomB,
        });
      });
    });
  }
  const furn = planBuildingFurniture(b, rooms, doors, stairs);
  return {
    buildingId: b.id, wallColor, ceilingColor, floorColor, rooms, walls, doors, stairs, cutoutsByFloor,
    furniture: furn.items, furnitureColliders: furn.colliders, activityAnchors: furn.anchors,
  };
}
