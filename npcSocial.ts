// npcSocial.ts — Staggered proximity recognition, citizen conversations, and persistent relationship growth
import type { NpcAgent, NpcRelation, NpcRelationKind } from './npcTypes';
import { hasActiveSupplyTask } from './supplyWorkers';

function upgradeKind(current: NpcRelationKind, strength: number): NpcRelationKind {
  if (current === 'family') return 'family';
  if (strength >= 80) return 'close_friend';
  if (strength >= 55) return 'friend';
  if (current === 'coworker') return 'coworker';
  return 'acquaintance';
}

function reinforceRelation(a: NpcAgent, b: NpcAgent, gain: number): NpcRelation {
  let rel = a.relations.find((r) => r.targetId === b.id);
  if (!rel) {
    rel = { targetId: b.id, targetName: b.name, kind: 'acquaintance', strength: 20 };
    a.relations.push(rel);
  }
  rel.strength = Math.min(100, Math.round(rel.strength + gain));
  rel.kind = upgradeKind(rel.kind, rel.strength);
  return rel;
}

/** Runs lightweight staggered social interactions between nearby citizens in the same space. */
export function runSocialPass(npcs: NpcAgent[], gameHoursDelta: number): void {
  const maxDistSq = 5.5 * 5.5;
  for (let i = 0; i < npcs.length; i++) {
    const a = npcs[i];
    if (a.socialCooldown > 0) a.socialCooldown = Math.max(0, a.socialCooldown - gameHoursDelta);
    if (a.activity === 'socialize' && a.socialPartnerId) {
      if (a.activityTimer <= 0.05) { a.socialPartnerId = null; a.socialCooldown = 1.1; }
    }
  }

  for (let i = 0; i < npcs.length; i++) {
    const a = npcs[i];
    if (a.activity === 'sleep' || a.activity === 'work' || a.socialCooldown > 0 || hasActiveSupplyTask(a)) continue;
    for (let j = i + 1; j < npcs.length; j++) {
      const b = npcs[j];
      if (b.activity === 'sleep' || b.activity === 'work' || b.socialCooldown > 0 || hasActiveSupplyTask(b)) continue;
      if (a.locationKind !== b.locationKind || a.buildingId !== b.buildingId || a.floor !== b.floor) continue;
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      if (dx * dx + dz * dz > maxDistSq) continue;

      const relA = reinforceRelation(a, b, 4);
      reinforceRelation(b, a, 4);
      a.stats.socialCount++; b.stats.socialCount++;
      a.needs.social = Math.min(100, a.needs.social + 16);
      b.needs.social = Math.min(100, b.needs.social + 16);
      a.needs.happiness = Math.min(100, a.needs.happiness + 6);
      b.needs.happiness = Math.min(100, b.needs.happiness + 6);
      const label = relA.kind === 'family' ? 'with family' : relA.kind === 'coworker' ? 'with coworker' : 'with';
      a.lastEvent = `Chatting ${label} ${b.name}`;
      b.lastEvent = `Chatting ${label} ${a.name}`;

      // Stop briefly and face each other when outdoors or idle
      if (!a.isMoving || a.activity === 'socialize' || a.activity === 'leisure') {
        a.socialPartnerId = b.id;
        a.activity = 'socialize';
        a.activityTimer = Math.max(a.activityTimer, 0.35);
        a.yaw = Math.atan2(dx, dz);
      }
      if (!b.isMoving || b.activity === 'socialize' || b.activity === 'leisure') {
        b.socialPartnerId = a.id;
        b.activity = 'socialize';
        b.activityTimer = Math.max(b.activityTimer, 0.35);
        b.yaw = Math.atan2(-dx, -dz);
      }
      a.socialCooldown = 1.4;
      b.socialCooldown = 1.4;
      break;
    }
  }
}

export function countTotalRelations(npcs: NpcAgent[]): number {
  let sum = 0;
  for (let i = 0; i < npcs.length; i++) sum += npcs[i].relations.length;
  return sum;
}
