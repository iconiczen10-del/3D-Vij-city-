// interiorRooms.ts — Room division blueprints for homes (1-3 floors) delegating civic buildings cleanly
import { planCivicFloor } from './interiorCivicRooms';
import { planCricketHqFloor } from './interiorCricketRooms';
import { planVmcFloor } from './interiorVmcRooms';
import type { BuildingData } from './types';

export interface RoomBlueprint {
  name: string; kind: string;
  minX: number; maxX: number; minZ: number; maxZ: number;
}

export interface FloorPlanSpec {
  rooms: RoomBlueprint[];
  doors: Array<{ axis: 'h' | 'v'; coord: number; pos: number; width: number; label: string; roomA: string; roomB: string }>;
  partitions: Array<{
    x1: number; z1: number; x2: number; z2: number;
    doorOffsets: Array<{ offset: number; width: number; label: string; roomA: string; roomB: string }>;
  }>;
}

export function planRoomsForFloor(b: BuildingData, floor: number, usableMaxX: number): FloorPlanSpec {
  const hw = b.w / 2 - 0.16;
  const hd = b.d / 2 - 0.16;
  const xMin = -hw;
  const xMax = Math.min(hw, usableMaxX);
  const spanW = xMax - xMin;
  const splitZ = -0.15;

  if (b.kind === 'cricket_hq') return planCricketHqFloor(b, floor, xMin, xMax, hd, splitZ);
  if (b.kind === 'vmc_hq' || b.kind === 'vmc_pwd') return planVmcFloor(b, floor, xMin, xMax, hd, splitZ);
  if (b.category !== 'home') return planCivicFloor(b, floor, xMin, xMax, hd, splitZ);
  const mk = (name: string, kind: string, a: number, c: number, z0: number, z1: number): RoomBlueprint => ({
    name, kind, minX: a, maxX: c, minZ: z0, maxZ: z1,
  });

  if (floor === 0 && b.floors === 1) {
    const m1 = xMin + spanW * 0.36;
    const m2 = xMin + spanW * 0.68;
    return {
      rooms: [
        mk('Living Room', 'living', xMin, xMax, splitZ, hd),
        mk('Kitchen', 'kitchen', xMin, m1, -hd, splitZ),
        mk('Bathroom', 'bathroom', m1, m2, -hd, splitZ),
        mk('Bedroom', 'bedroom', m2, xMax, -hd, splitZ),
      ],
      doors: [],
      partitions: [
        {
          x1: xMin, z1: splitZ, x2: xMax, z2: splitZ,
          doorOffsets: [
            { offset: (xMin + m1) / 2 - (xMin + xMax) / 2, width: 1.05, label: 'Kitchen Door', roomA: 'Living Room', roomB: 'Kitchen' },
            { offset: (m1 + m2) / 2 - (xMin + xMax) / 2, width: 0.98, label: 'Bathroom Door', roomA: 'Living Room', roomB: 'Bathroom' },
            { offset: (m2 + xMax) / 2 - (xMin + xMax) / 2, width: 1.05, label: 'Bedroom Door', roomA: 'Living Room', roomB: 'Bedroom' },
          ],
        },
        { x1: m1, z1: -hd, x2: m1, z2: splitZ, doorOffsets: [] },
        { x1: m2, z1: -hd, x2: m2, z2: splitZ, doorOffsets: [] },
      ],
    };
  }
  if (floor === 0) {
    return {
      rooms: [mk('Living Room', 'living', xMin, xMax, splitZ, hd), mk('Kitchen', 'kitchen', xMin, xMax, -hd, splitZ)],
      doors: [],
      partitions: [{
        x1: xMin, z1: splitZ, x2: xMax, z2: splitZ,
        doorOffsets: [{ offset: -spanW * 0.16, width: 1.25, label: 'Kitchen Door', roomA: 'Living Room', roomB: 'Kitchen' }],
      }],
    };
  }
  if (floor === 1) {
    const m1 = xMin + spanW * 0.56;
    return {
      rooms: [mk('Bedroom 1', 'bedroom', xMin, xMax, splitZ, hd), mk('Bedroom 2', 'bedroom', xMin, m1, -hd, splitZ), mk('Bathroom', 'bathroom', m1, xMax, -hd, splitZ)],
      doors: [],
      partitions: [
        {
          x1: xMin, z1: splitZ, x2: xMax, z2: splitZ,
          doorOffsets: [
            { offset: (xMin + m1) / 2 - (xMin + xMax) / 2, width: 1.05, label: 'Bedroom 2 Door', roomA: 'Bedroom 1', roomB: 'Bedroom 2' },
            { offset: (m1 + xMax) / 2 - (xMin + xMax) / 2, width: 0.98, label: 'Bathroom Door', roomA: 'Bedroom 1', roomB: 'Bathroom' },
          ],
        },
        { x1: m1, z1: -hd, x2: m1, z2: splitZ, doorOffsets: [] },
      ],
    };
  }
  return {
    rooms: [mk('Bedroom 3', 'bedroom', xMin, xMax, splitZ, hd), mk('Bedroom 4', 'bedroom', xMin, xMax, -hd, splitZ)],
    doors: [],
    partitions: [{
      x1: xMin, z1: splitZ, x2: xMax, z2: splitZ,
      doorOffsets: [{ offset: -0.6, width: 1.1, label: 'Bedroom 4 Door', roomA: 'Bedroom 3', roomB: 'Bedroom 4' }],
    }],
  };
}
