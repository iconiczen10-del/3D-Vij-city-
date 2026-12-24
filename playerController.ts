// playerController.ts — First-person SimGod movement, look rotation, and input integration
import { PLAYER_RADIUS, resolveCollision } from './collision';
import type { TownPlan } from './types';

export const EYE_HEIGHT = 1.68;
export const WALK_SPEED = 5.0;
export const JOG_SPEED = 8.0;

export interface PlayerState {
  x: number;
  z: number;
  yaw: number;
  pitch: number;
  joyX: number;
  joyY: number;
  bobPhase: number;
  keys: Set<string>;
}

export function createPlayer(plan: TownPlan): PlayerState {
  return {
    x: plan.spawn.x,
    z: plan.spawn.z,
    yaw: plan.spawn.yaw,
    pitch: -0.02,
    joyX: 0,
    joyY: 0,
    bobPhase: 0,
    keys: new Set<string>(),
  };
}

export function applyLookDelta(p: PlayerState, dx: number, dy: number, sensitivity = 0.0046): void {
  p.yaw -= dx * sensitivity;
  p.pitch = Math.max(-1.28, Math.min(1.28, p.pitch - dy * sensitivity));
}

export function stepPlayer(p: PlayerState, plan: TownPlan, dt: number): { moved: boolean; collided: boolean } {
  let mx = p.joyX;
  let mz = p.joyY;
  if (p.keys.has('KeyW') || p.keys.has('ArrowUp')) mz -= 1;
  if (p.keys.has('KeyS') || p.keys.has('ArrowDown')) mz += 1;
  if (p.keys.has('KeyA') || p.keys.has('ArrowLeft')) mx -= 1;
  if (p.keys.has('KeyD') || p.keys.has('ArrowRight')) mx += 1;

  const mag = Math.hypot(mx, mz);
  if (mag < 0.04) return { moved: false, collided: false };
  if (mag > 1) { mx /= mag; mz /= mag; }

  const speed = p.keys.has('ShiftLeft') || p.keys.has('ShiftRight') ? JOG_SPEED : WALK_SPEED;
  const sin = Math.sin(p.yaw);
  const cos = Math.cos(p.yaw);
  // Camera forward at yaw=0 is (0, -1), right is (1, 0)
  const forward = -mz;
  const strafe = mx;
  const vx = (-sin * forward + cos * strafe) * speed;
  const vz = (-cos * forward - sin * strafe) * speed;

  const nx = p.x + vx * dt;
  const nz = p.z + vz * dt;
  const res = resolveCollision(plan, nx, nz, PLAYER_RADIUS);
  const movedDist = Math.hypot(res.x - p.x, res.z - p.z);
  p.x = res.x;
  p.z = res.z;
  if (movedDist > 0.002) p.bobPhase += dt * (speed > 6 ? 11.5 : 8.5) * Math.min(1, mag);
  return { moved: movedDist > 0.002, collided: res.collided };
}

export function getNearestDoor(plan: TownPlan, x: number, z: number, maxDist = 6.5) {
  let best: { id: string; name: string; category: string; dist: number; capacity: number } | null = null;
  for (const b of plan.buildings) {
    const d = Math.hypot(x - b.door.x, z - b.door.z);
    if (d <= maxDist && (!best || d < best.dist)) {
      best = { id: b.id, name: b.name, category: b.category, dist: Number(d.toFixed(2)), capacity: b.residentCapacity };
    }
  }
  return best;
}
