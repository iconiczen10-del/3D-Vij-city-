// mapActors.ts — Renders live outdoor citizens, rotating directional vehicles, and player heading cone on the map
import { type MapCamera, type MapSelection, worldToScreen } from './mapCamera';
import { MAP_COLORS } from './mapCatalog';
import type { LabelPlacer } from './mapLabelHelper';
import type { NpcAgent } from './npcTypes';
import type { VehicleMapSnapshot } from './trafficSystem';

export function drawSelectionRing(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.save();
  ctx.strokeStyle = MAP_COLORS.selected;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function drawMapActors(
  ctx: CanvasRenderingContext2D,
  cam: MapCamera,
  width: number,
  height: number,
  placer: LabelPlacer,
  npcs: NpcAgent[],
  vehicles: VehicleMapSnapshot[],
  playerX: number,
  playerZ: number,
  playerYaw: number,
  selection: MapSelection,
): void {
  // Outdoor citizens
  for (let i = 0; i < npcs.length; i++) {
    const n = npcs[i];
    if (n.locationKind !== 'exterior') continue;
    const [sx, sy] = worldToScreen(cam, width, height, n.x, n.z);
    if (sx < -16 || sx > width + 16 || sy < -16 || sy > height + 16) continue;
    const selected = selection?.kind === 'npc' && selection.id === n.id;
    if (selected) drawSelectionRing(ctx, sx, sy, 9.5);
    ctx.fillStyle = selected ? MAP_COLORS.player : n.appearance.shirt;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(sx, sy, selected ? 4.8 : cam.zoom >= 4 ? 3.8 : 2.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (selected || cam.zoom >= 8.5) {
      placer.tryPlace(ctx, n.name.split(' ')[0], sx, sy - 9, '600 9.5px system-ui, sans-serif', MAP_COLORS.textPrimary, MAP_COLORS.halo, 2.8, 2);
    }
  }

  // Moving vehicles with directional arrows (forward = +sin(yaw), +cos(yaw))
  for (let i = 0; i < vehicles.length; i++) {
    const v = vehicles[i];
    if (v.parked) continue;
    const [sx, sy] = worldToScreen(cam, width, height, v.x, v.z);
    if (sx < -24 || sx > width + 24 || sy < -24 || sy > height + 24) continue;
    const isBus = v.kind === 'bus';
    const selected = selection?.kind === 'vehicle' && selection.id === v.id;
    if (selected) drawSelectionRing(ctx, sx, sy, isBus ? 13 : 10);
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(Math.atan2(Math.cos(v.yaw), Math.sin(v.yaw)));
    ctx.fillStyle = isBus ? MAP_COLORS.bus : v.color;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.4;
    if (isBus) {
      ctx.fillRect(-7.5, -4.5, 15, 9);
      ctx.strokeRect(-7.5, -4.5, 15, 9);
      ctx.fillStyle = '#e6fffb';
      ctx.beginPath();
      ctx.moveTo(6.2, 0); ctx.lineTo(2.4, -2.5); ctx.lineTo(2.4, 2.5); ctx.closePath();
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(6.2, 0); ctx.lineTo(-4.4, -3.7); ctx.lineTo(-2.6, 0); ctx.lineTo(-4.4, 3.7); ctx.closePath();
      ctx.fill(); ctx.stroke();
    }
    ctx.restore();
    if (isBus && (cam.zoom >= 3.0 || selected)) {
      placer.tryPlace(ctx, 'Bus', sx, sy - 11, '700 9.5px system-ui, sans-serif', MAP_COLORS.bus, MAP_COLORS.halo, 3, 2);
    }
  }

  // Player heading cone + directional arrow (forward = -sin(yaw), -cos(yaw))
  const [px, py] = worldToScreen(cam, width, height, playerX, playerZ);
  const pAngle = Math.atan2(-Math.cos(playerYaw), -Math.sin(playerYaw));
  ctx.fillStyle = 'rgba(26,115,232,0.22)';
  ctx.beginPath();
  ctx.moveTo(px, py);
  ctx.arc(px, py, 22, pAngle - 0.5, pAngle + 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(pAngle);
  ctx.fillStyle = MAP_COLORS.player;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.moveTo(9.5, 0);
  ctx.lineTo(-6.2, -5.8);
  ctx.lineTo(-3.2, 0);
  ctx.lineTo(-6.2, 5.8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}
