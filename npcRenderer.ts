// npcRenderer.ts — Decoupled Three.js bridge with Render Engine 3.0 instanced seated crowd and LOD tick throttling
import * as THREE from 'three';
import type { BuildingCullEntry } from './buildInteriorMesh';
import { createInstancedCrowd } from './instancedCrowd';
import { animateNpcRig, createNpcRig, createNpcSharedGeos, type NpcRig } from './npcModel';
import type { NpcSimulation } from './npcSimulation';
import type { RenderEngine } from './renderEngine';

export interface NpcRenderer {
  readonly group: THREE.Group;
  readonly visibleCount: number;
  readonly culledCount: number;
  readonly instancedSeatedCount: number;
  update(camera: THREE.PerspectiveCamera, elapsedSec: number, activeBuildingId?: string | null): void;
  raycastNpc(ndcX: number, ndcY: number, camera: THREE.Camera, px: number, pz: number): string | null;
  dispose(): void;
}

export function createNpcRenderer(
  scene: THREE.Scene,
  sim: NpcSimulation,
  renderEngine: RenderEngine,
  cullEntries: BuildingCullEntry[],
): NpcRenderer {
  const group = new THREE.Group();
  scene.add(group);
  const sharedGeos = createNpcSharedGeos();
  const crowd = createInstancedCrowd(scene);
  const entryByBuilding = new Map(cullEntries.map((e) => [e.building.id, e]));
  const rigs: NpcRig[] = [];
  const hitMeshes: THREE.Mesh[] = [];
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let visibleCount = 0;
  let culledCount = 0;
  let frameNum = 0;

  for (const npc of sim.npcs) {
    const rig = createNpcRig(npc, sharedGeos);
    group.add(rig.root);
    rigs.push(rig);
    hitMeshes.push(rig.hitMesh);
  }

  const update = (camera: THREE.PerspectiveCamera, elapsedSec: number, activeBuildingId: string | null = null) => {
    const cx = camera.position.x;
    const cz = camera.position.z;
    let shown = 0;
    let culled = 0;
    frameNum = (frameNum + 1) & 0xffff;
    crowd.beginFrame();

    for (let i = 0; i < rigs.length; i++) {
      const npc = sim.npcs[i];
      const rig = rigs[i];
      // Indoors: render when player is inside host building OR visible through High-tier see-through glass
      if (npc.locationKind === 'interior') {
        const inActive = !!activeBuildingId && npc.buildingId === activeBuildingId;
        const inGlass = !!npc.buildingId && renderEngine.glassBuildings.has(npc.buildingId);
        if (!inActive && !inGlass) {
          rig.root.visible = false;
          culled++;
          continue;
        }
        const entry = npc.buildingId ? entryByBuilding.get(npc.buildingId) : null;
        if (!entry || !entry.interiorGroup.visible) {
          rig.root.visible = false;
          culled++;
          continue;
        }
      }

      if (!renderEngine.isSphereVisible(npc.x, npc.y + 0.85, npc.z, 1.45)) {
        rig.root.visible = false;
        culled++;
        continue;
      }

      // Seated cricket spectators render in 4 GPU-instanced draw calls (still the exact same real citizens!)
      const isSeatedSpectator = npc.activity === 'spectate' && !!npc.seatKey && !npc.isMoving && npc.z > 120;
      if (isSeatedSpectator) {
        rig.root.visible = false;
        crowd.addSeated(npc, elapsedSec);
        shown++;
        continue;
      }

      const dx = npc.x - cx;
      const dz = npc.z - cz;
      const distSq = dx * dx + dz * dz;
      const tier = renderEngine.lod.classify(distSq, true);
      rig.root.visible = true;

      // Distance-based animation throttling (lives/results unchanged; simulation steps separately)
      if (tier === 0) {
        animateNpcRig(rig, npc, elapsedSec, distSq);
      } else if (tier === 1) {
        if ((frameNum + i) % 3 === 0 || !rig.root.position.x) animateNpcRig(rig, npc, elapsedSec, distSq);
        else { rig.root.position.set(npc.x, npc.y, npc.z); rig.root.rotation.y = npc.yaw; }
      } else if ((frameNum + i) % 6 === 0) {
        rig.root.position.set(npc.x, npc.y, npc.z);
        rig.root.rotation.y = npc.yaw;
      }
      shown++;
    }
    crowd.endFrame();
    visibleCount = shown;
    culledCount = culled;
  };

  const raycastNpc = (ndcX: number, ndcY: number, camera: THREE.Camera, px: number, pz: number): string | null => {
    const targets: THREE.Object3D[] = [];
    for (let i = 0; i < rigs.length; i++) {
      if (!rigs[i].root.visible) continue;
      const n = sim.npcs[i];
      if (Math.hypot(n.x - px, n.z - pz) <= 18) targets.push(hitMeshes[i]);
    }
    if (targets.length > 0) {
      ndc.set(ndcX, ndcY);
      raycaster.setFromCamera(ndc, camera);
      raycaster.far = 18;
      const hits = raycaster.intersectObjects(targets, false);
      if (hits.length) {
        const ud = hits[0].object.userData as { npcId?: string };
        return ud.npcId ?? null;
      }
    }
    return crowd.raycast(ndcX, ndcY, camera, px, pz);
  };

  return {
    group,
    get visibleCount() { return visibleCount; },
    get culledCount() { return culledCount; },
    get instancedSeatedCount() { return crowd.count; },
    update,
    raycastNpc,
    dispose: () => {
      scene.remove(group);
      crowd.dispose();
      for (const r of rigs) r.materials.forEach((m) => m.dispose());
      sharedGeos.dispose();
    },
  };
}
