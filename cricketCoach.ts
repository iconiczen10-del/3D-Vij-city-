// cricketCoach.ts — Player career/contract/fitness/injury lifecycle and data-backed Coach order planner
import type { CoachPlan, InjuryLogEntry, PlayerCareerState } from './cricketEconomyTypes';
import type { LiveMatchState, TeamId } from './cricketMatchTypes';
import type { NpcAgent } from './npcTypes';

function roleOf(occ: string): PlayerCareerState['role'] {
  if (occ.includes('Keeper')) return 'keeper';
  if (occ.includes('Bowler')) return 'bowler';
  if (occ.includes('All-Rounder')) return 'allrounder';
  return 'batter';
}

function baseSalaryOf(occ: string): number {
  if (occ.includes('(C)')) return 120;
  if (occ.includes('All-Rounder')) return 95;
  if (occ.includes('Bowler')) return 85;
  return 80;
}

export function ensurePlayerCareers(careers: Record<string, PlayerCareerState>, npcs: NpcAgent[]): void {
  for (const n of npcs) {
    if (!n.occupation.startsWith('Falcons ') && !n.occupation.startsWith('Titans ')) continue;
    if (careers[n.id]) continue;
    const team: TeamId = n.occupation.startsWith('Falcons ') ? 'falcons' : 'titans';
    careers[n.id] = {
      npcId: n.id, name: n.name, team, role: roleOf(n.occupation),
      salary: baseSalaryOf(n.occupation), contractMatchesLeft: 16,
      fitness: 90, form: 85, injuryDaysLeft: 0,
      matches: 0, runs: 0, balls: 0, fours: 0, sixes: 0, highScore: 0,
      wickets: 0, runsConceded: 0, oversBalls: 0, bestWickets: 0, bestWicketsRuns: 0,
    };
  }
}

export function recoverPlayerHealthDaily(careers: Record<string, PlayerCareerState>): void {
  for (const c of Object.values(careers)) {
    c.fitness = Math.min(100, c.fitness + 6);
    if (c.injuryDaysLeft > 0) c.injuryDaysLeft = Math.max(0, c.injuryDaysLeft - 1);
  }
}

export function updateCareersAfterMatch(
  careers: Record<string, PlayerCareerState>,
  injuryLog: InjuryLogEntry[],
  match: LiveMatchState,
): number {
  let payroll = 0;
  const dayIndex = match.fixture.dayIndex;
  for (const p of Object.values(match.players)) {
    const c = careers[p.npcId];
    if (!c) continue;
    payroll += c.salary;
    c.matches++;
    c.contractMatchesLeft = c.contractMatchesLeft <= 1 ? 16 : c.contractMatchesLeft - 1;
    c.runs += p.runs; c.balls += p.balls; c.fours += p.fours; c.sixes += p.sixes;
    if (p.runs > c.highScore) c.highScore = p.runs;
    c.wickets += p.wickets; c.runsConceded += p.runsConceded; c.oversBalls += p.oversBalls;
    if (p.wickets > c.bestWickets || (p.wickets === c.bestWickets && p.wickets > 0 && p.runsConceded < c.bestWicketsRuns)) {
      c.bestWickets = p.wickets; c.bestWicketsRuns = p.runsConceded;
    }
    const perfBoost = p.runs * 0.6 + p.wickets * 5 - (p.out && p.runs === 0 ? 4 : 0);
    c.form = Math.max(45, Math.min(115, Math.round(c.form * 0.72 + (82 + perfBoost) * 0.28)));
    c.fitness = Math.max(32, c.fitness - Math.round(8 + p.oversBalls * 0.6));
    // Deterministic minor injury roll when fatigued
    if (c.fitness < 50 && ((match.fixture.seed + dayIndex * 31 + p.balls) % 11 === 0)) {
      c.injuryDaysLeft = 3;
      injuryLog.unshift({ dayIndex, playerId: c.npcId, playerName: c.name, daysOut: 3, reason: 'Hamstring strain' });
      if (injuryLog.length > 40) injuryLog.pop();
    }
  }
  return payroll;
}

/** Coach uses Vij Supercomputer form/fitness/career records when power is online. */
export function buildCoachPlan(
  team: TeamId,
  careers: Record<string, PlayerCareerState>,
  powerOnline: boolean,
): CoachPlan {
  const squad = Object.values(careers).filter((c) => c.team === team);
  if (!powerOnline) {
    return {
      team, dataBacked: false,
      battingOrder: squad.map((c) => c.npcId),
      bowlingOrder: squad.filter((c) => c.role !== 'keeper').map((c) => c.npcId),
      notes: 'Supercomputer offline (no GJ Electricity) — using default role order.',
    };
  }
  const batSorted = [...squad].sort((a, b) => {
    const sa = (a.injuryDaysLeft > 0 ? -30 : 0) + a.form * 0.6 + (a.matches > 0 ? (a.runs / a.matches) * 1.4 : 0) + (a.role === 'batter' ? 8 : 0);
    const sb = (b.injuryDaysLeft > 0 ? -30 : 0) + b.form * 0.6 + (b.matches > 0 ? (b.runs / b.matches) * 1.4 : 0) + (b.role === 'batter' ? 8 : 0);
    return sb - sa;
  });
  const bowlSorted = squad.filter((c) => c.role !== 'keeper').sort((a, b) => {
    const sa = (a.injuryDaysLeft > 0 ? -30 : 0) + a.fitness * 0.35 + a.wickets * 4 + (a.role === 'bowler' ? 14 : a.role === 'allrounder' ? 6 : 0);
    const sb = (b.injuryDaysLeft > 0 ? -30 : 0) + b.fitness * 0.35 + b.wickets * 4 + (b.role === 'bowler' ? 14 : b.role === 'allrounder' ? 6 : 0);
    return sb - sa;
  });
  const lead = batSorted[0]?.name ?? 'Lead Batter';
  return {
    team, dataBacked: true,
    battingOrder: batSorted.map((c) => c.npcId),
    bowlingOrder: bowlSorted.map((c) => c.npcId),
    notes: `Data plan active: ${lead} opens; bowling rotated by fitness & wickets.`,
  };
}
