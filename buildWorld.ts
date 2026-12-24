// buildWorld.ts — Assembles ground, all 22 buildings, and town props into a world group
import * as THREE from 'three';
import { buildCivicMesh } from './buildCivic';
import { buildCommercialMesh } from './buildCommercial';
import { buildGround } from './buildGround';
import { buildHomeMesh } from './buildHomes';
import { buildPowerPlantMesh } from './buildPowerPlant';
import { buildProps } from './buildProps';
import type { MaterialLib } from './materialLib';
import type { TownPlan } from './types';

export function populateWorldGroup(group: THREE.Group, plan: TownPlan, mats: MaterialLib): void {
  while (group.children.length > 0) group.remove(group.children[0]);
  buildGround(plan, mats, group);
  for (const b of plan.buildings) {
    if (b.category === 'home') group.add(buildHomeMesh(b, mats));
    else if (b.category === 'utility') group.add(buildPowerPlantMesh(b, plan, mats));
    else if (b.category === 'office' || b.category === 'industrial') group.add(buildCommercialMesh(b, mats));
    else group.add(buildCivicMesh(b, mats));
  }
  buildProps(plan, mats, group);
}
