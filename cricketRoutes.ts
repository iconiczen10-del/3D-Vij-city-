// cricketRoutes.ts — Stadium coordinates, oval checks, ticket queue slots, concourse arcs & seat entry routes
import { STADIUM_CENTER, STADIUM_GATE_POS, STADIUM_OVAL, STAND_SPECS, type StandLayoutSpec } from './cricketConfig';
import type { StadiumSeat } from './cricketTypes';
import type { NpcWaypoint } from './npcTypes';

export { buildPlayersExitToRoadRoute, buildPlayersTunnelRoute, buildSpectatorExitRoute } from './cricketExitRoutes';

export const GATE_OUTSIDE = { x: STADIUM_GATE_POS.x, z: 113.2 };
export const GATE_INSIDE = { x: STADIUM_GATE_POS.x, z: 120.6 };
export const TICKET_WINDOW_OUT = { x: 8.8, z: 113.6 };
export const TICKET_STAFF_SPOT = { x: 8.8, z: 116.5 };
export const CONCOURSE_RX = 39.2;
export const CONCOURSE_RZ = 31.2;
export const NORTH_PASS_X = 16.5;

export const DRESSING_ROOMS = {
  falcons: { x: -24.5, z: 124.2, doorX: -24.5, doorZ: 127.6 },
  titans: { x: 24.5, z: 124.2, doorX: 24.5, doorZ: 127.6 },
  umpires: { x: 35.5, z: 124.4, doorX: 35.5, doorZ: 127.8 },
  equipment: { x: 45.0, z: 132.5, doorX: 45.0, doorZ: 135.8 },
};

export const PRACTICE_NETS_SPOTS = [
  { x: 49.5, z: 126.5, yaw: Math.PI / 2 }, { x: 49.5, z: 129.0, yaw: Math.PI / 2 },
  { x: 52.0, z: 126.5, yaw: -Math.PI / 2 }, { x: 52.0, z: 129.0, yaw: -Math.PI / 2 },
  { x: 49.5, z: 131.5, yaw: Math.PI / 2 }, { x: 52.0, z: 131.5, yaw: -Math.PI / 2 },
  { x: 49.5, z: 134.0, yaw: Math.PI / 2 }, { x: 52.0, z: 134.0, yaw: -Math.PI / 2 },
];

export function isPointInPlayingOval(x: number, z: number, margin = 0.0): boolean {
  const rx = Math.max(1, STADIUM_OVAL.rx - margin);
  const rz = Math.max(1, STADIUM_OVAL.rz - margin);
  const dx = (x - STADIUM_CENTER.x) / rx;
  const dz = (z - STADIUM_CENTER.z) / rz;
  return dx * dx + dz * dz < 1.0;
}

export function isPointInsideStadiumPrecinct(x: number, z: number): boolean {
  return Math.abs(x - STADIUM_CENTER.x) <= 56 && z >= 114.2 && z <= 212;
}

export function isPointInsideStadiumBowl(x: number, z: number): boolean {
  return Math.abs(x - STADIUM_CENTER.x) <= 49 && z >= 121.0 && z <= 203.0;
}

/** Neatly spaced zig-zag queue in the open plaza north of Ticket Booth (zero wall overlap). */
export function getTicketQueueSlot(queueIdx: number): { x: number; z: number; yaw: number } {
  const idx = Math.max(0, queueIdx);
  if (idx === 0) return { x: TICKET_WINDOW_OUT.x, z: TICKET_WINDOW_OUT.z, yaw: 0 };
  const row = Math.floor((idx - 1) / 12);
  const col = (idx - 1) % 12;
  const goingRight = row % 2 === 0;
  const offset = goingRight ? col : 11 - col;
  return { x: TICKET_WINDOW_OUT.x + 1.05 + offset * 1.12, z: TICKET_WINDOW_OUT.z - 0.15 - row * 1.25, yaw: goingRight ? -Math.PI / 2 : Math.PI / 2 };
}

function standLocalToWorld(st: StandLayoutSpec, lx: number, lz: number, y = 0): NpcWaypoint {
  const cos = Math.cos(st.yaw);
  const sin = Math.sin(st.yaw);
  return { x: st.cx + lx * cos + lz * sin, z: st.cz - lx * sin + lz * cos, y, floor: 0 };
}

/** Dense concourse arc hugging outside the playing oval so spectators never cross the field. */
export function buildConcourseArc(fromX: number, fromZ: number, toX: number, toZ: number): NpcWaypoint[] {
  const a0 = Math.atan2((fromZ - STADIUM_CENTER.z) / CONCOURSE_RZ, (fromX - STADIUM_CENTER.x) / CONCOURSE_RX);
  const a1 = Math.atan2((toZ - STADIUM_CENTER.z) / CONCOURSE_RZ, (toX - STADIUM_CENTER.x) / CONCOURSE_RX);
  let diff = a1 - a0;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const steps = Math.max(2, Math.ceil(Math.abs(diff) / 0.22));
  const pts: NpcWaypoint[] = [];
  for (let i = 0; i <= steps; i++) {
    const a = a0 + (diff * i) / steps;
    pts.push({ x: STADIUM_CENTER.x + Math.cos(a) * CONCOURSE_RX, z: STADIUM_CENTER.z + Math.sin(a) * CONCOURSE_RZ, y: 0, floor: 0 });
  }
  return pts;
}

/** Real route from stadium entrance -> concourse -> side stairs -> row aisle -> exact seat height. */
export function buildSpectatorSeatRoute(seat: StadiumSeat, fromX = GATE_INSIDE.x, fromZ = GATE_INSIDE.z): NpcWaypoint[] {
  const st = STAND_SPECS.find((s) => s.id === seat.stand) ?? STAND_SPECS[0];
  const aisleSide = seat.col <= 2 ? -1 : 1;
  const aisleX = aisleSide * (st.span / 2 - 1.3);
  const r = Math.max(0, seat.row - 1);
  const stairBase = standLocalToWorld(st, aisleX, st.rowDepth * 1.15, 0);
  const passSide = stairBase.x < 0 ? -NORTH_PASS_X : NORTH_PASS_X;

  const pts: NpcWaypoint[] = [];
  if (fromZ < 128.0) {
    pts.push({ x: GATE_INSIDE.x, z: GATE_INSIDE.z, y: 0, floor: 0 });
    pts.push({ x: passSide, z: GATE_INSIDE.z, y: 0, floor: 0 });
    pts.push({ x: passSide, z: 130.6, y: 0, floor: 0 });
    if (st.id !== 'north') pts.push(...buildConcourseArc(passSide, 130.6, stairBase.x, stairBase.z));
  } else {
    pts.push(...buildConcourseArc(fromX, fromZ, stairBase.x, stairBase.z));
  }
  pts.push(stairBase);
  for (let rowIdx = 0; rowIdx <= r; rowIdx++) {
    pts.push(standLocalToWorld(st, aisleX, -rowIdx * st.rowDepth, (rowIdx + 1) * st.stepH));
  }
  pts.push({ x: seat.x, z: seat.z, y: seat.y, floor: 0 });
  return pts;
}
