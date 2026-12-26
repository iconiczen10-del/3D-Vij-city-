// cricketSimulation.ts — Match scheduler, live ball engine tick, crowd coordinator, and Supercomputer snapshot
import { formatOvers, startLiveMatch, stepLiveMatchBall } from './cricketMatchEngine';
import { TICKET_PRICE, type CricketDirective, type FixtureRecord, type LiveMatchState } from './cricketMatchTypes';
import { assignMatchDayDirectives, buildMatchFixture, isMatchDay } from './cricketNpcBrain';
import { finalizeCricketRecords, loadCricketRecords, nextFixtureDay, syncCricketScoreboard } from './cricketRecords';
import type { StadiumRuntime } from './cricketTypes';
import type { NpcAgent } from './npcTypes';

const MATCH_START_HOUR = 17.0;
const WARMUP_START_HOUR = 15.5;
const MATCH_END_HOUR = 20.5;

export interface CricketSimulation {
  attachStadium(rt: StadiumRuntime | null): void;
  step(gameHours: number, dayIndex: number, weekdayIndex: number, year: number, hour: number, rainIntensity: number, powerOnline: boolean): void;
  isNpcOnMatchDuty(npc: NpcAgent): boolean;
  getDirectiveForNpc(npc: NpcAgent): CricketDirective | null;
  simulateNextMatch(dayIndex: number, weekdayIndex: number, year: number): FixtureRecord;
  snapshot(): Record<string, unknown>;
}

export function createCricketSimulation(npcs: NpcAgent[], seed: number): CricketSimulation {
  const records = loadCricketRecords(seed);
  let stadium: StadiumRuntime | null = null;
  let live: LiveMatchState | null = null;
  let lastCompletedDay = -1;
  let warmupDay = -1;
  const directives = new Map<string, CricketDirective>();
  const claimedSeats = new Map<string, string>();

  const clearCrowdSeats = () => {
    claimedSeats.clear();
    if (stadium) for (const s of stadium.seats) s.occupiedBy = null;
  };

  const syncDirectives = (phase: FixtureRecord['phase'], dayIndex: number, rainIntensity: number) => {
    assignMatchDayDirectives(npcs, stadium, live, directives, claimedSeats, phase, dayIndex, rainIntensity, seed, () => {
      records.ticketRevenueTotal += TICKET_PRICE;
      records.boardBalance += TICKET_PRICE;
    });
  };

  const completeLive = (m: LiveMatchState) => {
    finalizeCricketRecords(seed, records, m, npcs, new Set(claimedSeats.keys()));
    lastCompletedDay = m.fixture.dayIndex;
    clearCrowdSeats();
    directives.clear();
  };

  const step = (gameHours: number, dayIndex: number, weekdayIndex: number, year: number, hour: number, rainIntensity: number, powerOnline: boolean) => {
    if (isMatchDay(weekdayIndex) && dayIndex !== lastCompletedDay) {
      if (hour >= WARMUP_START_HOUR && hour < MATCH_START_HOUR) {
        if (warmupDay !== dayIndex) {
          warmupDay = dayIndex; clearCrowdSeats(); syncDirectives('warmup', dayIndex, rainIntensity);
          syncCricketScoreboard(stadium, live, records, warmupDay, claimedSeats.size, hour, dayIndex, powerOnline);
        }
      } else if (hour >= MATCH_START_HOUR && hour < MATCH_END_HOUR) {
        if (!live || live.fixture.dayIndex !== dayIndex) {
          const fx = buildMatchFixture(seed, records.completed.length, dayIndex, weekdayIndex === 2 ? 'Wed' : 'Sat', year, MATCH_START_HOUR);
          live = startLiveMatch(fx, npcs);
          if (claimedSeats.size > 0) {
            live.fixture.attendance = claimedSeats.size;
            live.fixture.ticketRevenue = claimedSeats.size * TICKET_PRICE;
          }
          syncDirectives('live', dayIndex, rainIntensity);
        }
        live.ballAccumHours += gameHours;
        let guard = 0;
        while (live.fixture.phase !== 'completed' && live.ballAccumHours >= 0.04 && guard++ < 60) {
          live.ballAccumHours -= 0.04;
          const ev = stepLiveMatchBall(live, rainIntensity > 0.72);
          if (ev) {
            syncDirectives(live.fixture.phase, dayIndex, rainIntensity);
            if (ev.isWicket || ev.isBoundary) {
              for (const id of claimedSeats.keys()) {
                const n = npcs.find((x) => x.id === id);
                if (n) n.needs.happiness = Math.min(100, n.needs.happiness + (ev.isBoundary ? 3 : 2));
              }
            }
          }
        }
        if (live.fixture.phase === 'completed') completeLive(live);
        syncCricketScoreboard(stadium, live, records, warmupDay, claimedSeats.size, hour, dayIndex, powerOnline);
      }
    } else if (live && live.fixture.dayIndex < dayIndex && (live.fixture.phase as FixtureRecord['phase']) !== 'completed') {
      while ((live.fixture.phase as FixtureRecord['phase']) !== 'completed') stepLiveMatchBall(live, false);
      completeLive(live);
      syncCricketScoreboard(stadium, live, records, warmupDay, claimedSeats.size, hour, dayIndex, powerOnline);
    }
  };

  const simulateNextMatch = (dayIndex: number, weekdayIndex: number, year: number): FixtureRecord => {
    const next = nextFixtureDay(dayIndex + (isMatchDay(weekdayIndex) && lastCompletedDay === dayIndex ? 1 : 0));
    const fx = buildMatchFixture(seed, records.completed.length, next.dayIndex, next.weekday, year, MATCH_START_HOUR);
    const m = startLiveMatch(fx, npcs);
    live = m; syncDirectives('live', next.dayIndex, 0);
    let guard = 0;
    while (m.fixture.phase !== 'completed' && guard++ < 300) stepLiveMatchBall(m, false);
    completeLive(m);
    syncCricketScoreboard(stadium, live, records, warmupDay, claimedSeats.size, 19, next.dayIndex, true);
    return { ...m.fixture };
  };

  return {
    attachStadium: (rt) => { stadium = rt; },
    step,
    isNpcOnMatchDuty: (npc) => directives.has(npc.id),
    getDirectiveForNpc: (npc) => directives.get(npc.id) ?? null,
    simulateNextMatch,
    snapshot: () => ({
      liveMatch: live && live.fixture.phase !== 'completed' ? {
        id: live.fixture.id, format: live.fixture.format, phase: live.fixture.phase,
        innings: live.inningsNum, batting: live.innings.team, runs: live.innings.runs,
        wickets: live.innings.wickets, overs: formatOvers(live.innings.legalBalls),
        target: live.innings.target, attendance: live.fixture.attendance,
        lastCommentary: live.commentary.slice(0, 5),
      } : null,
      records: { ...records, completed: records.completed.slice(0, 10) },
      onDutyCount: directives.size,
      seatedSpectators: claimedSeats.size,
    }),
  };
}
