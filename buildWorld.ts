// buildWorld.ts — Assembles ground, 33 grouped cullable buildings, instanced shrubs/props, and registers Render Engine v2.0
import * as THREE from 'three';
import { buildBuildingDetails, type BuildingDetailHandle } from './buildBuildingDetails';
import type { WeatheringMaterials } from './buildingWeathering';
import { buildCityPerimeter } from './cityPerimeter';
import { buildCivicMesh } from './buildCivic';
import { buildCommercialMesh } from './buildCommercial';
import { buildCricketHqMesh } from './buildCricketHq';
import { buildCricketStadium } from './buildCricketStadium';
import { buildGround } from './buildGround';
import { buildHomeMesh } from './buildHomes';
import { buildInteriorMesh, type BuildingCullEntry, type DoorMeshBinding, type FurnitureHitBinding, type SwitchMeshBinding } from './buildInteriorMesh';
import { buildExpansionWorld } from './buildExpansionWorld';
import { buildFuelStation, type FuelStationHandle } from './buildFuelStation';
import { buildImperialWorld } from './buildImperialWorld';
import { buildPowerPlantMesh } from './buildPowerPlant';
import { buildProps } from './buildProps';
import { buildVijMotors } from './buildVijMotors';
import { buildExpansionShopMesh, buildVmcMesh } from './buildVmc';
import type { StadiumRuntime } from './cricketTypes';
import type { InstanceTransform } from './instancedRenderingManager';
import type { MaterialLib } from './materialLib';
import type { RenderEngine } from './renderEngine';
import type { BuildingData, TownPlan } from './types';

export interface BuildingRigRecord {
  building: BuildingData;
  rootGroup: THREE.Group;
  interiorGroup: THREE.Group | null;
  furnitureGroup: THREE.Group | null;
}

export interface BuiltWorld {
  doors: DoorMeshBinding[];
  switches: SwitchMeshBinding[];
  cullEntries: BuildingCullEntry[];
  furnitureHits: FurnitureHitBinding[];
  buildingRigs: BuildingRigRecord[];
  fountainGroup: THREE.Group | null;
  gazeboGroup: THREE.Group | null;
  hillMat: THREE.MeshStandardMaterial | null;
  treeHandles: import('./buildTrees').TreeSeasonHandles;
  bloomMesh: THREE.InstancedMesh | null;
  propsGroup: THREE.Group;
  flowerMeshes: THREE.InstancedMesh[];
  lampMeshes: THREE.InstancedMesh[];
  detailHandles: BuildingDetailHandle[];
  stadium: StadiumRuntime;
  fuelStation: FuelStationHandle;
  expansionGroup: THREE.Group;
  vijMotorsGroup: THREE.Group;
  highwayGroup: THREE.Group; imperialGroup: THREE.Group;
  highway: import('./buildImperialHighway').HighwayHandles;
}

export function populateWorldGroup(
  group: THREE.Group,
  plan: TownPlan,
  mats: MaterialLib,
  renderEngine?: RenderEngine,
  weathering?: WeatheringMaterials,
): BuiltWorld {
  while (group.children.length > 0) group.remove(group.children[0]);
  renderEngine?.resetScene();

  const doors: DoorMeshBinding[] = [];
  const switches: SwitchMeshBinding[] = [];
  const cullEntries: BuildingCullEntry[] = [];
  const furnitureHits: FurnitureHitBinding[] = [];
  const buildingRigs: BuildingRigRecord[] = [];
  const detailHandles: BuildingDetailHandle[] = [];
  const shrubItems: InstanceTransform[] = [];

  const groundGroup = buildGround(plan, mats, group);
  const hillMat = (groundGroup.userData.hillMat as THREE.MeshStandardMaterial) ?? null;

  for (const b of plan.buildings) {
    const bGroup = new THREE.Group();
    let interiorGroup: THREE.Group | null = null;
    let furnitureGroup: THREE.Group | null = null;
    if (b.interiorData) {
      const rig = buildInteriorMesh(b, b.interiorData, mats);
      bGroup.add(rig.group);
      interiorGroup = rig.interiorGroup;
      furnitureGroup = rig.furnitureGroup;
      doors.push(...rig.doors);
      switches.push(...rig.switches);
      furnitureHits.push(...rig.furnitureHits);
      cullEntries.push({ building: b, interiorGroup: rig.interiorGroup, exteriorDoor: rig.exteriorDoor, windowMesh: rig.windowMesh });
    }
    if (b.category === 'home') {
      bGroup.add(buildHomeMesh(b, mats));
      const s = Math.sin(b.rotY); const c = Math.cos(b.rotY);
      const localZ = b.d / 2 + 0.4;
      for (const lx of [-1.65, 1.65]) {
        shrubItems.push({ x: b.x + lx * c + localZ * s, y: 0.31, z: b.z - lx * s + localZ * c, ry: b.rotY });
      }
    } else if (b.category === 'utility') bGroup.add(buildPowerPlantMesh(b, plan, mats));
    else if (b.kind === 'cricket_hq') bGroup.add(buildCricketHqMesh(b, mats));
    else if (b.kind === 'vmc_hq' || b.kind === 'vmc_pwd') bGroup.add(buildVmcMesh(b, mats));
    else if (b.kind === 'bakery' || b.kind === 'hardware' || b.kind === 'pharmacy') bGroup.add(buildExpansionShopMesh(b, mats));
    else if (b.category === 'office' || b.category === 'industrial') bGroup.add(buildCommercialMesh(b, mats));
    else bGroup.add(buildCivicMesh(b, mats));

    if (weathering) {
      const dh = buildBuildingDetails(b, plan.seed, mats, weathering);
      bGroup.add(dh.coreGroup, dh.secondaryGroup);
      detailHandles.push(dh);
    }

    group.add(bGroup);
    buildingRigs.push({ building: b, rootGroup: bGroup, interiorGroup, furnitureGroup });
    renderEngine?.frustum.registerObject(b.id, bGroup, 'building', { occluderId: b.id });
  }

  // All 40 home front shrubs rendered in a single instanced draw call
  if (shrubItems.length > 0) {
    const shrubGeo = new THREE.BoxGeometry(1.1, 0.62, 0.65);
    const shrubMat = mats.solid('#496a39', 0.92, 0.0);
    if (renderEngine) {
      renderEngine.instancing.createBatch('home_shrubs', shrubGeo, shrubMat, shrubItems, group, { ownsGeometry: true });
    } else {
      const m = new THREE.InstancedMesh(shrubGeo, shrubMat, shrubItems.length);
      const d = new THREE.Object3D();
      shrubItems.forEach((it, i) => {
        d.position.set(it.x, it.y, it.z); d.rotation.set(0, it.ry ?? 0, 0); d.updateMatrix();
        m.setMatrixAt(i, d.matrix);
      });
      m.computeBoundingSphere();
      group.add(m);
    }
  }

  const builtProps = buildProps(plan, mats, group, renderEngine);
  const expansionGroup = buildExpansionWorld(plan, mats, group);
  const stadium = buildCricketStadium(plan, mats, group);
  buildCityPerimeter(plan, mats, group);
  const vijMotorsGroup = buildVijMotors(mats, group);
  const fuelStation = buildFuelStation(mats, group);
  const { highwayGroup, highway, imperialGroup } = buildImperialWorld(mats, group);
  renderEngine?.configureWorld(plan.buildings, cullEntries);
  return {
    doors, switches, cullEntries, furnitureHits, buildingRigs,
    fountainGroup: builtProps.fountainGroup, gazeboGroup: builtProps.gazeboGroup,
    hillMat, treeHandles: builtProps.treeHandles, bloomMesh: builtProps.bloomMesh,
    propsGroup: builtProps.group, flowerMeshes: builtProps.flowerMeshes, lampMeshes: builtProps.lampMeshes,
    detailHandles, stadium, fuelStation, expansionGroup, vijMotorsGroup, highwayGroup, highway, imperialGroup,
  };
}
