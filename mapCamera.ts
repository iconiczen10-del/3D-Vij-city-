// mapCamera.ts — Interactive 2D map viewport transform, pan/zoom clamping, and prioritized click hit-testing
import { CONNECTED_WORLD_BOUNDS } from './imperialConfig';
import type { MapLandmarkInfo } from './mapCatalog';
import type { NpcAgent } from './npcTypes';
import type { VehicleMapSnapshot } from './trafficSystem';
import type { TownPlan } from './types';

export interface MapCamera {
  centerX: number;
  centerZ: number;
  zoom: number; // CSS pixels per world meter
}

export type MapSelection =
  | { kind: 'building'; id: string }
  | { kind: 'landmark'; id: string }
  | { kind: 'npc'; id: string }
  | { kind: 'vehicle'; id: string }
  | null;

export function minZoomForTown(_plan: TownPlan, width: number, height: number): number {
  const b = CONNECTED_WORLD_BOUNDS;
  const spanX = Math.max(1, b.maxX - b.minX);
  const spanZ = Math.max(1, b.maxZ - b.minZ);
  return Math.max(0.85, Math.min((width - 48) / spanX, (height - 64) / spanZ));
}

export function fitTownCamera(plan: TownPlan, width: number, height: number): MapCamera {
  const b = CONNECTED_WORLD_BOUNDS;
  return {
    centerX: (b.minX + b.maxX) / 2,
    centerZ: (b.minZ + b.maxZ) / 2,
    zoom: minZoomForTown(plan, width, height),
  };
}

export function clampMapCamera(cam: MapCamera, plan: TownPlan, width: number, height: number): MapCamera {
  const b = CONNECTED_WORLD_BOUNDS;
  const minZ = minZoomForTown(plan, width, height) * 0.9;
  const zoom = Math.max(minZ, Math.min(18, cam.zoom));
  const pad = 28;
  return {
    centerX: Math.max(b.minX - pad, Math.min(b.maxX + pad, cam.centerX)),
    centerZ: Math.max(b.minZ - pad, Math.min(b.maxZ + pad, cam.centerZ)),
    zoom,
  };
}

export function worldToScreen(cam: MapCamera, width: number, height: number, wx: number, wz: number): [number, number] {
  return [width / 2 + (wx - cam.centerX) * cam.zoom, height / 2 + (wz - cam.centerZ) * cam.zoom];
}

export function screenToWorld(cam: MapCamera, width: number, height: number, sx: number, sy: number): [number, number] {
  return [cam.centerX + (sx - width / 2) / cam.zoom, cam.centerZ + (sy - height / 2) / cam.zoom];
}

export function zoomAtScreenPoint(
  cam: MapCamera, plan: TownPlan, width: number, height: number, sx: number, sy: number, factor: number,
): MapCamera {
  const [wx, wz] = screenToWorld(cam, width, height, sx, sy);
  const next = clampMapCamera({ centerX: cam.centerX, centerZ: cam.centerZ, zoom: cam.zoom * factor }, plan, width, height);
  return clampMapCamera({
    centerX: wx - (sx - width / 2) / next.zoom,
    centerZ: wz - (sy - height / 2) / next.zoom,
    zoom: next.zoom,
  }, plan, width, height);
}

/** Prioritized hit-testing: citizen -> vehicle -> bus stop -> building -> landmark. */
export function hitTestMap(
  sx: number, sy: number, cam: MapCamera, width: number, height: number,
  plan: TownPlan, landmarks: MapLandmarkInfo[], npcs: NpcAgent[], vehicles: VehicleMapSnapshot[],
): MapSelection {
  // 1) Outdoor citizens
  let bestNpc: { id: string; d: number } | null = null;
  for (let i = 0; i < npcs.length; i++) {
    const n = npcs[i];
    if (n.locationKind !== 'exterior') continue;
    const [nx, ny] = worldToScreen(cam, width, height, n.x, n.z);
    const d = Math.hypot(sx - nx, sy - ny);
    if (d <= 14 && (!bestNpc || d < bestNpc.d)) bestNpc = { id: n.id, d };
  }
  if (bestNpc) return { kind: 'npc', id: bestNpc.id };

  // 2) Live vehicles (bus prioritized with slightly wider hit area)
  let bestVeh: { id: string; d: number } | null = null;
  for (let i = 0; i < vehicles.length; i++) {
    const v = vehicles[i];
    if (v.parked) continue;
    const [vx, vy] = worldToScreen(cam, width, height, v.x, v.z);
    const hitR = v.kind === 'bus' ? 18 : 14;
    const d = Math.hypot(sx - vx, sy - vy);
    if (d <= hitR && (!bestVeh || d < bestVeh.d)) bestVeh = { id: v.id, d };
  }
  if (bestVeh) return { kind: 'vehicle', id: bestVeh.id };

  // 3) Bus stop pins
  for (const lm of landmarks) {
    if (lm.kind !== 'bus_stop') continue;
    const [lx, ly] = worldToScreen(cam, width, height, lm.x, lm.z);
    if (Math.hypot(sx - lx, sy - ly) <= 15) return { kind: 'landmark', id: lm.id };
  }

  // 4) Buildings (footprint OR category pin)
  const [wx, wz] = screenToWorld(cam, width, height, sx, sy);
  for (const b of plan.buildings) {
    if (wx >= b.minX && wx <= b.maxX && wz >= b.minZ && wz <= b.maxZ) return { kind: 'building', id: b.id };
    const [bx, by] = worldToScreen(cam, width, height, b.x, b.z);
    if (Math.hypot(sx - bx, sy - by) <= 16) return { kind: 'building', id: b.id };
  }

  // 5) Landmarks / parks / plazas / yards
  for (const lm of landmarks) {
    if (lm.kind === 'bus_stop') continue;
    if (lm.minX !== undefined && lm.maxX !== undefined && lm.minZ !== undefined && lm.maxZ !== undefined) {
      if (wx >= lm.minX && wx <= lm.maxX && wz >= lm.minZ && wz <= lm.maxZ) return { kind: 'landmark', id: lm.id };
    }
  }
  return null;
}
