// npcNavigation.ts — Outdoor/indoor destination resolution and 3D multi-floor + stadium path planning
import { buildPlayersExitToRoadRoute, buildPlayersTunnelRoute, buildSpectatorExitRoute, buildSpectatorSeatRoute, GATE_OUTSIDE, isPointInsideStadiumBowl } from './cricketRoutes';
import { buildExitRoute, buildIndoorRoute, claimIndoorTarget, releaseNpcSlot } from './npcIndoorPath';
export { stepNpcMovement } from './npcNavMove';
import type { NpcAgent, NpcWaypoint } from './npcTypes';
import { findPath, type NavGrid } from './pathfinder';
import type { StadiumSeat } from './cricketTypes';
import type { BuildingData, TownPlan } from './types';

function hashOffset(id: string, salt: number): number {
  let h = salt;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return ((h & 0xff) / 255) * 2 - 1;
}

export function resolveDestinationCoords(
  npc: NpcAgent, plan: TownPlan, buildingMap: Map<string, BuildingData>,
): { x: number; z: number; buildingId: string | null } {
  if (npc.targetKind === 'home') {
    const b = buildingMap.get(npc.homeId);
    if (b && !b.collapsed) return { x: b.door.approachX, z: b.door.approachZ, buildingId: b.id };
  }
  if (npc.targetKind === 'work' && npc.workId) {
    const b = buildingMap.get(npc.workId);
    if (b && !b.collapsed) return { x: b.door.approachX, z: b.door.approachZ, buildingId: b.id };
  }
  if (npc.targetKind === 'stadium') return { x: npc.targetX, z: npc.targetZ, buildingId: null };
  if (npc.targetKind === 'mart') {
    const b = buildingMap.get('vij_mart');
    if (b && !b.collapsed) return { x: b.door.approachX, z: b.door.approachZ, buildingId: b.id };
  }
  if (npc.targetKind === 'park') {
    const px = Math.max(plan.park.minX + 3, Math.min(plan.park.maxX - 3, plan.park.gazeboX + hashOffset(npc.id, 13) * 10));
    const pz = Math.max(plan.park.minZ + 3, Math.min(plan.park.maxZ - 3, plan.park.gazeboZ + hashOffset(npc.id, 29) * 8));
    return { x: px, z: pz, buildingId: null };
  }
  const ox = hashOffset(npc.id, 7) * 9.5; const oz = hashOffset(npc.id, 19) * 9.5;
  return { x: Math.abs(ox) < 3.5 ? (ox < 0 ? -5.5 : 5.5) : ox, z: Math.abs(oz) < 3.5 ? (oz < 0 ? -5.5 : 5.5) : oz, buildingId: null };
}

/** Plans an outdoor BFS route combined with multi-floor stair exit/entry and real stadium concourse/tunnel routes. */
export function planNpcPath(
  npc: NpcAgent,
  nav: NavGrid,
  buildingMap: Map<string, BuildingData>,
  claimedSlots: Map<string, string>,
  extraLoop?: Array<{ x: number; z: number; y?: number; floor?: number }>,
  stadiumSeats?: StadiumSeat[],
): boolean {
  const exitPts: NpcWaypoint[] = [];
  let startX = npc.x; let startZ = npc.z; let sameBuilding = false;

  if (npc.locationKind === 'interior' && npc.buildingId) {
    const curB = buildingMap.get(npc.buildingId);
    if (curB && npc.targetBuildingId === curB.id && !curB.collapsed) sameBuilding = true;
    else if (curB) {
      releaseNpcSlot(npc, claimedSlots);
      exitPts.push(...buildExitRoute(npc, curB));
      startX = curB.door.approachX; startZ = curB.door.approachZ;
    } else {
      releaseNpcSlot(npc, claimedSlots);
      npc.locationKind = 'exterior'; npc.buildingId = null; npc.y = 0; npc.floor = 0;
    }
  }

  npc.needsPath = false;
  if (sameBuilding && npc.buildingId) {
    const b = buildingMap.get(npc.buildingId)!;
    const tgt = claimIndoorTarget(npc, b, claimedSlots);
    npc.seatKey = tgt.slotKey; npc.targetFloor = tgt.floor; npc.targetY = tgt.y; npc.targetYaw = tgt.yaw;
    npc.waypoints = buildIndoorRoute(b, npc.floor, tgt).slice(1); npc.pathIndex = 0; return true;
  }

  // Real reverse route when leaving the stadium bowl back to town
  if (npc.locationKind === 'exterior' && isPointInsideStadiumBowl(startX, startZ) && npc.targetKind !== 'stadium') {
    const seat = npc.stadiumSeatId ? stadiumSeats?.find((s) => s.id === npc.stadiumSeatId) : undefined;
    exitPts.push(...(seat ? buildSpectatorExitRoute(seat, startX, startZ) : buildPlayersExitToRoadRoute(startX, startZ)));
    startX = GATE_OUTSIDE.x; startZ = GATE_OUTSIDE.z;
    npc.stadiumSeatId = undefined;
  }

  // Real entry route for seated fans & tunnel route for players/umpires
  if (npc.targetKind === 'stadium' && npc.stadiumRoute === 'seat' && npc.stadiumSeatId && stadiumSeats) {
    const seat = stadiumSeats.find((s) => s.id === npc.stadiumSeatId);
    if (seat) {
      const outside = startZ < 118.0;
      const toGate = outside ? (findPath(nav, startX, startZ, GATE_OUTSIDE.x, GATE_OUTSIDE.z) ?? [{ x: GATE_OUTSIDE.x, z: GATE_OUTSIDE.z }]).map((p) => ({ x: p.x, z: p.z, y: 0, floor: 0 })) : [];
      npc.waypoints = [...exitPts, ...toGate, ...buildSpectatorSeatRoute(seat, startX, startZ)];
      npc.pathIndex = 0; return true;
    }
  }
  if (npc.targetKind === 'stadium' && npc.stadiumRoute === 'tunnel') {
    const side = npc.occupation.startsWith('Falcons ') ? 'falcons' : npc.occupation.startsWith('Titans ') ? 'titans' : 'umpires';
    const outside = startZ < 118.0;
    const toGate = outside ? (findPath(nav, startX, startZ, GATE_OUTSIDE.x, GATE_OUTSIDE.z) ?? [{ x: GATE_OUTSIDE.x, z: GATE_OUTSIDE.z }]).map((p) => ({ x: p.x, z: p.z, y: 0, floor: 0 })) : [];
    const inner = outside
      ? buildPlayersTunnelRoute(side, npc.targetX, npc.targetZ, npc.targetY ?? 0)
      : [{ x: npc.targetX, z: npc.targetZ, y: npc.targetY ?? 0, floor: 0 }];
    npc.waypoints = [...exitPts, ...toGate, ...inner];
    npc.pathIndex = 0; return true;
  }

  const outPts = findPath(nav, startX, startZ, npc.targetX, npc.targetZ) ?? [{ x: npc.targetX, z: npc.targetZ }];
  const combined: NpcWaypoint[] = [...exitPts, ...outPts.map((p) => ({ x: p.x, z: p.z, y: 0, floor: 0 }))];
  if (npc.targetKind === 'stadium' && npc.targetY !== undefined && combined.length > 0) {
    combined[combined.length - 1] = { x: npc.targetX, z: npc.targetZ, y: npc.targetY, floor: 0 };
  }
  if (extraLoop && extraLoop.length > 0) combined.push(...extraLoop);
  if (npc.targetBuildingId) {
    const destB = buildingMap.get(npc.targetBuildingId);
    if (destB && !destB.collapsed) {
      const tgt = claimIndoorTarget(npc, destB, claimedSlots);
      npc.seatKey = tgt.slotKey; npc.targetFloor = tgt.floor; npc.targetY = tgt.y; npc.targetYaw = tgt.yaw;
      combined.push(...buildIndoorRoute(destB, 0, tgt));
    }
  }
  npc.waypoints = combined; npc.pathIndex = 0; return true;
}
