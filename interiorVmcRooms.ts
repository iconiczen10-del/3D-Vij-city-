// interiorVmcRooms.ts — Room blueprints for Vij Municipal Corp. HQ (2 floors) and Public Works Dept. (1 floor)
import type { FloorPlanSpec, RoomBlueprint } from './interiorRooms';
import type { BuildingData } from './types';

export function planVmcFloor(
  b: BuildingData,
  floor: number,
  xMin: number,
  xMax: number,
  hd: number,
  splitZ: number,
): FloorPlanSpec {
  const spanW = xMax - xMin;
  const m = xMin + spanW * 0.5;
  const mk = (name: string, kind: string, a: number, c: number, z0: number, z1: number): RoomBlueprint => ({
    name, kind, minX: a, maxX: c, minZ: z0, maxZ: z1,
  });

  if (b.kind === 'vmc_hq') {
    if (floor === 0) {
      return {
        rooms: [
          mk('Reception & Waiting', 'main', xMin, xMax, splitZ, hd),
          mk('Public Service Counters', 'back_l', xMin, m, -hd, splitZ),
          mk('Admin Offices', 'back_r', m, xMax, -hd, splitZ),
        ],
        doors: [],
        partitions: [
          {
            x1: xMin, z1: splitZ, x2: xMax, z2: splitZ,
            doorOffsets: [
              { offset: (xMin + m) / 2 - (xMin + xMax) / 2, width: 1.45, label: 'Service Counters Door', roomA: 'Reception & Waiting', roomB: 'Public Service Counters' },
              { offset: (m + xMax) / 2 - (xMin + xMax) / 2, width: 1.35, label: 'Admin Offices Door', roomA: 'Reception & Waiting', roomB: 'Admin Offices' },
            ],
          },
          { x1: m, z1: -hd, x2: m, z2: splitZ, doorOffsets: [] },
        ],
      };
    }
    return {
      rooms: [
        mk('Council Chamber', 'main', xMin, xMax, splitZ, hd),
        mk('Commissioner Office', 'back_l', xMin, m, -hd, splitZ),
        mk('Records & Permits', 'back_r', m, xMax, -hd, splitZ),
      ],
      doors: [],
      partitions: [
        {
          x1: xMin, z1: splitZ, x2: xMax, z2: splitZ,
          doorOffsets: [
            { offset: (xMin + m) / 2 - (xMin + xMax) / 2, width: 1.35, label: 'Commissioner Door', roomA: 'Council Chamber', roomB: 'Commissioner Office' },
            { offset: (m + xMax) / 2 - (xMin + xMax) / 2, width: 1.35, label: 'Records Door', roomA: 'Council Chamber', roomB: 'Records & Permits' },
          ],
        },
        { x1: m, z1: -hd, x2: m, z2: splitZ, doorOffsets: [] },
      ],
    };
  }

  // VMC Public Works Department (vmc_pwd)
  return {
    rooms: [
      mk('Equipment & Ops Bay', 'main', xMin, xMax, splitZ, hd),
      mk('Engineering Dept.', 'back_l', xMin, m, -hd, splitZ),
      mk('Waste Ops & Staff', 'back_r', m, xMax, -hd, splitZ),
    ],
    doors: [],
    partitions: [
      {
        x1: xMin, z1: splitZ, x2: xMax, z2: splitZ,
        doorOffsets: [
          { offset: (xMin + m) / 2 - (xMin + xMax) / 2, width: 1.35, label: 'Engineering Door', roomA: 'Equipment & Ops Bay', roomB: 'Engineering Dept.' },
          { offset: (m + xMax) / 2 - (xMin + xMax) / 2, width: 1.4, label: 'Waste Ops Door', roomA: 'Equipment & Ops Bay', roomB: 'Waste Ops & Staff' },
        ],
      },
      { x1: m, z1: -hd, x2: m, z2: splitZ, doorOffsets: [] },
    ],
  };
}
