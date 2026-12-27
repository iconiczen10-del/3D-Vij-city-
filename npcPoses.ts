// npcPoses.ts — Expressive distance-LOD pose animator for citizen work, sleep, sitting, jogging, stumble, and cricket
import { applyCricketPose, type CricketPoseName } from './cricketPoses';
import { isPointInsideStadiumPrecinct } from './cricketRoutes';
import type { NpcRig } from './npcModel';
import type { NpcAgent, NpcPose } from './npcTypes';

function resetBody(rig: NpcRig): void {
  rig.body.position.set(0, 0, 0); rig.body.rotation.set(0, 0, 0);
  rig.head.rotation.set(0, 0, 0);
  rig.leftArm.rotation.set(0, 0, 0); rig.rightArm.rotation.set(0, 0, 0);
  rig.leftLeg.rotation.set(0, 0, 0); rig.rightLeg.rotation.set(0, 0, 0);
}

function isPlayerOrUmp(occ: string): boolean {
  return occ.startsWith('Falcons ') || occ.startsWith('Titans ') || occ === 'Umpire';
}

/** Infers the visual rig pose from live citizen activity, movement, and stumble state (NEVER 'work' for cricket). */
export function resolveNpcPose(npc: NpcAgent): NpcPose {
  if ((npc.stumbleTimer ?? 0) > 0) return 'stumble';
  if (npc.activity === 'flee') return 'flee';
  if (npc.isMoving) return npc.activity === 'jog' ? 'jog' : 'walk';
  const forbidOffice = isPlayerOrUmp(npc.occupation) || isPointInsideStadiumPrecinct(npc.x, npc.z) || npc.activity === 'cricket_duty';
  if (npc.pose && !(forbidOffice && npc.pose === 'work')) return npc.pose;
  const map: Partial<Record<NpcAgent['activity'], NpcPose>> = {
    sleep: 'sleep', sit_bench: 'sit', spectate: 'sit', work: forbidOffice ? 'stand' : 'work',
    cricket_duty: 'stand', eat: 'eat', shop: 'shop', socialize: 'chat', jog: 'jog', stumble: 'stumble',
  };
  return map[npc.activity] ?? 'stand';
}

/** Applies articulated pose transforms with distance-based animation LOD (>38m reduced, >75m transform only). */
export function applyNpcPose(rig: NpcRig, npc: NpcAgent, elapsedSec: number, distSq: number): void {
  rig.root.position.set(npc.x, npc.y, npc.z); rig.root.rotation.y = npc.yaw;
  if (distSq > 75 * 75) return;
  const pose = resolveNpcPose(npc); const fullLod = distSq < 38 * 38;
  const phase = elapsedSec * 2.1 + npc.aiTickOffset;
  resetBody(rig);
  if (!npc.isMoving && npc.cricketPose && (npc.activity === 'cricket_duty' || npc.activity === 'spectate' || isPlayerOrUmp(npc.occupation))) {
    applyCricketPose(rig, npc, npc.cricketPose as CricketPoseName, elapsedSec); return;
  }
  if (pose === 'sleep') {
    // Lie flat on top of bed mattress/blanket; head rests toward pillow (-Z)
    rig.body.position.set(0, 0.14, 0.78);
    rig.body.rotation.x = -Math.PI / 2;
    rig.body.position.y += Math.sin(phase * 0.55) * 0.012;
    if (fullLod) {
      rig.leftArm.rotation.z = 0.16;
      rig.rightArm.rotation.z = -0.16;
      rig.leftArm.rotation.x = -0.18;
      rig.rightArm.rotation.x = -0.22;
      rig.head.rotation.z = Math.sin(phase * 0.3) * 0.12;
    }
    return;
  }

  if (pose === 'sit') {
    // Lower hip onto bench/chair seat (top ~0.505m) with legs bent forward (+Z)
    rig.body.position.set(0, -0.12, -0.04);
    rig.leftLeg.rotation.x = -1.48;
    rig.rightLeg.rotation.x = -1.48;
    if (fullLod) {
      rig.leftArm.rotation.x = -0.42;
      rig.rightArm.rotation.x = -0.42;
      rig.leftArm.rotation.z = 0.08;
      rig.rightArm.rotation.z = -0.08;
      rig.head.rotation.y = Math.sin(phase * 0.5) * 0.22;
      rig.body.position.y += Math.sin(phase * 0.8) * 0.01;
    }
    return;
  }

  if (pose === 'stumble') {
    const dirX = npc.stumbleDirX ?? 0;
    const dirZ = npc.stumbleDirZ ?? 1;
    const cosY = Math.cos(-npc.yaw);
    const sinY = Math.sin(-npc.yaw);
    const lx = dirX * cosY + dirZ * sinY;
    const lz = -dirX * sinY + dirZ * cosY;
    const mag = Math.min(1, Math.max(0.25, (npc.stumbleTimer ?? 0.4) * 1.4));
    rig.body.rotation.x = lz * 0.36 * mag;
    rig.body.rotation.z = -lx * 0.34 * mag;
    rig.leftArm.rotation.z = 0.82 * mag;
    rig.rightArm.rotation.z = -0.82 * mag;
    rig.leftArm.rotation.x = -0.55;
    rig.rightArm.rotation.x = -0.35;
    rig.leftLeg.rotation.x = -0.3;
    rig.rightLeg.rotation.x = 0.35;
    return;
  }

  if (pose === 'jog' || pose === 'flee') {
    const amp = pose === 'flee' ? 0.92 : 0.78;
    const swing = Math.sin(npc.walkPhase * (pose === 'flee' ? 1.4 : 1.15)) * amp;
    rig.leftLeg.rotation.x = swing;
    rig.rightLeg.rotation.x = -swing;
    rig.body.rotation.x = pose === 'flee' ? 0.24 : 0.16;
    if (fullLod) {
      rig.leftArm.rotation.x = -swing * 0.95 - 0.55;
      rig.rightArm.rotation.x = swing * 0.95 - 0.55;
      rig.body.position.y = Math.abs(Math.sin(npc.walkPhase * 1.15)) * 0.085;
      rig.head.rotation.y = pose === 'flee' ? Math.sin(phase * 3.1) * 0.28 : 0;
    }
    return;
  }

  if (pose === 'walk') {
    const swing = Math.sin(npc.walkPhase) * 0.54;
    rig.leftLeg.rotation.x = swing;
    rig.rightLeg.rotation.x = -swing;
    if (fullLod) {
      rig.leftArm.rotation.x = -swing * 0.72;
      rig.rightArm.rotation.x = swing * 0.72;
      rig.body.position.y = Math.abs(Math.sin(npc.walkPhase)) * 0.04;
    }
    return;
  }

  if (!fullLod) return;
  rig.body.position.y = Math.sin(phase) * 0.015;

  if (pose === 'work') {
    rig.body.rotation.x = 0.08;
    rig.leftArm.rotation.x = -1.12 + Math.sin(phase * 4.4) * 0.16;
    rig.rightArm.rotation.x = -1.12 + Math.cos(phase * 4.9) * 0.16;
    rig.head.rotation.x = 0.16 + Math.sin(phase * 0.8) * 0.05;
    rig.head.rotation.y = Math.sin(phase * 0.6) * 0.12;
  } else if (pose === 'eat') {
    const lift = Math.max(0, Math.sin(phase * 1.8));
    rig.rightArm.rotation.x = -0.65 - lift * 0.85;
    rig.leftArm.rotation.x = -0.45;
    rig.head.rotation.x = lift * 0.14;
  } else if (pose === 'shop') {
    rig.rightArm.rotation.x = -0.7 + Math.sin(phase * 1.3) * 0.28;
    rig.leftArm.rotation.x = -0.22;
    rig.head.rotation.y = Math.sin(phase * 0.85) * 0.34;
  } else if (pose === 'chat') {
    rig.rightArm.rotation.x = -0.82 + Math.sin(phase * 2.5) * 0.36;
    rig.leftArm.rotation.x = -0.45 + Math.cos(phase * 2.1) * 0.24;
    rig.head.rotation.y = Math.sin(phase * 1.1) * 0.2;
    rig.head.rotation.x = Math.sin(phase * 1.7) * 0.06;
  } else {
    rig.head.rotation.y = Math.sin(phase * 0.5) * 0.14;
  }
}
