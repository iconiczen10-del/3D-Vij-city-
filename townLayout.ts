// townLayout.ts — Deterministic seeded generator for all 43 buildings, roads, square, park, cricket precinct, and colliders
import { createRng } from './rng';
import { CIVIC_BUILDINGS, HOME_SLOTS, HOME_TEMPLATES } from './buildingCatalog';
import { CRICKET_HOMES, CRICKET_HQ_SPEC } from './cricketConfig';
import {
  HOME_ACCENTS, HOME_DOORS, HOME_ROOFS, HOME_TRIMS, HOME_WALL_BRICK, HOME_WALL_PLASTER,
  PARK_BOUNDS, SQUARE_BOUNDS, SPAWN_POINT, TOWN_ROADS, WORLD_BOUNDS, YARD_BOUNDS,
} from './townConfig';
import { getImperialBoundaryColliders } from './imperialConfig';
import { generateBuildingInterior } from './interiorBuilder';
import { EXPANSION_HOMES, EXPANSION_SHOPS, MUNICIPAL_SPECS } from './townExpansionConfig';
import { populateTownExtras } from './townExtras';
import { makeBuildingEntry } from './townFacing';
import type { BuildingData, ColliderBox, TownPlan } from './types';

export function generateTown(seed: number): TownPlan {
  const rng = createRng(seed);
  const buildings: BuildingData[] = [];
  const collidersBox: ColliderBox[] = [];

  for (const spec of [...CIVIC_BUILDINGS, ...MUNICIPAL_SPECS, ...EXPANSION_SHOPS]) {
    const b = makeBuildingEntry(
      spec.id, spec.name, spec.category, spec.kind,
      spec.x, spec.z, spec.w, spec.d, spec.facing,
      spec.floors, spec.floorHeight, spec.roofType, spec.wallStyle, 0,
      { wall: spec.wall, trim: spec.trim, roof: spec.roof, door: spec.door, accent: spec.accent },
      rng.int(1, 999999),
    );
    b.interiorData = generateBuildingInterior(b);
    buildings.push(b);
    collidersBox.push({ id: b.id, kind: 'building', minX: b.minX, maxX: b.maxX, minZ: b.minZ, maxZ: b.maxZ });
  }

  const slotOrder = rng.shuffle(HOME_SLOTS.map((_, i) => i));
  HOME_TEMPLATES.forEach((tpl, i) => {
    const slot = HOME_SLOTS[slotOrder[i]];
    const w = Math.min(tpl.w, slot.maxW);
    const d = Math.min(tpl.d, slot.maxD);
    const wall = tpl.wallStyle === 'brick' ? rng.pick(HOME_WALL_BRICK) : rng.pick(HOME_WALL_PLASTER);
    const jitter = slot.facing === 'E' || slot.facing === 'W' ? rng.range(-0.8, 0.8) : rng.range(-1.0, 1.0);
    const x = slot.facing === 'E' || slot.facing === 'W' ? slot.x : slot.x + jitter;
    const z = slot.facing === 'E' || slot.facing === 'W' ? slot.z + jitter : slot.z;
    const b = makeBuildingEntry(
      tpl.id, tpl.name, 'home', tpl.kind, x, z, w, d, slot.facing,
      tpl.floors, tpl.floorHeight, rng.chance(0.3) && tpl.floors > 1 ? 'hip' : tpl.roofType,
      tpl.wallStyle, tpl.residentCapacity,
      {
        wall, trim: rng.pick(HOME_TRIMS), roof: rng.pick(HOME_ROOFS),
        door: rng.pick(HOME_DOORS), accent: rng.pick(HOME_ACCENTS),
      },
      rng.int(1, 999999),
    );
    b.interiorData = generateBuildingInterior(b);
    buildings.push(b);
    collidersBox.push({ id: b.id, kind: 'building', minX: b.minX, maxX: b.maxX, minZ: b.minZ, maxZ: b.maxZ });
  });

  // Append 6 expansion homes deterministically without disturbing original home slot shuffling
  for (const tpl of EXPANSION_HOMES) {
    const wall = tpl.wallStyle === 'brick' ? rng.pick(HOME_WALL_BRICK) : rng.pick(HOME_WALL_PLASTER);
    const b = makeBuildingEntry(
      tpl.id, tpl.name, 'home', tpl.kind, tpl.x, tpl.z, tpl.w, tpl.d, tpl.facing,
      tpl.floors, tpl.floorHeight, tpl.roofType, tpl.wallStyle, tpl.residentCapacity,
      { wall, trim: rng.pick(HOME_TRIMS), roof: rng.pick(HOME_ROOFS), door: rng.pick(HOME_DOORS), accent: rng.pick(HOME_ACCENTS) },
      rng.int(1, 999999),
    );
    b.interiorData = generateBuildingInterior(b);
    buildings.push(b);
    collidersBox.push({ id: b.id, kind: 'building', minX: b.minX, maxX: b.maxX, minZ: b.minZ, maxZ: b.maxZ });
  }

  // Append Cricket Board HQ and 9 south enclave homes deterministically (43 buildings total)
  const hqSpec = CRICKET_HQ_SPEC;
  const hq = makeBuildingEntry(
    hqSpec.id, hqSpec.name, hqSpec.category, hqSpec.kind,
    hqSpec.x, hqSpec.z, hqSpec.w, hqSpec.d, hqSpec.facing,
    hqSpec.floors, hqSpec.floorHeight, hqSpec.roofType, hqSpec.wallStyle, 0,
    { wall: hqSpec.wall, trim: hqSpec.trim, roof: hqSpec.roof, door: hqSpec.door, accent: hqSpec.accent },
    rng.int(1, 999999),
  );
  hq.interiorData = generateBuildingInterior(hq);
  buildings.push(hq);
  collidersBox.push({ id: hq.id, kind: 'building', minX: hq.minX, maxX: hq.maxX, minZ: hq.minZ, maxZ: hq.maxZ });
  for (const tpl of CRICKET_HOMES) {
    const wall = tpl.wallStyle === 'brick' ? rng.pick(HOME_WALL_BRICK) : rng.pick(HOME_WALL_PLASTER);
    const b = makeBuildingEntry(
      tpl.id, tpl.name, 'home', tpl.kind, tpl.x, tpl.z, tpl.w, tpl.d, tpl.facing,
      tpl.floors, tpl.floorHeight, tpl.roofType, tpl.wallStyle, tpl.residentCapacity,
      { wall, trim: rng.pick(HOME_TRIMS), roof: rng.pick(HOME_ROOFS), door: rng.pick(HOME_DOORS), accent: rng.pick(HOME_ACCENTS) },
      rng.int(1, 999999),
    );
    b.interiorData = generateBuildingInterior(b);
    buildings.push(b);
    collidersBox.push({ id: b.id, kind: 'building', minX: b.minX, maxX: b.maxX, minZ: b.minZ, maxZ: b.maxZ });
  }

  const plan: TownPlan = {
    seed, bounds: { ...WORLD_BOUNDS }, roads: TOWN_ROADS,
    square: { ...SQUARE_BOUNDS }, park: { ...PARK_BOUNDS }, yard: { ...YARD_BOUNDS },
    spawn: { ...SPAWN_POINT }, buildings, trees: [], lamps: [], benches: [], flowers: [],
    collidersBox, collidersCircle: [],
  };
  populateTownExtras(plan, rng);
  plan.collidersBox.push(...getImperialBoundaryColliders());
  return plan;
}
