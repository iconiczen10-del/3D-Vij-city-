// cricketEconomyTypes.ts — Contracts for delivery physics, manual controls, Board ledger, careers, coach plans & Supercomputer DB
import type { MatchFormat, TeamId } from './cricketMatchTypes';

export type UmpireSignal = 'none' | 'four' | 'six' | 'out' | 'wide' | 'noball';
export type PlayRoleMode = 'watch' | 'bat' | 'bowl';
export type ShotDir = 'straight' | 'off' | 'leg' | 'loft';
export type BowlLine = 'off' | 'stumps' | 'leg';
export type BowlLength = 'yorker' | 'good' | 'short';

export interface ManualBallInput {
  mode: 'bat' | 'bowl';
  timing?: number; // 0..1, 0.5 = sweet spot
  shotDir?: ShotDir;
  line?: BowlLine;
  length?: BowlLength;
}

export interface DeliveryPhysics {
  pitchX: number; // -1.5..1.5 across pitch width (m)
  pitchZ: number; // -10..10 down 22-yard pitch (m)
  swing: number;
  spin: number;
  bounce: number;
  speedKmh: number;
  shotX: number; // landing offset X (m)
  shotZ: number; // landing offset Z (m)
  loft: number; // apex height (m)
  signal: UmpireSignal;
}

export interface LedgerEntry {
  id: number;
  dayIndex: number;
  kind: 'ticket' | 'merch' | 'sponsor' | 'prize' | 'salary' | 'upkeep' | 'loan_draw' | 'loan_repay' | 'interest';
  amount: number; // positive = inflow, negative = outflow
  balanceAfter: number;
  note: string;
}

export interface BoardTreasuryState {
  balance: number;
  vijBankDebt: number;
  ticketRevenue: number;
  merchRevenue: number;
  sponsorRevenue: number;
  prizePaid: number;
  salariesPaid: number;
  upkeepPaid: number;
  interestPaid: number;
  ledger: LedgerEntry[];
  nextLedgerId: number;
}

export interface PlayerCareerState {
  npcId: string;
  name: string;
  team: TeamId;
  role: 'batter' | 'bowler' | 'allrounder' | 'keeper';
  salary: number;
  contractMatchesLeft: number;
  fitness: number; // 20..100
  form: number; // 40..115
  injuryDaysLeft: number;
  matches: number;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  highScore: number;
  wickets: number;
  runsConceded: number;
  oversBalls: number;
  bestWickets: number;
  bestWicketsRuns: number;
}

export interface CoachPlan {
  team: TeamId;
  dataBacked: boolean;
  battingOrder: string[];
  bowlingOrder: string[];
  notes: string;
}

export interface FormatRecordEntry {
  matches: number;
  highTeamScore: number;
  highPlayerRuns: { player: string; runs: number } | null;
  bestBowling: { player: string; wickets: number; runs: number } | null;
}

export interface AttendanceRecord {
  matchId: string;
  dayIndex: number;
  format: MatchFormat;
  attendance: number;
  ticketRevenue: number;
  merchRevenue: number;
  rainDelayed: boolean;
}

export interface InjuryLogEntry {
  dayIndex: number;
  playerId: string;
  playerName: string;
  daysOut: number;
  reason: string;
}

export interface SupercomputerArchive {
  seed: number;
  version: number;
  treasury: BoardTreasuryState;
  careers: Record<string, PlayerCareerState>;
  formatRecords: Record<MatchFormat, FormatRecordEntry>;
  attendanceLog: AttendanceRecord[];
  injuryLog: InjuryLogEntry[];
  ballArchive: Array<{ matchId: string; seq: number; batterId: string; bowlerId: string; outcome: string; physics: DeliveryPhysics }>;
}

export interface LiveMatchHudState {
  active: boolean;
  mode: PlayRoleMode;
  format: MatchFormat;
  phase: string;
  batting: TeamId;
  runs: number;
  wickets: number;
  overs: string;
  target: number | null;
  lastText: string;
  signal: UmpireSignal;
  nearStadium: boolean;
}
