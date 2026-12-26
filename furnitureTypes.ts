// furnitureTypes.ts — Data contracts for procedural room furnishings, floor colliders, and citizen anchors
export type FurnitureKind =
  | 'bed' | 'nightstand' | 'wardrobe' | 'sofa' | 'coffeeTable' | 'tvConsole'
  | 'rug' | 'floorLamp' | 'plant' | 'kitchenCounter' | 'stove' | 'fridge'
  | 'diningTable' | 'chair' | 'toilet' | 'vanity' | 'shower'
  | 'shopShelf' | 'checkoutCounter' | 'storageRack' | 'crateStack'
  | 'bankCounter' | 'vaultRack' | 'goldPallet' | 'filingCabinet'
  | 'studentDesk' | 'chalkboard' | 'bookcase'
  | 'hospitalBed' | 'ivStand' | 'privacyScreen' | 'receptionDesk'
  | 'officeDesk' | 'conferenceTable' | 'execDesk' | 'workbench'
  | 'controlConsole' | 'breakerRack' | 'waitingBench'
  | 'trophyCabinet' | 'jerseyDisplay' | 'milestoneBatRack' | 'displayPlinth'
  | 'bigScreen' | 'bowlingMachine' | 'indoorNetCage' | 'helmetRack'
  | 'gymRack' | 'serverRack' | 'coolingUnit';

export type FurnitureAnchorRole = 'sleep' | 'work' | 'eat' | 'shop' | 'leisure';

export interface FurnitureItemData {
  id: string;
  kind: FurnitureKind;
  roomId: string;
  floor: number;
  x: number; // building-local center X
  z: number; // building-local center Z
  w: number; // footprint X before rotation
  d: number; // footprint Z before rotation
  rotY: number;
  solid: boolean;
  label?: string; // inspectable caption shown when tapped
  tint?: string;
}

export interface FurnitureCollider {
  id: string;
  floor: number;
  minX: number; maxX: number;
  minZ: number; maxZ: number;
}

export interface RoomAnchor {
  roomId: string;
  floor: number;
  x: number;
  z: number;
  yaw: number;
  role: FurnitureAnchorRole;
}

export interface FurniturePlanResult {
  items: FurnitureItemData[];
  colliders: FurnitureCollider[];
  anchors: RoomAnchor[];
}

export interface ExclusionRect {
  floor: number;
  minX: number; maxX: number;
  minZ: number; maxZ: number;
}
