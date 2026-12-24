// collision.ts — Circle-vs-AABB/circle collision solver with wall sliding and map boundary clamp
import type { TownPlan } from './types';

export const PLAYER_RADIUS = 0.42;

export function isPointBlocked(plan: TownPlan, x: number, z: number, radius = PLAYER_RADIUS): boolean {
  const b = plan.bounds;
  if (x < b.minX + radius || x > b.maxX - radius || z < b.minZ + radius || z > b.maxZ - radius) return true;
  for (const box of plan.collidersBox) {
    const cx = Math.max(box.minX, Math.min(x, box.maxX));
    const cz = Math.max(box.minZ, Math.min(z, box.maxZ));
    const dx = x - cx;
    const dz = z - cz;
    if (dx * dx + dz * dz < radius * radius) return true;
  }
  for (const c of plan.collidersCircle) {
    const dx = x - c.x;
    const dz = z - c.z;
    const rr = radius + c.r;
    if (dx * dx + dz * dz < rr * rr) return true;
  }
  return false;
}

export function resolveCollision(
  plan: TownPlan,
  x: number,
  z: number,
  radius = PLAYER_RADIUS,
): { x: number; z: number; collided: boolean } {
  let px = x;
  let pz = z;
  let collided = false;
  const b = plan.bounds;

  // Iterative push-out so corner contacts slide smoothly
  for (let pass = 0; pass < 3; pass++) {
    for (const box of plan.collidersBox) {
      const cx = Math.max(box.minX, Math.min(px, box.maxX));
      const cz = Math.max(box.minZ, Math.min(pz, box.maxZ));
      const dx = px - cx;
      const dz = pz - cz;
      const distSq = dx * dx + dz * dz;
      if (distSq < radius * radius) {
        collided = true;
        if (distSq > 1e-8) {
          const dist = Math.sqrt(distSq);
          const push = radius - dist;
          px += (dx / dist) * push;
          pz += (dz / dist) * push;
        } else {
          // Deep overlap fallback: push out along shallowest face
          const dL = px - box.minX;
          const dR = box.maxX - px;
          const dT = pz - box.minZ;
          const dB = box.maxZ - pz;
          const m = Math.min(dL, dR, dT, dB);
          if (m === dL) px = box.minX - radius;
          else if (m === dR) px = box.maxX + radius;
          else if (m === dT) pz = box.minZ - radius;
          else pz = box.maxZ + radius;
        }
      }
    }

    for (const c of plan.collidersCircle) {
      const dx = px - c.x;
      const dz = pz - c.z;
      const rr = radius + c.r;
      const distSq = dx * dx + dz * dz;
      if (distSq < rr * rr) {
        collided = true;
        if (distSq > 1e-8) {
          const dist = Math.sqrt(distSq);
          const push = rr - dist;
          px += (dx / dist) * push;
          pz += (dz / dist) * push;
        } else {
          px += rr;
        }
      }
    }
  }

  const minX = b.minX + radius;
  const maxX = b.maxX - radius;
  const minZ = b.minZ + radius;
  const maxZ = b.maxZ - radius;
  if (px < minX) { px = minX; collided = true; }
  if (px > maxX) { px = maxX; collided = true; }
  if (pz < minZ) { pz = minZ; collided = true; }
  if (pz > maxZ) { pz = maxZ; collided = true; }

  return { x: px, z: pz, collided };
}
