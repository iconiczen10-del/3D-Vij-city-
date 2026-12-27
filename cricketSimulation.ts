// cricketSimulation.ts — Cricket Engine 1.1 timetable scheduler, readiness gate, ticket queue, ball timing & audit hooks
import { buildCoachPlan, ensurePlayerCareers, recoverPlayerHealthDaily } from './cricketCoach';
import { STADIUM_CENTER } from './cricketConfig';
import { applyDailyBankDebtService, auditBoardTreasury, postTreasuryTx } from './cricketEconomy';
import type { LiveMatchHudState, ManualBallInput, PlayRoleMode } from './cricketEconomyTypes';
import { formatOvers, startLiveMatch, stepLiveMatchBall } from './cricketMatchEngine';
import { BALL_INTERVAL_HOURS, TICKET_PRICE, type BallEvent, type CricketDirective, type FixtureRecord, type LiveMatchState, type MatchPhase } from './cricketMatchTypes';
import {
  buildMatchFixture, evaluateSpectatorAttendance, FAN_DEPART_START_HOUR, GATE_OPEN_HOUR, isMatchDay,
  MATCH_START_HOUR, PLAYERS_ARRIVAL_HOUR, TOSS_HOUR, UMPIRES_ARRIVAL_HOUR,
} from './cricketNpcBrain';
import type { DeliveryPhase } from './cricketPoses';
import { checkMatchReadiness } from './cricketReadiness';
import { finalizeCricketRecords, loadCricketRecords, nextFixtureDay, syncCricketScoreboard } from './cricketRecords';
import { populateCricketDirectives } from './cricketSimDirectives';
import { appendBallToArchive, buildSupercomputerSnapshot, createEmptyArchive, hydrateArchiveFromIdb } from './cricketSupercomputerDb';
import { auditAbsentTicketCharges, buyPlayerTicket, createTicketQueueState, enqueueCandidates, resetTicketQueue, stepTicketQueue, syncSeatedAttendance } from './cricketTicketQueue';
import type { StadiumRuntime } from './cricketTypes';
import type { NpcAgent } from './npcTypes';

const POST_MATCH_HOURS = 0.5;
const CLOSING_HOURS = 1.0;

export interface CricketSimulation {
  attachStadium(rt: StadiumRuntime | null, onBallVisual?: (ev: BallEvent) => void, getDeliveryPhase?: () => DeliveryPhase): void;
  step(gameHours: number, dayIndex: number, weekdayIndex: number, year: number, hour: number, rainIntensity: number, powerOnline: boolean): void;
  isNpcOnMatchDuty(npc: NpcAgent): boolean;
  getDirectiveForNpc(npc: NpcAgent): CricketDirective | null;
  buyPlayerTicket(): { ok: boolean; seatId?: string; message: string };
  setPlayMode(mode: PlayRoleMode): void;
  playManualBall(input: ManualBallInput): BallEvent | null;
  startLiveNow(dayIndex: number, weekdayIndex: number, year: number): FixtureRecord;
  simulateNextMatch(dayIndex: number, weekdayIndex: number, year: number): FixtureRecord;
  simulateFullYear(startDay: number, year: number): Record<string, unknown>;
  getFixtures(fromDay: number, year: number): FixtureRecord[];
  getLiveHudState(px: number, pz: number): LiveMatchHudState | null;
  getRecordsSnapshot(powerOnline: boolean): Record<string, unknown>;
  getAuditData(): { startedWithMissing: number; lateStartReason: string | null; absentTicketsCharged: string[]; matchesEndingBefore22: number; foodSales: number };
  snapshot(): Record<string, unknown>;
}

export function createCricketSimulation(npcs: NpcAgent[], seed: number): CricketSimulation {
  const records = loadCricketRecords(seed);
  const archive = createEmptyArchive(seed);
  ensurePlayerCareers(archive.careers, npcs);
  void hydrateArchiveFromIdb(seed, archive).then((ok) => {
    if (!ok) return;
    records.boardBalance = archive.treasury.balance; records.ticketRevenueTotal = archive.treasury.ticketRevenue;
    records.sponsorRevenueTotal = archive.treasury.sponsorRevenue; records.salariesPaidTotal = archive.treasury.salariesPaid;
  });

  let stadium: StadiumRuntime | null = null; let ballVisualCb: ((ev: BallEvent) => void) | undefined;
  let deliveryPhaseFn: (() => DeliveryPhase) | undefined; let live: LiveMatchState | null = null;
  let lastCompletedDay = -1; let completedAtHour = -1; let lastServiceDay = -1; let queuedDay = -1;
  let curPhase: MatchPhase = 'scheduled'; let lateReason: string | null = null; let startedWithMissing = 0;
  let playMode: PlayRoleMode = 'watch'; let curPower = true; let curDay = 0; let curRain = 0; let curHour = 6;
  const directives = new Map<string, CricketDirective>(); const ticketQ = createTicketQueueState();
  const coachPlans = () => ({ falcons: buildCoachPlan('falcons', archive.careers, curPower), titans: buildCoachPlan('titans', archive.careers, curPower) });
  const postSale = () => {
    postTreasuryTx(archive.treasury, curDay, 'ticket', TICKET_PRICE, 'Match ticket sale');
    records.ticketRevenueTotal = archive.treasury.ticketRevenue; records.boardBalance = archive.treasury.balance;
  };
  const completeLive = (m: LiveMatchState, hour: number) => {
    m.fixture.endedAtHour = Number(hour.toFixed(2));
    finalizeCricketRecords(seed, records, archive, m, npcs, ticketQ.seatedIds);
    lastCompletedDay = m.fixture.dayIndex; completedAtHour = hour; curPhase = 'post_match'; lateReason = null; playMode = 'watch';
  };
  const recordBall = (m: LiveMatchState, ev: BallEvent) => {
    if (ev.physics) appendBallToArchive(archive, m.fixture.id, { matchId: m.fixture.id, seq: ev.seq, batterId: ev.batterId, bowlerId: ev.bowlerId, outcome: ev.outcome, physics: ev.physics });
    if (ev.isWicket || ev.isBoundary) for (const id of ticketQ.seatedIds) { const n = npcs.find((x) => x.id === id); if (n) n.needs.happiness = Math.min(100, n.needs.happiness + (ev.isBoundary ? 3 : 2)); }
    ballVisualCb?.(ev);
  };
  const openMatch = (dayIndex: number, weekday: 'Wed' | 'Sat', year: number) => {
    const fx = buildMatchFixture(seed, records.completed.length, dayIndex, weekday, year, MATCH_START_HOUR);
    live = startLiveMatch(fx, npcs, archive.careers, coachPlans());
    live.fixture.ticketRevenue += ticketQ.pendingRevenue; ticketQ.pendingRevenue = 0;
    live.fixture.attendance = ticketQ.seatedIds.size; lateReason = null; curPhase = 'live';
    return live;
  };
  const finishMatch = (m: LiveMatchState) => {
    let g = 0; while ((m.fixture.phase as MatchPhase) !== 'completed' && g++ < 300) { const ev = stepLiveMatchBall(m, false, undefined, coachPlans()); if (ev) recordBall(m, ev); }
    completeLive(m, Math.max(curHour, 19));
    syncCricketScoreboard(stadium, live, records, curPhase, lateReason, ticketQ.seatedIds.size, ticketQ.queue.length, 19, m.fixture.dayIndex, curPower);
  };
  const step = (gameHours: number, dayIndex: number, weekdayIndex: number, year: number, hour: number, rainIntensity: number, powerOnline: boolean) => {
    curPower = powerOnline; curDay = dayIndex; curRain = rainIntensity; curHour = hour;
    if (dayIndex !== lastServiceDay) {
      lastServiceDay = dayIndex; queuedDay = -1; completedAtHour = -1; curPhase = 'scheduled'; lateReason = null;
      recoverPlayerHealthDaily(archive.careers); applyDailyBankDebtService(archive.treasury, dayIndex); records.boardBalance = archive.treasury.balance;
    }
    if (!isMatchDay(weekdayIndex)) {
      if (live && live.fixture.dayIndex < dayIndex && (live.fixture.phase as MatchPhase) !== 'completed') { finishMatch(live); resetTicketQueue(ticketQ, stadium); }
      curPhase = 'scheduled'; populateCricketDirectives(npcs, stadium, live, ticketQ, directives, hour, curPhase, false, deliveryPhaseFn?.() ?? 'idle'); return;
    }
    if (dayIndex === lastCompletedDay) {
      const since = Math.max(0, hour - completedAtHour);
      curPhase = since < POST_MATCH_HOURS ? 'post_match' : since < POST_MATCH_HOURS + CLOSING_HOURS ? 'closing' : 'completed';
      if (curPhase === 'completed') resetTicketQueue(ticketQ, stadium);
      populateCricketDirectives(npcs, stadium, live, ticketQ, directives, hour, curPhase, true, deliveryPhaseFn?.() ?? 'idle');
      syncCricketScoreboard(stadium, null, records, curPhase, null, ticketQ.seatedIds.size, ticketQ.queue.length, hour, dayIndex, powerOnline); return;
    }
    const readiness = checkMatchReadiness(npcs);
    if (hour >= FAN_DEPART_START_HOUR && queuedDay !== dayIndex) {
      queuedDay = dayIndex; resetTicketQueue(ticketQ, stadium);
      enqueueCandidates(ticketQ, npcs.map((n) => ({ n, s: evaluateSpectatorAttendance(n, npcs, rainIntensity, seed, dayIndex) })).filter((x) => x.s >= 44).sort((a, b) => b.s - a.s).map((x) => x.n), stadium?.seats.length ?? 100);
    }
    if (hour >= GATE_OPEN_HOUR && hour < 19.5) { stepTicketQueue(ticketQ, gameHours, hour, npcs, stadium, live, readiness.ticketStaffReady, rainIntensity, postSale); syncSeatedAttendance(ticketQ, npcs, stadium, live); }
    if (hour < TOSS_HOUR) curPhase = hour >= GATE_OPEN_HOUR ? 'gate_open' : hour >= PLAYERS_ARRIVAL_HOUR ? 'players_arrival' : hour >= UMPIRES_ARRIVAL_HOUR ? 'umpires_arrival' : hour >= 9.0 ? 'staff_arrival' : 'scheduled';
    else if (hour < MATCH_START_HOUR) curPhase = 'toss';
    else if (!live || live.fixture.dayIndex !== dayIndex) {
      if (!readiness.ready) { curPhase = 'delayed'; lateReason = readiness.lateReason; } else openMatch(dayIndex, weekdayIndex === 2 ? 'Wed' : 'Sat', year);
    } else if (!readiness.ready && live.innings.legalBalls === 0 && live.inningsNum === 1) {
      curPhase = 'delayed'; lateReason = readiness.lateReason; live.lateReason = lateReason; live.fixture.lateReason = lateReason;
    } else if (playMode === 'watch') {
      lateReason = null; live.lateReason = null; live.fixture.lateReason = null;
      if ((live.inningsBreakHoursLeft ?? 0) > 0) {
        live.inningsBreakHoursLeft = Math.max(0, (live.inningsBreakHoursLeft ?? 0) - gameHours);
        curPhase = 'innings_break';
        live.fixture.phase = 'innings_break';
        if (live.inningsBreakHoursLeft === 0) { curPhase = 'live'; live.fixture.phase = 'live'; }
      } else {
        curPhase = 'live';
        live.ballAccumHours += gameHours; let guard = 0;
        while ((live.fixture.phase as MatchPhase) !== 'completed' && (live.inningsBreakHoursLeft ?? 0) <= 0 && live.ballAccumHours >= BALL_INTERVAL_HOURS && guard++ < 60) {
          if (!checkMatchReadiness(npcs).ready && live.innings.legalBalls === 0 && live.inningsNum === 1) startedWithMissing++;
          live.ballAccumHours -= BALL_INTERVAL_HOURS; const ev = stepLiveMatchBall(live, rainIntensity > 0.72, undefined, coachPlans()); if (ev) recordBall(live, ev);
        }
        if ((live.fixture.phase as MatchPhase) === 'completed') completeLive(live, hour);
      }
    }
    populateCricketDirectives(npcs, stadium, live, ticketQ, directives, hour, curPhase, true, deliveryPhaseFn?.() ?? 'idle');
    syncCricketScoreboard(stadium, live, records, curPhase, lateReason, ticketQ.seatedIds.size, ticketQ.queue.length, hour, dayIndex, powerOnline);
  };
  return {
    attachStadium: (rt, onBall, getPhase) => { stadium = rt; ballVisualCb = onBall; deliveryPhaseFn = getPhase; },
    step, isNpcOnMatchDuty: (n) => directives.has(n.id), getDirectiveForNpc: (n) => directives.get(n.id) ?? null,
    buyPlayerTicket: () => buyPlayerTicket(ticketQ, stadium, live, postSale), setPlayMode: (m) => { playMode = m; },
    playManualBall: (input) => { if (!live || (live.fixture.phase as MatchPhase) === 'completed') return null; const ev = stepLiveMatchBall(live, curRain > 0.72, input, coachPlans()); if (ev) recordBall(live, ev); if ((live.fixture.phase as MatchPhase) === 'completed') completeLive(live, curHour); return ev; },
    startLiveNow: (d, wd, y) => ({ ...openMatch(d, wd === 5 ? 'Sat' : 'Wed', y).fixture }),
    simulateNextMatch: (d, wd, y) => { if (live && (live.fixture.phase as MatchPhase) !== 'completed') { finishMatch(live); return { ...live.fixture }; } const n = nextFixtureDay(d + (isMatchDay(wd) && lastCompletedDay === d ? 1 : 0)); const m = openMatch(n.dayIndex, n.weekday, y); finishMatch(m); return { ...m.fixture }; },
    simulateFullYear: (startDay, year) => { const s0 = records.matchesPlayed; for (let d = startDay; d < startDay + 40; d++) { recoverPlayerHealthDaily(archive.careers); applyDailyBankDebtService(archive.treasury, d); if (d % 7 === 2 || d % 7 === 5) finishMatch(openMatch(d, d % 7 === 2 ? 'Wed' : 'Sat', year)); } return { ok: true, matchesSimulated: records.matchesPlayed - s0, audit: auditBoardTreasury(archive.treasury), records: buildSupercomputerSnapshot(curPower, records, archive, auditBoardTreasury(archive.treasury), coachPlans()) }; },
    getFixtures: (fromDay, year) => { const out: FixtureRecord[] = []; for (let d = fromDay; d < fromDay + 40; d++) { const wd = d % 7; if (wd === 2 || wd === 5) out.push(buildMatchFixture(seed, records.completed.length + out.length, d, wd === 2 ? 'Wed' : 'Sat', year, MATCH_START_HOUR)); } return out; },
    getLiveHudState: (px, pz) => (!live || (live.fixture.phase as MatchPhase) === 'completed') ? null : { active: true, mode: playMode, format: live.fixture.format, phase: live.fixture.phase, batting: live.innings.team, runs: live.innings.runs, wickets: live.innings.wickets, overs: formatOvers(live.innings.legalBalls), target: live.innings.target, lastText: lateReason ?? live.lastBall?.commentary ?? live.commentary[0] ?? 'Match live', signal: live.lastBall?.physics?.signal ?? 'none', nearStadium: Math.hypot(px - STADIUM_CENTER.x, pz - STADIUM_CENTER.z) < 64 },
    getRecordsSnapshot: (p) => buildSupercomputerSnapshot(p, records, archive, auditBoardTreasury(archive.treasury), coachPlans()),
    getAuditData: () => ({
      startedWithMissing,
      lateStartReason: lateReason,
      absentTicketsCharged: auditAbsentTicketCharges(ticketQ),
      matchesEndingBefore22: records.completed.filter((f) => typeof f.endedAtHour === 'number' && f.endedAtHour < 22.0).length,
      foodSales: ticketQ.served.size,
    }),
    snapshot: () => ({ phase: curPhase, lateReason, queueLength: ticketQ.queue.length, ticketsSold: ticketQ.served.size, seatedSpectators: ticketQ.seatedIds.size, liveMatch: live && (live.fixture.phase as MatchPhase) !== 'completed' ? { id: live.fixture.id, format: live.fixture.format, phase: live.fixture.phase, batting: live.innings.team, runs: live.innings.runs, wickets: live.innings.wickets, overs: formatOvers(live.innings.legalBalls), attendance: live.fixture.attendance, lateReason: live.lateReason ?? null } : null, records: { ...records, completed: records.completed.slice(0, 12) }, onDutyCount: directives.size }),
  };
}
