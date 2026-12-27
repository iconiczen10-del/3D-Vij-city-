// npcSimulation.ts — Independent NPE manager for 50 citizens, street life, slot claims, and solid physics
import { applyNeedDrift, chooseNextDecision, isWorkplaceClosedSunday, type DecisionContext } from './npcBrain';
import { clearBuildingSlots, releaseNpcSlot } from './npcIndoorPath';
import { updateNpcMetrics } from './npcMetrics';
import { planNpcPath, resolveDestinationCoords, stepNpcMovement } from './npcNavigation';
import { applyNpcPanic, tickNpcFlee } from './npcPanic';
import { applyNpcImpulse, resolveNpcPhysics } from './npcPhysics';
import { createNpcRoster } from './npcRoster';
import { runSocialPass } from './npcSocial';
import { buildBenchSeats, buildChatSpots, buildJogLoop, buildParkLoop, pickStreetTarget } from './npcStreetLife';
import type { NpcAgent, NpcInspectorSnapshot, NpcSimMetrics } from './npcTypes';
import { buildNavGrid, type NavGrid } from './pathfinder';
import type { PlayerState } from './playerController';
import { createSupplyChain, type SupplyChain } from './supplyChain';
import { hasActiveSupplyTask, workerTaskSummary } from './supplyWorkers';
import { createCricketSimulation, type CricketSimulation } from './cricketSimulation';
import { createVijSystems, type VijSystems } from './vijSystems';
import { createVmcSimulation, type VmcSimulation } from './vmcSimulation';
import type { BuildingData, TownPlan } from './types';
import { DAY_DURATION_SECONDS } from './version';

export interface NpcSimulation {
  readonly npcs: NpcAgent[]; readonly metrics: NpcSimMetrics; readonly supply: SupplyChain; readonly vmc: VmcSimulation; readonly cricket: CricketSimulation; readonly vij: VijSystems;
  step(gameSecondsDelta: number, realDtSec: number, timeOfDay01: number, ctx?: DecisionContext, timeSeconds?: number): void;
  stepPhysics(player: PlayerState | null, realDtSec: number, pvx?: number, pvz?: number): number;
  pushNpc(id: string, vx: number, vz: number): boolean;
  triggerPanic(x: number, z: number, radius: number, reason: string, severity?: number, evictedBuildingId?: string): number;
  getById(id: string): NpcAgent | undefined;
  getSnapshot(id: string): NpcInspectorSnapshot | null;
  listSummaries(): Array<Record<string, unknown>>;
  setNavGrid(grid: NavGrid): void;
  setStadiumSeats?(seats: Array<import('./cricketTypes').StadiumSeat>): void;
  setPowerOnline(online: boolean): void;
}
const MAX_PATHFINDS_PER_TICK = 3; const AI_BATCH_SIZE = 5;

export function createNpcSimulation(plan: TownPlan, sharedNav?: NavGrid): NpcSimulation {
  const npcs = createNpcRoster(plan);
  const byId = new Map<string, NpcAgent>(npcs.map((n) => [n.id, n]));
  const buildingMap = new Map<string, BuildingData>(plan.buildings.map((b) => [b.id, b]));
  const supply = createSupplyChain(npcs, buildingMap);
  const vmc = createVmcSimulation(npcs, plan.buildings);
  const cricket = createCricketSimulation(npcs, plan.seed);
  const vij = createVijSystems(npcs);
  let powerOnline = true;
  const claimedSlots = new Map<string, string>();
  const seats = buildBenchSeats(plan); const jogLoop = buildJogLoop(plan);
  const parkLoop = buildParkLoop(plan); const chatSpots = buildChatSpots(plan);
  const pendingLoops = new Map<string, Array<{ x: number; z: number; y?: number; floor?: number }>>();
  let nav = sharedNav ?? buildNavGrid(plan);
  let aiCursor = 0; let pathfindsRun = 0; let socialAccumHours = 0; let totalDecisions = 0;
  let lastOverlaps = 0; let prevPx: number | null = null; let prevPz: number | null = null;
  let simTimeFallback = 0;
  const metrics: NpcSimMetrics = {
    totalNpcs: npcs.length, outdoorsCount: 0, indoorsCount: 0, movingCount: 0,
    workingCount: 0, sleepingCount: 0, socializingCount: 0, fleeingCount: 0,
    sittingCount: 0, joggingCount: 0, stumblingCount: 0, physicsOverlaps: 0,
    decisionsMade: 0, pathfindsRun: 0, totalRelations: 0, simCpuMs: 0,
  };

  let lastRaining = false;
  let lastSunday = false;

  const assignDecision = (npc: NpcAgent, hour: number, ctx?: DecisionContext) => {
    releaseNpcSlot(npc, claimedSlots); pendingLoops.delete(npc.id);
    const dec = chooseNextDecision(npc, hour, ctx); totalDecisions++;
    npc.intendedActivity = dec.activity; npc.targetKind = dec.targetKind;
    npc.activityTimer = dec.durationHours; npc.lastEvent = dec.reason;
    npc.targetYaw = undefined; npc.targetY = undefined; npc.targetFloor = undefined;
    if (dec.activity === 'sit_bench' || dec.activity === 'jog' || dec.activity === 'park_walk' || dec.activity === 'socialize') {
      const st = pickStreetTarget(npc, seats, jogLoop, parkLoop, chatSpots, claimedSlots);
      npc.targetX = st.x; npc.targetZ = st.z; npc.targetBuildingId = null; npc.targetYaw = st.yaw;
      if (st.seatKey) npc.seatKey = st.seatKey;
      if (st.waypoints) pendingLoops.set(npc.id, st.waypoints);
    } else {
      const dest = resolveDestinationCoords(npc, plan, buildingMap);
      npc.targetX = dest.x; npc.targetZ = dest.z; npc.targetBuildingId = dest.buildingId;
    }
    const alreadyThere = npc.targetBuildingId
      ? npc.locationKind === 'interior' && npc.buildingId === npc.targetBuildingId && npc.intendedActivity === npc.activity
      : Math.hypot(npc.x - npc.targetX, npc.z - npc.targetZ) < 1.8 && !pendingLoops.has(npc.id);
    if (alreadyThere) {
      npc.activity = dec.activity; npc.needsPath = false; npc.waypoints.length = 0; npc.pathIndex = 0;
    } else { npc.needsPath = true; npc.socialPartnerId = null; }
  };
  for (let i = 0; i < npcs.length; i++) assignDecision(npcs[i], 6.0, { isSunday: false, isRaining: false });
  updateNpcMetrics(metrics, npcs, totalDecisions, pathfindsRun, lastOverlaps, 0);

  let stadiumSeatsRef: Array<import('./cricketTypes').StadiumSeat> | undefined;
  const setStadiumSeats = (s?: Array<import('./cricketTypes').StadiumSeat>) => { stadiumSeatsRef = s; };
  const step = (gameSecondsDelta: number, realDtSec: number, timeOfDay01: number, ctx?: DecisionContext, timeSeconds?: number) => {
    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    simTimeFallback = timeSeconds !== undefined ? timeSeconds : simTimeFallback + gameSecondsDelta;
    const gameHours = Math.max(0, (gameSecondsDelta / DAY_DURATION_SECONDS) * 24);
    const hour = (((timeOfDay01 % 1) + 1) % 1) * 24;
    const isRaining = !!ctx?.isRaining;
    const isSunday = !!ctx?.isSunday;
    const rainStarted = isRaining && !lastRaining;
    const sundayChanged = isSunday !== lastSunday;
    lastRaining = isRaining;
    lastSunday = isSunday;

    // Immediately redirect citizens outdoors when rain starts (workers on a supply task keep going faster)
    if (rainStarted) {
      for (const npc of npcs) {
        if (npc.activity !== 'flee' && (npc.stumbleTimer ?? 0) <= 0 && npc.locationKind === 'exterior' && !hasActiveSupplyTask(npc) && !vmc.isNpcOnDuty(npc) && !cricket.isNpcOnMatchDuty(npc)) {
          assignDecision(npc, hour, ctx);
        }
      }
    }
    if (sundayChanged && isSunday) {
      for (const npc of npcs) {
        if (npc.activity !== 'flee' && (npc.activity === 'work' || npc.intendedActivity === 'work') && isWorkplaceClosedSunday(npc.workId)) {
          assignDecision(npc, hour, ctx);
        }
      }
    }

    supply.step(gameSecondsDelta, simTimeFallback, hour, isSunday);
    const dayNum = Math.floor(simTimeFallback / DAY_DURATION_SECONDS) + 1;
    vmc.step(gameHours, dayNum, hour, isSunday, powerOnline, buildingMap);
    const rainAmt = ctx?.rainIntensity ?? (isRaining ? 0.5 : 0);
    cricket.step(gameHours, ctx?.dayIndex ?? dayNum - 1, ctx?.weekdayIndex ?? ((dayNum - 1) % 7), ctx?.year ?? 1, hour, rainAmt, ctx?.powerOnline ?? powerOnline);
    const nightFactor = hour < 5.5 || hour > 19.5 ? 1 : hour < 6.5 || hour > 18.5 ? 0.5 : 0;
    vij.step(Math.max(0, Math.min(2.5, gameSecondsDelta)), ctx?.dayIndex ?? dayNum - 1, hour, isRaining, nightFactor);

    // Sync citizens with active cricket match-day directives (players, umpires, staff, queued & ticketed spectators)
    for (const npc of npcs) {
      if (npc.activity === 'flee' || (npc.stumbleTimer ?? 0) > 0 || hasActiveSupplyTask(npc) || vmc.isNpcOnDuty(npc)) continue;
      const cd = cricket.getDirectiveForNpc(npc);
      if (!cd) {
        if (npc.targetKind === 'stadium') { npc.cricketPose = undefined; npc.stadiumRoute = undefined; assignDecision(npc, hour, ctx); }
        continue;
      }
      npc.cricketPose = cd.cricketPose;
      npc.stadiumRoute = cd.routeKind;
      if (cd.seatId) npc.stadiumSeatId = cd.seatId;
      const dist = Math.hypot(npc.targetX - cd.targetX, npc.targetZ - cd.targetZ);
      if (npc.targetKind !== 'stadium' || npc.intendedActivity !== cd.activity || dist > 0.6) {
        releaseNpcSlot(npc, claimedSlots); pendingLoops.delete(npc.id);
        npc.intendedActivity = cd.activity; npc.targetKind = 'stadium'; npc.targetBuildingId = null;
        npc.targetX = cd.targetX; npc.targetZ = cd.targetZ; npc.targetY = cd.targetY; npc.targetYaw = cd.targetYaw;
        npc.seatKey = cd.seatId ?? null; npc.lastEvent = cd.reason; npc.activityTimer = 0.75; npc.needsPath = true;
      }
    }

    const moveDt = Math.max(0, Math.min(20, gameSecondsDelta > 0 ? Math.max(realDtSec, gameSecondsDelta * 1.15) : 0));
    const batch = gameHours > 0.25 ? npcs.length : AI_BATCH_SIZE;
    for (let k = 0; k < batch; k++) {
      const npc = npcs[aiCursor % npcs.length]; aiCursor = (aiCursor + 1) % npcs.length;
      if (npc.activity !== 'flee' && (npc.stumbleTimer ?? 0) <= 0 && npc.activityTimer <= 0 && !npc.isMoving && !hasActiveSupplyTask(npc) && !vmc.isNpcOnDuty(npc) && !cricket.isNpcOnMatchDuty(npc)) {
        assignDecision(npc, hour, ctx);
      }
    }
    let pathsThisTick = 0;
    for (let i = 0; i < npcs.length; i++) {
      const npc = npcs[i]; applyNeedDrift(npc, gameHours);
      if (npc.activity === 'flee') {
        tickNpcFlee(npc, Math.max(0, realDtSec));
        stepNpcMovement(npc, moveDt * 1.65, buildingMap); continue;
      }
      if (!npc.isMoving) npc.activityTimer -= gameHours;
      if ((npc.stumbleTimer ?? 0) > 0) continue;
      if (npc.needsPath && (pathsThisTick < MAX_PATHFINDS_PER_TICK || gameHours > 0.25 || npc.targetKind === 'stadium')) {
        planNpcPath(npc, nav, buildingMap, claimedSlots, pendingLoops.get(npc.id), stadiumSeatsRef);
        pendingLoops.delete(npc.id); pathsThisTick++; pathfindsRun++;
      }
      const wasMoving = npc.isMoving;
      const dutyBoost = cricket.isNpcOnMatchDuty(npc) ? 1.18 : 1.0;
      const speedMul = (isRaining && (npc.locationKind === 'exterior' || hasActiveSupplyTask(npc)) ? 1.48 : 1.0) * dutyBoost;
      const arrived = stepNpcMovement(npc, moveDt * speedMul, buildingMap);
      if (arrived && wasMoving && npc.targetBuildingId === 'vij_mart' && (npc.intendedActivity === 'shop' || npc.intendedActivity === 'eat')) {
        supply.onCitizenArrivedAtMart(npc);
      }
      if (arrived && (npc.activity === 'commute' || npc.activity === 'park_walk' || npc.activity === 'jog')) npc.activity = npc.intendedActivity;
      if (npc.activityTimer <= 0 && !npc.isMoving && gameHours > 0.25 && !hasActiveSupplyTask(npc) && !vmc.isNpcOnDuty(npc) && !cricket.isNpcOnMatchDuty(npc)) assignDecision(npc, hour, ctx);
    }
    socialAccumHours += gameHours;
    if (socialAccumHours >= 0.08) { runSocialPass(npcs, socialAccumHours); socialAccumHours = 0; }
    updateNpcMetrics(metrics, npcs, totalDecisions, pathfindsRun, lastOverlaps, (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0);
  };

  const stepPhysics = (player: PlayerState | null, realDtSec: number, pvx?: number, pvz?: number) => {
    const dt = Math.max(0, Math.min(0.05, realDtSec));
    let vx = pvx ?? 0; let vz = pvz ?? 0;
    if (player && pvx === undefined && pvz === undefined) {
      if (prevPx !== null && prevPz !== null && dt > 0.001) { vx = (player.x - prevPx) / dt; vz = (player.z - prevPz) / dt; }
      prevPx = player.x; prevPz = player.z;
    }
    lastOverlaps = resolveNpcPhysics(npcs, player, plan, dt, vx, vz);
    for (const [k, ownerId] of claimedSlots) { if (byId.get(ownerId)?.seatKey !== k) claimedSlots.delete(k); }
    metrics.physicsOverlaps = lastOverlaps;
    return lastOverlaps;
  };

  const pushNpc = (id: string, vx: number, vz: number) => {
    const n = byId.get(id); if (!n) return false;
    applyNpcImpulse(n, vx, vz, true); n.socialPartnerId = null; n.lastEvent = 'Whoa — watch out!';
    return true;
  };
  const getSnapshot = (id: string): NpcInspectorSnapshot | null => {
    const n = byId.get(id); if (!n) return null;
    const loc = n.buildingId ? buildingMap.get(n.buildingId)?.name ?? 'Indoors' : 'Outdoors';
    const topRelations = [...n.relations].sort((a, b) => b.strength - a.strength).slice(0, 3);
    const ts = workerTaskSummary(n);
    return {
      id: n.id, name: n.name, age: n.age, personality: n.personality, occupation: n.occupation,
      homeName: n.homeName, workName: n.workName, money: Math.round(n.money), activity: n.activity, locationLabel: loc,
      needs: { hunger: Math.round(n.needs.hunger), energy: Math.round(n.needs.energy), happiness: Math.round(n.needs.happiness), social: Math.round(n.needs.social) },
      lastEvent: n.lastEvent, topRelations,
      taskLabel: ts?.label, taskStep: ts?.step, taskCarried: ts?.carriedQty,
    };
  };
  const listSummaries = () => npcs.map((n) => ({
    id: n.id, name: n.name, age: n.age, personality: n.personality, occupation: n.occupation,
    homeId: n.homeId, workId: n.workId, money: Math.round(n.money), activity: n.activity, pose: n.pose ?? 'stand',
    locationKind: n.locationKind, buildingId: n.buildingId, isMoving: n.isMoving,
    x: Number(n.x.toFixed(2)), y: Number(n.y.toFixed(2)), z: Number(n.z.toFixed(2)), floor: n.floor,
    seatKey: n.seatKey ?? null, needs: { hunger: Math.round(n.needs.hunger), energy: Math.round(n.needs.energy), happiness: Math.round(n.needs.happiness), social: Math.round(n.needs.social) },
    stats: { ...n.stats }, task: n.task ? { ...n.task } : null,
    relationCount: n.relations.length, decisionsMade: n.decisionsMade,
  }));
  const triggerPanic = (x: number, z: number, radius: number, reason: string, severity = 0.6, evictedBuildingId?: string) => {
    if (evictedBuildingId) clearBuildingSlots(evictedBuildingId, claimedSlots);
    const n = applyNpcPanic(npcs, plan, buildingMap, x, z, radius, reason, severity, evictedBuildingId);
    for (const npc of npcs) if (npc.activity === 'flee') releaseNpcSlot(npc, claimedSlots);
    updateNpcMetrics(metrics, npcs, totalDecisions, pathfindsRun, lastOverlaps, metrics.simCpuMs);
    return n;
  };
  supply.setChaosCallback((buildingId, reason) => {
    const b = buildingMap.get(buildingId);
    if (b) triggerPanic(b.x, b.z, 22, reason, 0.55);
  });
  return { npcs, metrics, supply, vmc, cricket, vij, step, stepPhysics, pushNpc, triggerPanic, getById: (id) => byId.get(id), getSnapshot, listSummaries, setNavGrid: (g) => { nav = g; }, setStadiumSeats, setPowerOnline: (o) => { powerOnline = o; } };
}
