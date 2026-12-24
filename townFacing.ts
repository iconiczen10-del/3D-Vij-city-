// townFacing.ts — Facing angle, outward normal, and BuildingData factory with interior stubs
import type { BuildingData, Facing } from './types';

export function facingToRotY(facing: Facing): number {
  if (facing === 'N') return Math.PI;
  if (facing === 'E') return Math.PI / 2;
  if (facing === 'W') return -Math.PI / 2;
  return 0;
}

export function facingNormal(facing: Facing): [number, number] {
  if (facing === 'N') return [0, -1];
  if (facing === 'E') return [1, 0];
  if (facing === 'W') return [-1, 0];
  return [0, 1];
}

export function makeBuildingEntry(
  id: string,
  name: string,
  category: BuildingData['category'],
  kind: string,
  x: number,
  z: number,
  w: number,
  d: number,
  facing: Facing,
  floors: number,
  floorHeight: number,
  roofType: BuildingData['roofType'],
  wallStyle: BuildingData['wallStyle'],
  residentCapacity: number,
  palette: BuildingData['palette'],
  windowSeed: number,
): BuildingData {
  const rotY = facingToRotY(facing);
  const [nx, nz] = facingNormal(facing);
  const rotated = facing === 'E' || facing === 'W';
  const extX = rotated ? d / 2 : w / 2;
  const extZ = rotated ? w / 2 : d / 2;
  const doorX = x + nx * (d / 2);
  const doorZ = z + nz * (d / 2);
  const approachDist = category === 'hospital' ? 3.2 : 2.3;
  const wallHeight = floors * floorHeight;

  return {
    id, name, category, kind, x, z, w, d, facing, rotY, floors, floorHeight,
    wallHeight, roofType, wallStyle, residentCapacity, palette, windowSeed,
    minX: x - extX, maxX: x + extX, minZ: z - extZ, maxZ: z + extZ,
    door: {
      x: doorX, z: doorZ, normalX: nx, normalZ: nz,
      width: category === 'home' ? 1.15 : 2.0,
      height: category === 'home' ? 2.2 : 2.6,
      approachX: doorX + nx * approachDist,
      approachZ: doorZ + nz * approachDist,
    },
    interior: {
      ready: true,
      roomSlots: category === 'home' ? residentCapacity + 2 : floors * 4,
      floorCount: floors,
      floorHeight,
      entryLocalX: 0,
      entryLocalZ: d / 2 - 0.6,
    },
  };
}
