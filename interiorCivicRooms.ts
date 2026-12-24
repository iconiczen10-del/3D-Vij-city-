// interiorCivicRooms.ts — Room blueprints for Vij Mart, Bank, School, Hospital, Offices, and GJ Electricity
import type { FloorPlanSpec, RoomBlueprint } from './interiorRooms';
import type { BuildingData } from './types';

export function planCivicFloor(
  b: BuildingData,
  floor: number,
  xMin: number,
  xMax: number,
  hd: number,
  splitZ: number,
): FloorPlanSpec {
  const spanW = xMax - xMin;
  const m = xMin + spanW * 0.52;
  const mk = (name: string, kind: string, a: number, c: number, z0: number, z1: number): RoomBlueprint => ({
    name, kind, minX: a, maxX: c, minZ: z0, maxZ: z1,
  });

  const frontName =
    b.category === 'shop' ? 'Shop Floor'
      : b.category === 'bank' ? (floor === 0 ? 'Bank Hall' : 'Executive Hall')
        : b.category === 'school' ? (floor === 0 ? 'Main Hall' : 'Upper Hall')
          : b.category === 'hospital' ? (floor === 0 ? 'Reception' : `Corridor F${floor + 1}`)
            : b.category === 'utility' ? (floor === 0 ? 'Control Room' : 'Monitoring Room')
              : floor === b.floors - 1 ? 'Executive Landing' : 'Work Area';
  const backLName =
    b.category === 'shop' ? 'Storage'
      : b.category === 'bank' ? (floor === 0 ? 'Counters' : 'Manager Office')
        : b.category === 'school' ? (floor === 0 ? 'Classroom 1' : 'Classroom 3')
          : b.category === 'hospital' ? (floor === 0 ? 'Doctor Room' : floor === 1 ? 'Ward B' : 'Ward C')
            : b.category === 'utility' ? 'Switchgear'
              : floor === b.floors - 1 ? 'CEO Room' : 'Meeting Room';
  const backRName =
    b.category === 'shop' ? 'Counter'
      : b.category === 'bank' ? (floor === 0 ? 'Vault' : 'Records')
        : b.category === 'school' ? (floor === 0 ? 'Classroom 2' : 'Office')
          : b.category === 'hospital' ? (floor === 0 ? 'Ward A' : `Doctor Room ${floor + 1}`)
            : b.category === 'utility' ? 'Panel Bay'
              : 'Work Area';

  return {
    rooms: [
      mk(frontName, 'main', xMin, xMax, splitZ, hd),
      mk(backLName, 'back_l', xMin, m, -hd, splitZ),
      mk(backRName, 'back_r', m, xMax, -hd, splitZ),
    ],
    doors: [],
    partitions: [
      {
        x1: xMin, z1: splitZ, x2: xMax, z2: splitZ,
        doorOffsets: [
          { offset: (xMin + m) / 2 - (xMin + xMax) / 2, width: b.category === 'shop' ? 1.5 : 1.25, label: `${backLName} Door`, roomA: frontName, roomB: backLName },
          { offset: (m + xMax) / 2 - (xMin + xMax) / 2, width: b.category === 'bank' && floor === 0 ? 1.2 : 1.3, label: `${backRName} Door`, roomA: frontName, roomB: backRName },
        ],
      },
      { x1: m, z1: -hd, x2: m, z2: splitZ, doorOffsets: [] },
    ],
  };
}
