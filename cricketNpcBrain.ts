// cricketNpcBrain.ts — Timetable constants, travel-time departure math, attendance scorer & fixture builder
import { MATCH_FORMATS, TICKET_PRICE, type CricketDirective, type FixtureRecord, type LiveMatchState, type TeamId } from './cricketMatchTypes';
import type { TicketQueueState } from './cricketTicketQueue';
import type { StadiumRuntime, StadiumSeat } from './cricketTypes';
import type { NpcAgent } from './npcTypes';

export { getNonMatchNetDirective, getPlayerMatchSpot, getStaffMatchSpot, getUmpireMatchSpot, PLAYERS_ARRIVAL_HOUR } from './cricketFieldSpots';

const STAFF_TITLES = new Set([
  'Board Chairman', 'Umpire', 'Head Coach', 'Team Physio', 'Match Analyst', 'Ground Staff', 'Ticket Staff',
]);

export const STAFF_ARRIVAL_HOUR = 13.0;
export const UMPIRES_ARRIVAL_HOUR = 13.5;
export const GATE_OPEN_HOUR = 15.0;
export const FAN_DEPART_START_HOUR = 12.25;
export const TOSS_HOUR = 16.5;
export const MATCH_START_HOUR = 17.0;
export const NON_MATCH_TRAIN_START = 9.0;
export const NON_MATCH_TRAIN_END = 13.0;

export function isCricketPlayer(npc: NpcAgent): boolean {
  return npc.occupation.startsWith('Falcons ') || npc.occupation.startsWith('Titans ');
}

export function isCricketStaff(npc: NpcAgent): boolean {
  return STAFF_TITLES.has(npc.occupation);
}

export function isMatchDay(weekdayIndex: number): boolean {
  return weekdayIndex === 2 || weekdayIndex === 5;
}

/** Estimates departure hour from real walking distance (1 game hour ~= 34.5 move-seconds at 1.15x brisk pace). */
export function computeDepartureHour(npc: NpcAgent, targetX: number, targetZ: number, arrivalHour: number): number {
  const dist = Math.hypot(targetX - npc.x, targetZ - npc.z);
  const metersPerHour = Math.max(45, npc.speed * 1.15 * 34.5);
  return Math.max(6.0, arrivalHour - dist / metersPerHour - 0.65);
}

export function evaluateSpectatorAttendance(npc: NpcAgent, allNpcs: NpcAgent[], rainIntensity: number, seed: number, dayIndex: number): number {
  if (isCricketPlayer(npc) || isCricketStaff(npc)) return -100;
  if (npc.money < TICKET_PRICE + 25 || npc.needs.energy < 22 || npc.needs.hunger > 82 || rainIntensity > 0.65) return -100;
  let h = (seed ^ (dayIndex * 313)) + npc.aiTickOffset * 97;
  for (let i = 0; i < npc.id.length; i++) h = (h * 33 + npc.id.charCodeAt(i)) | 0;
  let score = 28 + ((h & 0xffff) / 0xffff) * 48;
  if (npc.needs.happiness > 55) score += 12;
  if (npc.personality === 'sociable' || npc.personality === 'cheerful' || npc.personality === 'energetic') score += 16;
  if (npc.personality === 'reserved') score -= 12;
  if (npc.occupation === 'Student' || npc.occupation === 'Retired') score += 12;
  if (rainIntensity > 0.2) score -= 24;
  const playerIds = new Set(allNpcs.filter(isCricketPlayer).map((p) => p.id));
  if (npc.relations.some((r) => playerIds.has(r.targetId) && r.strength >= 50)) score += 32;
  return score;
}

export function seatToDirective(seat: StadiumSeat, label: string, cheer = false): CricketDirective {
  return {
    role: 'spectator', activity: 'spectate', targetX: seat.x, targetZ: seat.z, targetY: seat.y, targetYaw: seat.yaw,
    seatId: seat.id, cricketPose: cheer ? 'seat_clap' : undefined, routeKind: 'seat', reason: label,
  };
}

export function buildMatchFixture(
  seed: number, completedCount: number, dayIndex: number, weekday: 'Wed' | 'Sat', year: number, startHour: number,
): FixtureRecord {
  const format = MATCH_FORMATS[completedCount % MATCH_FORMATS.length];
  const home: TeamId = completedCount % 2 === 0 ? 'falcons' : 'titans';
  return {
    id: `match_y${year}_d${dayIndex}_${format}`, seed, year, dayIndex, weekday, format,
    startHour, home, away: home === 'falcons' ? 'titans' : 'falcons',
    phase: 'scheduled', winner: null, resultText: '', attendance: 0, ticketRevenue: 0,
    rainDelayedBalls: 0, superOver: false, scoreSummary: '', lateReason: null,
  };
}

export function syncQueueAndSeatDirectives(
  stadium: StadiumRuntime | null, live: LiveMatchState | null, q: TicketQueueState,
  directives: Map<string, CricketDirective>, queueSlotFn: (id: string) => { x: number; z: number; yaw: number } | null,
): void {
  if (!stadium) return;
  const cheer = !!(live?.lastBall?.isBoundary || live?.lastBall?.isWicket);
  for (const npcId of q.queue) {
    const slot = queueSlotFn(npcId);
    if (!slot) continue;
    directives.set(npcId, {
      role: 'spectator', activity: 'cricket_duty', targetX: slot.x, targetZ: slot.z, targetY: 0, targetYaw: slot.yaw,
      cricketPose: 'staff_watch', routeKind: 'queue', reason: 'Waiting in ticket queue',
    });
  }
  for (const [npcId, rec] of q.served) {
    const seat = stadium.seats.find((s) => s.id === rec.seatId);
    if (!seat) continue;
    directives.set(npcId, seatToDirective(seat, `Watching ${live?.fixture.format ?? 'cricket'} (${seat.stand.toUpperCase()} R${seat.row} S${seat.col})`, cheer));
  }
}
