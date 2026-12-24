// breakableProps.ts — Registers and hides outdoor instanced props and breakable town landmarks
import * as THREE from 'three';
import type { BreakableMaterial } from './breakableTypes';
import type { InstancedRenderingManager } from './instancedRenderingManager';
import type { RenderEngine } from './renderEngine';
import type { TownPlan } from './types';

export interface OutdoorPropRecord {
  id: string; label: string;
  kind: 'tree' | 'lamp' | 'bench' | 'shrub' | 'flower' | 'fountain' | 'gazebo';
  material: BreakableMaterial;
  x: number; y: number; z: number; radius: number; height: number;
  hp: number; maxHp: number; broken: boolean;
  batches: Array<{ batchId: string; index: number }>;
  group?: THREE.Group;
  colliderBoxIds?: string[];
  colliderCircleIds?: string[];
}

function circleIds(plan: TownPlan, x: number, z: number, kind: string, tol: number): string[] {
  return plan.collidersCircle.filter((c) => c.kind === kind && Math.hypot(c.x - x, c.z - z) <= tol).map((c) => c.id);
}
function boxIds(plan: TownPlan, x: number, z: number, kind: string, tol: number): string[] {
  return plan.collidersBox.filter((b) => b.kind === kind && Math.hypot((b.minX + b.maxX) * 0.5 - x, (b.minZ + b.maxZ) * 0.5 - z) <= tol).map((b) => b.id);
}

export function buildOutdoorPropRecords(
  plan: TownPlan, fountainGroup: THREE.Group | null, gazeboGroup: THREE.Group | null,
): OutdoorPropRecord[] {
  const out: OutdoorPropRecord[] = [];
  let broadIdx = 0; let pineIdx = 0;
  plan.trees.forEach((t, i) => {
    const batches = t.species === 'broadleaf'
      ? [{ batchId: 'trees_broad_trunks', index: broadIdx }, { batchId: 'trees_broad_crowns', index: broadIdx++ }]
      : [{ batchId: 'trees_pine_trunks', index: pineIdx }, { batchId: 'trees_pine_low', index: pineIdx }, { batchId: 'trees_pine_top', index: pineIdx++ }];
    out.push({
      id: `tree_${i}`, label: t.species === 'pine' ? 'Pine Tree' : 'Shade Tree',
      kind: 'tree', material: 'foliage', x: t.x, y: 2.2 * t.scale, z: t.z,
      radius: Math.max(1.2, t.radius * 1.4), height: 4.8 * t.scale, hp: 36, maxHp: 36, broken: false,
      batches, colliderCircleIds: circleIds(plan, t.x, t.z, 'tree', 0.9),
    });
  });

  const streetCount = plan.lamps.filter((x) => x.style === 'street').length;
  let streetIdx = 0; let parkIdx = 0;
  plan.lamps.forEach((l, i) => {
    const batches = [{ batchId: 'lamps_poles', index: i }];
    if (l.style === 'street') {
      const k = streetIdx++;
      batches.push(
        { batchId: 'lamps_street_arms', index: k }, { batchId: 'lamps_street_hoods', index: k },
        { batchId: 'lamps_street_bulbs', index: k }, { batchId: 'lamps_glow_pools', index: k },
      );
    } else {
      const k = parkIdx++;
      batches.push(
        { batchId: 'lamps_park_globes', index: k }, { batchId: 'lamps_park_caps', index: k },
        { batchId: 'lamps_glow_pools', index: streetCount + k },
      );
    }
    out.push({
      id: `lamp_${i}`, label: l.style === 'street' ? 'Street Lamp' : 'Park Lamp',
      kind: 'lamp', material: 'metal', x: l.x, y: l.height * 0.55, z: l.z,
      radius: 0.75, height: l.height, hp: 22, maxHp: 22, broken: false,
      batches, colliderCircleIds: circleIds(plan, l.x, l.z, 'lamp', 0.8),
    });
  });

  plan.benches.forEach((bn, i) => {
    out.push({
      id: `bench_${i}`, label: 'Park Bench', kind: 'bench', material: 'wood',
      x: bn.x, y: 0.5, z: bn.z, radius: 1.15, height: 1.0, hp: 20, maxHp: 20, broken: false,
      batches: [
        { batchId: 'benches_seats', index: i }, { batchId: 'benches_backs', index: i },
        { batchId: 'benches_legs', index: i * 2 }, { batchId: 'benches_legs', index: i * 2 + 1 },
      ],
      colliderBoxIds: boxIds(plan, bn.x, bn.z, 'bench', 1.2),
    });
  });

  let shrubIdx = 0;
  for (const b of plan.buildings) {
    if (b.category !== 'home') continue;
    const s = Math.sin(b.rotY); const c = Math.cos(b.rotY); const lz = b.d / 2 + 0.4;
    for (const lx of [-1.65, 1.65]) {
      out.push({
        id: `shrub_${shrubIdx}`, label: 'Front Shrub', kind: 'shrub', material: 'foliage',
        x: b.x + lx * c + lz * s, y: 0.35, z: b.z - lx * s + lz * c,
        radius: 0.85, height: 0.9, hp: 12, maxHp: 12, broken: false,
        batches: [{ batchId: 'home_shrubs', index: shrubIdx++ }],
      });
    }
  }

  plan.flowers.forEach((fl, i) => {
    out.push({
      id: `flower_${i}`, label: 'Flower Bed', kind: 'flower', material: 'foliage',
      x: fl.x, y: 0.28, z: fl.z, radius: Math.max(0.9, fl.r + 0.2), height: 0.65, hp: 10, maxHp: 10, broken: false,
      batches: [{ batchId: 'flower_beds', index: i }, { batchId: 'flower_blooms', index: i }],
    });
  });

  if (fountainGroup) {
    out.push({
      id: 'square_fountain', label: 'Square Fountain', kind: 'fountain', material: 'stone',
      x: 0, y: 1.2, z: 0, radius: plan.square.fountainR + 0.45, height: 3.0, hp: 60, maxHp: 60, broken: false,
      batches: [], group: fountainGroup,
      colliderCircleIds: circleIds(plan, 0, 0, 'fountain', plan.square.fountainR + 1.5),
      colliderBoxIds: boxIds(plan, 0, 0, 'fountain', plan.square.fountainR + 1.5),
    });
  }
  if (gazeboGroup) {
    out.push({
      id: 'park_gazebo', label: 'Park Gazebo', kind: 'gazebo', material: 'wood',
      x: plan.park.gazeboX, y: 2.0, z: plan.park.gazeboZ, radius: 3.8, height: 4.8, hp: 55, maxHp: 55, broken: false,
      batches: [], group: gazeboGroup, colliderBoxIds: boxIds(plan, plan.park.gazeboX, plan.park.gazeboZ, 'gazebo', 4.5),
    });
  }
  return out;
}

export function hideOutdoorProp(
  prop: OutdoorPropRecord, plan: TownPlan, inst?: InstancedRenderingManager, renderEngine?: RenderEngine,
): void {
  prop.broken = true;
  if (inst) for (const ref of prop.batches) inst.setInstanceVisible(ref.batchId, ref.index, false);
  if (prop.group) {
    prop.group.visible = false;
    const entry = renderEngine?.frustum.entries.find((e) => e.id === prop.id);
    if (entry) { entry.inFrustum = false; entry.alwaysVisible = false; }
  }
  if (prop.colliderCircleIds?.length) {
    const drop = new Set(prop.colliderCircleIds);
    plan.collidersCircle = plan.collidersCircle.filter((c) => !drop.has(c.id));
  }
  if (prop.colliderBoxIds?.length) {
    const drop = new Set(prop.colliderBoxIds);
    plan.collidersBox = plan.collidersBox.filter((b) => !drop.has(b.id));
  }
}
