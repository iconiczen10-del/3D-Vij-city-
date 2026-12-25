// npcStreetLife.ts — Outdoor bench seats, chatting pairs, park walking loops, and jogging routes
import type { NpcAgent } from './npcTypes';
import type { TownPlan } from './types';

export interface StreetTarget {
  x: number;
  z: number;
  yaw?: number;
  seatKey?: string | null;
  waypoints?: Array<{ x: number; z: number; y?: number; floor?: number }>;
}

export interface BenchSeat {
  key: string;
  x: number;
  z: number;
  yaw: number;
}

function hashNum(id: string, salt: number): number {
  let h = salt;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/** Builds two distinct outward-facing seat slots for every wooden bench in the town. */
export function buildBenchSeats(plan: TownPlan): BenchSeat[] {
  const seats: BenchSeat[] = [];
  for (let i = 0; i < plan.benches.length; i++) {
    const bn = plan.benches[i];
    const s = Math.sin(bn.rotY);
    const c = Math.cos(bn.rotY);
    for (const side of [-0.42, 0.42]) {
      seats.push({
        key: `bench_${i}_${side < 0 ? 'l' : 'r'}`,
        x: bn.x + c * side + s * 0.1,
        z: bn.z - s * side + c * 0.1,
        yaw: bn.rotY,
      });
    }
  }
  return seats;
}

/** Builds a clear paved sidewalk loop around Central Square for outdoor joggers. */
export function buildJogLoop(plan: TownPlan): Array<{ x: number; z: number }> {
  const sq = plan.square;
  const r = 1.6;
  const minX = sq.minX - r;
  const maxX = sq.maxX + r;
  const minZ = sq.minZ - r;
  const maxZ = sq.maxZ + r;
  return [
    { x: minX, z: minZ },
    { x: 0, z: minZ },
    { x: maxX, z: minZ },
    { x: maxX, z: 0 },
    { x: maxX, z: maxZ },
    { x: 0, z: maxZ },
    { x: minX, z: maxZ },
    { x: minX, z: 0 },
  ];
}

/** Builds a scenic walking loop inside the Town Park around the pond and gazebo. */
export function buildParkLoop(plan: TownPlan): Array<{ x: number; z: number }> {
  const pk = plan.park;
  const gx = pk.gazeboX;
  const gz = pk.gazeboZ;
  const rx = Math.max(5.5, Math.min(11, (pk.maxX - pk.minX) * 0.28));
  const rz = Math.max(4.5, Math.min(9, (pk.maxZ - pk.minZ) * 0.28));
  const pts: Array<{ x: number; z: number }> = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const x = Math.max(pk.minX + 2.4, Math.min(pk.maxX - 2.4, gx + Math.cos(a) * rx));
    const z = Math.max(pk.minZ + 2.4, Math.min(pk.maxZ - 2.4, gz + Math.sin(a) * rz));
    if (Math.hypot(x - pk.pondX, z - pk.pondZ) > pk.pondR + 1.4) pts.push({ x, z });
  }
  return pts.length >= 3 ? pts : [{ x: gx + 4, z: gz }, { x: gx, z: gz + 4 }, { x: gx - 4, z: gz }];
}

/** Builds facing pair spots in Central Square and Town Park for neighbor conversations. */
export function buildChatSpots(plan: TownPlan): Array<{ ax: number; az: number; bx: number; bz: number }> {
  const sq = plan.square;
  const pk = plan.park;
  return [
    { ax: sq.minX + 3.2, az: sq.minZ + 3.2, bx: sq.minX + 4.4, bz: sq.minZ + 3.2 },
    { ax: sq.maxX - 3.2, az: sq.minZ + 3.2, bx: sq.maxX - 4.4, bz: sq.minZ + 3.2 },
    { ax: sq.minX + 3.2, az: sq.maxZ - 3.2, bx: sq.minX + 4.4, bz: sq.maxZ - 3.2 },
    { ax: sq.maxX - 3.2, az: sq.maxZ - 3.2, bx: sq.maxX - 4.4, bz: sq.maxZ - 3.2 },
    { ax: pk.gazeboX - 3.2, az: pk.gazeboZ + 3.8, bx: pk.gazeboX - 2.0, bz: pk.gazeboZ + 3.8 },
    { ax: pk.gazeboX + 2.2, az: pk.gazeboZ + 3.8, bx: pk.gazeboX + 3.4, bz: pk.gazeboZ + 3.8 },
  ];
}

/** Resolves an outdoor street-life target with unique bench claiming and looped routes. */
export function pickStreetTarget(
  npc: NpcAgent,
  seats: BenchSeat[],
  jogLoop: Array<{ x: number; z: number }>,
  parkLoop: Array<{ x: number; z: number }>,
  chatSpots: Array<{ ax: number; az: number; bx: number; bz: number }>,
  claimedSlots: Map<string, string>,
): StreetTarget {
  const h = hashNum(npc.id, 17);

  if (npc.intendedActivity === 'sit_bench' && seats.length > 0) {
    for (let k = 0; k < seats.length; k++) {
      const seat = seats[(h + k) % seats.length];
      const owner = claimedSlots.get(seat.key);
      if (!owner || owner === npc.id) {
        claimedSlots.set(seat.key, npc.id);
        return { x: seat.x, z: seat.z, yaw: seat.yaw, seatKey: seat.key };
      }
    }
  }

  if (npc.intendedActivity === 'jog' && jogLoop.length > 1) {
    const start = (h + npc.decisionsMade) % jogLoop.length;
    const pts = [];
    for (let k = 0; k < jogLoop.length; k++) {
      const p = jogLoop[(start + k) % jogLoop.length];
      pts.push({ x: p.x, z: p.z, y: 0, floor: 0 });
    }
    return { x: pts[0].x, z: pts[0].z, waypoints: pts };
  }

  if (npc.intendedActivity === 'park_walk' && parkLoop.length > 1) {
    const start = (h + npc.decisionsMade) % parkLoop.length;
    const pts = [];
    for (let k = 0; k < parkLoop.length; k++) {
      const p = parkLoop[(start + k) % parkLoop.length];
      pts.push({ x: p.x, z: p.z, y: 0, floor: 0 });
    }
    return { x: pts[0].x, z: pts[0].z, waypoints: pts };
  }

  const spot = chatSpots[(h + (npc.decisionsMade >> 1)) % chatSpots.length];
  const isA = h % 2 === 0;
  const tx = isA ? spot.ax : spot.bx;
  const tz = isA ? spot.az : spot.bz;
  const ox = isA ? spot.bx : spot.ax;
  const oz = isA ? spot.bz : spot.az;
  return { x: tx, z: tz, yaw: Math.atan2(ox - tx, oz - tz) };
}
