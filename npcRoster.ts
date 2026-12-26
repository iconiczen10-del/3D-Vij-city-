// npcRoster.ts — Seeded generator for 75 persistent citizens, households, workplaces, and initial relationships
import { CRICKET_HOME_IDS } from './cricketConfig';
import { CRICKET_FIRST_NAMES, CRICKET_LAST_NAMES, CRICKET_ROLE_POOL } from './cricketRoles';
import {
  EXPANSION_FIRST_NAMES, EXPANSION_ROLE_POOL, FIRST_NAMES, HAIR_COLORS, LAST_NAMES, PANTS_COLORS,
  PERSONALITIES, ROLE_POOL, SHIRT_COLORS, SKIN_TONES,
} from './npcRoles';
import { createRng } from './rng';
import type { NpcAgent } from './npcTypes';
import type { BuildingData, TownPlan } from './types';

export const NPC_COUNT = 75;

export function createNpcRoster(plan: TownPlan): NpcAgent[] {
  const rng = createRng(plan.seed ^ 0x51a7c3);
  const homes = plan.buildings.filter((b) => b.category === 'home');
  const expHomeIds = new Set(['home_15', 'home_16', 'home_17', 'home_18', 'home_19', 'home_20']);
  const origHomes = homes.filter((h) => !expHomeIds.has(h.id) && !CRICKET_HOME_IDS.has(h.id));
  const extHomes = homes.filter((h) => expHomeIds.has(h.id));
  const cktHomes = homes.filter((h) => CRICKET_HOME_IDS.has(h.id));
  const byId = new Map<string, BuildingData>(plan.buildings.map((b) => [b.id, b]));
  const fill = (list: BuildingData[]) => list.flatMap((h) => Array.from({ length: h.residentCapacity }, () => h));
  // Preserve original 30 in original homes, 20 in remaining + east expansion, 25 in remaining + south cricket homes (77 slots)
  const shuffledOrig = rng.shuffle(fill(origHomes));
  const assignedHomes: BuildingData[] = [
    ...shuffledOrig.slice(0, 30), ...shuffledOrig.slice(30), ...rng.shuffle(fill(extHomes)), ...rng.shuffle(fill(cktHomes)),
  ];
  const shuffledRoles = rng.shuffle([...ROLE_POOL]);

  const npcs: NpcAgent[] = [];
  for (let i = 0; i < NPC_COUNT; i++) {
    const id = `npc_${String(i + 1).padStart(2, '0')}`;
    const home = assignedHomes[i] ?? homes[i % homes.length];
    const isCricket = i >= 50;
    const isExpansion = i >= 30 && i < 50;
    const cktRole = isCricket ? CRICKET_ROLE_POOL[i - 50] : null;
    const isChild = (!isExpansion && !isCricket && i >= 26) || cktRole?.title === 'Student';
    const isRetired = (!isExpansion && !isCricket && i >= 23 && i < 26) || cktRole?.title === 'Retired';
    const age = isChild ? rng.int(8, 17) : isRetired ? rng.int(61, 72) : cktRole?.team ? rng.int(19, 34) : rng.int(22, 56);
    const role = isCricket
      ? cktRole!
      : isExpansion
        ? EXPANSION_ROLE_POOL[(i - 30) % EXPANSION_ROLE_POOL.length]
        : isChild
          ? { title: 'Student', buildingId: 'school', shiftStart: 8, shiftEnd: 14.5, payBias: -150 }
          : isRetired
            ? { title: 'Retired', buildingId: null, shiftStart: 0, shiftEnd: 0, payBias: 150 }
            : shuffledRoles[i % shuffledRoles.length];
    const workB = role.buildingId ? byId.get(role.buildingId) ?? null : null;
    const startsOutdoor = i < 16 || (isExpansion && i < 38) || (isCricket && i < 62);
    const ang = (i / 16) * Math.PI * 2;
    const spawnX = startsOutdoor ? (i < 16 && i % 2 === 0 ? Math.cos(ang) * 9.5 : home.door.approachX) : home.x;
    const spawnZ = startsOutdoor ? (i < 16 && i % 2 === 0 ? Math.sin(ang) * 9.5 : home.door.approachZ) : home.z;
    const safeX = startsOutdoor && i < 16 && i % 2 === 0 ? Math.max(-18, Math.min(18, spawnX)) : spawnX;
    const safeZ = startsOutdoor && i < 16 && i % 2 === 0 ? Math.max(-18, Math.min(18, spawnZ)) : spawnZ;
    const firstName = isCricket
      ? CRICKET_FIRST_NAMES[(i - 50) % CRICKET_FIRST_NAMES.length]
      : isExpansion ? EXPANSION_FIRST_NAMES[(i - 30) % EXPANSION_FIRST_NAMES.length] : FIRST_NAMES[i % FIRST_NAMES.length];
    const lastName = isCricket ? CRICKET_LAST_NAMES[(i - 50) % CRICKET_LAST_NAMES.length] : LAST_NAMES[i % LAST_NAMES.length];
    const shirt = cktRole?.team === 'falcons' ? '#1d5fa7' : cktRole?.team === 'titans' ? '#b8422a' : rng.pick(SHIRT_COLORS);

    npcs.push({
      id,
      name: `${firstName} ${lastName}`,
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
        shirt,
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
