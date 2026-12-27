// npcRoster.ts — Seeded generator for 75 citizens: exact 50 jobs + 25 students (zero retired) and social links
import { CRICKET_HOME_IDS } from './cricketConfig';
import { CRICKET_FIRST_NAMES, CRICKET_LAST_NAMES, CRICKET_ROLE_POOL } from './cricketRoles';
import {
  EXPANSION_FIRST_NAMES, FIRST_NAMES, HAIR_COLORS, LAST_NAMES, PANTS_COLORS,
  PERSONALITIES, SHIRT_COLORS, SKIN_TONES,
} from './npcRoles';
import type { NpcAgent } from './npcTypes';
import { createRng } from './rng';
import type { BuildingData, TownPlan } from './types';
import { STUDENT_ROLE, TOWN_JOBS_34 } from './workforceCatalog';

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
  const shuffledOrig = rng.shuffle(fill(origHomes));
  const assignedHomes: BuildingData[] = [
    ...shuffledOrig.slice(0, 30), ...shuffledOrig.slice(30), ...rng.shuffle(fill(extHomes)), ...rng.shuffle(fill(cktHomes)),
  ];

  const npcs: NpcAgent[] = [];
  for (let i = 0; i < NPC_COUNT; i++) {
    const id = `npc_${String(i + 1).padStart(2, '0')}`;
    const home = assignedHomes[i] ?? homes[i % homes.length];
    const isCricketSlice = i >= 50;
    const isExpansionSlice = i >= 30 && i < 50;
    const cktRole = isCricketSlice ? CRICKET_ROLE_POOL[i - 50] : null;
    // Exact distribution: i=0..33 (34 town jobs), i=34..49 (16 students), i=50..65 (16 cricket jobs), i=66..74 (9 students)
    const role = isCricketSlice ? cktRole! : i < 34 ? TOWN_JOBS_34[i] : STUDENT_ROLE;
    const isStudent = role.title === 'Student';
    const age = isStudent ? rng.int(10, 18) : cktRole?.team ? rng.int(19, 34) : rng.int(22, 56);
    const workB = role.buildingId ? byId.get(role.buildingId) ?? null : null;
    const startsOutdoor = i < 16 || (isExpansionSlice && i < 38) || (isCricketSlice && i < 62);
    const ang = (i / 16) * Math.PI * 2;
    const spawnX = startsOutdoor ? (i < 16 && i % 2 === 0 ? Math.cos(ang) * 9.5 : home.door.approachX) : home.x;
    const spawnZ = startsOutdoor ? (i < 16 && i % 2 === 0 ? Math.sin(ang) * 9.5 : home.door.approachZ) : home.z;
    const safeX = startsOutdoor && i < 16 && i % 2 === 0 ? Math.max(-18, Math.min(18, spawnX)) : spawnX;
    const safeZ = startsOutdoor && i < 16 && i % 2 === 0 ? Math.max(-18, Math.min(18, spawnZ)) : spawnZ;
    const firstName = isCricketSlice
      ? CRICKET_FIRST_NAMES[(i - 50) % CRICKET_FIRST_NAMES.length]
      : isExpansionSlice ? EXPANSION_FIRST_NAMES[(i - 30) % EXPANSION_FIRST_NAMES.length] : FIRST_NAMES[i % FIRST_NAMES.length];
    const lastName = isCricketSlice ? CRICKET_LAST_NAMES[(i - 50) % CRICKET_LAST_NAMES.length] : LAST_NAMES[i % LAST_NAMES.length];
    const shirt = cktRole?.team === 'falcons' ? '#1d5fa7' : cktRole?.team === 'titans' ? '#b8422a' : rng.pick(SHIRT_COLORS);

    npcs.push({
      id, name: `${firstName} ${lastName}`, age,
      personality: PERSONALITIES[(i + rng.int(0, 7)) % PERSONALITIES.length],
      occupation: role.title,
      homeId: home.id, homeName: home.name,
      workId: workB ? workB.id : role.buildingId,
      workName: workB ? workB.name : role.buildingId === 'vij_motors' ? 'Vij Motors' : role.buildingId === 'fuel_station' ? 'Vij Fuel Station' : 'Town',
      shiftStart: role.shiftStart, shiftEnd: role.shiftEnd,
      money: Math.max(90, Math.round(460 + role.payBias + rng.range(-100, 220))),
      needs: { hunger: rng.range(12, 48), energy: rng.range(58, 94), happiness: rng.range(52, 86), social: rng.range(38, 82) },
      stats: { workSkill: rng.int(28, 88), reputation: rng.int(42, 85), mealsEaten: 0, hoursWorked: 0, socialCount: 0 },
      relations: [],
      appearance: {
        skin: rng.pick(SKIN_TONES), hair: rng.pick(HAIR_COLORS), shirt, pants: rng.pick(PANTS_COLORS),
        heightScale: isStudent ? rng.range(0.78, 0.9) : rng.range(0.95, 1.07), hasHat: rng.chance(0.22),
      },
      x: safeX, y: 0, z: safeZ, yaw: rng.range(0, Math.PI * 2), floor: 0,
      locationKind: startsOutdoor ? 'exterior' : 'interior',
      buildingId: startsOutdoor ? null : home.id,
      activity: startsOutdoor ? 'commute' : 'idle',
      intendedActivity: startsOutdoor ? 'work' : 'leisure',
      activityTimer: rng.range(0.25, 1.2),
      targetKind: startsOutdoor && workB ? 'work' : 'square',
      targetBuildingId: workB ? workB.id : null,
      targetX: safeX, targetZ: safeZ, waypoints: [], pathIndex: 0, needsPath: true,
      speed: rng.range(1.45, 1.95), walkPhase: rng.range(0, Math.PI * 2),
      socialPartnerId: null, socialCooldown: rng.range(0.1, 0.6),
      lastEvent: startsOutdoor ? 'Heading out for the morning' : 'Starting the day at home',
      decisionsMade: 0, isMoving: false, aiTickOffset: i % 6, rngState: (plan.seed + i * 7919) >>> 0,
    });
  }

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
