// mapCatalog.ts — Light cartographic palette, named streets, districts, and building pin styles
import type { BuildingCategory, BuildingData, RoadSegment } from './types';
export { buildMapLandmarks, type MapLandmarkInfo } from './mapLandmarks';

export interface MapDistrictLabel {
  id: string;
  name: string;
  x: number;
  z: number;
  major: boolean;
}

export interface CategoryStyle {
  footprint: string;
  pinBg: string;
  label: string;
  glyph: string;
}

export const MAP_COLORS = {
  land: '#f1f3f4',
  park: '#cbe6c7',
  parkBorder: '#a6cca0',
  water: '#9ecae8',
  waterBorder: '#79b0d6',
  plaza: '#e8e4da',
  yard: '#e2e5e8',
  yardBorder: '#b8bec4',
  roadCasing: '#c9cfd6',
  roadPrimary: '#ffffff',
  roadSecondary: '#f9fafb',
  roadCenter: '#d8dee6',
  bldgStroke: '#b8c0c8',
  collapsedFill: '#cfc9c2',
  textPrimary: '#202124',
  textSecondary: '#4d5156',
  textDistrict: '#5f6368',
  halo: 'rgba(255,255,255,0.92)',
  player: '#1a73e8',
  bus: '#0f766e',
  selected: '#1a73e8',
};

export const CATEGORY_STYLES: Record<BuildingCategory, CategoryStyle> = {
  home: { footprint: '#e7dcd3', pinBg: '#8d6e63', label: 'Residential', glyph: 'H' },
  shop: { footprint: '#f2d6d3', pinBg: '#c53929', label: 'Shop', glyph: 'S' },
  bank: { footprint: '#efe5c6', pinBg: '#b07d1b', label: 'Bank', glyph: '$' },
  school: { footprint: '#d8e4ee', pinBg: '#3b6d96', label: 'School', glyph: 'E' },
  hospital: { footprint: '#cfe7ec', pinBg: '#0b8043', label: 'Hospital', glyph: '+' },
  office: { footprint: '#d7e0e8', pinBg: '#455a64', label: 'Office', glyph: 'O' },
  industrial: { footprint: '#e2dcd1', pinBg: '#6d5c48', label: 'Industrial', glyph: 'I' },
  utility: { footprint: '#f2e5bf', pinBg: '#c27b0f', label: 'Utility', glyph: 'U' },
  municipal: { footprint: '#cde2e6', pinBg: '#0f766e', label: 'Municipal', glyph: 'M' },
  cricket: { footprint: '#d6ecdb', pinBg: '#0b8043', label: 'Cricket HQ', glyph: 'C' },
};

export const DISTRICT_LABELS: MapDistrictLabel[] = [
  { id: 'd_square', name: 'Central Square', x: 0, z: 0, major: true },
  { id: 'd_park', name: 'Town Park', x: 51, z: -46.5, major: true },
  { id: 'd_yard', name: 'Gas Plant Yard', x: -57, z: 46, major: false },
  { id: 'd_vmc', name: 'VMC District', x: 134, z: 4.5, major: true },
  { id: 'd_pwd', name: 'Public Works', x: 133.5, z: -41, major: false },
  { id: 'd_market', name: 'Market Plaza', x: 133, z: 36.5, major: true },
  { id: 'd_epark', name: 'East Park', x: 134, z: -9, major: false },
  { id: 'd_cricket', name: 'Cricket Precinct', x: 0, z: 162, major: true },
  { id: 'd_south_enc', name: 'South Enclave', x: -32, z: 86.5, major: false },
  { id: 'd_highway', name: 'Imperial Highway', x: 0, z: -174, major: true },
  { id: 'd_imperial', name: 'Imperial City', x: 0, z: -342, major: true },
  { id: 'd_imp_sq', name: 'Imperial Square', x: 0, z: -314, major: false },
];

export function getRoadName(r: RoadSegment): string {
  if (r.axis === 'h') {
    if (r.coord === -68) return r.start >= 79 ? 'North Ring East' : 'North Ring Rd';
    if (r.coord === -24) return 'North Central Ave';
    if (r.coord === 24) return 'South Central Ave';
    if (r.coord === 68) return r.start >= 79 ? 'South Ring East' : 'South Ring Rd';
    if (r.coord === -22) return 'Market Street';
    if (r.coord === 22) return 'Civic Avenue';
    if (r.coord === 100) return 'Stadium Frontage Rd';
    return 'Cross Street';
  }
  if (r.coord === -76) return 'West Ring Rd';
  if (r.coord === -24) return 'West Main St';
  if (r.coord === 24) return 'East Main St';
  if (r.coord === 76) return 'Old East Ring';
  if (r.coord === 108) return 'Connector Ave';
  if (r.coord === 158) return 'East Boulevard';
  if (r.coord === 0) return 'Stadium Approach';
  if (r.coord === -54) return 'South West Link';
  return 'Avenue';
}

export function getBuildingDistrict(b: BuildingData): string {
  if (b.z > 76) {
    if (b.category === 'cricket' || b.x > 40) return 'Cricket Precinct';
    return 'South Enclave';
  }
  if (b.x >= 104) {
    if (b.category === 'municipal') return 'VMC Municipal District';
    if (b.z > 30) return 'East Residential';
    return 'East Quarter';
  }
  if (b.x < -30 && b.z > 24) return 'Industrial West';
  if (b.x > 24 && b.z < -24) return 'Parkside';
  return 'Town Center';
}
