// cricketMatchSetup.ts — Deterministic RNG, squad builder, innings creation, and match toss setup
import {
  MAX_OVERS_BY_FORMAT,
  type FixtureRecord,
  type InningsState,
  type LiveMatchState,
  type PlayerMatchStats,
  type TeamId,
} from './cricketMatchTypes';
import type { NpcAgent } from './npcTypes';

export function hashRng(seed: number): () => number {
  let s = (seed >>> 0) || 123456789;
  return () => {
    s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
    return ((s >>> 0) & 0x0fffffff) / 0x10000000;
  };
}

export function teamName(t: TeamId): string {
  return t === 'falcons' ? 'Vij Falcons' : 'Vij Titans';
}

export function formatOvers(legalBalls: number): string {
  return `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;
}

function roleFromOcc(occ: string): PlayerMatchStats['role'] {
  if (occ.includes('Keeper')) return 'keeper';
  if (occ.includes('Bowler')) return 'bowler';
  if (occ.includes('All-Rounder')) return 'allrounder';
  return 'batter';
}

function buildSquad(npcs: NpcAgent[], team: TeamId, seed: number): PlayerMatchStats[] {
  const prefix = team === 'falcons' ? 'Falcons ' : 'Titans ';
  const rng = hashRng(seed ^ (team === 'falcons' ? 0x1111 : 0x2222));
  return npcs
    .filter((n) => n.occupation.startsWith(prefix))
    .slice(0, 4)
    .map((n) => ({
      npcId: n.id, name: n.name, team, role: roleFromOcc(n.occupation),
      runs: 0, balls: 0, fours: 0, sixes: 0, out: false,
      oversBalls: 0, runsConceded: 0, wickets: 0,
      skill: Math.max(40, Math.min(95, n.stats.workSkill + 12)),
      form: Math.round(70 + rng() * 30),
    }));
}

export function createInnings(
  batting: TeamId, bowling: TeamId, players: Record<string, PlayerMatchStats>,
  maxBalls: number, target: number | null,
): InningsState {
  const batOrder = Object.values(players).filter((p) => p.team === batting).map((p) => p.npcId);
  // Keeper never bowls in 4-a-side cricket
  const bowlOrder = Object.values(players).filter((p) => p.team === bowling && p.role !== 'keeper').map((p) => p.npcId);
  const bowlerBalls: Record<string, number> = {};
  for (const id of bowlOrder) bowlerBalls[id] = 0;
  return {
    team: batting, bowlingTeam: bowling, runs: 0, wickets: 0, legalBalls: 0, maxBalls, target,
    strikerId: batOrder[0] ?? '', nonStrikerId: batOrder[1] ?? batOrder[0] ?? '',
    nextBatterIdx: 2, currentBowlerId: bowlOrder[0] ?? '', bowlerBalls,
    battingOrder: batOrder, bowlingOrder: bowlOrder, completed: false,
  };
}

export function startLiveMatch(fixture: FixtureRecord, npcs: NpcAgent[]): LiveMatchState {
  const rng = hashRng(fixture.seed ^ (fixture.dayIndex * 997));
  const players: Record<string, PlayerMatchStats> = {};
  for (const p of [...buildSquad(npcs, 'falcons', fixture.seed), ...buildSquad(npcs, 'titans', fixture.seed)]) {
    players[p.npcId] = p;
  }
  const tossWinner: TeamId = rng() < 0.5 ? fixture.home : fixture.away;
  const tossDecision: 'bat' | 'bowl' = rng() < 0.58 ? 'bat' : 'bowl';
  const batFirst: TeamId = tossDecision === 'bat' ? tossWinner : (tossWinner === 'falcons' ? 'titans' : 'falcons');
  const bowlFirst: TeamId = batFirst === 'falcons' ? 'titans' : 'falcons';
  const maxBalls = MAX_OVERS_BY_FORMAT[fixture.format] * 6;
  fixture.phase = 'live';
  const inn = createInnings(batFirst, bowlFirst, players, maxBalls, null);
  return {
    fixture, tossWinner, tossDecision, inningsNum: 1, innings: inn,
    prevInningsSummary: '', firstInningsRuns: 0, secondInningsRuns: 0,
    players, lastBall: null,
    commentary: [`${teamName(tossWinner)} won toss & chose to ${tossDecision} first (${fixture.format}).`],
    ballAccumHours: 0, superOverPlayed: false,
  };
}
