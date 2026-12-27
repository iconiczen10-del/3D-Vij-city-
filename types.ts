// types.ts — Core data contracts for town layout, buildings, doors, interiors, and runtime state
import type { BuildingInteriorData } from './interiorTypes';
import type { NpcInspectorSnapshot } from './npcTypes';
import type { RenderStatsSnapshot } from './renderStats';
export type QualityLevel = 'low' | 'medium' | 'high';
export type BuildingCategory = 'home' | 'shop' | 'bank' | 'school' | 'hospital' | 'office' | 'industrial' | 'utility' | 'municipal' | 'cricket';
export type RoofType = 'gable' | 'hip' | 'flat' | 'sawtooth' | 'pediment';
export type Facing = 'N' | 'S' | 'E' | 'W';
export type WallStyle = 'brick' | 'plaster' | 'concrete' | 'panel' | 'stone';

export interface DoorSpec {
  x: number; z: number; normalX: number; normalZ: number;
  width: number; height: number; approachX: number; approachZ: number;
}

export interface InteriorStub {
  ready: boolean; roomSlots: number; floorCount: number;
  floorHeight: number; entryLocalX: number; entryLocalZ: number;
}

export interface BuildingPalette {
  wall: string; trim: string; roof: string; door: string; accent: string;
}

export interface BuildingData {
  id: string; name: string; category: BuildingCategory; kind: string;
  x: number; z: number; w: number; d: number; facing: Facing; rotY: number;
  floors: number; floorHeight: number; wallHeight: number;
  roofType: RoofType; wallStyle: WallStyle; residentCapacity: number;
  palette: BuildingPalette; door: DoorSpec; interior: InteriorStub;
  interiorData?: BuildingInteriorData; windowSeed: number;
  minX: number; maxX: number; minZ: number; maxZ: number;
  collapsed?: boolean;
}

export interface ColliderBox {
  id: string; kind: 'building' | 'fence' | 'tank' | 'fountain' | 'gazebo' | 'bench';
  minX: number; maxX: number; minZ: number; maxZ: number;
}

export interface ColliderCircle {
  id: string; kind: 'tree' | 'lamp' | 'tank' | 'fountain' | 'post';
  x: number; z: number; r: number;
}

export interface TreeData {
  x: number; z: number; species: 'broadleaf' | 'pine';
  scale: number; rotY: number; tint: string; radius: number;
}

export interface LampData {
  x: number; z: number; height: number; style: 'street' | 'park'; rotY: number;
}

export interface BenchData { x: number; z: number; rotY: number; }

export interface RoadSegment {
  axis: 'h' | 'v'; coord: number; start: number; end: number; width: number; sidewalk: number;
}

export interface TownPlan {
  seed: number;
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  roads: RoadSegment[];
  square: { minX: number; maxX: number; minZ: number; maxZ: number; fountainR: number };
  park: { minX: number; maxX: number; minZ: number; maxZ: number; pondX: number; pondZ: number; pondR: number; gazeboX: number; gazeboZ: number };
  yard: { minX: number; maxX: number; minZ: number; maxZ: number; gateX: number; gateZ: number; gateW: number };
  spawn: { x: number; z: number; yaw: number };
  buildings: BuildingData[]; trees: TreeData[]; lamps: LampData[]; benches: BenchData[];
  flowers: Array<{ x: number; z: number; color: string; r: number }>;
  collidersBox: ColliderBox[]; collidersCircle: ColliderCircle[];
}

export interface HudSnapshot {
  timeText: string; phase: string; day: number; speed: number; paused: boolean; fps: number;
  playerX: number; playerZ: number; playerY: number; floor: number; yaw: number;
  insideRoom: { buildingId: string; buildingName: string; roomName: string; roomId: string; floor: number; lightOn: boolean } | null;
  actionDoor: { id: string; label: string; isOpen: boolean } | null;
  actionSwitch: { id: string; roomName: string; lightOn: boolean } | null;
  nearBuilding: { id: string; name: string; category: string; dist: number; capacity: number } | null;
  selectedNpc?: NpcInspectorSnapshot | null;
  npcCount?: number;
  inspectedLabel?: string | null;
  toolMode?: 'hand' | 'hammer' | 'force';
  powerOnline?: boolean;
  brokenCount?: number;
  collapsedCount?: number;
  renderStats?: RenderStatsSnapshot;
  date?: import('./calendarSystem').CalendarSnapshot;
  weather?: import('./weatherSystem').WeatherSnapshot;
  supply?: import('./supplyTypes').SupplySnapshot;
  vmc?: import('./vmcTypes').VmcSnapshot;
  liveCricket?: import('./cricketEconomyTypes').LiveMatchHudState | null;
  driveHud?: import('./playerDriving').ActiveDriveHud | null;
  nearVehicleLabel?: string | null;
}
