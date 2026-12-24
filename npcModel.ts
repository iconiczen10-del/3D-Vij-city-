// npcModel.ts — Lightweight shared-geometry articulated 3D citizen rig with distance-LOD animation
import * as THREE from 'three';
import type { NpcAgent } from './npcTypes';

export interface NpcSharedGeos {
  torso: THREE.BoxGeometry;
  head: THREE.BoxGeometry;
  hair: THREE.BoxGeometry;
  hat: THREE.CylinderGeometry;
  arm: THREE.BoxGeometry;
  leg: THREE.BoxGeometry;
  dispose(): void;
}

export interface NpcRig {
  id: string;
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  hitMesh: THREE.Mesh;
  materials: THREE.Material[];
}

export function createNpcSharedGeos(): NpcSharedGeos {
  const torso = new THREE.BoxGeometry(0.42, 0.56, 0.24);
  const head = new THREE.BoxGeometry(0.26, 0.26, 0.24);
  const hair = new THREE.BoxGeometry(0.28, 0.1, 0.26);
  const hat = new THREE.CylinderGeometry(0.2, 0.22, 0.1, 8);
  const arm = new THREE.BoxGeometry(0.11, 0.48, 0.12);
  arm.translate(0, -0.2, 0);
  const leg = new THREE.BoxGeometry(0.14, 0.62, 0.15);
  leg.translate(0, -0.31, 0);
  return {
    torso, head, hair, hat, arm, leg,
    dispose: () => { torso.dispose(); head.dispose(); hair.dispose(); hat.dispose(); arm.dispose(); leg.dispose(); },
  };
}

export function createNpcRig(npc: NpcAgent, geos: NpcSharedGeos): NpcRig {
  const a = npc.appearance;
  const skinMat = new THREE.MeshStandardMaterial({ color: a.skin, roughness: 0.72, metalness: 0.0 });
  const hairMat = new THREE.MeshStandardMaterial({ color: a.hair, roughness: 0.85, metalness: 0.0 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: a.shirt, roughness: 0.78, metalness: 0.0 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: a.pants, roughness: 0.84, metalness: 0.0 });
  const materials: THREE.Material[] = [skinMat, hairMat, shirtMat, pantsMat];

  const root = new THREE.Group();
  root.scale.setScalar(a.heightScale);
  const body = new THREE.Group();
  root.add(body);

  const torso = new THREE.Mesh(geos.torso, shirtMat);
  torso.position.y = 0.94;
  torso.castShadow = true;
  torso.userData = { interactType: 'npc', npcId: npc.id };
  body.add(torso);

  const head = new THREE.Group();
  head.position.y = 1.38;
  const headMesh = new THREE.Mesh(geos.head, skinMat);
  headMesh.castShadow = true;
  headMesh.userData = { interactType: 'npc', npcId: npc.id };
  const hairMesh = new THREE.Mesh(geos.hair, hairMat);
  hairMesh.position.y = 0.11;
  head.add(headMesh, hairMesh);
  if (a.hasHat) {
    const hatMesh = new THREE.Mesh(geos.hat, pantsMat);
    hatMesh.position.y = 0.19;
    head.add(hatMesh);
  }
  body.add(head);

  const makeArm = (x: number) => {
    const g = new THREE.Group();
    g.position.set(x, 1.18, 0);
    const m = new THREE.Mesh(geos.arm, shirtMat);
    g.add(m);
    body.add(g);
    return g;
  };
  const makeLeg = (x: number) => {
    const g = new THREE.Group();
    g.position.set(x, 0.65, 0);
    const m = new THREE.Mesh(geos.leg, pantsMat);
    g.add(m);
    body.add(g);
    return g;
  };
  const leftArm = makeArm(-0.27);
  const rightArm = makeArm(0.27);
  const leftLeg = makeLeg(-0.11);
  const rightLeg = makeLeg(0.11);

  return { id: npc.id, root, body, head, leftArm, rightArm, leftLeg, rightLeg, hitMesh: torso, materials };
}

/** Updates walk, idle breathing, and social gesture poses with distance-based animation LOD. */
export function animateNpcRig(rig: NpcRig, npc: NpcAgent, elapsedSec: number, distSq: number): void {
  rig.root.position.set(npc.x, npc.y, npc.z);
  rig.root.rotation.y = npc.yaw;

  // Far LOD (> 75m): transform only, skip limb rotations
  if (distSq > 75 * 75) return;

  if (npc.isMoving) {
    const swing = Math.sin(npc.walkPhase) * 0.52;
    rig.leftLeg.rotation.x = swing;
    rig.rightLeg.rotation.x = -swing;
    if (distSq < 38 * 38) {
      rig.leftArm.rotation.x = -swing * 0.72;
      rig.rightArm.rotation.x = swing * 0.72;
      rig.body.position.y = Math.abs(Math.sin(npc.walkPhase)) * 0.04;
      rig.head.rotation.y = 0;
    }
    return;
  }

  rig.leftLeg.rotation.x = 0;
  rig.rightLeg.rotation.x = 0;
  if (distSq >= 38 * 38) { rig.leftArm.rotation.x = 0; rig.rightArm.rotation.x = 0; return; }

  const phase = elapsedSec * 2.1 + npc.aiTickOffset;
  rig.body.position.y = Math.sin(phase) * 0.015;
  if (npc.activity === 'socialize') {
    rig.rightArm.rotation.x = -0.8 + Math.sin(phase * 2.2) * 0.35;
    rig.leftArm.rotation.x = -0.25;
    rig.head.rotation.y = Math.sin(phase * 0.9) * 0.18;
  } else {
    rig.leftArm.rotation.x = 0;
    rig.rightArm.rotation.x = 0;
    rig.head.rotation.y = Math.sin(phase * 0.5) * 0.12;
  }
}
