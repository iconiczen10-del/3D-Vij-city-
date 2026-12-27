// cricketReadiness.ts — Match readiness check ensuring both teams and both umpires are physically present before play starts
import { STADIUM_CENTER } from './cricketConfig';
import { isCricketPlayer } from './cricketNpcBrain';
import { TICKET_STAFF_SPOT } from './cricketRoutes';
import type { NpcAgent } from './npcTypes';

export interface MatchReadiness {
  ready: boolean;
  falconsPresent: number;
  titansPresent: number;
  umpiresPresent: number;
  ticketStaffReady: boolean;
  lateReason: string | null;
}

const GROUND_RADIUS = 48;

export function checkMatchReadiness(npcs: NpcAgent[]): MatchReadiness {
  let falconsPresent = 0;
  let titansPresent = 0;
  let umpiresPresent = 0;
  let ticketStaffReady = false;
  const cx = STADIUM_CENTER.x;
  const cz = STADIUM_CENTER.z;

  for (const n of npcs) {
    if (n.occupation === 'Ticket Staff') {
      if (Math.hypot(n.x - TICKET_STAFF_SPOT.x, n.z - TICKET_STAFF_SPOT.z) <= 5.5) ticketStaffReady = true;
      continue;
    }
    const atGround = Math.hypot(n.x - cx, n.z - cz) <= GROUND_RADIUS && n.z >= 118;
    if (!atGround) continue;
    if (n.occupation.startsWith('Falcons ')) falconsPresent++;
    else if (n.occupation.startsWith('Titans ')) titansPresent++;
    else if (n.occupation === 'Umpire') umpiresPresent++;
  }

  const missing: string[] = [];
  if (falconsPresent < 4) missing.push(`${4 - falconsPresent}F`);
  if (titansPresent < 4) missing.push(`${4 - titansPresent}T`);
  if (umpiresPresent < 2) missing.push(`${2 - umpiresPresent}U`);
  const ready = missing.length === 0;
  const fullMissing: string[] = [];
  if (falconsPresent < 4) fullMissing.push(`${4 - falconsPresent} Falcon${4 - falconsPresent > 1 ? 's' : ''}`);
  if (titansPresent < 4) fullMissing.push(`${4 - titansPresent} Titan${4 - titansPresent > 1 ? 's' : ''}`);
  if (umpiresPresent < 2) fullMissing.push(`${2 - umpiresPresent} Umpire${2 - umpiresPresent > 1 ? 's' : ''}`);
  return {
    ready,
    falconsPresent,
    titansPresent,
    umpiresPresent,
    ticketStaffReady,
    lateReason: ready ? null : (fullMissing.length === 1 ? `Waiting: ${fullMissing[0]}` : `Waiting: ${missing.join(', ')} missing`),
  };
}

export function listMissingOnPitch(npcs: NpcAgent[]): string[] {
  const out: string[] = [];
  for (const n of npcs) {
    if (!isCricketPlayer(n) && n.occupation !== 'Umpire') continue;
    if (Math.hypot(n.x - STADIUM_CENTER.x, n.z - STADIUM_CENTER.z) > GROUND_RADIUS || n.z < 118) {
      out.push(`${n.name} (${n.occupation})`);
    }
  }
  return out;
}
