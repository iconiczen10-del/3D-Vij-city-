// minimap.ts — Compact light-theme 2D canvas minimap matching the interactive full town map palette
import { STADIUM_CENTER, STADIUM_OVAL, STADIUM_PARKING_BOUNDS } from './cricketConfig';
import { CATEGORY_STYLES, MAP_COLORS } from './mapCatalog';
import { EAST_PARK_BOUNDS, MARKET_BOUNDS, PWD_YARD_BOUNDS, VMC_PARKING_BOUNDS } from './townExpansionConfig';
import type { VehicleMapSnapshot } from './trafficSystem';
import type { TownPlan } from './types';

export function drawMinimap(
  canvas: HTMLCanvasElement,
  plan: TownPlan,
  px: number,
  pz: number,
  yaw: number,
  npcs?: Array<{ x: number; z: number; locationKind: 'exterior' | 'interior' }>,
  vehicles?: VehicleMapSnapshot[],
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  ctx.fillStyle = MAP_COLORS.land;
  ctx.fillRect(0, 0, w, h);

  const b = plan.bounds;
  const spanX = b.maxX - b.minX;
  const spanZ = b.maxZ - b.minZ;
  const scale = Math.min((w - 8) / spanX, (h - 8) / spanZ);
  const offX = (w - spanX * scale) / 2;
  const offZ = (h - spanZ * scale) / 2;
  const mx = (x: number) => offX + (x - b.minX) * scale;
  const mz = (z: number) => offZ + (z - b.minZ) * scale;

  const drawZone = (z: { minX: number; maxX: number; minZ: number; maxZ: number }, fill: string, stroke?: string) => {
    ctx.fillStyle = fill;
    ctx.fillRect(mx(z.minX), mz(z.minZ), (z.maxX - z.minX) * scale, (z.maxZ - z.minZ) * scale);
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 0.8;
      ctx.strokeRect(mx(z.minX), mz(z.minZ), (z.maxX - z.minX) * scale, (z.maxZ - z.minZ) * scale);
    }
  };

  drawZone(plan.park, MAP_COLORS.park, MAP_COLORS.parkBorder);
  drawZone(EAST_PARK_BOUNDS, MAP_COLORS.park, MAP_COLORS.parkBorder);
  drawZone(plan.square, MAP_COLORS.plaza);
  drawZone(MARKET_BOUNDS, MAP_COLORS.plaza);
  drawZone(plan.yard, MAP_COLORS.yard, MAP_COLORS.yardBorder);
  drawZone(PWD_YARD_BOUNDS, MAP_COLORS.yard, MAP_COLORS.yardBorder);
  drawZone(VMC_PARKING_BOUNDS, '#e0e3e7');
  drawZone(STADIUM_PARKING_BOUNDS, '#e0e3e7');
  ctx.fillStyle = '#9fd196'; ctx.strokeStyle = '#6da664'; ctx.lineWidth = 0.8;
  ctx.beginPath(); ctx.ellipse(mx(STADIUM_CENTER.x), mz(STADIUM_CENTER.z), STADIUM_OVAL.rx * scale, STADIUM_OVAL.rz * scale, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#d4bc92';
  ctx.fillRect(mx(STADIUM_CENTER.x) - 1, mz(STADIUM_CENTER.z) - Math.max(1.5, 10 * scale), 2, Math.max(3, 20 * scale));

  ctx.fillStyle = MAP_COLORS.water;
  ctx.beginPath();
  ctx.arc(mx(plan.park.pondX), mz(plan.park.pondZ), Math.max(1.4, plan.park.pondR * scale), 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(mx(0), mz(0), Math.max(1.2, plan.square.fountainR * scale), 0, Math.PI * 2);
  ctx.fill();

  // Roads with crisp light casing
  ctx.fillStyle = MAP_COLORS.roadCasing;
  for (const r of plan.roads) {
    if (r.axis === 'h') ctx.fillRect(mx(r.start), mz(r.coord - r.width / 2) - 0.6, (r.end - r.start) * scale, r.width * scale + 1.2);
    else ctx.fillRect(mx(r.coord - r.width / 2) - 0.6, mz(r.start), r.width * scale + 1.2, (r.end - r.start) * scale);
  }
  ctx.fillStyle = MAP_COLORS.roadPrimary;
  for (const r of plan.roads) {
    if (r.axis === 'h') ctx.fillRect(mx(r.start), mz(r.coord - r.width / 2), (r.end - r.start) * scale, r.width * scale);
    else ctx.fillRect(mx(r.coord - r.width / 2), mz(r.start), r.width * scale, (r.end - r.start) * scale);
  }

  // Buildings
  for (const bl of plan.buildings) {
    ctx.fillStyle = bl.collapsed ? MAP_COLORS.collapsedFill : CATEGORY_STYLES[bl.category].footprint;
    ctx.fillRect(mx(bl.minX), mz(bl.minZ), (bl.maxX - bl.minX) * scale, (bl.maxZ - bl.minZ) * scale);
    ctx.strokeStyle = MAP_COLORS.bldgStroke;
    ctx.lineWidth = 0.6;
    ctx.strokeRect(mx(bl.minX), mz(bl.minZ), (bl.maxX - bl.minX) * scale, (bl.maxZ - bl.minZ) * scale);
  }

  // Outdoor citizens
  if (npcs) {
    ctx.fillStyle = '#0f766e';
    for (let i = 0; i < npcs.length; i++) {
      const n = npcs[i];
      if (n.locationKind !== 'exterior') continue;
      ctx.fillRect(mx(n.x) - 0.9, mz(n.z) - 0.9, 1.8, 1.8);
    }
  }

  // Moving vehicles (Town Bus highlighted)
  if (vehicles) {
    for (let i = 0; i < vehicles.length; i++) {
      const v = vehicles[i];
      if (v.parked) continue;
      ctx.fillStyle = v.kind === 'bus' ? MAP_COLORS.bus : '#5f6368';
      const sz = v.kind === 'bus' ? 2.4 : 1.5;
      ctx.fillRect(mx(v.x) - sz / 2, mz(v.z) - sz / 2, sz, sz);
    }
  }

  // Player heading cone + blue dot
  const sx = mx(px);
  const sz = mz(pz);
  const angle = Math.atan2(-Math.cos(yaw), -Math.sin(yaw));
  ctx.fillStyle = 'rgba(26, 115, 232, 0.24)';
  ctx.beginPath();
  ctx.moveTo(sx, sz);
  ctx.arc(sx, sz, 11, angle - 0.52, angle + 0.52);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = MAP_COLORS.player;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(sx, sz, 3.0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}
