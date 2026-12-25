// headlessBreakable.ts — Breakable Engine, citizen push, and building geometry hooks for window.game
import type { ToolMode } from './breakableTypes';
import { runBuildingGeometryCheck } from './buildingGeometryCheck';
import type { TownEngine } from './engine';

export function createHeadlessBreakable(engine: TownEngine) {
  return {
    setTool: (mode: ToolMode) => {
      engine.setTool(mode);
      return { ok: true, tool: engine.breakable.tool };
    },
    breakAt: (x: number, z: number, radius = 8, dmg = 50) => {
      const res = engine.breakable.breakAt(x, 0.8, z, radius, dmg);
      engine.renderNow();
      return res;
    },
    damageBuilding: (id: string, amount = 50) => {
      const res = engine.breakable.damageBuilding(id, amount);
      engine.renderNow();
      return res ?? { ok: false, reason: `Unknown building: ${id}` };
    },
    pushNpc: (id: string, vx: number, vz: number) => {
      const ok = engine.npcSim.pushNpc(id, vx, vz);
      if (ok) { engine.npcSim.stepPhysics(engine.player, 0.016, 0, 0); engine.renderNow(); }
      return { ok, npc: engine.npcSim.getSnapshot(id) };
    },
    geometryCheck: () => runBuildingGeometryCheck(engine.plan),
    breakableStats: () => ({ ...engine.breakable.getStats() }),
  };
}
