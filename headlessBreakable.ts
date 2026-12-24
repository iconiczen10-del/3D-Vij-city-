// headlessBreakable.ts — Breakable Engine v1.0 hooks for window.game headless automation
import type { ToolMode } from './breakableTypes';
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
    breakableStats: () => ({ ...engine.breakable.getStats() }),
  };
}
