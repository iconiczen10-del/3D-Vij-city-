// cricketMatchEngine.ts — Ball-by-ball 4-a-side cricket delivery solver with physics, manual input, rain delay & super over
import type { CoachPlan, ManualBallInput } from './cricketEconomyTypes';
import { createInnings, formatOvers, hashRng, teamName } from './cricketMatchSetup';
import {
  MAX_BOWLER_OVERS,
  WICKETS_ALL_OUT,
  type BallEvent,
  type DeliveryOutcome,
  type InningsState,
  type LiveMatchState,
  type TeamId,
} from './cricketMatchTypes';
import { applyManualPlayModifier, computeDeliveryPhysics } from './cricketPhysics';

export { formatOvers, startLiveMatch } from './cricketMatchSetup';

function pickNextBowler(inn: InningsState, isSuperOver: boolean, maxPerBowler: number): string {
  const limit = isSuperOver ? 6 : maxPerBowler * 6;
  const candidates = inn.bowlingOrder.filter((id) => (inn.bowlerBalls[id] ?? 0) < limit && id !== inn.currentBowlerId);
  if (candidates.length > 0) return candidates[0];
  return inn.bowlingOrder.find((id) => (inn.bowlerBalls[id] ?? 0) < limit) ?? inn.bowlingOrder[0] ?? inn.currentBowlerId;
}

export function stepLiveMatchBall(
  match: LiveMatchState,
  isHeavyRain: boolean,
  manualInput?: ManualBallInput,
  coachPlans?: Partial<Record<TeamId, CoachPlan>>,
): BallEvent | null {
  if (match.fixture.phase === 'completed') return null;
  if (isHeavyRain) {
    match.fixture.phase = 'rain_delay';
    match.fixture.rainDelayedBalls++;
    if (match.fixture.rainDelayedBalls === 6 && match.innings.maxBalls > 12) {
      match.innings.maxBalls -= 6;
      match.commentary.unshift('Rain delay! Match reduced by 1 over.');
    }
    return null;
  }
  match.fixture.phase = 'live';
  const inn = match.innings;
  const striker = match.players[inn.strikerId];
  const bowler = match.players[inn.currentBowlerId];
  if (!striker || !bowler) { match.fixture.phase = 'completed'; return null; }

  const seq = (match.lastBall?.seq ?? 0) + 1;
  const rng = hashRng((match.fixture.seed ^ (match.fixture.dayIndex * 193)) + seq * 7919);
  const rawEdge = Math.max(-0.18, Math.min(0.22, (striker.skill + striker.form * 0.5) / 145 - (bowler.skill + bowler.form * 0.4) / 140));
  const { roll: r, edge } = applyManualPlayModifier(rng(), rawEdge, manualInput);

  let outcome: DeliveryOutcome = 'dot'; let runs = 0; let legal = true; let isWicket = false; let isBoundary = false;
  if (r < 0.045) { outcome = 'wide'; runs = 1; legal = false; }
  else if (r < 0.075) { outcome = 'noball'; runs = 1; legal = false; }
  else if (r < Math.max(0.095, 0.125 - edge * 0.10)) {
    const wRoll = rng();
    outcome = wRoll < 0.35 ? 'bowled' : wRoll < 0.72 ? 'caught' : wRoll < 0.88 ? 'lbw' : 'runout';
    isWicket = true;
  } else if (r < 0.44 - edge * 0.15) outcome = 'dot';
  else if (r < 0.67) { outcome = '1'; runs = 1; }
  else if (r < 0.79) { outcome = '2'; runs = 2; }
  else if (r < 0.82) { outcome = '3'; runs = 3; }
  else if (r < 0.935 - edge * 0.05) { outcome = '4'; runs = 4; isBoundary = true; }
  else { outcome = '6'; runs = 6; isBoundary = true; }

  inn.runs += runs; bowler.runsConceded += runs;
  if (legal) {
    inn.legalBalls++; bowler.oversBalls++;
    inn.bowlerBalls[bowler.npcId] = (inn.bowlerBalls[bowler.npcId] ?? 0) + 1;
    striker.balls++;
  }
  if (runs > 0 && legal) striker.runs += runs;
  if (outcome === '4') striker.fours++;
  if (outcome === '6') striker.sixes++;
  if (isWicket) {
    inn.wickets++; striker.out = true;
    if (outcome !== 'runout') bowler.wickets++;
    const nextId = inn.battingOrder[inn.nextBatterIdx++];
    if (nextId) inn.strikerId = nextId;
  } else if (runs % 2 === 1) {
    [inn.strikerId, inn.nonStrikerId] = [inn.nonStrikerId, inn.strikerId];
  }

  const physics = computeDeliveryPhysics(outcome, isWicket, bowler.role === 'bowler', rng, manualInput);
  const overNum = Math.floor(Math.max(0, inn.legalBalls - (legal ? 1 : 0)) / 6);
  const ballInOver = legal ? ((inn.legalBalls - 1) % 6) + 1 : inn.legalBalls % 6;
  const tag = isWicket ? `OUT (${outcome.toUpperCase()})!` : isBoundary ? (outcome === '6' ? 'SIX!' : 'FOUR!') : outcome === 'wide' ? 'Wide (+1)' : outcome === 'noball' ? 'No-ball (+1)' : `${runs} run${runs === 1 ? '' : 's'}`;
  const who = manualInput ? ' [YOU]' : '';
  const commentary = `${overNum}.${ballInOver} ${bowler.name} to ${striker.name}${who}: ${tag}`;
  const ev: BallEvent = {
    seq, innings: match.inningsNum, over: overNum, ballInOver, legal,
    batterId: striker.npcId, batterName: striker.name, bowlerId: bowler.npcId, bowlerName: bowler.name,
    outcome, runs, isWicket, isBoundary, commentary, physics,
  };
  match.lastBall = ev;
  match.commentary.unshift(commentary);
  if (match.commentary.length > 24) match.commentary.pop();

  if (legal && inn.legalBalls % 6 === 0 && inn.legalBalls < inn.maxBalls) {
    [inn.strikerId, inn.nonStrikerId] = [inn.nonStrikerId, inn.strikerId];
    inn.currentBowlerId = pickNextBowler(inn, match.inningsNum >= 3, MAX_BOWLER_OVERS[match.fixture.format]);
  }
  advanceInningsIfDone(match, coachPlans);
  return ev;
}

function advanceInningsIfDone(match: LiveMatchState, coachPlans?: Partial<Record<TeamId, CoachPlan>>): void {
  const inn = match.innings;
  const maxW = match.inningsNum >= 3 ? 2 : WICKETS_ALL_OUT;
  if (!(inn.wickets >= maxW || inn.legalBalls >= inn.maxBalls || (inn.target !== null && inn.runs >= inn.target))) return;
  inn.completed = true;
  const summary = `${teamName(inn.team)} ${inn.runs}/${inn.wickets} (${formatOvers(inn.legalBalls)})`;

  if (match.inningsNum === 1) {
    match.firstInningsRuns = inn.runs; match.prevInningsSummary = summary;
    match.innings = createInnings(inn.bowlingTeam, inn.team, match.players, inn.maxBalls, inn.runs + 1, coachPlans?.[inn.bowlingTeam], coachPlans?.[inn.team]);
    match.inningsNum = 2;
    match.inningsBreakHoursLeft = 0.5;
    match.fixture.phase = 'innings_break';
    match.commentary.unshift(`Innings break (30 min): ${summary}. Target ${inn.runs + 1}.`);
  } else if (match.inningsNum === 2) {
    match.secondInningsRuns = inn.runs;
    if (inn.runs > match.firstInningsRuns) finishMatch(match, inn.team, `${teamName(inn.team)} won by ${WICKETS_ALL_OUT - inn.wickets} wkts`);
    else if (inn.runs < match.firstInningsRuns) finishMatch(match, inn.bowlingTeam, `${teamName(inn.bowlingTeam)} won by ${match.firstInningsRuns - inn.runs} runs`);
    else {
      match.superOverPlayed = true; match.fixture.superOver = true;
      match.prevInningsSummary = `TIED (${match.firstInningsRuns})`;
      match.innings = createInnings(inn.team, inn.bowlingTeam, match.players, 6, null, coachPlans?.[inn.team], coachPlans?.[inn.bowlingTeam]);
      match.inningsNum = 3;
      match.commentary.unshift('Scores tied! Starting SUPER OVER.');
    }
  } else if (match.inningsNum === 3) {
    match.innings = createInnings(inn.bowlingTeam, inn.team, match.players, 6, inn.runs + 1, coachPlans?.[inn.bowlingTeam], coachPlans?.[inn.team]);
    match.inningsNum = 4;
    match.commentary.unshift(`Super Over break: Target ${inn.runs + 1}.`);
  } else {
    const winTeam: TeamId = inn.runs >= (inn.target ?? 1) ? inn.team : inn.bowlingTeam;
    finishMatch(match, winTeam, `${teamName(winTeam)} won Super Over!`);
  }
}

function finishMatch(match: LiveMatchState, winner: TeamId, resultText: string): void {
  const inn = match.innings;
  match.fixture.phase = 'completed'; match.fixture.winner = winner; match.fixture.resultText = resultText;
  match.fixture.scoreSummary = match.superOverPlayed
    ? `${match.prevInningsSummary} • ${resultText}`
    : `${match.prevInningsSummary} | ${teamName(inn.team)} ${inn.runs}/${inn.wickets}`;
  match.commentary.unshift(`RESULT: ${resultText}`);
}
