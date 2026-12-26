// cricketNpcBrain.ts — Match-day NPC Brain routing players, umpires, staff, and real ticket-buying spectators
import { STADIUM_CENTER, STADIUM_GATE_POS } from './cricketConfig';
import { MATCH_FORMATS, TICKET_PRICE, type CricketDirective, type FixtureRecord, type LiveMatchState, type MatchPhase, type TeamId } from './cricketMatchTypes';
import type { StadiumRuntime, StadiumSeat } from './cricketTypes';
import type { NpcAgent } from './npcTypes';

const STAFF_TITLES = new Set([
  'Board Chairman', 'Umpire', 'Head Coach', 'Team Physio', 'Match Analyst', 'Ground Staff', 'Ticket Staff',
]);

export function isCricketPlayer(npc: NpcAgent): boolean { return npc.occupation.startsWith('Falcons ') || npc.occupation.startsWith('Titans '); }
export function isCricketStaff(npc: NpcAgent): boolean { return STAFF_TITLES.has(npc.occupation); }
export function isMatchDay(weekdayIndex: number): boolean { return weekdayIndex === 2 || weekdayIndex === 5; }

export function getCricketFieldSpot(npc: NpcAgent, indexInRole: number, phase: MatchPhase, match: LiveMatchState | null): CricketDirective {
  const cx = STADIUM_CENTER.x; const cz = STADIUM_CENTER.z;
  const isWarmup = phase === 'warmup';
  if (isCricketPlayer(npc)) {
    const isFalcon = npc.occupation.startsWith('Falcons ');
    if (isWarmup || phase === 'rain_delay') {
      const side = isFalcon ? -20 : 20;
      return {
        role: 'player', activity: 'cricket_duty', targetX: cx + side + (indexInRole % 2) * 2.4,
        targetZ: cz - 28 + Math.floor(indexInRole / 2) * 2.2, targetY: 0, targetYaw: isFalcon ? 0.4 : -0.4,
        reason: phase === 'rain_delay' ? 'Waiting out rain near dressing room' : 'Warming up for cricket match',
      };
    }
    const inn = match?.innings;
    if (inn && npc.id === inn.strikerId) return { role: 'player', activity: 'cricket_duty', targetX: cx, targetZ: cz + 8.8, targetY: 0, targetYaw: Math.PI, reason: 'Batting on strike' };
    if (inn && npc.id === inn.nonStrikerId) return { role: 'player', activity: 'cricket_duty', targetX: cx + 1.5, targetZ: cz - 8.6, targetY: 0, targetYaw: 0, reason: 'Batting at non-striker end' };
    if (inn && npc.id === inn.currentBowlerId) return { role: 'player', activity: 'cricket_duty', targetX: cx - 1.2, targetZ: cz - 14.5, targetY: 0, targetYaw: 0, reason: 'Bowling the current over' };
    const teamId = isFalcon ? 'falcons' : 'titans';
    if (inn && inn.bowlingTeam === teamId) {
      if (npc.occupation.includes('Keeper')) return { role: 'player', activity: 'cricket_duty', targetX: cx, targetZ: cz + 13.8, targetY: 0, targetYaw: Math.PI, reason: 'Keeping wicket' };
      const sp = [[18, 4], [-18, 4], [14, -12], [-14, -12]][indexInRole % 4];
      return { role: 'player', activity: 'cricket_duty', targetX: cx + sp[0], targetZ: cz + sp[1], targetY: 0, targetYaw: Math.atan2(-sp[0], -sp[1]), reason: 'Fielding during live match' };
    }
    return { role: 'player', activity: 'cricket_duty', targetX: cx + (isFalcon ? -16 : 16) + (indexInRole % 2) * 2.0, targetZ: cz - 26, targetY: 0, targetYaw: 0, reason: 'Waiting in team dugout' };
  }
  if (npc.occupation === 'Umpire') {
    const isMain = indexInRole % 2 === 0;
    return { role: 'umpire', activity: 'cricket_duty', targetX: isMain ? cx + 0.5 : cx - 14.5, targetZ: isMain ? cz - 12.2 : cz + 8.5, targetY: 0, targetYaw: isMain ? 0 : Math.PI / 2, reason: isMain ? 'Umpiring at bowler end' : 'Umpiring at square leg' };
  }
  if (npc.occupation === 'Ticket Staff') return { role: 'staff', activity: 'cricket_duty', targetX: STADIUM_GATE_POS.x - 10.5, targetZ: STADIUM_GATE_POS.z + 1.8, targetY: 0, targetYaw: 0, reason: 'Selling match tickets' };
  if (npc.occupation === 'Ground Staff') return { role: 'staff', activity: 'cricket_duty', targetX: cx + 22, targetZ: cz + 22, targetY: 0, targetYaw: -2.3, reason: 'Maintaining pitch and boundary rope' };
  if (npc.occupation === 'Head Coach') return { role: 'staff', activity: 'cricket_duty', targetX: cx - 12, targetZ: cz - 25, targetY: 0, targetYaw: 0, reason: 'Coaching squad from dugout' };
  if (npc.occupation === 'Board Chairman') return { role: 'staff', activity: 'cricket_duty', targetX: cx, targetZ: cz - 30.8, targetY: 1.44, targetYaw: 0, reason: 'Watching match from pavilion stand' };
  return { role: 'staff', activity: 'cricket_duty', targetX: cx + (indexInRole % 2 === 0 ? -9 : 9), targetZ: cz - 25.5, targetY: 0, targetYaw: 0, reason: `${npc.occupation} on match duty` };
}

/** Real-citizen attendance scorer based on mood, money, weather, free time, and friends/family playing. */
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

export function seatToDirective(seat: StadiumSeat, label: string): CricketDirective {
  return { role: 'spectator', activity: 'spectate', targetX: seat.x, targetZ: seat.z, targetY: seat.y, targetYaw: seat.yaw, seatId: seat.id, reason: label };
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
    rainDelayedBalls: 0, superOver: false, scoreSummary: '',
  };
}

export function assignMatchDayDirectives(
  npcs: NpcAgent[], stadium: StadiumRuntime | null, live: LiveMatchState | null,
  directives: Map<string, CricketDirective>, claimedSeats: Map<string, string>,
  phase: FixtureRecord['phase'], dayIndex: number, rainIntensity: number, seed: number,
  onTicketSale: () => void,
): void {
  directives.clear();
  let fIdx = 0; let tIdx = 0; let uIdx = 0; let sIdx = 0;
  for (const npc of npcs) {
    if (isCricketPlayer(npc)) directives.set(npc.id, getCricketFieldSpot(npc, npc.occupation.startsWith('Falcons ') ? fIdx++ : tIdx++, phase, live));
    else if (npc.occupation === 'Umpire') directives.set(npc.id, getCricketFieldSpot(npc, uIdx++, phase, live));
    else if (isCricketStaff(npc)) directives.set(npc.id, getCricketFieldSpot(npc, sIdx++, phase, live));
  }
  if (!stadium || phase === 'completed' || phase === 'scheduled') return;
  if (claimedSeats.size === 0) {
    const scored = npcs
      .map((npc) => ({ npc, score: evaluateSpectatorAttendance(npc, npcs, rainIntensity, seed, dayIndex) }))
      .filter((x) => x.score >= 44).sort((a, b) => b.score - a.score);
    const seatPool = stadium.seats.filter((s) => !s.occupiedBy);
    let cursor = 0;
    for (const { npc } of scored) {
      const seat: StadiumSeat | undefined = seatPool[cursor++];
      if (!seat) break;
      seat.occupiedBy = npc.id; claimedSeats.set(npc.id, seat.id);
      npc.money = Math.max(0, npc.money - TICKET_PRICE);
      if (live) { live.fixture.attendance++; live.fixture.ticketRevenue += TICKET_PRICE; }
      onTicketSale();
      directives.set(npc.id, seatToDirective(seat, `Watching ${live?.fixture.format ?? 'cricket'} from ${seat.stand.toUpperCase()} stand`));
    }
    return;
  }
  for (const [npcId, seatId] of claimedSeats) {
    const seat = stadium.seats.find((s) => s.id === seatId);
    if (!seat) continue;
    if (rainIntensity > 0.72) { seat.occupiedBy = null; claimedSeats.delete(npcId); continue; }
    directives.set(npcId, seatToDirective(seat, `Watching live match (${seat.stand.toUpperCase()} stand)`));
  }
}
