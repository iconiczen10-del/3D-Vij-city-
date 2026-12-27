// cricketMatchChecks.ts — Runtime Cricket Engine 1.1 audit for window.game.check()
import { isCricketPlayer } from './cricketNpcBrain';
import { isPointInsideStadiumPrecinct, isPointInPlayingOval } from './cricketRoutes';
import type { StadiumRuntime } from './cricketTypes';
import { resolveNpcPose } from './npcPoses';
import type { NpcAgent } from './npcTypes';
import { sampleStadiumStandY } from './stadiumElevation';
import type { ColliderBox } from './types';

export interface CricketMatchCheckReport {
  ok: boolean;
  geometryClips: string[];
  spectatorsOnField: string[];
  startedWithMissing: number;
  lateStartReason: string | null;
  officeAnimAtGround: string[];
  absentTicketsCharged: string[];
}

function insideBlockedBox(x: number, z: number, box: ColliderBox, pad = 0.05): boolean {
  return x > box.minX + pad && x < box.maxX - pad && z > box.minZ + pad && z < box.maxZ - pad;
}

export function runCricketMatchChecks(
  npcs: NpcAgent[],
  stadium: StadiumRuntime | null,
  auditData: { startedWithMissing: number; lateStartReason: string | null; absentTicketsCharged: string[] },
): CricketMatchCheckReport {
  const geometryClips: string[] = [];
  const spectatorsOnField: string[] = [];
  const officeAnimAtGround: string[] = [];

  const stadiumWalls = (stadium?.collidersBox ?? []).filter(
    (b) => b.kind === 'fence' && (b.id.startsWith('stand_') || b.id.startsWith('sight_') || b.id.startsWith('room_') || b.id.startsWith('booth_') || b.id.startsWith('stall_')),
  );

  for (const npc of npcs) {
    const isPlayerOrUmp = isCricketPlayer(npc) || npc.occupation === 'Umpire';
    const inPrecinct = isPointInsideStadiumPrecinct(npc.x, npc.z);

    // 1. Office/laptop animation forbidden at the ground AND for players/umpires anywhere
    if ((inPrecinct || isPlayerOrUmp) && resolveNpcPose(npc) === 'work') {
      officeAnimAtGround.push(`${npc.id}:${npc.occupation}`);
    }

    if (!inPrecinct) continue;

    // 2. Spectators never cross the playing field oval
    const isSpectator = npc.activity === 'spectate' || (npc.targetKind === 'stadium' && !isPlayerOrUmp && npc.occupation !== 'Ground Staff' && npc.occupation !== 'Ticket Staff' && npc.occupation !== 'Head Coach' && npc.occupation !== 'Team Physio' && npc.occupation !== 'Match Analyst' && npc.occupation !== 'Board Chairman');
    if (isSpectator && isPointInPlayingOval(npc.x, npc.z, 0.8)) {
      spectatorsOnField.push(`${npc.id}@(${npc.x.toFixed(1)},${npc.z.toFixed(1)})`);
      geometryClips.push(`field_clip:${npc.id}`);
    }

    // 3. Solid stand walls, rails, sight screens & booth walls
    for (const box of stadiumWalls) {
      if (insideBlockedBox(npc.x, npc.z, box, 0.08)) {
        geometryClips.push(`wall_clip:${npc.id}:${box.id}`);
        break;
      }
    }

    // 4. Correct height on every step and stand row
    const groundY = sampleStadiumStandY(npc.x, npc.z);
    if (groundY > 0.1 && Math.abs(npc.y - groundY) > 0.55) {
      geometryClips.push(`height_clip:${npc.id}:y=${npc.y.toFixed(2)}!=riser=${groundY.toFixed(2)}`);
    }
  }

  const ok =
    geometryClips.length === 0 &&
    spectatorsOnField.length === 0 &&
    auditData.startedWithMissing === 0 &&
    officeAnimAtGround.length === 0 &&
    auditData.absentTicketsCharged.length === 0;

  return {
    ok,
    geometryClips,
    spectatorsOnField,
    startedWithMissing: auditData.startedWithMissing,
    lateStartReason: auditData.lateStartReason,
    officeAnimAtGround,
    absentTicketsCharged: [...auditData.absentTicketsCharged],
  };
}
