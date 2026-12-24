// interiorTypes.ts — Data structures for rooms, wall segments, openings, doors, switches, and stairs
import type { FurnitureCollider, FurnitureItemData, RoomAnchor } from './furnitureTypes';
export interface OpeningSpec {
  offset: number; // offset from wall segment center (-len/2 .. +len/2)
  bottom: number; // height from floor slab bottom (0 for doors)
  width: number;
  height: number;
  kind: 'door' | 'window';
}

export interface WallSegData {
  id: string;
  floor: number; // -1 for full-height exterior wall
  x1: number; z1: number; // local building coords
  x2: number; z2: number;
  height: number;
  thickness: number;
  openings: OpeningSpec[];
  isExterior: boolean;
}

export interface RoomData {
  id: string;
  buildingId: string;
  name: string;
  kind: string;
  floor: number;
  minX: number; maxX: number; // local building coords
  minZ: number; maxZ: number;
  centerX: number; centerZ: number; // local
  worldX: number; worldZ: number;
  floorColor: string;
  wallColor: string;
  ceilingColor: string;
  switchLocalX: number;
  switchLocalZ: number;
  switchWorldX: number;
  switchWorldZ: number;
  switchRotY: number;
  lightOn: boolean;
  broken?: boolean;
}

export interface DoorObjectData {
  id: string;
  buildingId: string;
  label: string;
  floor: number;
  isExterior: boolean;
  localX: number; localZ: number;
  localRotY: number; // wall tangent angle in local coords
  hingeLocalX: number; hingeLocalZ: number;
  worldX: number; worldZ: number;
  normalX: number; normalZ: number;
  width: number; height: number;
  color: string;
  isOpen: boolean;
  openProgress: number; // 0 = closed, 1 = open
  swingDir: number; // +1 or -1
  roomA?: string;
  roomB?: string;
  broken?: boolean;
}

export interface StairFlightData {
  id: string;
  buildingId: string;
  fromFloor: number;
  toFloor: number;
  minX: number; maxX: number; // local building coords
  minZ: number; maxZ: number;
  lowZ: number; // Z where y = fromFloor * fh
  highZ: number; // Z where y = toFloor * fh
  yBottom: number;
  yTop: number;
}

export interface SlabCutout {
  minX: number; maxX: number;
  minZ: number; maxZ: number;
}

export interface BuildingInteriorData {
  buildingId: string;
  wallColor: string;
  ceilingColor: string;
  floorColor: string;
  rooms: RoomData[];
  walls: WallSegData[];
  doors: DoorObjectData[];
  stairs: StairFlightData[];
  cutoutsByFloor: Record<number, SlabCutout[]>;
  furniture?: FurnitureItemData[];
  furnitureColliders?: FurnitureCollider[];
  activityAnchors?: RoomAnchor[];
}
