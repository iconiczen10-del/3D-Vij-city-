// buildWorld.ts — Assembles ground, all 22 hollow enterable buildings with interiors, and town props
import * as THREE from 'three';
import { buildCivicMesh } from './buildCivic';
import { buildCommercialMesh } from './buildCommercial';
import { buildGround } from './buildGround';
import { buildHomeMesh } from './buildHomes';
import { buildInteriorMesh, type DoorMeshBinding, type SwitchMeshBinding } from './buildInteriorMesh';
import { buildPowerPlantMesh } from './buildPowerPlant';
import { buildProps } from './buildProps';
import type { MaterialLib } from './materialLib';
import type { TownPlan } from './types';

export interface BuiltWorld {
  doors: DoorMeshBinding[];
  switches: SwitchMeshBinding[];
}

export function populateWorldGroup(group: THREE.Group, plan: TownPlan, mats: MaterialLib): BuiltWorld {
  while (group.children.length > 0) group.remove(group.children[0]);
  const doors: DoorMeshBinding[] = [];
  const switches: SwitchMeshBinding[] = [];
  buildGround(plan, mats, group);
  for (const b of plan.buildings) {
    if (b.interiorData) {
      const rig = buildInteriorMesh(b, b.interiorData, mats);
      group.add(rig.group);
      doors.push(...rig.doors);
      switches.push(...rig.switches);
    }
    if (b.category === 'home') group.add(buildHomeMesh(b, mats));
    else if (b.category === 'utility') group.add(buildPowerPlantMesh(b, plan, mats));
    else if (b.category === 'office' || b.category === 'industrial') group.add(buildCommercialMesh(b, mats));
    else group.add(buildCivicMesh(b, mats));
  }
  buildProps(plan, mats, group);
  return { doors, switches };
}
