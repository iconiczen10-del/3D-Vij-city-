// minimap.ts — Tight 95m player-centered minimap with local detail, S-bend highway, pond, arrow, and edge city pointer
import { DISTRICT_ZONES, TRANSPORT_POI_MARKERS } from './cityPerimeter';
import { STADIUM_CENTER, STADIUM_OVAL, STADIUM_PARKING_BOUNDS } from './cricketConfig';
import { VIJ_NORTH_GATE_WIDTH } from './imperialConfig';
import { CATEGORY_STYLES, MAP_COLORS } from './mapCatalog';
import { drawImperialMapLayer } from './mapImperialLayer';
import { drawMapRoute, type ActiveMapRoute } from './mapRoutePlanner';
import { EAST_PARK_BOUNDS, MARKET_BOUNDS, PWD_YARD_BOUNDS, VMC_PARKING_BOUNDS } from './townExpansionConfig';
import { drawCityEdgeArrow } from './minimapEdgeArrow';
import type { VehicleMapSnapshot } from './trafficSystem';
import type { TownPlan } from './types';

export interface MinimapStop { id: string; x: number; z: number; }

const VIEW_SPAN_M = 95;

export function drawMinimap(
  canvas: HTMLCanvasElement,
  plan: TownPlan,
  px: number,
  pz: number,
  yaw: number,
  npcs?: Array<{ x: number; z: number; locationKind: 'exterior' | 'interior' }>,
  vehicles?: VehicleMapSnapshot[],
  busStops?: MinimapStop[],
  route?: ActiveMapRoute | null,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width; const h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = MAP_COLORS.land;
  ctx.fillRect(0, 0, w, h);

  // Tight player-centered 95m view window
  const scale = Math.min(w, h) / VIEW_SPAN_M;
  const mx = (x: number) => w / 2 + (x - px) * scale;
  const mz = (z: number) => h / 2 + (z - pz) * scale;
  const toScreen = (x: number, z: number): [number, number] => [mx(x), mz(z)];

  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip();

  for (const dz of DISTRICT_ZONES) {
    if (dz.id === 'highway' || dz.id === 'imperial') continue;
    ctx.fillStyle = dz.tint;
    ctx.fillRect(mx(dz.bounds.minX), mz(dz.bounds.minZ), (dz.bounds.maxX - dz.bounds.minX) * scale, (dz.bounds.maxZ - dz.bounds.minZ) * scale);
  }
  drawImperialMapLayer(ctx, toScreen, scale, true);

  const drawZone = (z: { minX: number; maxX: number; minZ: number; maxZ: number }, fill: string, stroke?: string) => {
    ctx.fillStyle = fill;
    ctx.fillRect(mx(z.minX), mz(z.minZ), (z.maxX - z.minX) * scale, (z.maxZ - z.minZ) * scale);
    if (stroke) {
      ctx.strokeStyle = stroke; ctx.lineWidth = 0.8;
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

  ctx.fillStyle = '#9fd196'; ctx.strokeStyle = '#6da664'; ctx.lineWidth = 0.9;
  ctx.beginPath(); ctx.ellipse(mx(STADIUM_CENTER.x), mz(STADIUM_CENTER.z), STADIUM_OVAL.rx * scale, STADIUM_OVAL.rz * scale, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#d4bc92';
  ctx.fillRect(mx(STADIUM_CENTER.x) - 1.2, mz(STADIUM_CENTER.z) - Math.max(2, 10 * scale), 2.4, Math.max(4, 20 * scale));

  ctx.fillStyle = MAP_COLORS.roadCasing;
  for (const r of plan.roads) {
    if (r.axis === 'h') ctx.fillRect(mx(r.start), mz(r.coord - r.width / 2) - 0.8, (r.end - r.start) * scale, r.width * scale + 1.6);
    else ctx.fillRect(mx(r.coord - r.width / 2) - 0.8, mz(r.start), r.width * scale + 1.6, (r.end - r.start) * scale);
  }
  ctx.fillStyle = MAP_COLORS.roadPrimary;
  for (const r of plan.roads) {
    if (r.axis === 'h') ctx.fillRect(mx(r.start), mz(r.coord - r.width / 2), (r.end - r.start) * scale, r.width * scale);
    else ctx.fillRect(mx(r.coord - r.width / 2), mz(r.start), r.width * scale, (r.end - r.start) * scale);
  }
  for (const bl of plan.buildings) {
    ctx.fillStyle = bl.collapsed ? MAP_COLORS.collapsedFill : CATEGORY_STYLES[bl.category].footprint;
    ctx.fillRect(mx(bl.minX), mz(bl.minZ), (bl.maxX - bl.minX) * scale, (bl.maxZ - bl.minZ) * scale);
  }

  const vb = plan.bounds; const vg = VIJ_NORTH_GATE_WIDTH / 2;
  ctx.save(); ctx.strokeStyle = '#374151'; ctx.lineWidth = 1.2; ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.moveTo(mx(-vg), mz(vb.minZ)); ctx.lineTo(mx(vb.minX), mz(vb.minZ)); ctx.lineTo(mx(vb.minX), mz(vb.maxZ));
  ctx.lineTo(mx(vb.maxX), mz(vb.maxZ)); ctx.lineTo(mx(vb.maxX), mz(vb.minZ)); ctx.lineTo(mx(vg), mz(vb.minZ));
  ctx.stroke(); ctx.restore();

  if (busStops) {
    ctx.fillStyle = MAP_COLORS.bus;
    for (const st of busStops) { ctx.beginPath(); ctx.arc(mx(st.x), mz(st.z), 2.1, 0, Math.PI * 2); ctx.fill(); }
  }
  for (const poi of TRANSPORT_POI_MARKERS) {
    ctx.fillStyle = poi.color;
    ctx.fillRect(mx(poi.x) - 2.3, mz(poi.z) - 2.3, 4.6, 4.6);
  }

  drawMapRoute(ctx, route, toScreen, true);
  if (vehicles) {
    for (const v of vehicles) {
      if (v.parked) continue;
      ctx.fillStyle = v.kind === 'bus' ? MAP_COLORS.bus : v.kind === 'auto' ? '#d97706' : '#4b5563';
      const sz = v.kind === 'bus' ? 3.2 : 2.1;
      ctx.fillRect(mx(v.x) - sz / 2, mz(v.z) - sz / 2, sz, sz);
    }
  }
  if (npcs) {
    ctx.fillStyle = '#0f766e';
    for (const n of npcs) {
      if (n.locationKind === 'exterior') ctx.fillRect(mx(n.x) - 1.0, mz(n.z) - 1.0, 2.0, 2.0);
    }
  }
  ctx.restore();

  // Edge arrow pointing to the other city (Imperial when south of midpoint, Vij when north)
  if (pz > -174) drawCityEdgeArrow(ctx, w, h, px, pz, 0, -314, 'IMP', mx, mz);
  else drawCityEdgeArrow(ctx, w, h, px, pz, 0, 0, 'VIJ', mx, mz);

  // Player heading cone + arrow at center
  const sx = mx(px); const sz = mz(pz);
  const angle = Math.atan2(-Math.cos(yaw), -Math.sin(yaw));
  ctx.fillStyle = 'rgba(26, 115, 232, 0.25)';
  ctx.beginPath(); ctx.moveTo(sx, sz); ctx.arc(sx, sz, 14, angle - 0.52, angle + 0.52); ctx.closePath(); ctx.fill();
  ctx.save(); ctx.translate(sx, sz); ctx.rotate(angle);
  ctx.fillStyle = MAP_COLORS.player; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(6.2, 0); ctx.lineTo(-4.0, -3.8); ctx.lineTo(-2.0, 0); ctx.lineTo(-4.0, 3.8); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.restore();
}
