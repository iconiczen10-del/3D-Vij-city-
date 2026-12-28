// imperialConfig.ts — Fixed Imperial City & Highway geometry, connected-area boundaries, colliders, and reserved plots
import type { ColliderBox, RoadSegment } from './types';

export interface WorldRect {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export const VIJ_BOUNDS: WorldRect = { minX: -104, maxX: 186, minZ: -84, maxZ: 230 };
export const HIGHWAY_BOUNDS: WorldRect = { minX: -12, maxX: 12, minZ: -264, maxZ: -84 };
export const IMPERIAL_BOUNDS: WorldRect = { minX: -50, maxX: 50, minZ: -364, maxZ: -264 };
export const CONNECTED_WORLD_BOUNDS: WorldRect = { minX: -104, maxX: 186, minZ: -364, maxZ: 230 };

export const VIJ_NORTH_GATE_WIDTH = 10;
export const IMPERIAL_GATE_WIDTH = 10;
export const IMPERIAL_WALL_HEIGHT = 6.4;
export const IMPERIAL_WALL_THICKNESS = 1.6;
export const HIGHWAY_HALF_CLEAR = 11.4;

export const ZONE_IMPERIAL_CENTER_Z = -174;
export const ZONE_ENTER_IMPERIAL_Z = -182;
export const ZONE_EXIT_IMPERIAL_Z = -166;

// Two-lane road connecting Vij h:-68 north through the x=0 gate to Imperial's south gate
export const HIGHWAY_CONNECT_ROAD: RoadSegment = {
  axis: 'v', coord: 0, start: -264, end: -68, width: 8, sidewalk: 2,
};

export const HIGHWAY_S_BEND_AMP = 3.0;
export const HIGHWAY_LANE_WIDTH = 8.0;
export const HIGHWAY_SHOULDER_WIDTH = 1.6;
export const HIGHWAY_POND = { x: -22.5, z: -146, rx: 8.6, rz: 12.2 };
const S_BEND_NORM = 0.649519052838329; // peak of sin(2πt)*(1-cos(2πt))/2

/** Shared bus-friendly S-bend centerline X (0 offset & 0 slope at both gates). */
export function highwayCenterX(z: number): number {
  const z0 = HIGHWAY_BOUNDS.maxZ; const z1 = HIGHWAY_BOUNDS.minZ;
  if (z >= z0 || z <= z1) return 0;
  const u = (2 * Math.PI * (z - z0)) / (z1 - z0);
  return (HIGHWAY_S_BEND_AMP / S_BEND_NORM) * Math.sin(u) * (1 - Math.cos(u)) * 0.5;
}

/** First derivative dx/dz of the highway S-bend centerline. */
export function highwaySlopeDXDZ(z: number): number {
  const z0 = HIGHWAY_BOUNDS.maxZ; const z1 = HIGHWAY_BOUNDS.minZ;
  if (z >= z0 || z <= z1) return 0;
  const duDz = (2 * Math.PI) / (z1 - z0); const u = duDz * (z - z0);
  return (HIGHWAY_S_BEND_AMP / S_BEND_NORM) * 0.5 * (Math.cos(u) * (1 - Math.cos(u)) + Math.sin(u) ** 2) * duDz;
}

/** Road tangent yaw angle (radians) matching highwayCenterX(z). */
export function highwayYaw(z: number): number { return Math.atan2(highwaySlopeDXDZ(z), 1); }
// Fixed seed-independent Imperial City layout (no buildings yet)
export const IMPERIAL_ROADS: RoadSegment[] = [
  { axis: 'v', coord: 0, start: -350, end: -264, width: 8, sidewalk: 2 },
  { axis: 'h', coord: -314, start: -44, end: 44, width: 7, sidewalk: 1.8 },
];

export const IMPERIAL_SQUARE: WorldRect = { minX: -14, maxX: 14, minZ: -328, maxZ: -300 };

export interface ReservedPlot {
  id: string;
  label: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export const IMPERIAL_RESERVED_PLOTS: ReservedPlot[] = [
  { id: 'imp_plot_sw', label: 'South-West Plot', minX: -43, maxX: -12, minZ: -298, maxZ: -272 },
  { id: 'imp_plot_se', label: 'South-East Plot', minX: 12, maxX: 43, minZ: -298, maxZ: -272 },
  { id: 'imp_plot_nw', label: 'North-West Plot', minX: -43, maxX: -12, minZ: -356, maxZ: -330 },
  { id: 'imp_plot_ne', label: 'North-East Plot', minX: 12, maxX: 43, minZ: -356, maxZ: -330 },
];

const CONNECTED_RECTS: WorldRect[] = [VIJ_BOUNDS, HIGHWAY_BOUNDS, IMPERIAL_BOUNDS];

function inRect(r: WorldRect, x: number, z: number, m: number): boolean {
  return x >= r.minX + m && x <= r.maxX - m && z >= r.minZ + m && z <= r.maxZ - m;
}

function inGateBridge(x: number, z: number, gateZ: number, halfW: number, m: number): boolean {
  return Math.abs(x) <= Math.max(0.2, halfW - m) && Math.abs(z - gateZ) <= m + 0.8;
}

export function isInsideConnectedWorld(x: number, z: number, margin = 0): boolean {
  const m = Math.max(0, margin);
  if (inRect(VIJ_BOUNDS, x, z, m)) return true;
  if (inRect(HIGHWAY_BOUNDS, x, z, m)) return true;
  if (inRect(IMPERIAL_BOUNDS, x, z, m)) return true;
  if (inGateBridge(x, z, VIJ_BOUNDS.minZ, VIJ_NORTH_GATE_WIDTH / 2, m)) return true;
  if (inGateBridge(x, z, IMPERIAL_BOUNDS.maxZ, IMPERIAL_GATE_WIDTH / 2, m)) return true;
  return false;
}

function clampToRect(r: WorldRect, x: number, z: number, m: number): { x: number; z: number } {
  return {
    x: Math.max(r.minX + m, Math.min(r.maxX - m, x)),
    z: Math.max(r.minZ + m, Math.min(r.maxZ - m, z)),
  };
}

export function clampToConnectedWorld(x: number, z: number, margin = 0.6): { x: number; z: number; clamped: boolean } {
  const m = Math.max(0, margin);
  if (isInsideConnectedWorld(x, z, m)) return { x, z, clamped: false };

  let bestX = x;
  let bestZ = z;
  let bestD2 = Infinity;
  for (const r of CONNECTED_RECTS) {
    const c = clampToRect(r, x, z, m);
    const d2 = (c.x - x) ** 2 + (c.z - z) ** 2;
    if (d2 < bestD2) { bestD2 = d2; bestX = c.x; bestZ = c.z; }
  }
  return { x: bestX, z: bestZ, clamped: true };
}

/** Static solid colliders for Imperial stone walls, south gate wings, highway rails, and Vij north fence wings. */
export function getImperialBoundaryColliders(): ColliderBox[] {
  const ib = IMPERIAL_BOUNDS;
  const hb = HIGHWAY_BOUNDS;
  const vb = VIJ_BOUNDS;
  const wt = IMPERIAL_WALL_THICKNESS / 2;
  const gh = IMPERIAL_GATE_WIDTH / 2;
  const vgh = VIJ_NORTH_GATE_WIDTH / 2;
  const railX = HIGHWAY_HALF_CLEAR + 0.3;

  return [
    // Imperial City stone perimeter walls (one south gate at x=0)
    { id: 'imp_wall_w', kind: 'fence', minX: ib.minX - wt, maxX: ib.minX + wt, minZ: ib.minZ - wt, maxZ: ib.maxZ + wt },
    { id: 'imp_wall_e', kind: 'fence', minX: ib.maxX - wt, maxX: ib.maxX + wt, minZ: ib.minZ - wt, maxZ: ib.maxZ + wt },
    { id: 'imp_wall_n', kind: 'fence', minX: ib.minX - wt, maxX: ib.maxX + wt, minZ: ib.minZ - wt, maxZ: ib.minZ + wt },
    { id: 'imp_wall_sw', kind: 'fence', minX: ib.minX - wt, maxX: -gh, minZ: ib.maxZ - wt, maxZ: ib.maxZ + wt },
    { id: 'imp_wall_se', kind: 'fence', minX: gh, maxX: ib.maxX + wt, minZ: ib.maxZ - wt, maxZ: ib.maxZ + wt },
    // Highway boundary guardrails
    { id: 'hwy_rail_w', kind: 'fence', minX: -railX - 0.3, maxX: -railX + 0.3, minZ: hb.minZ, maxZ: hb.maxZ },
    { id: 'hwy_rail_e', kind: 'fence', minX: railX - 0.3, maxX: railX + 0.3, minZ: hb.minZ, maxZ: hb.maxZ },
    // Vij north fence wings outside the x=0 gate
    { id: 'vij_nfence_w', kind: 'fence', minX: vb.minX, maxX: -vgh, minZ: vb.minZ - 0.35, maxZ: vb.minZ + 0.35 },
    { id: 'vij_nfence_e', kind: 'fence', minX: vgh, maxX: vb.maxX, minZ: vb.minZ - 0.35, maxZ: vb.minZ + 0.35 },
  ];
}
