// mapMarkers.ts — Zoom-aware street/district/building labels, category pins, bus stops, and actor overlay dispatch
import { drawMapActors, drawSelectionRing } from './mapActors';
import { type MapCamera, type MapSelection, worldToScreen } from './mapCamera';
import { CATEGORY_STYLES, DISTRICT_LABELS, getRoadName, MAP_COLORS, type MapLandmarkInfo } from './mapCatalog';
import { LabelPlacer } from './mapLabelHelper';
import type { NpcAgent } from './npcTypes';
import type { VehicleMapSnapshot } from './trafficSystem';
import type { TownPlan } from './types';

export interface MapOverlayArgs {
  ctx: CanvasRenderingContext2D;
  cam: MapCamera;
  width: number;
  height: number;
  plan: TownPlan;
  landmarks: MapLandmarkInfo[];
  npcs: NpcAgent[];
  vehicles: VehicleMapSnapshot[];
  indoorCounts: Map<string, number>;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  selection: MapSelection;
}

const placer = new LabelPlacer();

export function drawMapOverlays(a: MapOverlayArgs): void {
  const { ctx, cam, width, height, plan, landmarks, npcs, vehicles, indoorCounts, selection } = a;
  placer.reset();

  // Street name labels aligned along horizontal/vertical corridors
  if (cam.zoom >= 2.6) {
    const font = `600 ${Math.round(Math.max(9.5, Math.min(11.5, cam.zoom * 1.9)))}px system-ui, sans-serif`;
    for (const r of plan.roads) {
      const mid = (r.start + r.end) / 2;
      const [sx, sy] = worldToScreen(cam, width, height, r.axis === 'h' ? mid : r.coord, r.axis === 'h' ? r.coord : mid);
      if (sx < -60 || sx > width + 60 || sy < -60 || sy > height + 60) continue;
      if ((r.end - r.start) * cam.zoom < 68) continue;
      placer.tryPlace(ctx, getRoadName(r), sx, sy, font, MAP_COLORS.textSecondary, MAP_COLORS.halo, 3.4, 4, r.axis === 'v' ? -Math.PI / 2 : 0);
    }
  }

  // District labels
  for (const d of DISTRICT_LABELS) {
    if (!d.major && cam.zoom < 3.0) continue;
    const [sx, sy] = worldToScreen(cam, width, height, d.x, d.z);
    if (sx < -60 || sx > width + 60 || sy < -40 || sy > height + 40) continue;
    const f = d.major ? '700 11px system-ui, sans-serif' : '600 10px system-ui, sans-serif';
    placer.tryPlace(ctx, d.name.toUpperCase(), sx, sy, f, MAP_COLORS.textDistrict, MAP_COLORS.halo, 3.8, 3);
  }

  // Bus stop markers
  for (const lm of landmarks) {
    if (lm.kind !== 'bus_stop') continue;
    const [sx, sy] = worldToScreen(cam, width, height, lm.x, lm.z);
    if (sx < -20 || sx > width + 20 || sy < -20 || sy > height + 20) continue;
    if (selection?.kind === 'landmark' && selection.id === lm.id) drawSelectionRing(ctx, sx, sy, 12);
    ctx.fillStyle = MAP_COLORS.bus; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(sx, sy, 7.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.font = '700 8.5px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('B', sx, sy + 0.5);
  }

  // Building category pins, indoor occupant badges, and zoomed names
  for (const b of plan.buildings) {
    const [sx, sy] = worldToScreen(cam, width, height, b.x, b.z);
    if (sx < -40 || sx > width + 40 || sy < -40 || sy > height + 40) continue;
    const style = CATEGORY_STYLES[b.category];
    const selected = selection?.kind === 'building' && selection.id === b.id;
    const pinR = b.collapsed ? 6.5 : cam.zoom >= 4.5 ? 8.5 : 6.8;
    if (selected) drawSelectionRing(ctx, sx, sy, pinR + 4.5);
    ctx.fillStyle = b.collapsed ? '#8b7e74' : style.pinBg;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(sx, sy, pinR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.font = `700 ${pinR > 7.5 ? 9 : 7.5}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(b.collapsed ? '!' : style.glyph, sx, sy + 0.4);

    const occ = indoorCounts.get(b.id) ?? 0;
    if (occ > 0 && cam.zoom >= 2.8) {
      ctx.fillStyle = '#202124';
      ctx.beginPath(); ctx.arc(sx + pinR * 0.85, sy - pinR * 0.85, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.font = '700 7px system-ui, sans-serif';
      ctx.fillText(String(occ), sx + pinR * 0.85, sy - pinR * 0.85 + 0.4);
    }
    if (cam.zoom >= 4.1 || selected) {
      placer.tryPlace(ctx, b.name, sx, sy + pinR + 8, '600 10.5px system-ui, sans-serif', MAP_COLORS.textPrimary, MAP_COLORS.halo, 3.2, 2);
    }
  }

  drawMapActors(ctx, cam, width, height, placer, npcs, vehicles, a.playerX, a.playerZ, a.playerYaw, selection);
}
