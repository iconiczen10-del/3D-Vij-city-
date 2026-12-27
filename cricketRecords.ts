// cricketRecords.ts — Local cricket record persistence and treasury/career finalization
import { updateCareersAfterMatch } from './cricketCoach';
import { settleMatchFinances } from './cricketEconomy';
import type { SupercomputerArchive } from './cricketEconomyTypes';
import type { CricketRecordsState, LiveMatchState, TeamId } from './cricketMatchTypes';
import { persistArchiveToIdb, recordFormatStats } from './cricketSupercomputerDb';
import type { NpcAgent } from './npcTypes';

export { nextFixtureDay, syncCricketScoreboard } from './cricketScoreboardSync';

const STORAGE_PREFIX = 'vij_town_cricket_records_v1_';

export function emptyCricketRecords(): CricketRecordsState {
  return {
    matchesPlayed: 0,
    standings: {
      falcons: { team: 'falcons', played: 0, won: 0, lost: 0, points: 0, runsFor: 0, runsAgainst: 0 },
      titans: { team: 'titans', played: 0, won: 0, lost: 0, points: 0, runsFor: 0, runsAgainst: 0 },
    },
    boardBalance: 25000, ticketRevenueTotal: 0, sponsorRevenueTotal: 0, salariesPaidTotal: 0,
    trophies: [], completed: [], highScore: null, bestBowling: null,
  };
}

export function loadCricketRecords(seed: number): CricketRecordsState {
  try {
    if (typeof localStorage === 'undefined') return emptyCricketRecords();
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${seed}`);
    return raw ? { ...emptyCricketRecords(), ...JSON.parse(raw) } : emptyCricketRecords();
  } catch { return emptyCricketRecords(); }
}

export function saveCricketRecords(seed: number, rec: CricketRecordsState): void {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(`${STORAGE_PREFIX}${seed}`, JSON.stringify(rec));
  } catch { /* ignore quota */ }
}

export function finalizeCricketRecords(
  seed: number, records: CricketRecordsState, archive: SupercomputerArchive,
  m: LiveMatchState, npcs: NpcAgent[], spectatorIds: Set<string>,
): void {
  const f = m.fixture;
  if (records.completed.some((c) => c.id === f.id)) return;
  records.matchesPlayed++;
  records.completed.unshift({ ...f });
  if (records.completed.length > 60) records.completed.pop();

  const batFirst: TeamId = m.tossDecision === 'bat' ? m.tossWinner : (m.tossWinner === 'falcons' ? 'titans' : 'falcons');
  const bowlFirst: TeamId = batFirst === 'falcons' ? 'titans' : 'falcons';
  records.standings[batFirst].runsFor += m.firstInningsRuns;
  records.standings[batFirst].runsAgainst += m.secondInningsRuns;
  records.standings[bowlFirst].runsFor += m.secondInningsRuns;
  records.standings[bowlFirst].runsAgainst += m.firstInningsRuns;
  const w = f.winner;
  if (w === 'falcons' || w === 'titans') {
    const l: TeamId = w === 'falcons' ? 'titans' : 'falcons';
    records.standings[w].played++; records.standings[w].won++; records.standings[w].points += 2;
    records.standings[l].played++; records.standings[l].lost++;
  }

  const isCupFinal = records.matchesPlayed % 8 === 0;
  const payroll = updateCareersAfterMatch(archive.careers, archive.injuryLog, m);
  const merchRev = settleMatchFinances(archive.treasury, f.dayIndex, f.id, f.attendance, payroll, !!w && w !== 'tie', isCupFinal);
  records.boardBalance = archive.treasury.balance;
  records.ticketRevenueTotal = archive.treasury.ticketRevenue;
  records.sponsorRevenueTotal = archive.treasury.sponsorRevenue;
  records.salariesPaidTotal = archive.treasury.salariesPaid;

  archive.attendanceLog.unshift({ matchId: f.id, dayIndex: f.dayIndex, format: f.format, attendance: f.attendance, ticketRevenue: f.ticketRevenue, merchRevenue: merchRev, rainDelayed: f.rainDelayedBalls > 0 });
  if (archive.attendanceLog.length > 60) archive.attendanceLog.pop();

  let topBat: { player: string; runs: number } | null = null;
  let topBowl: { player: string; wickets: number; runs: number } | null = null;
  for (const p of Object.values(m.players)) {
    if (!topBat || p.runs > topBat.runs) topBat = { player: p.name, runs: p.runs };
    if (p.wickets > 0 && (!topBowl || p.wickets > topBowl.wickets || (p.wickets === topBowl.wickets && p.runsConceded < topBowl.runs))) {
      topBowl = { player: p.name, wickets: p.wickets, runs: p.runsConceded };
    }
    if (!records.highScore || p.runs > records.highScore.runs) records.highScore = { player: p.name, runs: p.runs, format: f.format };
    if (p.wickets > 0 && (!records.bestBowling || p.wickets > records.bestBowling.wickets)) {
      records.bestBowling = { player: p.name, wickets: p.wickets, runs: p.runsConceded, format: f.format };
    }
  }
  recordFormatStats(archive, f.format, Math.max(m.firstInningsRuns, m.secondInningsRuns), topBat, topBowl);
  for (const npc of npcs) {
    if (spectatorIds.has(npc.id)) {
      npc.needs.happiness = Math.min(100, npc.needs.happiness + 12);
      npc.lastEvent = `Watched match: ${f.resultText}`;
    }
  }
  if (isCupFinal) {
    const champ = records.standings.falcons.points >= records.standings.titans.points ? 'Vij Falcons' : 'Vij Titans';
    records.trophies.push(`Year ${f.year} League Cup — ${champ}`);
  }
  saveCricketRecords(seed, records);
  persistArchiveToIdb(archive);
}
