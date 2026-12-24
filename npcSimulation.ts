// npcSimulation.ts — Independent NPE 1.0 manager running 30 persistent autonomous citizens with staggered AI
import { applyNeedDrift, chooseNextDecision } from './npcBrain';
import { planNpcPath, resolveDestinationCoords, stepNpcMovement } from './npcNavigation';
import { applyNpcPanic, tickNpcFlee } from './npcPanic';
import { createNpcRoster } from './npcRoster';
import { countTotalRelations, runSocialPass } from './npcSocial';
import type { NpcAgent, NpcInspectorSnapshot, NpcSimMetrics } from './npcTypes';
import { buildNavGrid, type NavGrid } from './pathfinder';
import type { BuildingData, TownPlan } from './types';
import { DAY_DURATION_SECONDS } from './version';

export interface NpcSimulation {
  readonly npcs: NpcAgent[]; readonly metrics: NpcSimMetrics;
  step(gameSecondsDelta: number, realDtSec: number, timeOfDay01: number): void;
  triggerPanic(x: number, z: number, radius: number, reason: string, severity?: number, evictedBuildingId?: string): number;
  getById(id: string): NpcAgent | undefined;
  getSnapshot(id: string): NpcInspectorSnapshot | null;
  listSummaries(): Array<Record<string, unknown>>;
  setNavGrid(grid: NavGrid): void;
}
const MAX_PATHFINDS_PER_TICK = 3; const AI_BATCH_SIZE = 5;

export function createNpcSimulation(plan: TownPlan, sharedNav?: NavGrid): NpcSimulation {
  const npcs = createNpcRoster(plan);
  const byId = new Map<string, NpcAgent>(npcs.map((n) => [n.id, n]));
  const buildingMap = new Map<string, BuildingData>(plan.buildings.map((b) => [b.id, b]));
  let nav = sharedNav ?? buildNavGrid(plan);
  let aiCursor = 0; let pathfindsRun = 0; let socialAccumHours = 0; let totalDecisions = 0;
  const metrics: NpcSimMetrics = {
    totalNpcs: npcs.length, outdoorsCount: 0, indoorsCount: 0, movingCount: 0,
    workingCount: 0, sleepingCount: 0, socializingCount: 0, fleeingCount: 0,
    decisionsMade: 0, pathfindsRun: 0, totalRelations: countTotalRelations(npcs), simCpuMs: 0,
  };

  const assignDecision = (npc: NpcAgent, hour: number) => {
    const dec = chooseNextDecision(npc, hour); totalDecisions++;
    npc.intendedActivity = dec.activity; npc.targetKind = dec.targetKind;
    npc.activityTimer = dec.durationHours; npc.lastEvent = dec.reason;
    const dest = resolveDestinationCoords(npc, plan, buildingMap);
    npc.targetX = dest.x; npc.targetZ = dest.z; npc.targetBuildingId = dest.buildingId;
    const alreadyThere = dest.buildingId
      ? npc.locationKind === 'interior' && npc.buildingId === dest.buildingId
      : Math.hypot(npc.x - dest.x, npc.z - dest.z) < 2.2;
    if (alreadyThere) {
      npc.activity = dec.activity; npc.needsPath = false; npc.waypoints.length = 0; npc.pathIndex = 0;
    } else { npc.needsPath = true; npc.socialPartnerId = null; }
  };
  for (let i = 0; i < npcs.length; i++) assignDecision(npcs[i], 9.5);

  const refreshMetrics = (cpuMs: number) => {
    let out = 0, ind = 0, mov = 0, wrk = 0, slp = 0, soc = 0, flee = 0;
    for (let i = 0; i < npcs.length; i++) {
      const n = npcs[i];
      if (n.locationKind === 'exterior') out++; else ind++;
      if (n.isMoving) mov++;
      if (n.activity === 'work') wrk++; else if (n.activity === 'sleep') slp++;
      else if (n.activity === 'socialize') soc++; else if (n.activity === 'flee') flee++;
    }
    metrics.outdoorsCount = out; metrics.indoorsCount = ind; metrics.movingCount = mov;
    metrics.workingCount = wrk; metrics.sleepingCount = slp; metrics.socializingCount = soc;
    metrics.fleeingCount = flee; metrics.decisionsMade = totalDecisions; metrics.pathfindsRun = pathfindsRun;
    metrics.totalRelations = countTotalRelations(npcs); metrics.simCpuMs = cpuMs;
  };
  refreshMetrics(0);

  const step = (gameSecondsDelta: number, realDtSec: number, timeOfDay01: number) => {
    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const gameHours = Math.max(0, (gameSecondsDelta / DAY_DURATION_SECONDS) * 24);
    const hour = (((timeOfDay01 % 1) + 1) % 1) * 24;
    const moveDt = Math.max(0, Math.min(20, gameSecondsDelta > 0 ? Math.max(realDtSec, gameSecondsDelta * 1.15) : 0));
    const batch = gameHours > 0.25 ? npcs.length : AI_BATCH_SIZE;
    for (let k = 0; k < batch; k++) {
      const npc = npcs[aiCursor % npcs.length]; aiCursor = (aiCursor + 1) % npcs.length;
      if (npc.activity !== 'flee' && npc.activityTimer <= 0 && !npc.isMoving) assignDecision(npc, hour);
    }
    let pathsThisTick = 0;
    for (let i = 0; i < npcs.length; i++) {
      const npc = npcs[i];
      applyNeedDrift(npc, gameHours);
      if (npc.activity === 'flee') {
        tickNpcFlee(npc, Math.max(0, realDtSec));
        stepNpcMovement(npc, moveDt * 1.65, buildingMap, false);
        continue;
      }
      npc.activityTimer -= gameHours;
      if (npc.needsPath && (pathsThisTick < MAX_PATHFINDS_PER_TICK || gameHours > 0.25)) {
        planNpcPath(npc, nav, buildingMap); pathsThisTick++; pathfindsRun++;
      }
      const allowEntry = npc.intendedActivity === 'sleep' || npc.intendedActivity === 'eat'
        || npc.intendedActivity === 'work' || npc.intendedActivity === 'shop';
      const arrived = stepNpcMovement(npc, moveDt, buildingMap, allowEntry);
      if (arrived && npc.activity === 'commute') npc.activity = npc.intendedActivity;
      if (npc.activityTimer <= 0 && !npc.isMoving && gameHours > 0.25) assignDecision(npc, hour);
    }
    socialAccumHours += gameHours;
    if (socialAccumHours >= 0.08) { runSocialPass(npcs, socialAccumHours); socialAccumHours = 0; }
    refreshMetrics((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0);
  };

  const getSnapshot = (id: string): NpcInspectorSnapshot | null => {
    const n = byId.get(id); if (!n) return null;
    const loc = n.buildingId ? buildingMap.get(n.buildingId)?.name ?? 'Indoors' : 'Outdoors';
    const topRelations = [...n.relations].sort((a, b) => b.strength - a.strength).slice(0, 3);
    return {
      id: n.id, name: n.name, age: n.age, personality: n.personality, occupation: n.occupation,
      homeName: n.homeName, workName: n.workName, money: Math.round(n.money), activity: n.activity, locationLabel: loc,
      needs: { hunger: Math.round(n.needs.hunger), energy: Math.round(n.needs.energy), happiness: Math.round(n.needs.happiness), social: Math.round(n.needs.social) },
      lastEvent: n.lastEvent, topRelations,
    };
  };
  const listSummaries = () => npcs.map((n) => ({
    id: n.id, name: n.name, age: n.age, personality: n.personality, occupation: n.occupation,
    homeId: n.homeId, workId: n.workId, money: Math.round(n.money), activity: n.activity,
    locationKind: n.locationKind, buildingId: n.buildingId, x: Number(n.x.toFixed(2)), z: Number(n.z.toFixed(2)), floor: n.floor,
    needs: { hunger: Math.round(n.needs.hunger), energy: Math.round(n.needs.energy), happiness: Math.round(n.needs.happiness), social: Math.round(n.needs.social) },
    relationCount: n.relations.length, decisionsMade: n.decisionsMade,
  }));
  const triggerPanic = (x: number, z: number, radius: number, reason: string, severity = 0.6, evictedBuildingId?: string) => {
    const n = applyNpcPanic(npcs, plan, buildingMap, x, z, radius, reason, severity, evictedBuildingId);
    refreshMetrics(metrics.simCpuMs);
    return n;
  };
  return { npcs, metrics, step, triggerPanic, getById: (id) => byId.get(id), getSnapshot, listSummaries, setNavGrid: (g) => { nav = g; } };
}
