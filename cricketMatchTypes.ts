// cricketMatchTypes.ts — Data contracts for 4-a-side fixtures, live ball-by-ball simulation, and league records
import type { DeliveryPhysics } from './cricketEconomyTypes';
export type TeamId = 'falcons' | 'titans';
export type MatchFormat = 'T3' | 'T5' | 'T8' | 'T10';
export type MatchPhase =
  | 'scheduled' | 'staff_arrival' | 'umpires_arrival' | 'players_arrival'
  | 'gate_open' | 'warmup' | 'toss' | 'delayed' | 'live' | 'rain_delay'
  | 'post_match' | 'closing' | 'completed';
export type DeliveryOutcome = 'dot' | '1' | '2' | '3' | '4' | '6' | 'wide' | 'noball' | 'bowled' | 'caught' | 'lbw' | 'runout';

export const MATCH_FORMATS: MatchFormat[] = ['T3', 'T5', 'T8', 'T10'];
export const MAX_OVERS_BY_FORMAT: Record<MatchFormat, number> = { T3: 3, T5: 5, T8: 8, T10: 10 };
export const MAX_BOWLER_OVERS: Record<MatchFormat, number> = { T3: 1, T5: 2, T8: 3, T10: 4 };
export const TICKET_PRICE = 20;
export const WICKETS_ALL_OUT = 3;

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
