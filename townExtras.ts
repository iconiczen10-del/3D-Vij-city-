// townExtras.ts — Seeded placement of trees, lamps, benches, flowers, and yard colliders
import { CRICKET_PLAZA_BOUNDS, CRICKET_STREET_LAMPS, STADIUM_BOUNDS, STADIUM_PARKING_BOUNDS } from './cricketConfig';
import { FLOWER_COLORS, TREE_TINTS, isOnRoadOrSidewalk } from './townConfig';
import { EAST_PARK_BOUNDS, MARKET_BOUNDS, PWD_YARD_BOUNDS, VMC_PARKING_BOUNDS } from './townExpansionConfig';
import type { Rng } from './rng';
import type { TownPlan } from './types';

function insideBox(x: number, z: number, minX: number, maxX: number, minZ: number, maxZ: number, pad = 0): boolean {
  return x >= minX - pad && x <= maxX + pad && z >= minZ - pad && z <= maxZ + pad;
}

function isNearAnyDoor(plan: TownPlan, x: number, z: number, r: number): boolean {
  for (const b of plan.buildings) {
    const dx = x - b.door.approachX;
    const dz = z - b.door.approachZ;
    if (dx * dx + dz * dz < r * r) return true;
  }
  return false;
}

function isClear(plan: TownPlan, x: number, z: number, pad: number): boolean {
  if (isOnRoadOrSidewalk(x, z, pad * 0.5)) return false;
  if (z < -68 && Math.abs(x) < 12.5) return false;
  if (insideBox(x, z, plan.yard.minX, plan.yard.maxX, plan.yard.minZ, plan.yard.maxZ, pad)) return false;
  if (insideBox(x, z, MARKET_BOUNDS.minX, MARKET_BOUNDS.maxX, MARKET_BOUNDS.minZ, MARKET_BOUNDS.maxZ, pad)) return false;
  if (insideBox(x, z, PWD_YARD_BOUNDS.minX, PWD_YARD_BOUNDS.maxX, PWD_YARD_BOUNDS.minZ, PWD_YARD_BOUNDS.maxZ, pad)) return false;
  if (insideBox(x, z, VMC_PARKING_BOUNDS.minX, VMC_PARKING_BOUNDS.maxX, VMC_PARKING_BOUNDS.minZ, VMC_PARKING_BOUNDS.maxZ, pad)) return false;
  if (insideBox(x, z, STADIUM_BOUNDS.minX, STADIUM_BOUNDS.maxX, STADIUM_BOUNDS.minZ, STADIUM_BOUNDS.maxZ, pad)) return false;
  if (insideBox(x, z, STADIUM_PARKING_BOUNDS.minX, STADIUM_PARKING_BOUNDS.maxX, STADIUM_PARKING_BOUNDS.minZ, STADIUM_PARKING_BOUNDS.maxZ, pad)) return false;
  if (insideBox(x, z, CRICKET_PLAZA_BOUNDS.minX, CRICKET_PLAZA_BOUNDS.maxX, CRICKET_PLAZA_BOUNDS.minZ, CRICKET_PLAZA_BOUNDS.maxZ, pad)) return false;
  if (isNearAnyDoor(plan, x, z, 3.2)) return false;
  for (const b of plan.buildings) {
    if (insideBox(x, z, b.minX, b.maxX, b.minZ, b.maxZ, pad)) return false;
  }
  const pdx = x - plan.park.pondX;
  const pdz = z - plan.park.pondZ;
  if (pdx * pdx + pdz * pdz < (plan.park.pondR + pad + 1.2) ** 2) return false;
  const gdx = x - plan.park.gazeboX;
  const gdz = z - plan.park.gazeboZ;
  if (gdx * gdx + gdz * gdz < (3.8 + pad) ** 2) return false;
  if (x * x + z * z < (plan.square.fountainR + pad + 3.2) ** 2) return false;
  return true;
}

export function populateTownExtras(plan: TownPlan, rng: Rng): void {
  const { yard, park, square } = plan;
  const t = 0.28;
  const gHalf = yard.gateW / 2;
  // Gas plant yard fence colliders (with open North entrance gate)
  plan.collidersBox.push(
    { id: 'yard_w', kind: 'fence', minX: yard.minX - t, maxX: yard.minX + t, minZ: yard.minZ, maxZ: yard.maxZ },
    { id: 'yard_e', kind: 'fence', minX: yard.maxX - t, maxX: yard.maxX + t, minZ: yard.minZ, maxZ: yard.maxZ },
    { id: 'yard_s', kind: 'fence', minX: yard.minX, maxX: yard.maxX, minZ: yard.maxZ - t, maxZ: yard.maxZ + t },
    { id: 'yard_nw', kind: 'fence', minX: yard.minX, maxX: yard.gateX - gHalf, minZ: yard.minZ - t, maxZ: yard.minZ + t },
    { id: 'yard_ne', kind: 'fence', minX: yard.gateX + gHalf, maxX: yard.maxX, minZ: yard.minZ - t, maxZ: yard.minZ + t },
  );
  // Gas plant yard tanks & exhaust stack colliders
  plan.collidersCircle.push(
    { id: 'fountain', kind: 'fountain', x: 0, z: 0, r: square.fountainR },
    { id: 'park_pond', kind: 'fountain', x: park.pondX, z: park.pondZ, r: park.pondR },
    { id: 'gas_tank_1', kind: 'tank', x: -61.5, z: 42.5, r: 3.1 },
    { id: 'gas_tank_2', kind: 'tank', x: -61.5, z: 51.5, r: 3.1 },
    { id: 'gas_stack', kind: 'post', x: -50.5, z: 53.5, r: 1.25 },
  );
  plan.collidersBox.push(
    { id: 'turbine_shed', kind: 'tank', minX: -54.5, maxX: -47.5, minZ: 40, maxZ: 48 },
    { id: 'school_flag', kind: 'bench', minX: -51, maxX: -50, minZ: -38.5, maxZ: -37.5 },
  );

  // Central square benches (facing fountain) & corner lamps
  const benchOffsets: Array<[number, number, number]> = [
    [0, -7.2, 0], [0, 7.2, Math.PI], [-7.2, 0, Math.PI / 2], [7.2, 0, -Math.PI / 2],
    [-11.5, -11.5, Math.PI / 4], [11.5, -11.5, -Math.PI / 4],
    [-11.5, 11.5, (3 * Math.PI) / 4], [11.5, 11.5, (-3 * Math.PI) / 4],
  ];
  for (const [bx, bz, rotY] of benchOffsets) {
    plan.benches.push({ x: bx, z: bz, rotY });
  }
  const sqLamps: Array<[number, number]> = [
    [-14.5, -14.5], [14.5, -14.5], [-14.5, 14.5], [14.5, 14.5],
    [-5.5, -14.5], [5.5, -14.5], [-5.5, 14.5], [5.5, 14.5],
  ];
  for (const [lx, lz] of sqLamps) {
    plan.lamps.push({ x: lx, z: lz, height: 4.1, style: 'park', rotY: 0 });
    plan.collidersCircle.push({ id: `sq_lamp_${lx}_${lz}`, kind: 'lamp', x: lx, z: lz, r: 0.25 });
  }

  // Street lamps along inner & outer avenues
  const streetPts: Array<[number, number, number]> = [
    [-64, -29.2, 0], [-42, -29.2, 0], [-14, -29.2, 0], [14, -29.2, 0], [42, -29.2, 0], [64, -29.2, 0],
    [-64, 29.2, Math.PI], [-42, 29.2, Math.PI], [-14, 29.2, Math.PI], [14, 29.2, Math.PI], [42, 29.2, Math.PI], [64, 29.2, Math.PI],
    [-29.2, -52, Math.PI / 2], [-29.2, 0, Math.PI / 2], [-29.2, 52, Math.PI / 2],
    [29.2, -52, -Math.PI / 2], [29.2, 0, -Math.PI / 2], [29.2, 52, -Math.PI / 2],
    [-71.8, -56, Math.PI / 2], [-71.8, 0, Math.PI / 2], [-71.8, 56, Math.PI / 2],
    [71.8, -56, -Math.PI / 2], [71.8, 0, -Math.PI / 2], [71.8, 56, -Math.PI / 2],
    [-46, -63.8, 0], [0, -63.8, 0], [46, -63.8, 0],
    [-46, 63.8, Math.PI], [0, 63.8, Math.PI], [46, 63.8, Math.PI],
    // Expansion district streetlamps
    [102.5, -45, Math.PI / 2], [102.5, 0, Math.PI / 2], [102.5, 45, Math.PI / 2],
    [133, -27.2, 0], [133, 27.2, Math.PI], [133, 63.8, Math.PI], [133, -63.8, 0],
    [152.8, -44, Math.PI / 2], [152.8, 0, Math.PI / 2], [152.8, 44, Math.PI / 2],
    ...CRICKET_STREET_LAMPS,
  ];
  streetPts.forEach(([lx, lz, rotY], i) => {
    if (!isNearAnyDoor(plan, lx, lz, 2.2)) {
      plan.lamps.push({ x: lx, z: lz, height: 6.2, style: 'street', rotY });
      plan.collidersCircle.push({ id: `sl_${i}`, kind: 'lamp', x: lx, z: lz, r: 0.22 });
    }
  });

  // Park benches & lamps
  plan.benches.push(
    { x: 43, z: -38.8, rotY: 0 }, { x: 52.2, z: -46.5, rotY: -Math.PI / 2 },
    { x: 35.2, z: -52.5, rotY: Math.PI / 2 }, { x: 65, z: -36.5, rotY: -Math.PI / 4 },
  );
  const parkLamps: Array<[number, number]> = [[34, -34], [52, -34], [66, -34], [34, -58], [52, -58], [66, -58]];
  parkLamps.forEach(([lx, lz], i) => {
    plan.lamps.push({ x: lx, z: lz, height: 4.1, style: 'park', rotY: 0 });
    plan.collidersCircle.push({ id: `pl_${i}`, kind: 'lamp', x: lx, z: lz, r: 0.24 });
  });

  // Park trees + square corner accents + yard trees
  const tryAddTree = (x: number, z: number, species: 'broadleaf' | 'pine', minPad = 2.0, sMin = 0.85, sMax = 1.2) => {
    if (!isClear(plan, x, z, minPad)) return false;
    for (const t of plan.trees) {
      if ((x - t.x) ** 2 + (z - t.z) ** 2 < 4.6 ** 2) return false;
    }
    const scale = rng.range(sMin, sMax);
    plan.trees.push({ x, z, species, scale, rotY: rng.range(0, Math.PI * 2), tint: rng.pick(TREE_TINTS), radius: 0.42 * scale });
    plan.collidersCircle.push({ id: `tree_${plan.trees.length}`, kind: 'tree', x, z, r: 0.45 });
    return true;
  };
  for (let i = 0; i < 65; i++) {
    tryAddTree(rng.range(park.minX + 2.5, park.maxX - 2.5), rng.range(park.minZ + 2.5, park.maxZ - 2.5), rng.chance(0.32) ? 'pine' : 'broadleaf', 2.0);
  }
  [[-15.2, -9], [15.2, -9], [-15.2, 9], [15.2, 9]].forEach(([x, z]) => tryAddTree(x, z, 'broadleaf', 1.4, 0.82, 0.96));
  for (let i = 0; i < 90; i++) {
    tryAddTree(rng.range(-98, 98), rng.range(-78, 78), rng.chance(0.35) ? 'pine' : 'broadleaf', 2.8, 0.85, 1.18);
  }
  // East Community Park benches, corner lamps, trees & flowers
  plan.benches.push(
    { x: 126, z: -9, rotY: Math.PI / 2 }, { x: 142, z: -9, rotY: -Math.PI / 2 },
    { x: 130.6, z: -5.2, rotY: Math.PI }, { x: 137.4, z: -12.8, rotY: 0 },
  );
  [[120, -5], [148, -5], [120, -13], [148, -13]].forEach(([lx, lz], i) => {
    plan.lamps.push({ x: lx, z: lz, height: 4.1, style: 'park', rotY: 0 });
    plan.collidersCircle.push({ id: `epl_${i}`, kind: 'lamp', x: lx, z: lz, r: 0.24 });
  });
  [[123, -6.2], [145, -6.2], [123, -11.8], [145, -11.8]].forEach(([x, z]) => {
    if (!insideBox(x, z, EAST_PARK_BOUNDS.minX, EAST_PARK_BOUNDS.maxX, EAST_PARK_BOUNDS.minZ, EAST_PARK_BOUNDS.maxZ, -1)) return;
    tryAddTree(x, z, 'broadleaf', 0.9, 0.85, 1.05);
  });
  // Natural outer tree belt framing the horizon (outside expanded playable bounds)
  for (let i = 0; i < 88; i++) {
    const side = i % 4;
    const x = side === 0 ? plan.bounds.minX - 9 - rng.range(0, 26)
      : side === 1 ? plan.bounds.maxX + 9 + rng.range(0, 26)
        : rng.range(plan.bounds.minX - 22, plan.bounds.maxX + 22);
    const z = side === 2 ? plan.bounds.minZ - 9 - rng.range(0, 26)
      : side === 3 ? plan.bounds.maxZ + 9 + rng.range(0, 26)
        : rng.range(plan.bounds.minZ - 20, plan.bounds.maxZ + 20);
    if (z < -80 && Math.abs(x) < 14.5) continue;
    plan.trees.push({ x, z, species: rng.chance(0.5) ? 'pine' : 'broadleaf', scale: rng.range(1.1, 1.75), rotY: rng.range(0, Math.PI * 2), tint: rng.pick(TREE_TINTS), radius: 0.5 });
  }
  // Flower beds in park, East Park & square
  for (let i = 0; i < 24; i++) {
    const fx = rng.range(park.minX + 3, park.maxX - 3);
    const fz = rng.range(park.minZ + 3, park.maxZ - 3);
    if (isClear(plan, fx, fz, 0.8)) plan.flowers.push({ x: fx, z: fz, color: rng.pick(FLOWER_COLORS), r: rng.range(0.55, 0.9) });
  }
  [[129, -5.8], [139, -5.8], [129, -12.2], [139, -12.2]].forEach(([x, z]) => {
    plan.flowers.push({ x, z, color: rng.pick(FLOWER_COLORS), r: 0.85 });
  });
  [[-12.5, -4], [12.5, -4], [-12.5, 4], [12.5, 4]].forEach(([x, z]) => {
    plan.flowers.push({ x, z, color: rng.pick(FLOWER_COLORS), r: 1.0 });
  });
}
