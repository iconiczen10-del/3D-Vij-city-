// collision.ts — Circle-vs-AABB/circle collision solver with doorway-aware interior walls and bounds
import { resolveBuildingInteriorCollision } from './floorHeight';
import type { TownPlan } from './types';

export const PLAYER_RADIUS = 0.4;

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
  floor = 0,
): { x: number; z: number; collided: boolean } {
  let px = x;
  let pz = z;
  let collided = false;
  const b = plan.bounds;

  for (let pass = 0; pass < 3; pass++) {
    // Non-building outdoor props (fences, tanks, turbine shed, fountain)
    for (const box of plan.collidersBox) {
      if (box.kind === 'building') continue;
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
          const m = Math.min(px - box.minX, box.maxX - px, pz - box.minZ, box.maxZ - pz);
          if (m === px - box.minX) px = box.minX - radius;
          else if (m === box.maxX - px) px = box.maxX + radius;
          else if (m === pz - box.minZ) pz = box.minZ - radius;
          else pz = box.maxZ + radius;
        }
      }
    }

    // Hollow buildings: collide against exterior shell walls & current-floor partitions/closed doors
    for (const bl of plan.buildings) {
      if (px < bl.minX - 1.2 || px > bl.maxX + 1.2 || pz < bl.minZ - 1.2 || pz > bl.maxZ + 1.2) continue;
      const res = resolveBuildingInteriorCollision(bl, px, pz, floor, radius);
      if (res.collided) { px = res.x; pz = res.z; collided = true; }
    }

    for (const c of plan.collidersCircle) {
      if (floor > 0) continue; // upper floors sit above outdoor props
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
        } else px += rr;
      }
    }
  }

  const minX = b.minX + radius; const maxX = b.maxX - radius;
  const minZ = b.minZ + radius; const maxZ = b.maxZ - radius;
  if (px < minX) { px = minX; collided = true; }
  if (px > maxX) { px = maxX; collided = true; }
  if (pz < minZ) { pz = minZ; collided = true; }
  if (pz > maxZ) { pz = maxZ; collided = true; }
  return { x: px, z: pz, collided };
}
