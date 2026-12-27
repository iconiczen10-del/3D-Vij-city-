// cricketTicketServe.ts — Player ticket purchase, seated attendance tracking, and absent-charge audit
import { TICKET_PRICE, type LiveMatchState } from './cricketMatchTypes';
import type { TicketQueueState } from './cricketTicketQueue';
import type { StadiumRuntime, StadiumSeat } from './cricketTypes';
import type { NpcAgent } from './npcTypes';

export function findFreeSeat(stadium: StadiumRuntime): StadiumSeat | null {
  for (const s of stadium.seats) {
    if (!s.occupiedBy) return s;
  }
  return null;
}

/** Attendance increments ONLY when a ticketed citizen physically arrives at their assigned seat. */
export function syncSeatedAttendance(
  q: TicketQueueState,
  npcs: NpcAgent[],
  stadium: StadiumRuntime | null,
  live: LiveMatchState | null,
): void {
  if (!stadium) return;
  for (const npc of npcs) {
    const rec = q.served.get(npc.id);
    if (!rec || rec.arrivedAtSeat) continue;
    const seat = stadium.seats.find((s) => s.id === rec.seatId);
    if (!seat) continue;
    if (Math.hypot(npc.x - seat.x, npc.z - seat.z) < 1.35 && Math.abs(npc.y - seat.y) < 0.75) {
      rec.arrivedAtSeat = true;
      q.seatedIds.add(npc.id);
      if (live) live.fixture.attendance = q.seatedIds.size;
    }
  }
}

export function buyPlayerTicket(
  q: TicketQueueState,
  stadium: StadiumRuntime | null,
  live: LiveMatchState | null,
  onSale: () => void,
): { ok: boolean; seatId?: string; message: string } {
  if (!stadium) return { ok: false, message: 'Ticket window unavailable.' };
  if (q.playerTicketSeatId) {
    const s = stadium.seats.find((x) => x.id === q.playerTicketSeatId);
    if (s) return { ok: true, seatId: s.id, message: `Your ticket is already issued: ${s.stand.toUpperCase()} R${s.row} S${s.col}.` };
  }
  const seat = findFreeSeat(stadium);
  if (!seat) return { ok: false, message: 'Sold out — no seats remaining.' };
  seat.occupiedBy = 'player';
  q.playerTicketSeatId = seat.id;
  stadium.playerSeatId = seat.id;
  if (live) {
    live.fixture.ticketRevenue += TICKET_PRICE;
    live.fixture.attendance = Math.max(live.fixture.attendance, q.seatedIds.size + 1);
  } else {
    q.pendingRevenue += TICKET_PRICE;
  }
  onSale();
  return { ok: true, seatId: seat.id, message: `Ticket purchased (${TICKET_PRICE} coins)! Seat: ${seat.stand.toUpperCase()} R${seat.row} S${seat.col}.` };
}

export function auditAbsentTicketCharges(q: TicketQueueState): string[] {
  const bad: string[] = [];
  for (const rec of q.served.values()) {
    if (rec.distAtServe > 3.85) bad.push(rec.npcId);
  }
  return bad;
}
