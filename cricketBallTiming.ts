// cricketBallTiming.ts — Shared ball-release, bounce, bat-hit, flight, and umpire-signal timing curve
import type { DeliveryPhysics } from './cricketEconomyTypes';

export type DeliveryPhase = 'idle' | 'runup' | 'delivery' | 'bounce_to_bat' | 'flight' | 'signal';

export const DELIVERY_TOTAL_SEC = 2.6;
export const RELEASE_T = 0.24;
export const BOUNCE_T = 0.50;
export const BAT_HIT_T = 0.64;
export const SIGNAL_T = 0.88;

export interface BallTimingState {
  phase: DeliveryPhase;
  t: number;
  phaseT: number;
}

export function deriveBallTimingState(elapsed: number, totalDur = DELIVERY_TOTAL_SEC): BallTimingState {
  const t = Math.max(0, Math.min(1, elapsed / totalDur));
  if (t < RELEASE_T) return { phase: 'runup', t, phaseT: t / RELEASE_T };
  if (t < BOUNCE_T) return { phase: 'delivery', t, phaseT: (t - RELEASE_T) / (BOUNCE_T - RELEASE_T) };
  if (t < BAT_HIT_T) return { phase: 'bounce_to_bat', t, phaseT: (t - BOUNCE_T) / (BAT_HIT_T - BOUNCE_T) };
  if (t < SIGNAL_T) return { phase: 'flight', t, phaseT: (t - BAT_HIT_T) / (SIGNAL_T - BAT_HIT_T) };
  return { phase: 'signal', t, phaseT: (t - SIGNAL_T) / (1 - SIGNAL_T) };
}

export function computeBallWorldPos(
  timing: BallTimingState,
  cur: DeliveryPhysics,
  cx: number,
  cz: number,
  loftMul = 1,
): { x: number; y: number; z: number; visible: boolean } {
  if (timing.phase === 'runup') {
    const z = (cz - 16.4) + timing.phaseT * 4.2;
    return { x: cx - 0.88, y: 1.55 + Math.sin(timing.phaseT * Math.PI * 3) * 0.14, z, visible: true };
  }
  if (timing.phase === 'delivery') {
    const f = timing.phaseT;
    return {
      x: cx - 0.9 + (cur.pitchX + 0.9) * f + Math.sin(f * Math.PI) * cur.swing,
      y: 2.08 * (1 - f) + 0.11 + Math.sin(f * Math.PI) * 0.35 * loftMul,
      z: (cz - 12.2) + (cz + cur.pitchZ - (cz - 12.2)) * f,
      visible: true,
    };
  }
  if (timing.phase === 'bounce_to_bat') {
    const f = timing.phaseT;
    return {
      x: cx + cur.pitchX * (1 - f) + Math.sin(f * Math.PI) * cur.spin * 0.5,
      y: 0.11 + cur.bounce * f + Math.sin(f * Math.PI) * 0.24,
      z: cz + cur.pitchZ + (cz + 8.8 - (cz + cur.pitchZ)) * f,
      visible: true,
    };
  }
  const f = Math.min(1, (timing.t - BAT_HIT_T) / (1 - BAT_HIT_T));
  return {
    x: cx + cur.shotX * f,
    y: Math.max(0.11, 0.78 * (1 - f) + Math.sin(f * Math.PI) * cur.loft * loftMul),
    z: cz + 8.8 + cur.shotZ * f,
    visible: true,
  };
}
