// townExpansionConfig.ts — East urban expansion: roads, Municipal District, Residential & Commercial Extensions, Market, East Park
import type { CivicSpec, HomeTemplate } from './buildingCatalog';
import type { Facing, RoadSegment } from './types';

export const EXPANDED_WORLD_BOUNDS = { minX: -104, maxX: 186, minZ: -84, maxZ: 84 };

// Connects cleanly to existing h:-68 and h:68 at x=79.5 with zero clipping on east homes (x<=95.5)
export const EXPANSION_ROADS: RoadSegment[] = [
  { axis: 'h', coord: -68, start: 79.5, end: 169.5, width: 7, sidewalk: 2 },
  { axis: 'h', coord: 68, start: 79.5, end: 169.5, width: 7, sidewalk: 2 },
  { axis: 'v', coord: 108, start: -71.5, end: 71.5, width: 8, sidewalk: 2.5 },
  { axis: 'v', coord: 158, start: -71.5, end: 71.5, width: 7, sidewalk: 2 },
  { axis: 'h', coord: -22, start: 108, end: 161.5, width: 7.5, sidewalk: 2.2 },
  { axis: 'h', coord: 22, start: 108, end: 161.5, width: 7.5, sidewalk: 2.2 },
];

export const EAST_PARK_BOUNDS = { minX: 118, maxX: 150, minZ: -15, maxZ: -3 };
export const MARKET_BOUNDS = { minX: 118, maxX: 148, minZ: 30, maxZ: 43 };
export const PWD_YARD_BOUNDS = { minX: 120, maxX: 147, minZ: -45, maxZ: -30.5 };
export const VMC_PARKING_BOUNDS = { minX: 116, maxX: 123, minZ: 0, maxZ: 12 };

export const MUNICIPAL_SPECS: CivicSpec[] = [
  {
    id: 'vmc_hq', name: 'Vij Municipal Corp. HQ', category: 'municipal', kind: 'vmc_hq',
    x: 134, z: 4.5, w: 18, d: 11, facing: 'S', floors: 2, floorHeight: 3.85,
    roofType: 'flat', wallStyle: 'stone',
    wall: '#e3e0d7', trim: '#b7b0a0', roof: '#3d4852', door: '#243a4d', accent: '#276878',
  },
  {
    id: 'vmc_pwd', name: 'VMC Public Works Dept.', category: 'municipal', kind: 'vmc_pwd',
    x: 133.5, z: -52.5, w: 17, d: 10.5, facing: 'S', floors: 1, floorHeight: 4.35,
    roofType: 'sawtooth', wallStyle: 'concrete',
    wall: '#b8bec2', trim: '#4e5860', roof: '#3e464d', door: '#2e373f', accent: '#cf8b28',
  },
];

export const EXPANSION_SHOPS: CivicSpec[] = [
  {
    id: 'shop_bakery', name: 'Corner Bakery', category: 'shop', kind: 'bakery',
    x: 173, z: -44, w: 10, d: 8.5, facing: 'W', floors: 1, floorHeight: 3.9,
    roofType: 'flat', wallStyle: 'plaster',
    wall: '#efe3d1', trim: '#cbb69e', roof: '#5a4d42', door: '#5c3b28', accent: '#b85c38',
  },
  {
    id: 'shop_hardware', name: 'Vij Hardware', category: 'shop', kind: 'hardware',
    x: 173, z: -10, w: 10.5, d: 8.5, facing: 'W', floors: 1, floorHeight: 4.0,
    roofType: 'flat', wallStyle: 'concrete',
    wall: '#d3d7d9', trim: '#70787e', roof: '#474f54', door: '#2f3d47', accent: '#365f82',
  },
  {
    id: 'shop_pharmacy', name: 'East Pharmacy', category: 'shop', kind: 'pharmacy',
    x: 173, z: 10, w: 10, d: 8.5, facing: 'W', floors: 1, floorHeight: 3.9,
    roofType: 'flat', wallStyle: 'plaster',
    wall: '#e6eff0', trim: '#b4cbd0', roof: '#495a5e', door: '#2a5662', accent: '#2e7d62',
  },
];

export interface ExpansionHomeSpec extends HomeTemplate {
  x: number;
  z: number;
  facing: Facing;
}

// 6 new homes adding 16 resident slots (35 + 16 = 51 slots for 50 citizens)
export const EXPANSION_HOMES: ExpansionHomeSpec[] = [
  { id: 'home_15', name: 'Lotus Cottage', kind: 'cottage', x: 122, z: 54, facing: 'S', w: 7.8, d: 6.8, floors: 1, floorHeight: 3.1, roofType: 'gable', wallStyle: 'plaster', residentCapacity: 2 },
  { id: 'home_16', name: 'Banyan Terrace', kind: 'townhouse', x: 134, z: 54, facing: 'S', w: 8.0, d: 7.2, floors: 2, floorHeight: 2.95, roofType: 'flat', wallStyle: 'brick', residentCapacity: 3 },
  { id: 'home_17', name: 'Jasmine House', kind: 'family', x: 146, z: 54, facing: 'S', w: 8.2, d: 7.2, floors: 2, floorHeight: 3.0, roofType: 'hip', wallStyle: 'plaster', residentCapacity: 3 },
  { id: 'home_18', name: 'Teak Villa', kind: 'villa', x: 173, z: 35, facing: 'W', w: 9.2, d: 7.8, floors: 2, floorHeight: 3.05, roofType: 'hip', wallStyle: 'brick', residentCapacity: 3 },
  { id: 'home_19', name: 'Neem House', kind: 'family', x: 173, z: 51, facing: 'W', w: 9.0, d: 7.4, floors: 2, floorHeight: 3.0, roofType: 'gable', wallStyle: 'plaster', residentCapacity: 3 },
  { id: 'home_20', name: 'Mango Cottage', kind: 'cottage', x: 173, z: -58, facing: 'W', w: 7.6, d: 6.6, floors: 1, floorHeight: 3.1, roofType: 'gable', wallStyle: 'brick', residentCapacity: 2 },
];

export interface FieldSite {
  id: string;
  label: string;
  x: number;
  z: number;
  kind: 'road' | 'waste' | 'park';
}

export const ROAD_MAINTENANCE_SITES: FieldSite[] = [
  { id: 'rd_conn_n', label: 'North Connector Ave', x: 108, z: -45, kind: 'road' },
  { id: 'rd_civic', label: 'Civic Avenue', x: 133, z: 22, kind: 'road' },
  { id: 'rd_mkt', label: 'Market Street', x: 133, z: -22, kind: 'road' },
  { id: 'rd_east', label: 'East Boulevard', x: 158, z: 0, kind: 'road' },
  { id: 'rd_south', label: 'South Ring Ext.', x: 134, z: 68, kind: 'road' },
  { id: 'pk_east', label: 'East Community Park', x: 134, z: -9, kind: 'park' },
];

export const WASTE_BIN_SITES: FieldSite[] = [
  { id: 'bin_mkt_w', label: 'Market West Bin', x: 121, z: 31.5, kind: 'waste' },
  { id: 'bin_mkt_e', label: 'Market East Bin', x: 145, z: 31.5, kind: 'waste' },
  { id: 'bin_bakery', label: 'Bakery Corner Bin', x: 165.5, z: -40.2, kind: 'waste' },
  { id: 'bin_pharm', label: 'Pharmacy Bin', x: 165.5, z: 13.8, kind: 'waste' },
  { id: 'bin_res_s', label: 'South Homes Bin', x: 134, z: 60.5, kind: 'waste' },
  { id: 'bin_park', label: 'East Park Bin', x: 121, z: -13.5, kind: 'waste' },
];

export const EXPANSION_SIGNS: Array<{ x: number; z: number; ry: number; title: string; bg: string }> = [
  { x: 102.5, z: 15.5, ry: -Math.PI / 2, title: 'VMC DISTRICT ->', bg: '#276878' },
  { x: 115.2, z: 28.8, ry: 0, title: 'NEIGHBOURHOOD MARKET', bg: '#b85c38' },
  { x: 115.2, z: -28.8, ry: 0, title: 'PUBLIC WORKS DEPT.', bg: '#cf8b28' },
  { x: 152.0, z: -15.5, ry: Math.PI / 2, title: 'COMMERCIAL & HOMES', bg: '#365f82' },
];
