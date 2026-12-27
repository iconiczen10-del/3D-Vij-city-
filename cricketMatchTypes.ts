// cricketMatchTypes.ts — Data contracts for 4-a-side fixtures, live ball-by-ball simulation, and league records
import type { DeliveryPhysics } from './cricketEconomyTypes';
export type TeamId = 'falcons' | 'titans';
export type MatchFormat = 'T4' | 'T3' | 'T5' | 'T8' | 'T10';
export type MatchPhase =
  | 'scheduled' | 'staff_arrival' | 'umpires_arrival' | 'players_arrival'
  | 'gate_open' | 'warmup' | 'toss' | 'delayed' | 'live' | 'innings_break' | 'rain_delay'
  | 'post_match' | 'closing' | 'completed';
export type DeliveryOutcome = 'dot' | '1' | '2' | '3' | '4' | '6' | 'wide' | 'noball' | 'bowled' | 'caught' | 'lbw' | 'runout';

export const MATCH_FORMATS: MatchFormat[] = ['T4'];
export const MAX_OVERS_BY_FORMAT: Record<MatchFormat, number> = { T4: 4, T3: 4, T5: 4, T8: 4, T10: 4 };
export const MAX_BOWLER_OVERS: Record<MatchFormat, number> = { T4: 2, T3: 2, T5: 2, T8: 2, T10: 2 };
export const TICKET_PRICE = 20;
export const WICKETS_ALL_OUT = 3;
export const INNINGS_BREAK_HOURS = 0.5; // 30 game minutes
export const BALL_INTERVAL_HOURS = 0.1; // 3 real seconds at 1x (DAY_DURATION_SECONDS = 720)

export interface PlayerMatchStats {
  npcId: string;
  name: string;
  team: TeamId;
  role: 'batter' | 'bowler' | 'allrounder' | 'keeper';
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  out: boolean;
  oversBalls: number;
  runsConceded: number;
  wickets: number;
  skill: number;
  form: number;
}

export interface BallEvent {
  seq: number;
  innings: 1 | 2 | 3 | 4;
  over: number;
  ballInOver: number;
  legal: boolean;
  batterId: string;
  batterName: string;
  bowlerId: string;
  bowlerName: string;
  outcome: DeliveryOutcome;
  runs: number;
  isWicket: boolean;
  isBoundary: boolean;
  commentary: string;
  physics?: DeliveryPhysics;
}

export interface InningsState {
  team: TeamId;
  bowlingTeam: TeamId;
  runs: number;
  wickets: number;
  legalBalls: number;
  maxBalls: number;
  target: number | null;
  strikerId: string;
  nonStrikerId: string;
  nextBatterIdx: number;
  currentBowlerId: string;
  bowlerBalls: Record<string, number>;
  battingOrder: string[];
  bowlingOrder: string[];
  completed: boolean;
}

export interface FixtureRecord {
  id: string;
  seed: number;
  year: number;
  dayIndex: number;
  weekday: 'Wed' | 'Sat';
  format: MatchFormat;
  startHour: number;
  home: TeamId;
  away: TeamId;
  phase: MatchPhase;
  winner: TeamId | 'tie' | null;
  resultText: string;
  attendance: number;
  ticketRevenue: number;
  rainDelayedBalls: number;
  superOver: boolean;
  scoreSummary: string;
  lateReason?: string | null;
  endedAtHour?: number;
}

export interface LiveMatchState {
  fixture: FixtureRecord;
  tossWinner: TeamId;
  tossDecision: 'bat' | 'bowl';
  inningsNum: 1 | 2 | 3 | 4;
  innings: InningsState;
  prevInningsSummary: string;
  firstInningsRuns: number;
  secondInningsRuns: number;
  players: Record<string, PlayerMatchStats>;
  lastBall: BallEvent | null;
  commentary: string[];
  ballAccumHours: number;
  superOverPlayed: boolean;
  lateReason?: string | null;
  inningsBreakHoursLeft?: number;
}

export interface TeamStanding {
  team: TeamId;
  played: number;
  won: number;
  lost: number;
  points: number;
  runsFor: number;
  runsAgainst: number;
}

export interface CricketRecordsState {
  matchesPlayed: number;
  standings: Record<TeamId, TeamStanding>;
  boardBalance: number;
  ticketRevenueTotal: number;
  sponsorRevenueTotal: number;
  salariesPaidTotal: number;
  trophies: string[];
  completed: FixtureRecord[];
  highScore: { player: string; runs: number; format: MatchFormat } | null;
  bestBowling: { player: string; wickets: number; runs: number; format: MatchFormat } | null;
}

export interface CricketDirective {
  role: 'player' | 'umpire' | 'staff' | 'spectator';
  activity: 'cricket_duty' | 'spectate';
  targetX: number;
  targetZ: number;
  targetY: number;
  targetYaw: number;
  seatId?: string;
  cricketPose?: string;
  routeKind?: 'queue' | 'seat' | 'tunnel' | 'direct';
  reason: string;
}
