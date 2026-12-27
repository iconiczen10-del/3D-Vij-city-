// cricketExitRoutes.ts — Reverse stadium exit routes and players' tunnel paths
import { STAND_SPECS, type StandLayoutSpec } from './cricketConfig';
import {
  buildConcourseArc,
  buildSpectatorSeatRoute,
  DRESSING_ROOMS,
  GATE_INSIDE,
  GATE_OUTSIDE,
  NORTH_PASS_X,
} from './cricketRoutes';
import type { StadiumSeat } from './cricketTypes';
import type { NpcWaypoint } from './npcTypes';

function findStand(id: StadiumSeat['stand']): StandLayoutSpec {
  return STAND_SPECS.find((s) => s.id === id) ?? STAND_SPECS[0];
}

/** Exact reverse route from current seat/concourse -> aisle -> side stairs -> concourse -> main gate -> plaza. */
export function buildSpectatorExitRoute(seat: StadiumSeat, fromX?: number, fromZ?: number): NpcWaypoint[] {
  const st = findStand(seat.stand);
  if (fromX !== undefined && fromZ !== undefined) {
    const dx = fromX - st.cx;
    const dz = fromZ - st.cz;
    const c = Math.cos(-st.yaw);
    const s = Math.sin(-st.yaw);
    const lx = dx * c + dz * s;
    const lz = -dx * s + dz * c;
    const onStand = Math.abs(lx) <= st.span / 2 + 0.25 && lz <= st.rowDepth / 2 + 0.2 && lz >= -(st.rows - 0.5) * st.rowDepth - 0.2;
    if (!onStand) {
      const passSide = fromX < 0 ? -NORTH_PASS_X : NORTH_PASS_X;
      return [
        ...buildConcourseArc(fromX, fromZ, passSide, 130.6),
        { x: passSide, z: 130.6, y: 0, floor: 0 },
        { x: passSide, z: GATE_INSIDE.z, y: 0, floor: 0 },
        { x: GATE_INSIDE.x, z: GATE_INSIDE.z, y: 0, floor: 0 },
        { x: GATE_OUTSIDE.x, z: GATE_OUTSIDE.z, y: 0, floor: 0 },
      ];
    }
  }
  const rev = buildSpectatorSeatRoute(seat).reverse();
  rev.push({ x: GATE_OUTSIDE.x, z: GATE_OUTSIDE.z, y: 0, floor: 0 });
  return rev;
}

/** Route for players & umpires via main gate -> open corridor -> dressing room -> players' tunnel -> pitch. */
export function buildPlayersTunnelRoute(
  side: 'falcons' | 'titans' | 'umpires',
  destX: number,
  destZ: number,
  destY = 0,
): NpcWaypoint[] {
  const tunnelX = side === 'falcons' ? -NORTH_PASS_X : NORTH_PASS_X;
  const door = DRESSING_ROOMS[side];
  return [
    { x: GATE_INSIDE.x, z: GATE_INSIDE.z, y: 0, floor: 0 },
    { x: tunnelX, z: GATE_INSIDE.z, y: 0, floor: 0 },
    { x: tunnelX, z: 128.4, y: 0, floor: 0 },
    { x: door.doorX, z: 128.4, y: 0, floor: 0 },
    { x: tunnelX, z: 128.4, y: 0, floor: 0 },
    { x: tunnelX, z: 134.8, y: 0, floor: 0 },
    { x: destX, z: destZ, y: destY, floor: 0 },
  ];
}

export function buildPlayersExitToRoadRoute(fromX: number, _fromZ: number): NpcWaypoint[] {
  const tunnelX = fromX < 0 ? -NORTH_PASS_X : NORTH_PASS_X;
  return [
    { x: tunnelX, z: 134.8, y: 0, floor: 0 },
    { x: tunnelX, z: GATE_INSIDE.z, y: 0, floor: 0 },
    { x: GATE_INSIDE.x, z: GATE_INSIDE.z, y: 0, floor: 0 },
    { x: GATE_OUTSIDE.x, z: GATE_OUTSIDE.z, y: 0, floor: 0 },
  ];
}
