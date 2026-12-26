// townConfig.ts — Road network geometry, block bounds, world limits, and palettes
import { CRICKET_ROADS, CRICKET_WORLD_MAX_Z } from './cricketConfig';
import { EXPANDED_WORLD_BOUNDS, EXPANSION_ROADS } from './townExpansionConfig';
import type { RoadSegment } from './types';

export const WORLD_BOUNDS = { ...EXPANDED_WORLD_BOUNDS, maxZ: CRICKET_WORLD_MAX_Z };

export const TOWN_ROADS: RoadSegment[] = [
  { axis: 'h', coord: -68, start: -79.5, end: 79.5, width: 7, sidewalk: 2 },
  { axis: 'h', coord: -24, start: -79.5, end: 79.5, width: 8, sidewalk: 2.5 },
  { axis: 'h', coord: 24, start: -79.5, end: 79.5, width: 8, sidewalk: 2.5 },
  { axis: 'h', coord: 68, start: -79.5, end: 79.5, width: 7, sidewalk: 2 },
  { axis: 'v', coord: -76, start: -71.5, end: 71.5, width: 7, sidewalk: 2 },
  { axis: 'v', coord: -24, start: -71.5, end: 71.5, width: 8, sidewalk: 2.5 },
  { axis: 'v', coord: 24, start: -71.5, end: 71.5, width: 8, sidewalk: 2.5 },
  { axis: 'v', coord: 76, start: -71.5, end: 71.5, width: 7, sidewalk: 2 },
  ...EXPANSION_ROADS,
  ...CRICKET_ROADS,
];

export const SQUARE_BOUNDS = {
  minX: -17.5,
  maxX: 17.5,
  minZ: -17.5,
  maxZ: 17.5,
  fountainR: 3.4,
};

export const PARK_BOUNDS = {
  minX: 30.5,
  maxX: 70.5,
  minZ: -62.5,
  maxZ: -30.5,
  pondX: 43,
  pondZ: -46.5,
  pondR: 5.2,
  gazeboX: 60,
  gazeboZ: -47,
};

export const YARD_BOUNDS = {
  minX: -68,
  maxX: -46,
  minZ: 34,
  maxZ: 58,
  gateX: -57,
  gateZ: 34,
  gateW: 5.2,
};

export const SPAWN_POINT = { x: 0, z: 12.5, yaw: 0 };

export const HOME_WALL_BRICK = ['#9e5b47', '#b06f55', '#8c5344', '#a66d58', '#8d6452'];
export const HOME_WALL_PLASTER = ['#e4dccb', '#d9d3c4', '#dde3dc', '#e7d7c3', '#ced7dc', '#dfd0c4'];
export const HOME_ROOFS = ['#6c3d32', '#4d555e', '#7c4836', '#56473d', '#455159'];
export const HOME_DOORS = ['#3b4d5a', '#6d3c2e', '#3c5446', '#4a3d35', '#5a393a'];
export const HOME_TRIMS = ['#f0ebe1', '#e8e2d7', '#ded8cd'];
export const HOME_ACCENTS = ['#546875', '#68735b', '#7b5548', '#4c5f68'];
export const TREE_TINTS = ['#4c6e3b', '#567841', '#3f6338', '#627d44', '#466840'];
export const FLOWER_COLORS = ['#d86c5b', '#e2b54d', '#cf7fa4', '#e5e0d4', '#869ed6'];

export function isOnRoadOrSidewalk(x: number, z: number, pad = 0): boolean {
  for (const r of TOWN_ROADS) {
    const half = r.width / 2 + r.sidewalk + pad;
    if (r.axis === 'h') {
      if (x >= r.start - pad && x <= r.end + pad && Math.abs(z - r.coord) <= half) return true;
    } else {
      if (z >= r.start - pad && z <= r.end + pad && Math.abs(x - r.coord) <= half) return true;
    }
  }
  return false;
}
