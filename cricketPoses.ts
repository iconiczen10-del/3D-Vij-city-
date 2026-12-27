// cricketPoses.ts — Real articulated cricket animations (zero office/laptop animations!)
import type { UmpireSignal } from './cricketEconomyTypes';
import type { NpcRig } from './npcModel';
import type { NpcAgent } from './npcTypes';

export {
  BAT_HIT_T,
  BOUNCE_T,
  computeBallWorldPos,
  DELIVERY_TOTAL_SEC,
  deriveBallTimingState,
  RELEASE_T,
  SIGNAL_T,
  type BallTimingState,
  type DeliveryPhase,
} from './cricketBallTiming';

export type CricketPoseName =
  | 'bat_stance' | 'bat_shot' | 'bat_run' | 'bowl_runup' | 'bowl_release'
  | 'keeper_crouch' | 'field_walk' | 'field_run' | 'field_dive' | 'field_catch' | 'field_throw'
  | 'warmup_stretch' | 'celebrate' | 'handshake' | 'change_clothes'
  | 'umpire_signal_four' | 'umpire_signal_six' | 'umpire_signal_out'
  | 'umpire_signal_wide' | 'umpire_signal_noball' | 'umpire_stand'
  | 'staff_watch' | 'ticket_desk' | 'ground_work' | 'seat_clap';

export function umpireSignalToPose(sig: UmpireSignal): CricketPoseName {
  if (sig === 'four') return 'umpire_signal_four';
  if (sig === 'six') return 'umpire_signal_six';
  if (sig === 'out') return 'umpire_signal_out';
  if (sig === 'wide') return 'umpire_signal_wide';
  if (sig === 'noball') return 'umpire_signal_noball';
  return 'umpire_stand';
}

/** Applies authentic cricket animations — NEVER uses hunched office/laptop typing motion. */
export function applyCricketPose(rig: NpcRig, npc: NpcAgent, pose: CricketPoseName, elapsedSec: number): void {
  const ph = elapsedSec * 2.4 + npc.aiTickOffset;
  if (pose === 'bat_stance') {
    rig.body.position.y = -0.06; rig.body.rotation.x = 0.2; rig.body.rotation.y = -0.35;
    rig.leftLeg.rotation.x = -0.26; rig.rightLeg.rotation.x = 0.22;
    rig.leftArm.rotation.x = -0.52; rig.rightArm.rotation.x = -0.45;
    rig.rightArm.rotation.z = -0.24; rig.head.rotation.y = 0.34;
    return;
  }
  if (pose === 'bat_shot') {
    const sw = Math.sin(Math.min(1, (elapsedSec * 3.8) % 1) * Math.PI);
    rig.body.rotation.y = -0.45 + sw * 0.95; rig.body.rotation.x = 0.16;
    rig.rightArm.rotation.x = -1.65 + sw * 1.45; rig.leftArm.rotation.x = -1.42 + sw * 1.15;
    rig.leftLeg.rotation.x = -0.42; rig.rightLeg.rotation.x = 0.3;
    return;
  }
  if (pose === 'bat_run' || pose === 'field_run' || pose === 'bowl_runup') {
    const s = Math.sin(ph * 3.8) * (pose === 'bowl_runup' ? 0.85 : 0.72);
    rig.leftLeg.rotation.x = s; rig.rightLeg.rotation.x = -s;
    rig.leftArm.rotation.x = -s * 0.85 - 0.35; rig.rightArm.rotation.x = s * 0.85 - 0.35;
    rig.body.rotation.x = 0.2; rig.body.position.y = Math.abs(Math.sin(ph * 3.8)) * 0.08;
    return;
  }
  if (pose === 'bowl_release') {
    rig.rightArm.rotation.x = -2.95 + Math.sin(elapsedSec * 6.5) * 0.32;
    rig.leftArm.rotation.x = -1.1; rig.body.rotation.x = 0.28;
    rig.leftLeg.rotation.x = -0.55; rig.rightLeg.rotation.x = 0.52;
    return;
  }
  if (pose === 'keeper_crouch') {
    rig.body.position.y = -0.18; rig.body.rotation.x = 0.36;
    rig.leftLeg.rotation.x = -0.95; rig.rightLeg.rotation.x = -0.95;
    rig.leftArm.rotation.x = -0.82; rig.rightArm.rotation.x = -0.82;
    rig.leftArm.rotation.z = 0.2; rig.rightArm.rotation.z = -0.2;
    return;
  }
  if (pose === 'field_dive') {
    rig.body.position.y = -0.15; rig.body.rotation.z = 0.78;
    rig.rightArm.rotation.x = -1.6; rig.leftArm.rotation.x = -0.8;
    return;
  }
  if (pose === 'field_catch') {
    rig.leftArm.rotation.x = -1.95; rig.rightArm.rotation.x = -1.95;
    rig.leftArm.rotation.z = 0.14; rig.rightArm.rotation.z = -0.14;
    return;
  }
  if (pose === 'field_throw') {
    rig.rightArm.rotation.x = -2.4 + Math.sin(ph * 3.5) * 0.55;
    rig.body.rotation.y = 0.35; rig.leftLeg.rotation.x = -0.35;
    return;
  }
  if (pose === 'warmup_stretch') {
    const w = Math.sin(ph * 1.4);
    rig.leftArm.rotation.x = -2.4 + w * 0.45; rig.rightArm.rotation.x = -2.4 - w * 0.45;
    rig.body.rotation.z = w * 0.16; rig.leftLeg.rotation.x = w * 0.18;
    return;
  }
  if (pose === 'celebrate' || pose === 'umpire_signal_six') {
    rig.body.position.y = Math.abs(Math.sin(ph * 2.4)) * (pose === 'celebrate' ? 0.08 : 0.0);
    rig.leftArm.rotation.x = -2.85; rig.rightArm.rotation.x = -2.85;
    rig.leftArm.rotation.z = 0.18; rig.rightArm.rotation.z = -0.18;
    return;
  }
  if (pose === 'umpire_signal_out') { rig.rightArm.rotation.x = -2.95; rig.leftArm.rotation.x = -0.12; return; }
  if (pose === 'umpire_signal_four') { rig.rightArm.rotation.z = -1.45; rig.rightArm.rotation.y = Math.sin(ph * 4.0) * 0.75; return; }
  if (pose === 'umpire_signal_wide') { rig.leftArm.rotation.z = 1.52; rig.rightArm.rotation.z = -1.52; return; }
  if (pose === 'umpire_signal_noball') { rig.rightArm.rotation.z = -1.52; return; }
  if (pose === 'handshake') { rig.rightArm.rotation.x = -1.05 + Math.sin(ph * 3.0) * 0.12; rig.body.rotation.x = 0.08; return; }
  if (pose === 'change_clothes') { rig.leftArm.rotation.x = -0.9 + Math.sin(ph * 2.2) * 0.35; rig.rightArm.rotation.x = -0.8 - Math.cos(ph * 2.2) * 0.35; return; }
  if (pose === 'ground_work') { rig.body.rotation.x = 0.18; rig.leftArm.rotation.x = -0.78 + Math.sin(ph * 2.0) * 0.25; rig.rightArm.rotation.x = -0.92 + Math.sin(ph * 2.0) * 0.25; return; }
  if (pose === 'ticket_desk') {
    rig.body.position.set(0, -0.12, -0.04); rig.leftLeg.rotation.x = -1.48; rig.rightLeg.rotation.x = -1.48;
    rig.rightArm.rotation.x = -0.68 + Math.sin(ph * 1.4) * 0.18; return;
  }
  if (pose === 'seat_clap') {
    rig.body.position.set(0, -0.12, -0.04); rig.leftLeg.rotation.x = -1.48; rig.rightLeg.rotation.x = -1.48;
    const clap = Math.abs(Math.sin(ph * 4.5)) * 0.25;
    rig.leftArm.rotation.x = -1.1; rig.rightArm.rotation.x = -1.1;
    rig.leftArm.rotation.z = -0.15 + clap; rig.rightArm.rotation.z = 0.15 - clap; return;
  }
  rig.head.rotation.y = Math.sin(ph * 0.5) * 0.16;
  rig.leftArm.rotation.z = 0.06; rig.rightArm.rotation.z = -0.06;
}
