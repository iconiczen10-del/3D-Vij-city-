// imperialCheck.ts — Automated audit verifying Imperial connectivity, S-bend clearance, bus curvature, sightline screen, gates & overlaps
import { isPointBlocked, PLAYER_RADIUS } from './collision';
import {
  clampToConnectedWorld, HIGHWAY_BOUNDS, HIGHWAY_LANE_WIDTH, HIGHWAY_SHOULDER_WIDTH,
  highwayCenterX, highwaySlopeDXDZ, IMPERIAL_BOUNDS, IMPERIAL_RESERVED_PLOTS,
  IMPERIAL_ROADS, IMPERIAL_SQUARE, isInsideConnectedWorld, ZONE_IMPERIAL_CENTER_Z,
} from './imperialConfig';
import { findPath, type NavGrid } from './pathfinder';
import type { TownPlan } from './types';
import { nextWorldZone } from './zoneManager';

export interface ImperialCheckReport {
  ok: boolean;
  connectedFromNorthRoad: boolean;
  connectedFromSpawn: boolean;
  pathLengthM: number;
  southGateOpen: boolean;
  vijNorthGateOpen: boolean;
  otherExitsBlocked: boolean;
  outsidePointsRejected: boolean;
  clampStaysInside: boolean;
  corridorObstructions: string[];
  plotOverlaps: string[];
  hillOverlaps: string[];
  zoneHysteresisOk: boolean;
  sBendInsideCorridor: boolean;
  maxSwingM: number;
  minTurnRadiusM: number;
  switchScreenedBothWays: boolean;
}

const HILL_SPOTS: Array<[number, number, number]> = [
  [-215, -165, 85], [235, -170, 92], [-235, 290, 82], [255, 295, 88],
  [20, -520, 115], [10, 365, 120], [-240, 60, 82], [295, 50, 92],
  [-82, -135, 34], [88, -142, 38], [-92, -208, 40], [96, -214, 36],
  [-112, -295, 42], [118, -305, 44],
];

function rectsOverlap(
  a: { minX: number; maxX: number; minZ: number; maxZ: number },
  b: { minX: number; maxX: number; minZ: number; maxZ: number },
): boolean {
  return a.minX < b.maxX && a.maxX > b.minX && a.minZ < b.maxZ && a.maxZ > b.minZ;
}

function circleHitsRect(cx: number, cz: number, r: number, rect: { minX: number; maxX: number; minZ: number; maxZ: number }): boolean {
  const x = Math.max(rect.minX, Math.min(cx, rect.maxX));
  const z = Math.max(rect.minZ, Math.min(cz, rect.maxZ));
  return (cx - x) ** 2 + (cz - z) ** 2 < r * r;
}

export function runImperialCheck(plan: TownPlan, nav: NavGrid): ImperialCheckReport {
  const pNorth = findPath(nav, 0, -68, 0, -314);
  const pSpawn = findPath(nav, plan.spawn.x, plan.spawn.z, 0, -314);
  let pathLengthM = 0;
  if (pSpawn && pSpawn.length > 1) {
    for (let i = 1; i < pSpawn.length; i++) {
      pathLengthM += Math.hypot(pSpawn[i].x - pSpawn[i - 1].x, pSpawn[i].z - pSpawn[i - 1].z);
    }
  }

  const southGateOpen = !isPointBlocked(plan, 0, IMPERIAL_BOUNDS.maxZ, PLAYER_RADIUS);
  const vijNorthGateOpen = !isPointBlocked(plan, 0, -84, PLAYER_RADIUS);
  const exitProbes: Array<[number, number]> = [
    [-52, -314], [52, -314], [0, -366], [-20, -264], [20, -264],
    [-20, -84], [20, -84], [-13, -174], [13, -174],
  ];
  const otherExitsBlocked = exitProbes.every(([x, z]) => isPointBlocked(plan, x, z, PLAYER_RADIUS));

  const outProbes: Array<[number, number]> = [
    [-40, -174], [40, -174], [0, -370], [-60, -314], [60, -314], [-110, 0], [200, 0],
  ];
  const outsidePointsRejected = outProbes.every(([x, z]) => !isInsideConnectedWorld(x, z, 0));
  const clampStaysInside = outProbes.every(([x, z]) => {
    const cl = clampToConnectedWorld(x, z, 0.5);
    return cl.clamped && isInsideConnectedWorld(cl.x, cl.z, 0.45);
  });

  // Verify S-bend stays cleanly inside corridor with bus-friendly curvature
  const halfRoad = HIGHWAY_LANE_WIDTH / 2 + HIGHWAY_SHOULDER_WIDTH;
  let maxSwingM = 0;
  let maxKappa = 0;
  let sBendInsideCorridor = true;
  const dz = 1.0;
  for (let z = HIGHWAY_BOUNDS.minZ; z <= HIGHWAY_BOUNDS.maxZ; z += dz) {
    const cx = highwayCenterX(z);
    maxSwingM = Math.max(maxSwingM, Math.abs(cx));
    if (Math.abs(cx) + halfRoad > 11.4) sBendInsideCorridor = false;
    const s1 = highwaySlopeDXDZ(z);
    const s2 = highwaySlopeDXDZ(Math.min(HIGHWAY_BOUNDS.maxZ, z + dz));
    const kappa = Math.abs((s2 - s1) / dz) / Math.pow(1 + s1 * s1, 1.5);
    if (kappa > maxKappa) maxKappa = kappa;
  }
  const minTurnRadiusM = maxKappa > 1e-6 ? Math.round(1 / maxKappa) : 9999;
  const switchScreenedBothWays =
    Math.abs(highwayCenterX(ZONE_IMPERIAL_CENTER_Z - 30) - highwayCenterX(ZONE_IMPERIAL_CENTER_Z + 30)) >= 5.0;

  const corridorObstructions: string[] = [];
  for (const b of plan.buildings) {
    if (b.maxZ > -264 && b.minZ < -70 && b.maxX > -11.2 && b.minX < 11.2) corridorObstructions.push(`building:${b.id}`);
  }
  for (const t of plan.trees) {
    if (t.z > -264 && t.z < -70 && Math.abs(t.x - highwayCenterX(t.z)) < 11.2) {
      corridorObstructions.push(`tree:${t.x.toFixed(1)},${t.z.toFixed(1)}`);
    }
  }

  const plotOverlaps: string[] = [];
  const roadRects = IMPERIAL_ROADS.map((r) => (r.axis === 'h'
    ? { minX: r.start, maxX: r.end, minZ: r.coord - r.width / 2 - r.sidewalk, maxZ: r.coord + r.width / 2 + r.sidewalk }
    : { minX: r.coord - r.width / 2 - r.sidewalk, maxX: r.coord + r.width / 2 + r.sidewalk, minZ: r.start, maxZ: r.end }));
  for (const pl of IMPERIAL_RESERVED_PLOTS) {
    if (rectsOverlap(pl, IMPERIAL_SQUARE)) plotOverlaps.push(`${pl.id}:square`);
    roadRects.forEach((rr, i) => { if (rectsOverlap(pl, rr)) plotOverlaps.push(`${pl.id}:road_${i}`); });
  }

  const hillOverlaps: string[] = [];
  HILL_SPOTS.forEach(([hx, hz, hr], i) => {
    if (circleHitsRect(hx, hz, hr, HIGHWAY_BOUNDS)) hillOverlaps.push(`hill_${i}:highway`);
    if (circleHitsRect(hx, hz, hr, IMPERIAL_BOUNDS)) hillOverlaps.push(`hill_${i}:imperial`);
  });

  const zoneHysteresisOk =
    nextWorldZone('town', -174) === 'town' && nextWorldZone('town', -185) === 'imperial' &&
    nextWorldZone('imperial', -174) === 'imperial' && nextWorldZone('imperial', -160) === 'town' &&
    nextWorldZone('town', 105) === 'stadium' && nextWorldZone('stadium', 85) === 'town';

  const ok = !!pNorth && !!pSpawn && southGateOpen && vijNorthGateOpen && otherExitsBlocked &&
    outsidePointsRejected && clampStaysInside && corridorObstructions.length === 0 &&
    plotOverlaps.length === 0 && hillOverlaps.length === 0 && zoneHysteresisOk &&
    sBendInsideCorridor && minTurnRadiusM >= 50 && switchScreenedBothWays;

  return {
    ok, connectedFromNorthRoad: !!pNorth, connectedFromSpawn: !!pSpawn,
    pathLengthM: Math.round(pathLengthM), southGateOpen, vijNorthGateOpen,
    otherExitsBlocked, outsidePointsRejected, clampStaysInside,
    corridorObstructions, plotOverlaps, hillOverlaps, zoneHysteresisOk,
    sBendInsideCorridor, maxSwingM: Number(maxSwingM.toFixed(2)), minTurnRadiusM, switchScreenedBothWays,
  };
}
