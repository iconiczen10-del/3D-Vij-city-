// cricketSimulation.ts — Full Milestone 2 match scheduler, economy/coach/DB coordinator, manual play & 3D ball hook
import { buildCoachPlan, ensurePlayerCareers, recoverPlayerHealthDaily } from './cricketCoach';
import { STADIUM_CENTER } from './cricketConfig';
import { applyDailyBankDebtService, auditBoardTreasury, postTreasuryTx } from './cricketEconomy';
import type { LiveMatchHudState, ManualBallInput, PlayRoleMode } from './cricketEconomyTypes';
import { formatOvers, startLiveMatch, stepLiveMatchBall } from './cricketMatchEngine';
import { TICKET_PRICE, type BallEvent, type CricketDirective, type FixtureRecord, type LiveMatchState } from './cricketMatchTypes';
import { assignMatchDayDirectives, buildMatchFixture, isMatchDay } from './cricketNpcBrain';
import { finalizeCricketRecords, loadCricketRecords, nextFixtureDay, syncCricketScoreboard } from './cricketRecords';
import { appendBallToArchive, buildSupercomputerSnapshot, createEmptyArchive, hydrateArchiveFromIdb } from './cricketSupercomputerDb';
import type { StadiumRuntime } from './cricketTypes';
import type { NpcAgent } from './npcTypes';

const MATCH_START_HOUR = 17.0; const WARMUP_START_HOUR = 15.5; const MATCH_END_HOUR = 20.5;

export interface CricketSimulation {
  attachStadium(rt: StadiumRuntime | null, onBallVisual?: (ev: BallEvent) => void): void;
  step(gameHours: number, dayIndex: number, weekdayIndex: number, year: number, hour: number, rainIntensity: number, powerOnline: boolean): void;
  isNpcOnMatchDuty(npc: NpcAgent): boolean;
  getDirectiveForNpc(npc: NpcAgent): CricketDirective | null;
  setPlayMode(mode: PlayRoleMode): void;
  playManualBall(input: ManualBallInput): BallEvent | null;
  startLiveNow(dayIndex: number, weekdayIndex: number, year: number): FixtureRecord;
  simulateNextMatch(dayIndex: number, weekdayIndex: number, year: number): FixtureRecord;
  simulateFullYear(startDay: number, year: number): Record<string, unknown>;
  getFixtures(fromDay: number, year: number): FixtureRecord[];
  getLiveHudState(px: number, pz: number): LiveMatchHudState | null;
  getRecordsSnapshot(powerOnline: boolean): Record<string, unknown>;
  snapshot(): Record<string, unknown>;
}

export function createCricketSimulation(npcs: NpcAgent[], seed: number): CricketSimulation {
  const records = loadCricketRecords(seed);
  const archive = createEmptyArchive(seed);
  ensurePlayerCareers(archive.careers, npcs);
  void hydrateArchiveFromIdb(seed, archive).then((loaded) => {
    if (loaded) {
      records.boardBalance = archive.treasury.balance;
      records.ticketRevenueTotal = archive.treasury.ticketRevenue;
      records.sponsorRevenueTotal = archive.treasury.sponsorRevenue;
      records.salariesPaidTotal = archive.treasury.salariesPaid;
    }
  });

  let stadium: StadiumRuntime | null = null; let ballVisualCb: ((ev: BallEvent) => void) | undefined;
  let live: LiveMatchState | null = null; let lastCompletedDay = -1; let warmupDay = -1; let lastServiceDay = -1;
  let playMode: PlayRoleMode = 'watch'; let curPower = true; let curDay = 0; let curRain = 0;
  const directives = new Map<string, CricketDirective>(); const claimedSeats = new Map<string, string>();
  const clearCrowdSeats = () => { claimedSeats.clear(); if (stadium) for (const s of stadium.seats) s.occupiedBy = null; };
  const coachPlans = () => ({ falcons: buildCoachPlan('falcons', archive.careers, curPower), titans: buildCoachPlan('titans', archive.careers, curPower) });

  const syncDirectives = (phase: FixtureRecord['phase'], dayIndex: number, rainIntensity: number) => {
    assignMatchDayDirectives(npcs, stadium, live, directives, claimedSeats, phase, dayIndex, rainIntensity, seed, () => {
      postTreasuryTx(archive.treasury, dayIndex, 'ticket', TICKET_PRICE, 'Match ticket sale');
      records.ticketRevenueTotal = archive.treasury.ticketRevenue; records.boardBalance = archive.treasury.balance;
    });
  };
  const completeLive = (m: LiveMatchState) => {
    finalizeCricketRecords(seed, records, archive, m, npcs, new Set(claimedSeats.keys()));
    lastCompletedDay = m.fixture.dayIndex; clearCrowdSeats(); directives.clear(); playMode = 'watch';
  };
  const recordBall = (m: LiveMatchState, ev: BallEvent) => {
    if (ev.physics) appendBallToArchive(archive, m.fixture.id, { matchId: m.fixture.id, seq: ev.seq, batterId: ev.batterId, bowlerId: ev.bowlerId, outcome: ev.outcome, physics: ev.physics });
    if (ev.isWicket || ev.isBoundary) {
      for (const id of claimedSeats.keys()) { const n = npcs.find((x) => x.id === id); if (n) n.needs.happiness = Math.min(100, n.needs.happiness + (ev.isBoundary ? 3 : 2)); }
    }
    ballVisualCb?.(ev);
  };
  const openMatch = (dayIndex: number, weekday: 'Wed' | 'Sat', year: number, rain: number) => {
    const fx = buildMatchFixture(seed, records.completed.length, dayIndex, weekday, year, MATCH_START_HOUR);
    live = startLiveMatch(fx, npcs, archive.careers, coachPlans());
    if (claimedSeats.size > 0) { live.fixture.attendance = claimedSeats.size; live.fixture.ticketRevenue = claimedSeats.size * TICKET_PRICE; }
    syncDirectives('live', dayIndex, rain); return live;
  };
  const step = (gameHours: number, dayIndex: number, weekdayIndex: number, year: number, hour: number, rainIntensity: number, powerOnline: boolean) => {
    curPower = powerOnline; curDay = dayIndex; curRain = rainIntensity;
    if (dayIndex !== lastServiceDay) { lastServiceDay = dayIndex; recoverPlayerHealthDaily(archive.careers); applyDailyBankDebtService(archive.treasury, dayIndex); records.boardBalance = archive.treasury.balance; }
    if (isMatchDay(weekdayIndex) && dayIndex !== lastCompletedDay) {
      if (hour >= WARMUP_START_HOUR && hour < MATCH_START_HOUR) {
        if (warmupDay !== dayIndex) { warmupDay = dayIndex; clearCrowdSeats(); syncDirectives('warmup', dayIndex, rainIntensity); syncCricketScoreboard(stadium, live, records, warmupDay, claimedSeats.size, hour, dayIndex, powerOnline); }
      } else if (hour >= MATCH_START_HOUR && hour < MATCH_END_HOUR) {
        if (!live || live.fixture.dayIndex !== dayIndex) openMatch(dayIndex, weekdayIndex === 2 ? 'Wed' : 'Sat', year, rainIntensity);
        if (playMode === 'watch' && live) {
          live.ballAccumHours += gameHours; let guard = 0;
          while ((live.fixture.phase as FixtureRecord['phase']) !== 'completed' && live.ballAccumHours >= 0.04 && guard++ < 60) {
            live.ballAccumHours -= 0.04;
            const ev = stepLiveMatchBall(live, rainIntensity > 0.72, undefined, coachPlans());
            if (ev) { recordBall(live, ev); syncDirectives(live.fixture.phase, dayIndex, rainIntensity); }
          }
          if ((live.fixture.phase as FixtureRecord['phase']) === 'completed') completeLive(live);
        }
        syncCricketScoreboard(stadium, live, records, warmupDay, claimedSeats.size, hour, dayIndex, powerOnline);
      }
    } else if (live && live.fixture.dayIndex < dayIndex && (live.fixture.phase as FixtureRecord['phase']) !== 'completed') {
      while ((live.fixture.phase as FixtureRecord['phase']) !== 'completed') { const ev = stepLiveMatchBall(live, false, undefined, coachPlans()); if (ev) recordBall(live, ev); }
      completeLive(live); syncCricketScoreboard(stadium, live, records, warmupDay, claimedSeats.size, hour, dayIndex, powerOnline);
    }
  };
  const playManualBall = (input: ManualBallInput): BallEvent | null => {
    if (!live || (live.fixture.phase as FixtureRecord['phase']) === 'completed') return null;
    const ev = stepLiveMatchBall(live, curRain > 0.72, input, coachPlans());
    if (ev) { recordBall(live, ev); syncDirectives(live.fixture.phase, live.fixture.dayIndex, curRain); }
    if ((live.fixture.phase as FixtureRecord['phase']) === 'completed') completeLive(live);
    syncCricketScoreboard(stadium, live, records, warmupDay, claimedSeats.size, 18, curDay, curPower); return ev;
  };
  const finishMatch = (m: LiveMatchState) => {
    let g = 0; while ((m.fixture.phase as FixtureRecord['phase']) !== 'completed' && g++ < 300) { const ev = stepLiveMatchBall(m, false, undefined, coachPlans()); if (ev) recordBall(m, ev); }
    completeLive(m); syncCricketScoreboard(stadium, live, records, warmupDay, claimedSeats.size, 19, m.fixture.dayIndex, curPower);
  };
  const simulateNextMatch = (dayIndex: number, weekdayIndex: number, year: number): FixtureRecord => {
    if (live && (live.fixture.phase as FixtureRecord['phase']) !== 'completed') { finishMatch(live); return { ...live.fixture }; }
    const next = nextFixtureDay(dayIndex + (isMatchDay(weekdayIndex) && lastCompletedDay === dayIndex ? 1 : 0));
    const m = openMatch(next.dayIndex, next.weekday, year, 0); finishMatch(m); return { ...m.fixture };
  };
  const getFixtures = (fromDay: number, year: number): FixtureRecord[] => {
    const out: FixtureRecord[] = [];
    for (let d = fromDay; d < fromDay + 40; d++) {
      const wd = d % 7; if (wd !== 2 && wd !== 5) continue;
      out.push(buildMatchFixture(seed, records.completed.length + out.length, d, wd === 2 ? 'Wed' : 'Sat', year, MATCH_START_HOUR));
    }
    return out;
  };
  const getRecordsSnapshot = (powerOnline: boolean): Record<string, unknown> => (
    buildSupercomputerSnapshot(powerOnline, records, archive, auditBoardTreasury(archive.treasury), coachPlans())
  );
  const getLiveHudState = (px: number, pz: number): LiveMatchHudState | null => {
    if (!live || (live.fixture.phase as FixtureRecord['phase']) === 'completed') return null;
    const nearStadium = Math.hypot(px - STADIUM_CENTER.x, pz - STADIUM_CENTER.z) < 64;
    return { active: true, mode: playMode, format: live.fixture.format, phase: live.fixture.phase, batting: live.innings.team, runs: live.innings.runs, wickets: live.innings.wickets, overs: formatOvers(live.innings.legalBalls), target: live.innings.target, lastText: live.lastBall?.commentary ?? live.commentary[0] ?? 'Match live', signal: live.lastBall?.physics?.signal ?? 'none', nearStadium };
  };
  return {
    attachStadium: (rt, onBallVisual) => { stadium = rt; ballVisualCb = onBallVisual; },
    step, isNpcOnMatchDuty: (npc) => directives.has(npc.id), getDirectiveForNpc: (npc) => directives.get(npc.id) ?? null,
    setPlayMode: (mode) => { playMode = mode; }, playManualBall,
    startLiveNow: (d, wd, y) => ({ ...openMatch(d, wd === 5 ? 'Sat' : 'Wed', y, curRain).fixture }),
    simulateNextMatch,
    simulateFullYear: (startDay, year) => {
      const startPlayed = records.matchesPlayed;
      for (let d = startDay; d < startDay + 40; d++) {
        recoverPlayerHealthDaily(archive.careers); applyDailyBankDebtService(archive.treasury, d);
        const wd = d % 7; if (wd === 2 || wd === 5) finishMatch(openMatch(d, wd === 2 ? 'Wed' : 'Sat', year, 0));
      }
      return { ok: true, matchesSimulated: records.matchesPlayed - startPlayed, audit: auditBoardTreasury(archive.treasury), records: getRecordsSnapshot(curPower) };
    },
    getFixtures, getLiveHudState, getRecordsSnapshot,
    snapshot: () => ({ liveMatch: live && (live.fixture.phase as FixtureRecord['phase']) !== 'completed' ? { id: live.fixture.id, format: live.fixture.format, phase: live.fixture.phase, innings: live.inningsNum, batting: live.innings.team, runs: live.innings.runs, wickets: live.innings.wickets, overs: formatOvers(live.innings.legalBalls), target: live.innings.target, attendance: live.fixture.attendance, lastBall: live.lastBall, lastCommentary: live.commentary.slice(0, 6) } : null, records: { ...records, completed: records.completed.slice(0, 12) }, treasury: { ...archive.treasury, audit: auditBoardTreasury(archive.treasury), ledger: archive.treasury.ledger.slice(0, 12) }, coachPlans: coachPlans(), onDutyCount: directives.size, seatedSpectators: claimedSeats.size }),
  };
}
