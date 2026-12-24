// engineHud.ts — Builds compact HUD telemetry snapshots including optional inspected citizen state
import { getActiveRoom, sampleFloorY } from './floorHeight';
import type { InteriorRuntime } from './interiorRuntime';
import type { NpcSimulation } from './npcSimulation';
import { getNearestDoor, type PlayerState } from './playerController';
import type { RenderEngine } from './renderEngine';
import type { SkySystem } from './skySystem';
import type { HudSnapshot, TownPlan } from './types';
import { DAY_DURATION_SECONDS } from './version';

export function buildHudSnapshot(
  plan: TownPlan,
  player: PlayerState,
  interior: InteriorRuntime,
  renderEngine: RenderEngine,
  sky: SkySystem,
  npcSim: NpcSimulation,
  selectedNpcId: string | null,
  timeSeconds: number,
  speed: number,
  paused: boolean,
): HudSnapshot {
  const m = Math.floor((((timeSeconds / DAY_DURATION_SECONDS) % 1) + 1) % 1 * 1440);
  const b = sampleFloorY(plan, player.x, player.z, player.y).building;
  const rm = getActiveRoom(b, player.x, player.z, player.floor);
  const nd = interior.nearestDoor(player.x, player.z, player.floor, 3.6);
  const ns = interior.nearestSwitch(player.x, player.z, player.floor, 3.6);
  const stats = renderEngine.getStats();
  return {
    timeText: `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`,
    phase: sky.phase,
    day: Math.floor(timeSeconds / DAY_DURATION_SECONDS) + 1,
    speed,
    paused,
    fps: stats.fps,
    playerX: player.x,
    playerZ: player.z,
    playerY: player.y,
    floor: player.floor,
    yaw: player.yaw,
    insideRoom: b && rm ? {
      buildingId: b.id, buildingName: b.name, roomName: rm.name,
      roomId: rm.id, floor: rm.floor, lightOn: rm.lightOn,
    } : null,
    actionDoor: nd ? { id: nd.data.id, label: nd.data.label, isOpen: nd.data.isOpen } : null,
    actionSwitch: ns ? { id: ns.data.id, roomName: ns.data.name, lightOn: ns.data.lightOn } : null,
    nearBuilding: b ? null : getNearestDoor(plan, player.x, player.z, 6.5),
    selectedNpc: selectedNpcId ? npcSim.getSnapshot(selectedNpcId) : null,
    npcCount: npcSim.metrics.totalNpcs,
    renderStats: { ...stats },
  };
}
