// cricketSimDirectives.ts — Populates active match-day, closing, and non-match-day training directives for all citizens
import { STADIUM_CENTER } from './cricketConfig';
import type { CricketDirective, LiveMatchState, MatchPhase } from './cricketMatchTypes';
import {
  computeDepartureHour, getNonMatchNetDirective, getPlayerMatchSpot, getStaffMatchSpot, getUmpireMatchSpot,
  isCricketPlayer, isCricketStaff, NON_MATCH_TRAIN_END, NON_MATCH_TRAIN_START,
  PLAYERS_ARRIVAL_HOUR, STAFF_ARRIVAL_HOUR, syncQueueAndSeatDirectives, UMPIRES_ARRIVAL_HOUR,
} from './cricketNpcBrain';
import type { DeliveryPhase } from './cricketPoses';
import { getQueuePosition, type TicketQueueState } from './cricketTicketQueue';
import type { StadiumRuntime } from './cricketTypes';
import type { NpcAgent } from './npcTypes';

export function populateCricketDirectives(
  npcs: NpcAgent[], stadium: StadiumRuntime | null, live: LiveMatchState | null,
  ticketQ: TicketQueueState, directives: Map<string, CricketDirective>,
  hour: number, phase: MatchPhase, isMatch: boolean, delPhase: DeliveryPhase,
): void {
  directives.clear();
  let fIdx = 0; let tIdx = 0; let uIdx = 0; let sIdx = 0; let netIdx = 0;
  if (isMatch && phase !== 'completed' && phase !== 'scheduled') {
    const closing = phase === 'closing';
    const force = phase === 'live' || phase === 'delayed' || phase === 'post_match' || closing;
    for (const n of npcs) {
      if (isCricketPlayer(n)) {
        const dep = computeDepartureHour(n, STADIUM_CENTER.x, STADIUM_CENTER.z - 28, PLAYERS_ARRIVAL_HOUR);
        if (hour >= dep || force) {
          directives.set(n.id, getPlayerMatchSpot(n, n.occupation.startsWith('Falcons ') ? fIdx++ : tIdx++, hour, phase, live, delPhase));
        }
      } else if (n.occupation === 'Umpire') {
        const dep = computeDepartureHour(n, STADIUM_CENTER.x, STADIUM_CENTER.z - 12, UMPIRES_ARRIVAL_HOUR);
        if (hour >= dep || force) directives.set(n.id, getUmpireMatchSpot(uIdx++, phase, live, delPhase));
      } else if (isCricketStaff(n)) {
        const dep = computeDepartureHour(n, STADIUM_CENTER.x, 120, STAFF_ARRIVAL_HOUR);
        if (hour >= dep || phase === 'live' || phase === 'delayed' || closing) directives.set(n.id, getStaffMatchSpot(n, sIdx++, closing));
      }
    }
    if (!closing && phase !== 'post_match') syncQueueAndSeatDirectives(stadium, live, ticketQ, directives, (id) => getQueuePosition(ticketQ, id));
    return;
  }
  if (!isMatch && hour >= NON_MATCH_TRAIN_START && hour < NON_MATCH_TRAIN_END) {
    for (const n of npcs) if (isCricketPlayer(n)) directives.set(n.id, getNonMatchNetDirective(netIdx++, n));
  }
}
