// npcPhysics.ts — Solid citizen-vs-citizen and player-vs-citizen impulse physics, stumble, and wall clamping
import { clampToCityBounds } from './cityPerimeter';
import { PLAYER_RADIUS, resolveCollision } from './collision';
import type { NpcAgent } from './npcTypes';
import type { PlayerState } from './playerController';
import type { TownPlan } from './types';

export const NPC_RADIUS = 0.36;
export const NPC_MASS = 1.0;
const PLAYER_MASS = 1.35;

export function applyNpcImpulse(npc: NpcAgent, ix: number, iz: number, triggerStumble = false): void {
  npc.vx = (npc.vx ?? 0) + ix;
  npc.vz = (npc.vz ?? 0) + iz;
  const speed = Math.hypot(npc.vx, npc.vz);
  if (speed > 11) { const k = 11 / speed; npc.vx *= k; npc.vz *= k; }
  if (triggerStumble && speed > 1.2) {
    npc.stumbleTimer = Math.max(npc.stumbleTimer ?? 0, Math.min(1.15, 0.35 + speed * 0.09));
    npc.stumbleDirX = npc.vx / speed;
    npc.stumbleDirZ = npc.vz / speed;
    if (npc.activity !== 'flee') npc.pose = 'stumble';
  }
}

export function applyBlastImpulse(npc: NpcAgent, bx: number, bz: number, radius: number, strength: number): void {
  const dx = npc.x - bx;
  const dz = npc.z - bz;
  const d = Math.max(0.25, Math.hypot(dx, dz));
  if (d > radius) return;
  const falloff = 1 - d / radius;
  applyNpcImpulse(npc, (dx / d) * strength * (0.4 + falloff), (dz / d) * strength * (0.4 + falloff), true);
}

/** Runs bidirectional player-NPC push impulses, iterative NPC-NPC separation, and wall clamping. */
export function resolveNpcPhysics(
  npcs: NpcAgent[],
  player: PlayerState | null,
  plan: TownPlan,
  dtSec: number,
  playerVelX = 0,
  playerVelZ = 0,
): number {
  const dt = Math.min(0.05, Math.max(0, dtSec));
  const damping = Math.exp(-6.5 * dt);

  // 1. Integrate residual push/knockback velocities (clamped to walls & furniture)
  for (let i = 0; i < npcs.length; i++) {
    const n = npcs[i];
    if (n.stumbleTimer && n.stumbleTimer > 0) {
      n.stumbleTimer = Math.max(0, n.stumbleTimer - dt);
      if (n.stumbleTimer === 0 && n.pose === 'stumble') n.pose = 'stand';
    }
    const vx = n.vx ?? 0;
    const vz = n.vz ?? 0;
    if (Math.abs(vx) > 0.02 || Math.abs(vz) > 0.02) {
      // Waking a sleeping/seated NPC if shoved hard
      if (Math.hypot(vx, vz) > 1.4 && (n.pose === 'sleep' || n.pose === 'sit')) {
        n.pose = 'stumble'; n.seatKey = null; n.activity = 'stumble'; n.activityTimer = 0.25;
      }
      const next = resolveCollision(plan, n.x + vx * dt, n.z + vz * dt, n.radius ?? NPC_RADIUS, n.floor);
      const cl = clampToCityBounds(next.x, next.z, 1.0);
      n.x = cl.x; n.z = cl.z;
      n.vx = next.collided ? vx * 0.15 : vx * damping;
      n.vz = next.collided ? vz * 0.15 : vz * damping;
    } else {
      n.vx = 0; n.vz = 0;
    }
  }

  // 2. Player <-> NPC bidirectional collision + momentum transfer
  if (player) {
    const pSpeed = Math.hypot(playerVelX, playerVelZ);
    for (let i = 0; i < npcs.length; i++) {
      const n = npcs[i];
      if (n.floor !== player.floor) continue;
      if (n.pose === 'sleep') continue; // sleeping on bed mattress above standing collision
      const rSum = PLAYER_RADIUS + (n.radius ?? NPC_RADIUS);
      const dx = n.x - player.x;
      const dz = n.z - player.z;
      const dSq = dx * dx + dz * dz;
      if (dSq >= rSum * rSum) continue;
      const d = dSq > 1e-6 ? Math.sqrt(dSq) : 0.001;
      const nx = dSq > 1e-6 ? dx / d : 1;
      const nz = dSq > 1e-6 ? dz / d : 0;
      const pen = rSum - d;

      const nMass = n.mass ?? NPC_MASS;
      const totalM = PLAYER_MASS + nMass;
      const npcShare = PLAYER_MASS / totalM;
      const playerShare = nMass / totalM;

      // Push NPC away & clamp to walls so player never shoves citizen into a wall
      const nRes = resolveCollision(plan, n.x + nx * pen * npcShare, n.z + nz * pen * npcShare, n.radius ?? NPC_RADIUS, n.floor);
      n.x = nRes.x; n.z = nRes.z;

      // Counter-push player back gently
      const pRes = resolveCollision(plan, player.x - nx * pen * playerShare, player.z - nz * pen * playerShare, PLAYER_RADIUS, player.floor);
      player.x = pRes.x; player.z = pRes.z;

      // Transfer shove velocity impulse along contact normal
      const along = Math.max(0, playerVelX * nx + playerVelZ * nz);
      const imp = 0.8 + along * 0.95 + (pSpeed > 5.5 ? 1.8 : 0);
      applyNpcImpulse(n, nx * imp, nz * imp, pSpeed > 2.2 || pen > 0.14);
      if (pSpeed > 2.2 && n.activity !== 'flee') {
        n.lastEvent = 'Whoa — watch out!';
        n.socialPartnerId = null;
      }
    }
  }

  // 3. Iterative NPC <-> NPC solid separation (prevents clumping/glitching)
  let overlaps = 0;
  for (let pass = 0; pass < 2; pass++) {
    overlaps = 0;
    for (let i = 0; i < npcs.length; i++) {
      const a = npcs[i];
      if (a.isMoving || a.pose === 'sleep' || a.pose === 'sit') continue;
      for (let j = i + 1; j < npcs.length; j++) {
        const b = npcs[j];
        if (b.isMoving || a.floor !== b.floor || b.pose === 'sleep' || b.pose === 'sit') continue;
        if (a.locationKind !== b.locationKind) continue;
        const rSum = (a.radius ?? NPC_RADIUS) + (b.radius ?? NPC_RADIUS);
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const dSq = dx * dx + dz * dz;
        if (dSq >= rSum * rSum) continue;
        overlaps++;
        const d = dSq > 1e-6 ? Math.sqrt(dSq) : 0.001;
        const nx = dSq > 1e-6 ? dx / d : Math.cos(i + j);
        const nz = dSq > 1e-6 ? dz / d : Math.sin(i + j);
        const push = (rSum - d) * 0.52;
        const ra = resolveCollision(plan, a.x - nx * push, a.z - nz * push, a.radius ?? NPC_RADIUS, a.floor);
        const rb = resolveCollision(plan, b.x + nx * push, b.z + nz * push, b.radius ?? NPC_RADIUS, b.floor);
        a.x = ra.x; a.z = ra.z; b.x = rb.x; b.z = rb.z;
        a.vx = (a.vx ?? 0) - nx * 0.25; a.vz = (a.vz ?? 0) - nz * 0.25;
        b.vx = (b.vx ?? 0) + nx * 0.25; b.vz = (b.vz ?? 0) + nz * 0.25;
      }
    }
  }
  return overlaps;
}
