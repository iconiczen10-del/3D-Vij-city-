// npcRenderer.ts — Decoupled Three.js bridge syncing 30 citizen rigs with Render Engine v1.0 culling
import * as THREE from 'three';
import type { BuildingCullEntry } from './buildInteriorMesh';
import { animateNpcRig, createNpcRig, createNpcSharedGeos, type NpcRig } from './npcModel';
import type { NpcSimulation } from './npcSimulation';
import type { RenderEngine } from './renderEngine';

export interface NpcRenderer {
  readonly group: THREE.Group;
  visibleCount: number;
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
  const _frustum = new THREE.Frustum();
  const _proj = new THREE.Matrix4();
  const _sphere = new THREE.Sphere(new THREE.Vector3(), 1.45);
  let visibleCount = 0;

  for (const npc of sim.npcs) {
    const rig = createNpcRig(npc, sharedGeos);
    group.add(rig.root);
    rigs.push(rig);
    hitMeshes.push(rig.hitMesh);
  }

  // Keep reference so unused param lint stays happy while respecting Render Engine v1.0 ownership
  void renderEngine;

  const update = (camera: THREE.PerspectiveCamera, elapsedSec: number, activeBuildingId: string | null = null) => {
    camera.updateMatrixWorld(false);
    _proj.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    _frustum.setFromProjectionMatrix(_proj);
    const cx = camera.position.x;
    const cz = camera.position.z;
    let shown = 0;

    for (let i = 0; i < rigs.length; i++) {
      const npc = sim.npcs[i];
      const rig = rigs[i];
      // Indoors: render ONLY when the player is inside the host building
      if (npc.locationKind === 'interior') {
        if (!activeBuildingId || npc.buildingId !== activeBuildingId) {
          rig.root.visible = false;
          continue;
        }
        const entry = npc.buildingId ? entryByBuilding.get(npc.buildingId) : null;
        if (!entry || !entry.interiorGroup.visible) {
          rig.root.visible = false;
          continue;
        }
      }
      const dx = npc.x - cx;
      const dz = npc.z - cz;
      const distSq = dx * dx + dz * dz;
      if (distSq > camera.far * camera.far) {
        rig.root.visible = false;
        continue;
      }
      _sphere.center.set(npc.x, npc.y + 0.85, npc.z);
      if (!_frustum.intersectsSphere(_sphere)) {
        rig.root.visible = false;
        continue;
      }
      rig.root.visible = true;
      animateNpcRig(rig, npc, elapsedSec, distSq);
      shown++;
    }
    visibleCount = shown;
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
    update,
    raycastNpc,
    dispose: () => {
      scene.remove(group);
      for (const r of rigs) r.materials.forEach((m) => m.dispose());
      sharedGeos.dispose();
    },
  };
}
