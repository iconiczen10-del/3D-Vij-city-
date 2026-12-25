// headlessExpansion.ts — Headless inspection & automated verification for VMC and East urban expansion
import type { TownEngine } from './engine';
import { findPath, type NavGrid } from './pathfinder';

export function runExpansionCheck(engine: TownEngine, nav: NavGrid): Record<string, unknown> {
  const plan = engine.plan;
  const buildings = plan.buildings;
  const byId = new Map(buildings.map((b) => [b.id, b]));
  const hq = byId.get('vmc_hq');
  const pwd = byId.get('vmc_pwd');

  // Check zero building-to-building AABB overlap across all 33 buildings
  const overlaps: Array<[string, string]> = [];
  for (let i = 0; i < buildings.length; i++) {
    const a = buildings[i];
    for (let j = i + 1; j < buildings.length; j++) {
      const b = buildings[j];
      if (a.minX < b.maxX && a.maxX > b.minX && a.minZ < b.maxZ && a.maxZ > b.minZ) {
        overlaps.push([a.id, b.id]);
      }
    }
  }

  // Check entrance path reachability from town spawn
  const doorChecks: Record<string, boolean> = {};
  for (const id of ['vmc_hq', 'vmc_pwd', 'shop_bakery', 'shop_hardware', 'shop_pharmacy', 'home_15', 'home_18', 'home_20']) {
    const b = byId.get(id);
    doorChecks[id] = !!b && !!findPath(nav, plan.spawn.x, plan.spawn.z, b.door.approachX, b.door.approachZ);
  }

  const vmcSnap = engine.npcSim.vmc.snapshot();
  const hqRooms = hq?.interiorData?.rooms.length ?? 0;
  const pwdRooms = pwd?.interiorData?.rooms.length ?? 0;
  const municipalStaff = engine.npcSim.npcs.filter((n) => n.workId === 'vmc_hq' || n.workId === 'vmc_pwd').length;
  const roadsConnected = plan.roads.some((r) => r.axis === 'v' && r.coord === 108)
    && plan.roads.some((r) => r.axis === 'v' && r.coord === 158)
    && plan.roads.some((r) => r.axis === 'h' && r.coord === -68 && r.end >= 165);

  const ok = !!hq && !!pwd
    && hqRooms >= 6 && pwdRooms >= 3
    && overlaps.length === 0
    && Object.values(doorChecks).every(Boolean)
    && roadsConnected
    && buildings.length === 33
    && engine.npcSim.metrics.totalNpcs === 50
    && municipalStaff >= 10
    && vmcSnap.balanceOk;

  return {
    ok,
    buildingCount: buildings.length,
    npcCount: engine.npcSim.metrics.totalNpcs,
    overlaps,
    roadsConnected,
    vmcHqPresent: !!hq,
    vmcHqRooms: hqRooms,
    vmcPwdPresent: !!pwd,
    vmcPwdRooms: pwdRooms,
    doorChecks,
    municipalStaff,
    vmc: vmcSnap,
  };
}
