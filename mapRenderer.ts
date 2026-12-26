// mapRenderer.ts — High-DPI light-theme cartographic base layer, building footprints, scale bar, and overlay pass
import { type MapCamera, type MapSelection, worldToScreen } from './mapCamera';
import { CATEGORY_STYLES, MAP_COLORS, type MapLandmarkInfo } from './mapCatalog';
import { drawMapOverlays } from './mapMarkers';
import type { NpcAgent } from './npcTypes';
import { STADIUM_BOUNDS, STADIUM_CENTER, STADIUM_OVAL, STADIUM_PARKING_BOUNDS } from './cricketConfig';
import { EAST_PARK_BOUNDS, MARKET_BOUNDS, PWD_YARD_BOUNDS, VMC_PARKING_BOUNDS } from './townExpansionConfig';
import type { TownPlan } from './types';
import type { VehicleMapSnapshot } from './trafficSystem';

export interface FullMapDrawArgs {
  ctx: CanvasRenderingContext2D; cam: MapCamera; width: number; height: number; dpr: number;
  plan: TownPlan; landmarks: MapLandmarkInfo[]; npcs: NpcAgent[]; vehicles: VehicleMapSnapshot[];
  playerX: number; playerZ: number; playerYaw: number; selection: MapSelection;
}

function drawZoneRect(
  ctx: CanvasRenderingContext2D, cam: MapCamera, w: number, h: number,
  z: { minX: number; maxX: number; minZ: number; maxZ: number },
  fill: string, stroke?: string, dashed = false,
): void {
  const [x1, y1] = worldToScreen(cam, w, h, z.minX, z.minZ);
  const [x2, y2] = worldToScreen(cam, w, h, z.maxX, z.maxZ);
  ctx.fillStyle = fill;
  ctx.fillRect(x1, y1, x2 - x1, y2 - y1);
  if (stroke) {
    ctx.save(); ctx.strokeStyle = stroke; ctx.lineWidth = 1.2;
    if (dashed) ctx.setLineDash([4, 3]);
    ctx.strokeRect(x1, y1, x2 - x1, y2 - y1); ctx.restore();
  }
}

function drawScaleBar(ctx: CanvasRenderingContext2D, cam: MapCamera, width: number, height: number): void {
  const meters = [5, 10, 20, 25, 50, 100].find((c) => c * cam.zoom >= 52 && c * cam.zoom <= 135) ?? 20;
  const pxW = meters * cam.zoom;
  const x = width - pxW - 64;
  const y = height - 18;
  ctx.save();
  ctx.strokeStyle = '#5f6368'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x, y - 4); ctx.lineTo(x, y); ctx.lineTo(x + pxW, y); ctx.lineTo(x + pxW, y - 4); ctx.stroke();
  ctx.font = '600 10px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
  ctx.strokeStyle = MAP_COLORS.halo; ctx.lineWidth = 3; ctx.strokeText(`${meters} m`, x + pxW / 2, y - 3);
  ctx.fillStyle = '#3c4043'; ctx.fillText(`${meters} m`, x + pxW / 2, y - 3);
  ctx.restore();
}

export function drawFullTownMap(a: FullMapDrawArgs): void {
  const { ctx, cam, width, height, dpr, plan, landmarks, npcs, vehicles, selection } = a;
  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // Land base
  ctx.fillStyle = MAP_COLORS.land;
  ctx.fillRect(0, 0, width, height);

  // Parks, plazas, utility yards & parking
  drawZoneRect(ctx, cam, width, height, plan.park, MAP_COLORS.park, MAP_COLORS.parkBorder);
  drawZoneRect(ctx, cam, width, height, EAST_PARK_BOUNDS, MAP_COLORS.park, MAP_COLORS.parkBorder);
  drawZoneRect(ctx, cam, width, height, plan.square, MAP_COLORS.plaza, '#d3cec2');
  drawZoneRect(ctx, cam, width, height, MARKET_BOUNDS, MAP_COLORS.plaza, '#d3cec2');
  drawZoneRect(ctx, cam, width, height, plan.yard, MAP_COLORS.yard, MAP_COLORS.yardBorder, true);
  drawZoneRect(ctx, cam, width, height, PWD_YARD_BOUNDS, MAP_COLORS.yard, MAP_COLORS.yardBorder, true);
  drawZoneRect(ctx, cam, width, height, VMC_PARKING_BOUNDS, '#e0e3e7', '#c2c7cc');
  drawZoneRect(ctx, cam, width, height, STADIUM_BOUNDS, '#e5e9e4', '#b4bfb2');
  drawZoneRect(ctx, cam, width, height, STADIUM_PARKING_BOUNDS, '#e0e3e7', '#c2c7cc');
  // Cricket Stadium oval outfield + boundary rope + 22-yard pitch strip
  const [stX, stY] = worldToScreen(cam, width, height, STADIUM_CENTER.x, STADIUM_CENTER.z);
  ctx.fillStyle = '#9fd196'; ctx.strokeStyle = '#6da664'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.ellipse(stX, stY, STADIUM_OVAL.rx * cam.zoom, STADIUM_OVAL.rz * cam.zoom, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#f8f8f4'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.ellipse(stX, stY, (STADIUM_OVAL.rx - STADIUM_OVAL.ropeMargin) * cam.zoom, (STADIUM_OVAL.rz - STADIUM_OVAL.ropeMargin) * cam.zoom, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#d4bc92';
  const pw = Math.max(2, 3.2 * cam.zoom); const ph = Math.max(4, 20.12 * cam.zoom);
  ctx.fillRect(stX - pw / 2, stY - ph / 2, pw, ph);

  // Pond & central fountain water
  const [pondX, pondY] = worldToScreen(cam, width, height, plan.park.pondX, plan.park.pondZ);
  ctx.fillStyle = MAP_COLORS.water; ctx.strokeStyle = MAP_COLORS.waterBorder; ctx.lineWidth = 1.3;
  ctx.beginPath(); ctx.arc(pondX, pondY, plan.park.pondR * cam.zoom, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  const [ftX, ftY] = worldToScreen(cam, width, height, 0, 0);
  ctx.fillStyle = MAP_COLORS.water;
  ctx.beginPath(); ctx.arc(ftX, ftY, Math.max(2.5, plan.square.fountainR * cam.zoom), 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // Roads: casing pass, fill pass, dashed centerlines
  const roadRect = (r: TownPlan['roads'][number], extra: number) => {
    const rw = (r.width + extra) * cam.zoom;
    if (r.axis === 'h') {
      const [x1, y] = worldToScreen(cam, width, height, r.start, r.coord);
      return [x1, y - rw / 2, (r.end - r.start) * cam.zoom, rw] as const;
    }
    const [x, y1] = worldToScreen(cam, width, height, r.coord, r.start);
    return [x - rw / 2, y1, rw, (r.end - r.start) * cam.zoom] as const;
  };
  ctx.fillStyle = MAP_COLORS.roadCasing;
  for (const r of plan.roads) { const [x, y, w, h] = roadRect(r, 1.35); ctx.fillRect(x, y, w, h); }
  for (const r of plan.roads) {
    ctx.fillStyle = r.width >= 7 ? MAP_COLORS.roadPrimary : MAP_COLORS.roadSecondary;
    const [x, y, w, h] = roadRect(r, 0); ctx.fillRect(x, y, w, h);
  }
  if (cam.zoom >= 3.2) {
    ctx.save(); ctx.strokeStyle = MAP_COLORS.roadCenter; ctx.lineWidth = 1; ctx.setLineDash([5, 6]);
    for (const r of plan.roads) {
      const [x1, y1] = worldToScreen(cam, width, height, r.axis === 'h' ? r.start : r.coord, r.axis === 'h' ? r.coord : r.start);
      const [x2, y2] = worldToScreen(cam, width, height, r.axis === 'h' ? r.end : r.coord, r.axis === 'h' ? r.coord : r.end);
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    }
    ctx.restore();
  }

  // Building footprints & door ticks
  for (const b of plan.buildings) {
    const [x1, y1] = worldToScreen(cam, width, height, b.minX, b.minZ);
    const [x2, y2] = worldToScreen(cam, width, height, b.maxX, b.maxZ);
    const sel = selection?.kind === 'building' && selection.id === b.id;
    ctx.fillStyle = b.collapsed ? MAP_COLORS.collapsedFill : CATEGORY_STYLES[b.category].footprint;
    ctx.fillRect(x1, y1, x2 - x1, y2 - y1);
    ctx.strokeStyle = sel ? MAP_COLORS.selected : MAP_COLORS.bldgStroke;
    ctx.lineWidth = sel ? 2.4 : 1;
    ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);
    if (!b.collapsed && cam.zoom >= 3.0) {
      const [dx, dy] = worldToScreen(cam, width, height, b.door.x, b.door.z);
      ctx.fillStyle = '#5f6368';
      ctx.fillRect(dx - 2, dy - 2, 4, 4);
    }
  }

  // Count indoor occupants per building for pin badges
  const indoorCounts = new Map<string, number>();
  for (let i = 0; i < npcs.length; i++) {
    const n = npcs[i];
    if (n.locationKind === 'interior' && n.buildingId) {
      indoorCounts.set(n.buildingId, (indoorCounts.get(n.buildingId) ?? 0) + 1);
    }
  }

  drawMapOverlays({ ctx, cam, width, height, plan, landmarks, npcs, vehicles, indoorCounts, playerX: a.playerX, playerZ: a.playerZ, playerYaw: a.playerYaw, selection });
  drawScaleBar(ctx, cam, width, height);
  ctx.restore();
}
