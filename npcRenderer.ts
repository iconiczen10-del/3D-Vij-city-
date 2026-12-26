// npcRenderer.ts — Decoupled Three.js bridge syncing citizen rigs with Render Engine v2.0 culling and LOD
import * as THREE from 'three';
import type { BuildingCullEntry } from './buildInteriorMesh';
import { animateNpcRig, createNpcRig, createNpcSharedGeos, type NpcRig } from './npcModel';
import type { NpcSimulation } from './npcSimulation';
import type { RenderEngine } from './renderEngine';

export interface NpcRenderer {
  readonly group: THREE.Group;
  visibleCount: number;
  culledCount: number;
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
  const entryByBuilding = new Map(cullEntries.map((e) => [e.building.id, e]));
  const rigs: NpcRig[] = [];
  const hitMeshes: THREE.Mesh[] = [];
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let visibleCount = 0;
  let culledCount = 0;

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

    for (let i = 0; i < rigs.length; i++) {
      const npc = sim.npcs[i];
      const rig = rigs[i];
      // Indoors: render ONLY when the player is inside the host building
      if (npc.locationKind === 'interior') {
        if (!activeBuildingId || npc.buildingId !== activeBuildingId) {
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
      const dx = npc.x - cx;
      const dz = npc.z - cz;
      const distSq = dx * dx + dz * dz;
      if (!renderEngine.isSphereVisible(npc.x, npc.y + 0.85, npc.z, 1.45)) {
        rig.root.visible = false;
        culled++;
        continue;
      }
      rig.root.visible = true;
      renderEngine.lod.classify(distSq, true);
      animateNpcRig(rig, npc, elapsedSec, distSq);
      shown++;
    }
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
    if (targets.length === 0) return null;
    ndc.set(ndcX, ndcY);
    raycaster.setFromCamera(ndc, camera);
    raycaster.far = 18;
    const hits = raycaster.intersectObjects(targets, false);
    if (!hits.length) return null;
    const ud = hits[0].object.userData as { npcId?: string };
    return ud.npcId ?? null;
  };

  return {
    group,
    get visibleCount() { return visibleCount; },
    get culledCount() { return culledCount; },
    update,
    raycastNpc,
    dispose: () => {
      scene.remove(group);
      for (const r of rigs) r.materials.forEach((m) => m.dispose());
      sharedGeos.dispose();
    },
  };
}
