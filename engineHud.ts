// engineHud.ts — Builds compact HUD telemetry snapshots including calendar date, weather, and inspected citizen state
import type { BreakableEngine } from './breakableEngine';
import type { CalendarSnapshot } from './calendarSystem';
import { getActiveRoom, sampleFloorY } from './floorHeight';
import type { InteriorRuntime } from './interiorRuntime';
import type { NpcSimulation } from './npcSimulation';
import { getNearestDoor, type PlayerState } from './playerController';
import type { RenderEngine } from './renderEngine';
import type { SkySystem } from './skySystem';
import type { HudSnapshot, TownPlan } from './types';
import type { WeatherSnapshot } from './weatherSystem';

import { getDriveHudSnapshot } from './playerDriving';
import { VEHICLE_CATALOG } from './transportEconomy';

export function buildHudSnapshot(
  plan: TownPlan,
  player: PlayerState,
  interior: InteriorRuntime,
  renderEngine: RenderEngine,
  sky: SkySystem,
  npcSim: NpcSimulation,
  selectedNpcId: string | null,
  _timeSeconds: number,
  speed: number,
  paused: boolean,
  inspectedLabel: string | null = null,
  breakable?: BreakableEngine,
  date?: CalendarSnapshot,
  weather?: WeatherSnapshot,
): HudSnapshot {
  const b = sampleFloorY(plan, player.x, player.z, player.y).building;
  const rm = getActiveRoom(b, player.x, player.z, player.floor);
  const nd = interior.nearestDoor(player.x, player.z, player.floor, 3.6);
  const ns = interior.nearestSwitch(player.x, player.z, player.floor, 3.6);
  const stats = renderEngine.getStats();
  const bs = breakable?.getStats();
  const driveHud = getDriveHudSnapshot(npcSim.vij.fleet);
  let nearVehicleLabel: string | null = null;
  if (!driveHud) {
    let bestD = 5.5;
    for (const v of npcSim.vij.fleet.vehicles) {
      const d = Math.hypot(v.x - player.x, v.z - player.z);
      if (d <= bestD) { bestD = d; nearVehicleLabel = VEHICLE_CATALOG[v.kind].label; }
    }
  }
  return {
    timeText: date ? date.timeText : '06:00',
    phase: sky.phase,
    day: date ? date.totalDayIndex + 1 : 1,
    speed, paused, fps: stats.fps,
    playerX: player.x, playerZ: player.z, playerY: player.y, floor: player.floor, yaw: player.yaw,
    insideRoom: b && rm ? {
      buildingId: b.id, buildingName: b.name, roomName: rm.name,
      roomId: rm.id, floor: rm.floor, lightOn: rm.lightOn,
    } : null,
    actionDoor: nd ? { id: nd.data.id, label: nd.data.label, isOpen: nd.data.isOpen } : null,
    actionSwitch: ns ? { id: ns.data.id, roomName: ns.data.name, lightOn: ns.data.lightOn } : null,
    nearBuilding: b ? null : getNearestDoor(plan, player.x, player.z, 6.5),
    selectedNpc: selectedNpcId ? npcSim.getSnapshot(selectedNpcId) : null,
    npcCount: npcSim.metrics.totalNpcs,
    inspectedLabel,
    toolMode: bs?.tool ?? 'hand',
    powerOnline: bs?.powerOnline ?? true,
    brokenCount: bs?.brokenCount ?? 0,
    collapsedCount: bs?.collapsedBuildings ?? 0,
    renderStats: { ...stats },
    date,
    weather: weather ? { ...weather, forecast: weather.forecast.map((d) => ({ ...d })) } : undefined,
    supply: npcSim.supply.snapshot(_timeSeconds),
    vmc: npcSim.vmc.snapshot(),
    liveCricket: npcSim.cricket.getLiveHudState(player.x, player.z),
    driveHud,
    nearVehicleLabel,
  };
}
