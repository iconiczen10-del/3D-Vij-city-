// cricketFieldSpots.ts — Match-day and non-match-day field, dugout, dressing-room, umpire & staff positions
import { STADIUM_CENTER } from './cricketConfig';
import type { CricketDirective, LiveMatchState, MatchPhase } from './cricketMatchTypes';
import { umpireSignalToPose, type DeliveryPhase } from './cricketPoses';
import { DRESSING_ROOMS, PRACTICE_NETS_SPOTS, TICKET_STAFF_SPOT } from './cricketRoutes';
import type { NpcAgent } from './npcTypes';

export const PLAYERS_ARRIVAL_HOUR = 14.0;

export function getStaffMatchSpot(npc: NpcAgent, idx: number, closing: boolean): CricketDirective {
  const cx = STADIUM_CENTER.x;
  const cz = STADIUM_CENTER.z;
  if (npc.occupation === 'Ticket Staff') {
    return {
      role: 'staff', activity: 'cricket_duty', targetX: TICKET_STAFF_SPOT.x, targetZ: TICKET_STAFF_SPOT.z,
      targetY: 0, targetYaw: Math.PI, cricketPose: 'ticket_desk', routeKind: 'direct',
      reason: closing ? 'Closing ticket booth counter' : 'Selling match tickets at window',
    };
  }
  if (npc.occupation === 'Ground Staff') {
    return {
      role: 'staff', activity: 'cricket_duty', targetX: closing ? DRESSING_ROOMS.equipment.doorX : cx + 22,
      targetZ: closing ? DRESSING_ROOMS.equipment.doorZ : cz + 26, targetY: 0, targetYaw: -2.2,
      cricketPose: 'ground_work', routeKind: 'direct',
      reason: closing ? 'Locking up pitch equipment' : 'Preparing pitch and boundary rope',
    };
  }
  if (npc.occupation === 'Bakery Owner') {
    return {
      role: 'staff', activity: 'cricket_duty', targetX: cx + 22, targetZ: 109.2,
      targetY: 0, targetYaw: Math.PI, cricketPose: 'ticket_desk', routeKind: 'direct',
      reason: closing ? 'Closing stadium food booth' : 'Serving snacks at stadium food stall',
    };
  }
  if (npc.occupation === 'Board Chairman') {
    return {
      role: 'staff', activity: 'cricket_duty', targetX: cx + 16.5, targetZ: cz - 31.0,
      targetY: 0, targetYaw: 0.4, cricketPose: 'staff_watch', routeKind: 'tunnel',
      reason: 'Attending fixture as Board Chairman',
    };
  }
  const offset = npc.occupation === 'Head Coach' ? -18.5 : idx % 2 === 0 ? -20.5 : 20.5;
  return {
    role: 'staff', activity: 'cricket_duty', targetX: cx + offset, targetZ: cz - 27.5,
    targetY: 0, targetYaw: 0, cricketPose: 'staff_watch', routeKind: 'tunnel',
    reason: closing ? 'Wrapping up match-day operations' : `${npc.occupation} on match duty`,
  };
}

export function getPlayerMatchSpot(
  npc: NpcAgent, indexInTeam: number, hour: number, phase: MatchPhase, match: LiveMatchState | null, deliveryPhase: DeliveryPhase = 'idle',
): CricketDirective {
  const cx = STADIUM_CENTER.x;
  const cz = STADIUM_CENTER.z;
  const isFalcon = npc.occupation.startsWith('Falcons ');
  const room = isFalcon ? DRESSING_ROOMS.falcons : DRESSING_ROOMS.titans;
  const isCaptain = npc.occupation.includes('(C)');

  if (phase === 'players_arrival' || (hour >= PLAYERS_ARRIVAL_HOUR && hour < 14.5) || phase === 'closing') {
    return {
      role: 'player', activity: 'cricket_duty', targetX: room.doorX + (indexInTeam - 1.5) * 0.95,
      targetZ: room.doorZ - 1.6, targetY: 0, targetYaw: Math.PI, cricketPose: 'change_clothes', routeKind: 'tunnel',
      reason: phase === 'closing' ? 'At locker changing back into street clothes' : 'Opening locker & padding up in dressing room',
    };
  }
  if (phase === 'post_match') {
    return {
      role: 'player', activity: 'cricket_duty', targetX: cx + (isFalcon ? -1.1 : 1.1),
      targetZ: cz - 2 + indexInTeam * 1.6, targetY: 0, targetYaw: isFalcon ? Math.PI / 2 : -Math.PI / 2,
      cricketPose: 'handshake', routeKind: 'tunnel', reason: 'Post-match handshake at the pitch',
    };
  }
  if (phase === 'toss') {
    if (isCaptain) {
      return {
        role: 'player', activity: 'cricket_duty', targetX: cx + (isFalcon ? -1.0 : 1.0),
        targetZ: cz, targetY: 0, targetYaw: isFalcon ? Math.PI / 2 : -Math.PI / 2,
        cricketPose: 'staff_watch', routeKind: 'tunnel', reason: 'At the pitch for the coin toss',
      };
    }
    return {
      role: 'player', activity: 'cricket_duty', targetX: cx + (isFalcon ? -19 : 19) + (indexInTeam % 2) * 1.8,
      targetZ: cz - 25.5, targetY: 0, targetYaw: 0, cricketPose: 'warmup_stretch', routeKind: 'tunnel', reason: 'Warming up before the toss',
    };
  }
  if (phase === 'warmup' || phase === 'gate_open' || phase === 'delayed' || phase === 'rain_delay' || !match) {
    return {
      role: 'player', activity: 'cricket_duty', targetX: cx + (isFalcon ? -20 : 20) + (indexInTeam % 2) * 2.1,
      targetZ: cz - 22 + Math.floor(indexInTeam / 2) * 2.4, targetY: 0, targetYaw: isFalcon ? 0.35 : -0.35,
      cricketPose: phase === 'rain_delay' ? 'staff_watch' : 'warmup_stretch', routeKind: 'tunnel',
      reason: phase === 'delayed' ? 'Waiting for delayed match start' : phase === 'rain_delay' ? 'Waiting out rain near pavilion' : 'Warming up for match',
    };
  }
  const inn = match.innings;
  if (npc.id === inn.strikerId) {
    const pose = deliveryPhase === 'bounce_to_bat' || deliveryPhase === 'flight' ? 'bat_shot' : 'bat_stance';
    return { role: 'player', activity: 'cricket_duty', targetX: cx, targetZ: cz + 8.8, targetY: 0, targetYaw: Math.PI, cricketPose: pose, routeKind: 'tunnel', reason: 'Batting on strike' };
  }
  if (npc.id === inn.nonStrikerId) {
    return { role: 'player', activity: 'cricket_duty', targetX: cx + 1.5, targetZ: cz - 8.6, targetY: 0, targetYaw: 0, cricketPose: deliveryPhase === 'flight' ? 'bat_run' : 'bat_stance', routeKind: 'tunnel', reason: 'Batting at non-striker end' };
  }
  if (npc.id === inn.currentBowlerId) {
    const pose = deliveryPhase === 'runup' ? 'bowl_runup' : deliveryPhase === 'delivery' ? 'bowl_release' : 'field_walk';
    return { role: 'player', activity: 'cricket_duty', targetX: cx - 1.2, targetZ: cz - 14.5, targetY: 0, targetYaw: 0, cricketPose: pose, routeKind: 'tunnel', reason: 'Bowling the current over' };
  }
  if (inn.bowlingTeam === (isFalcon ? 'falcons' : 'titans')) {
    if (npc.occupation.includes('Keeper')) {
      return { role: 'player', activity: 'cricket_duty', targetX: cx, targetZ: cz + 13.8, targetY: 0, targetYaw: Math.PI, cricketPose: 'keeper_crouch', routeKind: 'tunnel', reason: 'Keeping wicket' };
    }
    const sp = [[18, 4], [-18, 4], [14, -12], [-14, -12]][indexInTeam % 4];
    const fPose = deliveryPhase === 'flight' ? (indexInTeam % 2 === 0 ? 'field_run' : 'field_throw') : 'field_walk';
    return { role: 'player', activity: 'cricket_duty', targetX: cx + sp[0], targetZ: cz + sp[1], targetY: 0, targetYaw: Math.atan2(-sp[0], -sp[1]), cricketPose: fPose, routeKind: 'tunnel', reason: 'Fielding during live match' };
  }
  return {
    role: 'player', activity: 'cricket_duty', targetX: cx + (isFalcon ? -18.5 : 18.5) + (indexInTeam % 2) * 1.8,
    targetZ: cz - 26.5, targetY: 0, targetYaw: 0,
    cricketPose: match.lastBall?.isBoundary || match.lastBall?.isWicket ? 'celebrate' : 'staff_watch',
    routeKind: 'tunnel', reason: 'Waiting in team dugout',
  };
}

export function getUmpireMatchSpot(index: number, phase: MatchPhase, match: LiveMatchState | null, deliveryPhase: DeliveryPhase): CricketDirective {
  const cx = STADIUM_CENTER.x;
  const cz = STADIUM_CENTER.z;
  const isMain = index % 2 === 0;
  if (phase === 'toss') {
    return { role: 'umpire', activity: 'cricket_duty', targetX: cx + (isMain ? 0 : 1.4), targetZ: cz + (isMain ? -1.4 : 1.2), targetY: 0, targetYaw: 0, cricketPose: 'umpire_stand', routeKind: 'tunnel', reason: 'Supervising the toss' };
  }
  if (phase === 'post_match') {
    return { role: 'umpire', activity: 'cricket_duty', targetX: cx + (isMain ? -0.4 : 0.4), targetZ: cz - 4.0, targetY: 0, targetYaw: 0, cricketPose: 'handshake', routeKind: 'tunnel', reason: 'Post-match handshake' };
  }
  const sigPose = isMain && deliveryPhase === 'signal' && match?.lastBall?.physics?.signal
    ? umpireSignalToPose(match.lastBall.physics.signal) : 'umpire_stand';
  return {
    role: 'umpire', activity: 'cricket_duty', targetX: isMain ? cx + 0.5 : cx - 14.5, targetZ: isMain ? cz - 12.2 : cz + 8.5,
    targetY: 0, targetYaw: isMain ? 0 : Math.PI / 2, cricketPose: sigPose, routeKind: 'tunnel',
    reason: isMain ? 'Umpiring at bowler end' : 'Umpiring at square leg',
  };
}

export function getNonMatchNetDirective(index: number, npc: NpcAgent): CricketDirective {
  const spot = PRACTICE_NETS_SPOTS[index % PRACTICE_NETS_SPOTS.length];
  return {
    role: 'player', activity: 'cricket_duty', targetX: spot.x, targetZ: spot.z, targetY: 0, targetYaw: spot.yaw,
    cricketPose: npc.occupation.includes('Bowler') ? 'bowl_runup' : index % 2 === 0 ? 'bat_stance' : 'warmup_stretch',
    routeKind: 'direct', reason: 'Training at practice nets',
  };
}
