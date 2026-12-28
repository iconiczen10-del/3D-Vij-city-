// mapImperialLayer.ts — Shared curved S-bend Highway, pond, and Imperial City overlay for minimap and full map
import {
  HIGHWAY_BOUNDS, HIGHWAY_CONNECT_ROAD, HIGHWAY_LANE_WIDTH, HIGHWAY_POND,
  highwayCenterX, IMPERIAL_BOUNDS, IMPERIAL_GATE_WIDTH,
  IMPERIAL_RESERVED_PLOTS, IMPERIAL_ROADS, IMPERIAL_SQUARE,
} from './imperialConfig';
import { MAP_COLORS } from './mapCatalog';

function traceHighwayPath(
  ctx: CanvasRenderingContext2D,
  toScreen: (x: number, z: number) => [number, number],
): void {
  const z0 = HIGHWAY_BOUNDS.minZ;
  const z1 = HIGHWAY_BOUNDS.maxZ;
  const steps = 36;
  ctx.beginPath();
  const [sx, sy] = toScreen(0, -68);
  ctx.moveTo(sx, sy);
  for (let i = 0; i <= steps; i++) {
    const z = z1 + (z0 - z1) * (i / steps);
    const [x, y] = toScreen(highwayCenterX(z), z);
    ctx.lineTo(x, y);
  }
}

export function drawImperialMapLayer(
  ctx: CanvasRenderingContext2D,
  toScreen: (x: number, z: number) => [number, number],
  scale: number,
  compact: boolean,
): void {
  const fillWorldRect = (
    r: { minX: number; maxX: number; minZ: number; maxZ: number },
    fill: string,
    stroke?: string,
    dash?: number[],
    lw = 1,
  ) => {
    const [x1, y1] = toScreen(r.minX, r.minZ);
    const [x2, y2] = toScreen(r.maxX, r.maxZ);
    ctx.fillStyle = fill;
    ctx.fillRect(x1, y1, x2 - x1, y2 - y1);
    if (stroke) {
      ctx.save(); ctx.strokeStyle = stroke; ctx.lineWidth = lw;
      if (dash) ctx.setLineDash(dash);
      ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);
      ctx.restore();
    }
  };

  // Highway corridor & Imperial city ground tint
  fillWorldRect(HIGHWAY_BOUNDS, 'rgba(107, 114, 128, 0.12)');
  fillWorldRect(IMPERIAL_BOUNDS, 'rgba(166, 155, 136, 0.16)');

  // Scenic roadside pond beside the S-bend
  const [px, py] = toScreen(HIGHWAY_POND.x, HIGHWAY_POND.z);
  ctx.fillStyle = '#7bb4c4'; ctx.strokeStyle = '#538a99'; ctx.lineWidth = compact ? 0.7 : 1.0;
  ctx.beginPath();
  ctx.ellipse(px, py, Math.max(2, HIGHWAY_POND.rx * scale), Math.max(2.5, HIGHWAY_POND.rz * scale), 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  // Reserved empty plots (outline only, no buildings yet)
  for (const pl of IMPERIAL_RESERVED_PLOTS) {
    fillWorldRect(pl, 'rgba(255,255,255,0.28)', 'rgba(107,96,80,0.45)', compact ? [2, 2] : [4, 3], compact ? 0.6 : 1);
  }
  fillWorldRect(IMPERIAL_SQUARE, MAP_COLORS.plaza, '#b5ac9a', undefined, compact ? 0.7 : 1.1);

  // Curved S-bend highway (casing, asphalt, centerline)
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.strokeStyle = MAP_COLORS.roadCasing;
  ctx.lineWidth = (HIGHWAY_LANE_WIDTH + (compact ? 1.2 : 1.4)) * scale;
  traceHighwayPath(ctx, toScreen); ctx.stroke();
  ctx.strokeStyle = MAP_COLORS.roadPrimary;
  ctx.lineWidth = HIGHWAY_LANE_WIDTH * scale;
  traceHighwayPath(ctx, toScreen); ctx.stroke();
  if (scale >= 1.1) {
    ctx.strokeStyle = MAP_COLORS.roadCenter;
    ctx.lineWidth = Math.max(0.8, scale * 0.25);
    ctx.setLineDash([4, 5]);
    traceHighwayPath(ctx, toScreen); ctx.stroke();
  }
  ctx.restore();

  // Fixed Imperial City internal roads
  const drawRoad = (r: typeof HIGHWAY_CONNECT_ROAD, extra: number) => {
    const rw = (r.width + extra) * scale;
    if (r.axis === 'h') {
      const [x1, y] = toScreen(r.start, r.coord);
      ctx.fillRect(x1, y - rw / 2, (r.end - r.start) * scale, rw);
    } else {
      const [x, y1] = toScreen(r.coord, r.start);
      ctx.fillRect(x - rw / 2, y1, rw, (r.end - r.start) * scale);
    }
  };
  ctx.fillStyle = MAP_COLORS.roadCasing;
  for (const r of IMPERIAL_ROADS) drawRoad(r, compact ? 1.0 : 1.35);
  ctx.fillStyle = MAP_COLORS.roadPrimary;
  for (const r of IMPERIAL_ROADS) drawRoad(r, 0);

  if (!compact && scale >= 2.2) {
    ctx.save(); ctx.strokeStyle = MAP_COLORS.roadCenter; ctx.lineWidth = 1; ctx.setLineDash([5, 6]);
    for (const r of IMPERIAL_ROADS) {
      const [x1, y1] = toScreen(r.axis === 'h' ? r.start : r.coord, r.axis === 'h' ? r.coord : r.start);
      const [x2, y2] = toScreen(r.axis === 'h' ? r.end : r.coord, r.axis === 'h' ? r.coord : r.end);
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    }
    ctx.restore();
  }

  // Imperial stone perimeter walls with single south gate at x=0
  const ib = IMPERIAL_BOUNDS;
  const gh = IMPERIAL_GATE_WIDTH / 2;
  const [wx1, wy1] = toScreen(ib.minX, ib.minZ);
  const [wx2, wy2] = toScreen(ib.maxX, ib.maxZ);
  const [gx1, gy] = toScreen(-gh, ib.maxZ);
  const [gx2] = toScreen(gh, ib.maxZ);
  ctx.save();
  ctx.strokeStyle = '#575044';
  ctx.lineWidth = compact ? 1.8 : Math.max(2.6, 1.6 * scale);
  ctx.lineCap = 'square';
  ctx.beginPath();
  ctx.moveTo(gx1, gy); ctx.lineTo(wx1, wy2); ctx.lineTo(wx1, wy1);
  ctx.lineTo(wx2, wy1); ctx.lineTo(wx2, wy2); ctx.lineTo(gx2, gy);
  ctx.stroke();
  ctx.strokeStyle = '#d97706'; ctx.lineWidth = compact ? 1.1 : 2.0;
  ctx.beginPath(); ctx.moveTo(gx1, gy); ctx.lineTo(gx2, gy); ctx.stroke();
  ctx.restore();
}
