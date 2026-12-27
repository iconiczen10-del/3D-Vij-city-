// instancedCrowd.ts — Draws seated cricket stadium spectators in 4 GPU-instanced batches linked to real citizens
import * as THREE from 'three';
import type { NpcAgent } from './npcTypes';

const MAX_SEATED = 120;

export interface InstancedCrowd {
  readonly count: number;
  beginFrame(): void;
  addSeated(npc: NpcAgent, elapsedSec: number): void;
  endFrame(): void;
  raycast(ndcX: number, ndcY: number, camera: THREE.Camera, px: number, pz: number): string | null;
  dispose(): void;
}

export function createInstancedCrowd(scene: THREE.Scene): InstancedCrowd {
  const group = new THREE.Group();
  group.name = 'instanced_stadium_crowd';
  scene.add(group);

  const torsoGeo = new THREE.BoxGeometry(0.42, 0.54, 0.24);
  const headGeo = new THREE.BoxGeometry(0.26, 0.26, 0.24);
  const hairGeo = new THREE.BoxGeometry(0.28, 0.1, 0.26);
  const legsGeo = new THREE.BoxGeometry(0.36, 0.2, 0.44);

  const mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.78, metalness: 0.0 });
  const torsoMesh = new THREE.InstancedMesh(torsoGeo, mat, MAX_SEATED);
  const headMesh = new THREE.InstancedMesh(headGeo, mat, MAX_SEATED);
  const hairMesh = new THREE.InstancedMesh(hairGeo, mat, MAX_SEATED);
  const legsMesh = new THREE.InstancedMesh(legsGeo, mat, MAX_SEATED);

  for (const m of [torsoMesh, headMesh, hairMesh, legsMesh]) {
    m.count = 0;
    m.frustumCulled = false;
    group.add(m);
  }

  const slotToNpcId: string[] = [];
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let count = 0;

  return {
    get count() { return count; },
    beginFrame: () => {
      count = 0;
      slotToNpcId.length = 0;
    },
    addSeated: (npc, elapsedSec) => {
      if (count >= MAX_SEATED) return;
      const i = count++;
      slotToNpcId.push(npc.id);
      const a = npc.appearance;
      const s = a.heightScale;
      const sin = Math.sin(npc.yaw);
      const cos = Math.cos(npc.yaw);
      const cheer = npc.cricketPose === 'seat_clap';
      const bob = Math.sin(elapsedSec * (cheer ? 6.2 : 2.6) + npc.aiTickOffset) * (cheer ? 0.09 : 0.025);
      const baseY = npc.y;

      // Seated torso
      dummy.position.set(npc.x, baseY + (0.82 + bob) * s, npc.z);
      dummy.rotation.set(0, npc.yaw, 0);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      torsoMesh.setMatrixAt(i, dummy.matrix);
      color.set(a.shirt);
      torsoMesh.setColorAt(i, color);

      // Head
      dummy.position.set(npc.x, baseY + (1.24 + bob) * s, npc.z);
      dummy.rotation.set(0, npc.yaw + Math.sin(elapsedSec * 0.9 + npc.aiTickOffset) * 0.16, 0);
      dummy.updateMatrix();
      headMesh.setMatrixAt(i, dummy.matrix);
      color.set(a.skin);
      headMesh.setColorAt(i, color);

      // Hair
      dummy.position.set(npc.x, baseY + (1.35 + bob) * s, npc.z);
      dummy.updateMatrix();
      hairMesh.setMatrixAt(i, dummy.matrix);
      color.set(a.hair);
      hairMesh.setColorAt(i, color);

      // Bent seated legs projecting forward
      dummy.position.set(npc.x + sin * 0.18 * s, baseY + 0.44 * s, npc.z + cos * 0.18 * s);
      dummy.rotation.set(0, npc.yaw, 0);
      dummy.updateMatrix();
      legsMesh.setMatrixAt(i, dummy.matrix);
      color.set(a.pants);
      legsMesh.setColorAt(i, color);
    },
    endFrame: () => {
      const visible = count > 0;
      for (const m of [torsoMesh, headMesh, hairMesh, legsMesh]) {
        m.count = count;
        m.visible = visible;
        if (visible) {
          m.instanceMatrix.needsUpdate = true;
          if (m.instanceColor) m.instanceColor.needsUpdate = true;
        }
      }
    },
    raycast: (ndcX, ndcY, camera, _px, _pz) => {
      if (count === 0) return null;
      ndc.set(ndcX, ndcY);
      raycaster.setFromCamera(ndc, camera);
      raycaster.far = 26;
      const hits = raycaster.intersectObject(torsoMesh, false);
      if (!hits.length) return null;
      const idx = hits[0].instanceId;
      return typeof idx === 'number' && idx < slotToNpcId.length ? slotToNpcId[idx] : null;
    },
    dispose: () => {
      scene.remove(group);
      torsoGeo.dispose(); headGeo.dispose(); hairGeo.dispose(); legsGeo.dispose();
      mat.dispose();
    },
  };
}
