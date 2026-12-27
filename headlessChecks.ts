// headlessChecks.ts — Automated structural, overlap, door, room reachability, interior culling, and stuck-spot checks
import { isPointBlocked } from './collision';
import type { CricketMatchCheckReport } from './cricketMatchChecks';
import { checkAllInteriors } from './interiorCheck';
import type { InteriorRuntime } from './interiorRuntime';
import { findPath, type NavGrid } from './pathfinder';
import type { BuildingData, TownPlan } from './types';

export function findBuildingByQuery(buildings: BuildingData[], raw: string): BuildingData | undefined {
  const q = raw.replace(/^door:/i, '').trim().toLowerCase();
  return buildings.find((b) => b.id.toLowerCase() === q || b.name.toLowerCase() === q || b.name.toLowerCase().includes(q));
}

export function runTownCheck(
  plan: TownPlan,
  nav: NavGrid,
  runtimeErrors: string[],
  runtime: InteriorRuntime | null = null,
  playerBuildingId: string | null = null,
  cricketReport?: CricketMatchCheckReport,
  vijReport?: import('./vijCheck').VijMegaCheckReport,
) {
  const overlappingBuildings: Array<[string, string]> = [];
  for (let i = 0; i < plan.buildings.length; i++) {
    for (let j = i + 1; j < plan.buildings.length; j++) {
      const a = plan.buildings[i];
      const b = plan.buildings[j];
      if (a.minX < b.maxX && a.maxX > b.minX && a.minZ < b.maxZ && a.maxZ > b.minZ) {
        overlappingBuildings.push([a.id, b.id]);
      }
    }
  }
  const unreachableDoors: string[] = [];
  const stuckSpots: string[] = [];
  if (isPointBlocked(plan, plan.spawn.x, plan.spawn.z)) stuckSpots.push('spawn');
  for (const b of plan.buildings) {
    if (isPointBlocked(plan, b.door.approachX, b.door.approachZ)) stuckSpots.push(`door_approach:${b.id}`);
    const path = findPath(nav, plan.spawn.x, plan.spawn.z, b.door.approachX, b.door.approachZ);
    if (!path) unreachableDoors.push(b.id);
  }
  const interior = checkAllInteriors(plan, runtime);
  const visibleInteriorsWhenOutside: string[] = [];
  if (runtime && !playerBuildingId) {
    for (const e of runtime.cullEntries) {
      if (e.interiorGroup.visible) visibleInteriorsWhenOutside.push(e.building.id);
    }
  }
  const activeLightCount = runtime ? runtime.activeLightCount : 0;

  const homes = plan.buildings.filter((b) => b.category === 'home');
  const residentCapacity = homes.reduce((sum, h) => sum + h.residentCapacity, 0);
  const ok =
    overlappingBuildings.length === 0 &&
    unreachableDoors.length === 0 &&
    interior.unreachableRooms.length === 0 &&
    interior.doorsFailedToOpen.length === 0 &&
    visibleInteriorsWhenOutside.length === 0 &&
    activeLightCount <= 1 &&
    stuckSpots.length === 0 &&
    runtimeErrors.length === 0 &&
    (!cricketReport || cricketReport.ok) &&
    (!vijReport || vijReport.ok);
  return {
    ok,
    buildingCount: plan.buildings.length,
    homeCount: homes.length,
    residentCapacity,
    reachableDoors: plan.buildings.length - unreachableDoors.length,
    totalDoors: plan.buildings.length,
    reachableRooms: interior.reachableRooms,
    totalRooms: interior.totalRooms,
    totalDoorsAll: interior.totalDoorsAll,
    totalFurniture: interior.totalFurniture,
    furnishedRooms: interior.furnishedRooms,
    furnitureColliders: interior.furnitureColliders,
    activityAnchors: interior.activityAnchors,
    visibleInteriorsWhenOutside,
    activeLightCount,
    overlappingBuildings,
    unreachableDoors,
    unreachableRooms: interior.unreachableRooms,
    doorsFailedToOpen: interior.doorsFailedToOpen,
    stuckSpots,
    cricket: cricketReport ?? null,
    vij: vijReport ?? null,
    errors: [...runtimeErrors],
  };
}
