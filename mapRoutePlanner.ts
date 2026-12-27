// mapRoutePlanner.ts — Tap-to-route waypoint solver and overlay renderer shared by minimap and full town map
import { clampToCityBounds } from './cityPerimeter';
import { buildNavGrid, findPath, type NavGrid } from './pathfinder';
import type { TownPlan } from './types';

export interface ActiveMapRoute {
  destX: number;
  destZ: number;
  label: string;
  points: Array<{ x: number; z: number }>;
  distanceM: number;
}

const navCache = new WeakMap<TownPlan, NavGrid>();

function getNav(plan: TownPlan): NavGrid {
  let nav = navCache.get(plan);
  if (!nav) {
    nav = buildNavGrid(plan);
    navCache.set(plan, nav);
  }
  return nav;
}

export function planMapRoute(
  plan: TownPlan,
  fromX: number,
  fromZ: number,
  toX: number,
  toZ: number,
  label?: string,
): ActiveMapRoute {
  const clamped = clampToCityBounds(toX, toZ, 2.0);
  const start = clampToCityBounds(fromX, fromZ, 1.5);
  const nav = getNav(plan);
  const raw = findPath(nav, start.x, start.z, clamped.x, clamped.z);
  const points = raw && raw.length >= 2
    ? [{ x: fromX, z: fromZ }, ...raw.map((p) => ({ x: p.x, z: p.z }))]
    : [{ x: fromX, z: fromZ }, { x: clamped.x, z: clamped.z }];

  let distanceM = 0;
  for (let i = 1; i < points.length; i++) {
    distanceM += Math.hypot(points[i].x - points[i - 1].x, points[i].z - points[i - 1].z);
  }
  return {
    destX: clamped.x,
    destZ: clamped.z,
    label: label ?? `${Math.round(clamped.x)}, ${Math.round(clamped.z)}`,
    points,
    distanceM: Math.round(distanceM),
  };
}

export function drawMapRoute(
  ctx: CanvasRenderingContext2D,
  route: ActiveMapRoute | null | undefined,
  toScreen: (x: number, z: number) => [number, number],
  compact = false,
): void {
  if (!route || route.points.length < 2) return;
  ctx.save();
  ctx.strokeStyle = '#1a73e8';
  ctx.lineWidth = compact ? 1.8 : 3.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.setLineDash(compact ? [3, 2.5] : [7, 5]);
  ctx.beginPath();
  const [sx0, sy0] = toScreen(route.points[0].x, route.points[0].z);
  ctx.moveTo(sx0, sy0);
  for (let i = 1; i < route.points.length; i++) {
    const [sx, sy] = toScreen(route.points[i].x, route.points[i].z);
    ctx.lineTo(sx, sy);
  }
  ctx.stroke();
  ctx.setLineDash([]);

  const [dx, dy] = toScreen(route.destX, route.destZ);
  ctx.fillStyle = '#c53929';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = compact ? 1.1 : 2.0;
  ctx.beginPath();
  ctx.arc(dx, dy, compact ? 2.6 : 6.0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}
