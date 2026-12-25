// buildingCatalog.ts — Specifications for base 22 buildings (14 homes = 35 residents, 8 town buildings); extended by townExpansionConfig.ts to 33 total
import type { BuildingCategory, Facing, RoofType, WallStyle } from './types';

export interface HomeTemplate {
  id: string;
  name: string;
  kind: 'cottage' | 'townhouse' | 'family' | 'villa' | 'duplex';
  w: number;
  d: number;
  floors: number;
  floorHeight: number;
  roofType: RoofType;
  wallStyle: WallStyle;
  residentCapacity: number;
}

export interface HomeSlot {
  x: number;
  z: number;
  facing: Facing;
  maxW: number;
  maxD: number;
}

export interface CivicSpec {
  id: string;
  name: string;
  category: BuildingCategory;
  kind: string;
  x: number;
  z: number;
  w: number;
  d: number;
  facing: Facing;
  floors: number;
  floorHeight: number;
  roofType: RoofType;
  wallStyle: WallStyle;
  wall: string;
  trim: string;
  roof: string;
  door: string;
  accent: string;
}

// 14 homes totaling 35 residents: 4*2 + 4*2 + 3*3 + 2*3 + 1*4 = 35
export const HOME_TEMPLATES: HomeTemplate[] = [
  { id: 'home_01', name: 'Elm Cottage', kind: 'cottage', w: 7.4, d: 6.4, floors: 1, floorHeight: 3.1, roofType: 'gable', wallStyle: 'plaster', residentCapacity: 2 },
  { id: 'home_02', name: 'Birch Cottage', kind: 'cottage', w: 7.6, d: 6.6, floors: 1, floorHeight: 3.1, roofType: 'hip', wallStyle: 'brick', residentCapacity: 2 },
  { id: 'home_03', name: 'Cedar Cottage', kind: 'cottage', w: 7.2, d: 6.8, floors: 1, floorHeight: 3.1, roofType: 'gable', wallStyle: 'plaster', residentCapacity: 2 },
  { id: 'home_04', name: 'Pine Cottage', kind: 'cottage', w: 7.8, d: 6.4, floors: 1, floorHeight: 3.1, roofType: 'hip', wallStyle: 'brick', residentCapacity: 2 },
  { id: 'home_05', name: 'Maple Terrace', kind: 'townhouse', w: 7.6, d: 7.4, floors: 2, floorHeight: 2.9, roofType: 'flat', wallStyle: 'brick', residentCapacity: 2 },
  { id: 'home_06', name: 'Rowan Terrace', kind: 'townhouse', w: 7.8, d: 7.2, floors: 2, floorHeight: 2.9, roofType: 'gable', wallStyle: 'plaster', residentCapacity: 2 },
  { id: 'home_07', name: 'Alder Terrace', kind: 'townhouse', w: 7.4, d: 7.6, floors: 2, floorHeight: 2.9, roofType: 'flat', wallStyle: 'brick', residentCapacity: 2 },
  { id: 'home_08', name: 'Hazel Terrace', kind: 'townhouse', w: 7.8, d: 7.4, floors: 2, floorHeight: 2.9, roofType: 'gable', wallStyle: 'plaster', residentCapacity: 2 },
  { id: 'home_09', name: 'Oak House', kind: 'family', w: 9.4, d: 7.8, floors: 2, floorHeight: 3.0, roofType: 'gable', wallStyle: 'brick', residentCapacity: 3 },
  { id: 'home_10', name: 'Ash House', kind: 'family', w: 9.2, d: 7.6, floors: 2, floorHeight: 3.0, roofType: 'hip', wallStyle: 'plaster', residentCapacity: 3 },
  { id: 'home_11', name: 'Willow House', kind: 'family', w: 9.6, d: 7.8, floors: 2, floorHeight: 3.0, roofType: 'gable', wallStyle: 'brick', residentCapacity: 3 },
  { id: 'home_12', name: 'Linden Villa', kind: 'villa', w: 10.2, d: 8.2, floors: 2, floorHeight: 3.1, roofType: 'hip', wallStyle: 'plaster', residentCapacity: 3 },
  { id: 'home_13', name: 'Orchard Villa', kind: 'villa', w: 10.0, d: 8.0, floors: 2, floorHeight: 3.1, roofType: 'hip', wallStyle: 'brick', residentCapacity: 3 },
  { id: 'home_14', name: 'Square Manor', kind: 'duplex', w: 10.6, d: 8.4, floors: 3, floorHeight: 2.95, roofType: 'flat', wallStyle: 'brick', residentCapacity: 4 },
];

export const HOME_SLOTS: HomeSlot[] = [
  { x: -9, z: 39.5, facing: 'N', maxW: 11, maxD: 9 },
  { x: 9, z: 39.5, facing: 'N', maxW: 11, maxD: 9 },
  { x: -9, z: 54, facing: 'S', maxW: 11, maxD: 9 },
  { x: 9, z: 54, facing: 'S', maxW: 11, maxD: 9 },
  { x: 40, z: 39.5, facing: 'N', maxW: 12, maxD: 9 },
  { x: 60, z: 39.5, facing: 'N', maxW: 12, maxD: 9 },
  { x: 40, z: 54, facing: 'S', maxW: 12, maxD: 9 },
  { x: 60, z: 54, facing: 'S', maxW: 12, maxD: 9 },
  { x: -91, z: -48, facing: 'E', maxW: 12, maxD: 9 },
  { x: -91, z: -18, facing: 'E', maxW: 12, maxD: 9 },
  { x: -91, z: 10, facing: 'E', maxW: 12, maxD: 9 },
  { x: 91, z: -48, facing: 'W', maxW: 12, maxD: 9 },
  { x: 91, z: -12, facing: 'W', maxW: 12, maxD: 9 },
  { x: 91, z: 16, facing: 'W', maxW: 12, maxD: 9 },
];

export const CIVIC_BUILDINGS: CivicSpec[] = [
  {
    id: 'vij_mart', name: 'Vij Mart', category: 'shop', kind: 'mart',
    x: 9, z: -42, w: 13.5, d: 11, facing: 'S', floors: 1, floorHeight: 4.4,
    roofType: 'flat', wallStyle: 'plaster',
    wall: '#ebe5d8', trim: '#c7c0b2', roof: '#4e555b', door: '#36444e', accent: '#b84233',
  },
  {
    id: 'vij_bank', name: 'Vij Bank', category: 'bank', kind: 'bank',
    x: -9, z: -42, w: 13, d: 11, facing: 'S', floors: 2, floorHeight: 3.9,
    roofType: 'pediment', wallStyle: 'stone',
    wall: '#d9d3c7', trim: '#c2b9a8', roof: '#4f545b', door: '#3e3328', accent: '#9e8244',
  },
  {
    id: 'school', name: 'Vij Town School', category: 'school', kind: 'school',
    x: -50.5, z: -49.5, w: 24, d: 11.5, facing: 'S', floors: 2, floorHeight: 3.7,
    roofType: 'hip', wallStyle: 'brick',
    wall: '#a15a45', trim: '#eae3d5', roof: '#4b5058', door: '#3e4e5c', accent: '#3d5669',
  },
  {
    id: 'hospital', name: 'Vij Hospital', category: 'hospital', kind: 'hospital',
    x: 46, z: 0, w: 22, d: 13.5, facing: 'W', floors: 3, floorHeight: 3.6,
    roofType: 'flat', wallStyle: 'plaster',
    wall: '#e6eaec', trim: '#c4cdd1', roof: '#5a6369', door: '#2e5163', accent: '#2f7282',
  },
  {
    id: 'vijtech', name: 'Vijtech', category: 'office', kind: 'vijtech',
    x: -42, z: -8.5, w: 13, d: 11, facing: 'E', floors: 3, floorHeight: 3.55,
    roofType: 'flat', wallStyle: 'panel',
    wall: '#3c454e', trim: '#9ca8b4', roof: '#2e353d', door: '#24303a', accent: '#367588',
  },
  {
    id: 'vij_capital', name: 'Vij Capital', category: 'office', kind: 'vij_capital',
    x: -42.5, z: 9, w: 13, d: 12, facing: 'E', floors: 4, floorHeight: 3.55,
    roofType: 'flat', wallStyle: 'stone',
    wall: '#c7bfb0', trim: '#6f675b', roof: '#3e4247', door: '#383028', accent: '#8c6f3e',
  },
  {
    id: 'vij_industries', name: 'Vij Industries', category: 'industrial', kind: 'vij_industries',
    x: -91.5, z: 45, w: 18, d: 12, facing: 'E', floors: 2, floorHeight: 4.1,
    roofType: 'sawtooth', wallStyle: 'concrete',
    wall: '#8f9396', trim: '#52575b', roof: '#464d52', door: '#33393e', accent: '#c07a32',
  },
  {
    id: 'gj_electricity', name: 'GJ Electricity', category: 'utility', kind: 'gj_electricity',
    x: -38.5, z: 39.5, w: 11, d: 9, facing: 'N', floors: 2, floorHeight: 3.5,
    roofType: 'flat', wallStyle: 'concrete',
    wall: '#b8bdc0', trim: '#545c61', roof: '#41474c', door: '#2f353b', accent: '#d29c2c',
  },
];
