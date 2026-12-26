// cricketConfig.ts — South Cricket Precinct coordinates, roads, 9 homes, Board HQ spec, stadium geometry, and bus stop
import type { CivicSpec } from './buildingCatalog';
import type { ExpansionHomeSpec } from './townExpansionConfig';
import type { RoadSegment } from './types';

export const CRICKET_WORLD_MAX_Z = 230;

// Connects south from existing South Ring Rd (h:68) without altering any existing block
export const CRICKET_ROADS: RoadSegment[] = [
  { axis: 'v', coord: 0, start: 68, end: 114, width: 10, sidewalk: 2.8 },
  { axis: 'h', coord: 100, start: -78, end: 94, width: 8, sidewalk: 2.4 },
  { axis: 'v', coord: -54, start: 68, end: 104, width: 7, sidewalk: 2 },
];

export const STADIUM_CENTER = { x: 0, z: 162 };
export const STADIUM_OVAL = { rx: 38, rz: 30, ropeMargin: 2.0, circleRx: 20, circleRz: 16.5 };
export const STADIUM_BOUNDS = { minX: -58, maxX: 58, minZ: 112, maxZ: 214 };
export const STADIUM_PARKING_BOUNDS = { minX: -48, maxX: -14, minZ: 109, maxZ: 120 };
export const CRICKET_PLAZA_BOUNDS = { minX: -14, maxX: 84, minZ: 107, maxZ: 134 };
export const STADIUM_GATE_POS = { x: 0, z: 117.5 };

export interface StandLayoutSpec {
  id: 'north' | 'south' | 'west' | 'east';
  label: string; color: string; covered: boolean;
  cx: number; cz: number; yaw: number; span: number; rows: number; cols: number;
  rowDepth: number; stepH: number;
}

// Single source of truth for BOTH 3D stand rendering AND stepped riser elevation physics
export const STAND_SPECS: StandLayoutSpec[] = [
  { id: 'north', label: 'Main Pavilion Stand (Covered)', color: '#1b6e42', covered: true, cx: 0, cz: 129.0, yaw: 0, span: 28, rows: 5, cols: 5, rowDepth: 1.05, stepH: 0.48 },
  { id: 'south', label: 'South End Stand', color: '#1e5d8f', covered: false, cx: 0, cz: 194.5, yaw: Math.PI, span: 26, rows: 5, cols: 5, rowDepth: 1.05, stepH: 0.48 },
  { id: 'west', label: 'West Terrace Stand', color: '#b85c2d', covered: false, cx: -40.5, cz: 162, yaw: Math.PI / 2, span: 24, rows: 5, cols: 5, rowDepth: 1.05, stepH: 0.48 },
  { id: 'east', label: 'East Terrace Stand', color: '#6b4d8c', covered: false, cx: 40.5, cz: 162, yaw: -Math.PI / 2, span: 24, rows: 5, cols: 5, rowDepth: 1.05, stepH: 0.48 },
];

export const STADIUM_BUS_STOP = {
  id: 'stop_stadium', label: 'Cricket Stadium Stop',
  x: 8, z: 106.4, roadAxis: 'h' as const, roadCoord: 100, dir: 1 as const,
};

export const CRICKET_HQ_SPEC: CivicSpec = {
  id: 'cricket_hq', name: 'Vij Cricket Board HQ', category: 'cricket', kind: 'cricket_hq',
  x: 68, z: 120, w: 22, d: 15, facing: 'W', floors: 2, floorHeight: 3.9,
  roofType: 'flat', wallStyle: 'stone',
  wall: '#e6e2d8', trim: '#c7b897', roof: '#2d3f36', door: '#1f4d36', accent: '#1b6e42',
};

// 9 south enclave homes adding 26 resident slots (51 + 26 = 77 slots for 75 citizens)
export const CRICKET_HOMES: ExpansionHomeSpec[] = [
  { id: 'home_21', name: 'Willow Cottage', kind: 'cottage', x: -72, z: 114.5, facing: 'N', w: 7.8, d: 6.8, floors: 1, floorHeight: 3.1, roofType: 'gable', wallStyle: 'plaster', residentCapacity: 2 },
  { id: 'home_22', name: 'Pavilion View', kind: 'townhouse', x: -58, z: 114.5, facing: 'N', w: 8.2, d: 7.0, floors: 2, floorHeight: 2.95, roofType: 'flat', wallStyle: 'brick', residentCapacity: 3 },
  { id: 'home_23', name: 'Boundary House', kind: 'family', x: -44, z: 86.5, facing: 'S', w: 8.2, d: 7.0, floors: 2, floorHeight: 3.0, roofType: 'hip', wallStyle: 'plaster', residentCapacity: 3 },
  { id: 'home_24', name: 'Crease Terrace', kind: 'family', x: -28, z: 86.5, facing: 'S', w: 8.2, d: 7.0, floors: 2, floorHeight: 3.0, roofType: 'gable', wallStyle: 'brick', residentCapacity: 3 },
  { id: 'home_25', name: 'Stump Villa', kind: 'villa', x: -14, z: 86.5, facing: 'S', w: 8.4, d: 7.2, floors: 2, floorHeight: 3.0, roofType: 'hip', wallStyle: 'plaster', residentCapacity: 3 },
  { id: 'home_26', name: 'Pitchside Villa', kind: 'villa', x: 18, z: 86.5, facing: 'S', w: 8.4, d: 7.2, floors: 2, floorHeight: 3.0, roofType: 'hip', wallStyle: 'brick', residentCapacity: 3 },
  { id: 'home_27', name: 'Seam Cottage', kind: 'family', x: 34, z: 86.5, facing: 'S', w: 8.2, d: 7.0, floors: 2, floorHeight: 3.0, roofType: 'gable', wallStyle: 'plaster', residentCapacity: 3 },
  { id: 'home_28', name: 'Spin Residence', kind: 'family', x: 50, z: 86.5, facing: 'S', w: 8.2, d: 7.0, floors: 2, floorHeight: 3.0, roofType: 'hip', wallStyle: 'brick', residentCapacity: 3 },
  { id: 'home_29', name: 'Cover Drive House', kind: 'townhouse', x: 66, z: 86.5, facing: 'S', w: 8.2, d: 7.0, floors: 2, floorHeight: 2.95, roofType: 'flat', wallStyle: 'plaster', residentCapacity: 3 },
];

export const CRICKET_HOME_IDS = new Set(CRICKET_HOMES.map((h) => h.id));

export const CRICKET_STREET_LAMPS: Array<[number, number, number]> = [
  [-6.8, 76, Math.PI / 2], [6.8, 76, -Math.PI / 2],
  [-6.8, 90, Math.PI / 2], [6.8, 90, -Math.PI / 2],
  [-62, 105.6, Math.PI], [-36, 105.6, Math.PI], [-16, 105.6, Math.PI],
  [20, 105.6, Math.PI], [44, 105.6, Math.PI], [68, 105.6, Math.PI], [86, 105.6, Math.PI],
  [52, 120, Math.PI / 2], [18, 122, Math.PI],
];

export const CRICKET_SIGNS: Array<{ x: number; z: number; ry: number; title: string; bg: string }> = [
  { x: 10.5, z: 75.5, ry: 0, title: 'STADIUM APPROACH', bg: '#1b6e42' },
  { x: -12, z: 107.8, ry: 0, title: 'VIJ CRICKET STADIUM', bg: '#165232' },
  { x: 46, z: 108.5, ry: -Math.PI / 2, title: 'CRICKET BOARD HQ ->', bg: '#1e3c5c' },
];
