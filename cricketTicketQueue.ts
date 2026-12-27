// cricketTicketQueue.ts — Real physical ticket window queue: fans queue and pay ONLY when served
import { TICKET_PRICE, type LiveMatchState } from './cricketMatchTypes';
import { getTicketQueueSlot, TICKET_WINDOW_OUT } from './cricketRoutes';
import { findFreeSeat } from './cricketTicketServe';
import type { StadiumRuntime } from './cricketTypes';
import type { NpcAgent } from './npcTypes';

export { auditAbsentTicketCharges, buyPlayerTicket, syncSeatedAttendance } from './cricketTicketServe';

export interface TicketSaleRecord {
  npcId: string;
  seatId: string;
  price: number;
  servedAtHour: number;
  distAtServe: number;
  arrivedAtSeat: boolean;
}

export interface TicketQueueState {
  queue: string[];
  served: Map<string, TicketSaleRecord>;
  seatedIds: Set<string>;
  rejectedIds: Set<string>;
  serviceAccumHours: number;
  pendingRevenue: number;
  playerTicketSeatId: string | null;
}

const SERVICE_TIME_HOURS = 0.015;

export function createTicketQueueState(): TicketQueueState {
  return {
    queue: [],
    served: new Map(),
    seatedIds: new Set(),
    rejectedIds: new Set(),
    serviceAccumHours: 0,
    pendingRevenue: 0,
    playerTicketSeatId: null,
  };
}

export function resetTicketQueue(q: TicketQueueState, stadium: StadiumRuntime | null): void {
  q.queue.length = 0;
  q.served.clear();
  q.seatedIds.clear();
  q.rejectedIds.clear();
  q.serviceAccumHours = 0;
  q.pendingRevenue = 0;
  if (stadium) {
    for (const s of stadium.seats) s.occupiedBy = null;
  }
}

export function enqueueCandidates(q: TicketQueueState, candidates: NpcAgent[], maxSeats: number): void {
  for (const npc of candidates) {
    if (q.queue.length + q.served.size >= maxSeats) break;
    if (q.queue.includes(npc.id) || q.served.has(npc.id) || q.rejectedIds.has(npc.id)) continue;
    q.queue.push(npc.id);
  }
}

export function getQueuePosition(q: TicketQueueState, npcId: string): { idx: number; x: number; z: number; yaw: number } | null {
  const idx = q.queue.indexOf(npcId);
  if (idx < 0) return null;
  return { idx, ...getTicketQueueSlot(idx) };
}

/** Serves arrived fans in physical arrival order ONLY when Ticket Staff is present at the window. */
export function stepTicketQueue(
  q: TicketQueueState,
  gameHours: number,
  hour: number,
  npcs: NpcAgent[],
  stadium: StadiumRuntime | null,
  live: LiveMatchState | null,
  ticketStaffReady: boolean,
  rainIntensity: number,
  onTicketSale: (rec: TicketSaleRecord) => void,
): void {
  if (!stadium || q.queue.length === 0 || !ticketStaffReady || rainIntensity > 0.72) return;
  const byId = new Map<string, NpcAgent>(npcs.map((n) => [n.id, n]));
  q.serviceAccumHours += gameHours;
  let guard = 0;
  while (q.queue.length > 0 && q.serviceAccumHours >= SERVICE_TIME_HOURS && guard++ < 40) {
    let serveIdx = -1;
    let serveDist = 999;
    for (let i = 0; i < q.queue.length; i++) {
      const cand = byId.get(q.queue[i]);
      if (!cand || cand.activity === 'flee') { q.queue.splice(i, 1); i--; continue; }
      const d = Math.hypot(cand.x - TICKET_WINDOW_OUT.x, cand.z - TICKET_WINDOW_OUT.z);
      if (d <= 3.8) { serveIdx = i; serveDist = d; break; }
    }
    if (serveIdx < 0) {
      q.serviceAccumHours = Math.min(q.serviceAccumHours, SERVICE_TIME_HOURS);
      break;
    }
    const npc = byId.get(q.queue[serveIdx])!;
    if (npc.money < TICKET_PRICE) {
      q.queue.splice(serveIdx, 1);
      q.rejectedIds.add(npc.id);
      npc.lastEvent = 'Could not afford match ticket';
      continue;
    }
    const seat = findFreeSeat(stadium);
    if (!seat) {
      q.queue.splice(serveIdx, 1);
      q.rejectedIds.add(npc.id);
      npc.lastEvent = 'Match sold out at ticket window';
      continue;
    }
    q.serviceAccumHours -= SERVICE_TIME_HOURS;
    q.queue.splice(serveIdx, 1);
    seat.occupiedBy = npc.id;
    npc.money -= TICKET_PRICE;
    const rec: TicketSaleRecord = {
      npcId: npc.id,
      seatId: seat.id,
      price: TICKET_PRICE,
      servedAtHour: hour,
      distAtServe: serveDist,
      arrivedAtSeat: false,
    };
    q.served.set(npc.id, rec);
    if (live) live.fixture.ticketRevenue += TICKET_PRICE;
    else q.pendingRevenue += TICKET_PRICE;
    npc.lastEvent = `Bought ticket (${seat.stand.toUpperCase()} R${seat.row} S${seat.col})`;
    onTicketSale(rec);
  }
}
