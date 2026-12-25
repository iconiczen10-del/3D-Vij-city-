// npcRoster.ts — Seeded generator for 50 persistent citizens, households, workplaces, and initial relationships
import {
  EXPANSION_FIRST_NAMES, EXPANSION_ROLE_POOL, FIRST_NAMES, HAIR_COLORS, LAST_NAMES, PANTS_COLORS,
  PERSONALITIES, ROLE_POOL, SHIRT_COLORS, SKIN_TONES,
} from './npcRoles';
import { createRng } from './rng';
import type { NpcAgent } from './npcTypes';
import type { BuildingData, TownPlan } from './types';

export const NPC_COUNT = 50;

export function createNpcRoster(plan: TownPlan): NpcAgent[] {
  const rng = createRng(plan.seed ^ 0x51a7c3);
  const homes = plan.buildings.filter((b) => b.category === 'home');
  const expHomeIds = new Set(['home_15', 'home_16', 'home_17', 'home_18', 'home_19', 'home_20']);
  const origHomes = homes.filter((h) => !expHomeIds.has(h.id));
  const extHomes = homes.filter((h) => expHomeIds.has(h.id));
  const byId = new Map<string, BuildingData>(plan.buildings.map((b) => [b.id, b]));
  const homeSlots: BuildingData[] = [];
  for (const h of origHomes) {
    for (let s = 0; s < h.residentCapacity; s++) homeSlots.push(h);
  }
  const extSlots: BuildingData[] = [];
  for (const h of extHomes) {
    for (let s = 0; s < h.residentCapacity; s++) extSlots.push(h);
  }
  // Preserve original 30 citizens in original 14 homes (35 slots) and put 20 new citizens in remaining + expansion slots (51 total)
  const shuffledOrig = rng.shuffle(homeSlots);
  const assignedHomes: BuildingData[] = [...shuffledOrig.slice(0, 30), ...shuffledOrig.slice(30), ...rng.shuffle(extSlots)];
  const shuffledRoles = rng.shuffle([...ROLE_POOL]);

  const npcs: NpcAgent[] = [];
  for (let i = 0; i < NPC_COUNT; i++) {
    const id = `npc_${String(i + 1).padStart(2, '0')}`;
    const home = assignedHomes[i] ?? homes[i % homes.length];
    const isExpansion = i >= 30;
    const isChild = !isExpansion && i >= 26;
    const isRetired = !isExpansion && i >= 23 && i < 26;
    const age = isChild ? rng.int(8, 17) : isRetired ? rng.int(61, 72) : rng.int(22, 56);
    const role = isExpansion
      ? EXPANSION_ROLE_POOL[(i - 30) % EXPANSION_ROLE_POOL.length]
      : isChild
        ? { title: 'Student', buildingId: 'school', shiftStart: 8, shiftEnd: 14.5, payBias: -150 }
        : isRetired
          ? { title: 'Retired', buildingId: null, shiftStart: 0, shiftEnd: 0, payBias: 150 }
          : shuffledRoles[i % shuffledRoles.length];
    const workB = role.buildingId ? byId.get(role.buildingId) ?? null : null;
    const startsOutdoor = i < 16 || (isExpansion && i < 38); // Show citizens in both original square and expanded district at boot
    const ang = (i / 16) * Math.PI * 2;
    const spawnX = startsOutdoor ? (i < 16 && i % 2 === 0 ? Math.cos(ang) * 9.5 : home.door.approachX) : home.x;
    const spawnZ = startsOutdoor ? (i < 16 && i % 2 === 0 ? Math.sin(ang) * 9.5 : home.door.approachZ) : home.z;
    const safeX = startsOutdoor && i < 16 && i % 2 === 0 ? Math.max(-18, Math.min(18, spawnX)) : spawnX;
    const safeZ = startsOutdoor && i < 16 && i % 2 === 0 ? Math.max(-18, Math.min(18, spawnZ)) : spawnZ;
    const firstName = isExpansion ? EXPANSION_FIRST_NAMES[(i - 30) % EXPANSION_FIRST_NAMES.length] : FIRST_NAMES[i % FIRST_NAMES.length];

    npcs.push({
      id,
      name: `${firstName} ${LAST_NAMES[i % LAST_NAMES.length]}`,
      age,
      personality: PERSONALITIES[(i + rng.int(0, 7)) % PERSONALITIES.length],
      occupation: role.title,
      homeId: home.id,
      homeName: home.name,
      workId: workB ? workB.id : null,
      workName: workB ? workB.name : 'Home / Town',
      shiftStart: role.shiftStart,
      shiftEnd: role.shiftEnd,
      money: Math.max(80, Math.round(450 + role.payBias + rng.range(-120, 260))),
      needs: {
        hunger: rng.range(12, 48),
        energy: rng.range(58, 94),
        happiness: rng.range(52, 86),
        social: rng.range(38, 82),
      },
      stats: { workSkill: rng.int(25, 88), reputation: rng.int(40, 85), mealsEaten: 0, hoursWorked: 0, socialCount: 0 },
      relations: [],
      appearance: {
        skin: rng.pick(SKIN_TONES),
        hair: age > 62 ? '#9ca0a4' : rng.pick(HAIR_COLORS),
        shirt: rng.pick(SHIRT_COLORS),
        pants: rng.pick(PANTS_COLORS),
        heightScale: isChild ? rng.range(0.76, 0.88) : rng.range(0.95, 1.07),
        hasHat: rng.chance(0.22),
      },
      x: safeX, y: 0, z: safeZ, yaw: rng.range(0, Math.PI * 2), floor: 0,
      locationKind: startsOutdoor ? 'exterior' : 'interior',
      buildingId: startsOutdoor ? null : home.id,
      activity: startsOutdoor ? 'commute' : 'idle',
      intendedActivity: startsOutdoor ? 'work' : 'leisure',
      activityTimer: rng.range(0.25, 1.2),
      targetKind: startsOutdoor && workB ? 'work' : 'square',
      targetBuildingId: workB ? workB.id : null,
      targetX: safeX, targetZ: safeZ,
      waypoints: [], pathIndex: 0, needsPath: true,
      speed: rng.range(1.45, 1.95),
      walkPhase: rng.range(0, Math.PI * 2),
      socialPartnerId: null, socialCooldown: rng.range(0.1, 0.6),
      lastEvent: startsOutdoor ? 'Heading out for the morning' : 'Starting the day at home',
      decisionsMade: 0, isMoving: false,
      aiTickOffset: i % 6,
      rngState: (plan.seed + i * 7919) >>> 0,
    });
  }

  // Build persistent family, coworker, and initial friendship links
  for (let i = 0; i < npcs.length; i++) {
    const a = npcs[i];
    for (let j = i + 1; j < npcs.length; j++) {
      const b = npcs[j];
      if (a.homeId === b.homeId) {
        const s = rng.int(76, 95);
        a.relations.push({ targetId: b.id, targetName: b.name, kind: 'family', strength: s });
        b.relations.push({ targetId: a.id, targetName: a.name, kind: 'family', strength: s });
      } else if (a.workId && a.workId === b.workId) {
        const s = rng.int(36, 58);
        a.relations.push({ targetId: b.id, targetName: b.name, kind: 'coworker', strength: s });
        b.relations.push({ targetId: a.id, targetName: a.name, kind: 'coworker', strength: s });
      } else if (rng.chance(0.06)) {
        const s = rng.int(52, 74);
        a.relations.push({ targetId: b.id, targetName: b.name, kind: 'friend', strength: s });
        b.relations.push({ targetId: a.id, targetName: a.name, kind: 'friend', strength: s });
      }
    }
  }
  return npcs;
}
