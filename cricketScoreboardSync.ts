// cricketScoreboardSync.ts — Syncs match phase, live score, late-start reason, queue, and attendance to scoreboard canvas
import { formatOvers } from './cricketMatchSetup';
import type { CricketRecordsState, LiveMatchState } from './cricketMatchTypes';
import type { StadiumRuntime } from './cricketTypes';

export function nextFixtureDay(fromDay: number): { dayIndex: number; weekday: 'Wed' | 'Sat' } {
  for (let d = fromDay; d <= fromDay + 7; d++) {
    const wd = d % 7;
    if (wd === 2) return { dayIndex: d, weekday: 'Wed' };
    if (wd === 5) return { dayIndex: d, weekday: 'Sat' };
  }
  return { dayIndex: fromDay + 2, weekday: 'Wed' };
}

export function syncCricketScoreboard(
  stadium: StadiumRuntime | null, live: LiveMatchState | null, records: CricketRecordsState,
  phase: string, lateReason: string | null, crowdCount: number, queueCount: number, hour: number, dayIndex: number, powerOnline: boolean,
): void {
  if (!stadium) return;
  if (live && live.fixture.phase !== 'completed') {
    const inn = live.innings;
    stadium.scoreboardState.title = `LIVE ${live.fixture.format} • ${live.fixture.weekday.toUpperCase()}`;
    stadium.scoreboardState.line1 = `${inn.team === 'falcons' ? 'FALCONS' : 'TITANS'} ${inn.runs}/${inn.wickets} (${formatOvers(inn.legalBalls)})`;
    stadium.scoreboardState.line2 = live.prevInningsSummary || (inn.target ? `TARGET ${inn.target}` : '1ST INNINGS');
    stadium.scoreboardState.line3 = (lateReason ?? live.lastBall?.commentary ?? 'MATCH IN PROGRESS').slice(0, 34);
    stadium.scoreboardState.status = live.fixture.phase === 'rain_delay' ? 'RAIN DELAY' : `CROWD: ${live.fixture.attendance} / 100`;
    if (hour >= 17.75 && powerOnline && !stadium.floodlightsOn) stadium.setFloodlights(true, true);
  } else if (phase === 'delayed' && lateReason) {
    stadium.scoreboardState.title = 'MATCH START DELAYED';
    stadium.scoreboardState.line1 = 'FALCONS  vs  TITANS';
    stadium.scoreboardState.line2 = lateReason.slice(0, 34);
    stadium.scoreboardState.line3 = `CROWD: ${crowdCount}/100  Q: ${queueCount}`;
    stadium.scoreboardState.status = 'WAITING FOR SQUADS';
  } else if (phase === 'post_match' && records.completed[0]) {
    const last = records.completed[0];
    stadium.scoreboardState.title = 'FULL TIME — HANDSHAKE';
    stadium.scoreboardState.line1 = last.resultText.slice(0, 30);
    stadium.scoreboardState.line2 = last.scoreSummary.slice(0, 34);
    stadium.scoreboardState.line3 = 'PLAYERS SHAKING HANDS';
    stadium.scoreboardState.status = `ATTENDANCE: ${last.attendance}`;
  } else if (phase === 'closing' && records.completed[0]) {
    const last = records.completed[0];
    stadium.scoreboardState.title = 'GROUND CLOSING';
    stadium.scoreboardState.line1 = last.resultText.slice(0, 30);
    stadium.scoreboardState.line2 = `NEXT: ${nextFixtureDay(dayIndex + 1).weekday} 17:00`;
    stadium.scoreboardState.line3 = 'CROWD EXITING VIA GATES';
    stadium.scoreboardState.status = 'THANK YOU FOR VISITING';
  } else if (phase !== 'idle' && phase !== 'scheduled' && hour < 17.5) {
    const label = phase === 'toss' ? 'COIN TOSS AT PITCH' : phase === 'gate_open' || phase === 'warmup' ? 'GATES OPEN • WARM-UP' : 'MATCH DAY PREP';
    stadium.scoreboardState.title = label;
    stadium.scoreboardState.line1 = 'FALCONS  vs  TITANS';
    stadium.scoreboardState.line2 = hour < 15 ? 'TICKETS OPEN: 15:00' : hour < 16.5 ? 'TOSS: 16:30  PLAY: 17:00' : 'PLAY STARTS: 17:00';
    stadium.scoreboardState.line3 = `SEATED: ${crowdCount}  QUEUE: ${queueCount}`;
    stadium.scoreboardState.status = hour >= 15 ? 'TICKET WINDOW OPEN' : 'SQUADS ARRIVING';
  } else if (records.completed[0]) {
    const last = records.completed[0];
    stadium.scoreboardState.title = `LAST: ${last.format} (${last.weekday})`;
    stadium.scoreboardState.line1 = last.resultText.slice(0, 30);
    stadium.scoreboardState.line2 = last.scoreSummary.slice(0, 34);
    stadium.scoreboardState.line3 = `NEXT: ${nextFixtureDay(dayIndex + 1).weekday} 17:00`;
    stadium.scoreboardState.status = `PLAYED: ${records.matchesPlayed} • CROWD ${last.attendance}`;
  }
  stadium.refreshScoreboard();
}
