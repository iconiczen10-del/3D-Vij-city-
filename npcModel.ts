// npcModel.ts — Lightweight shared-geometry articulated 3D citizen rig with cricket kits and distance-LOD animation
import * as THREE from 'three';
import { attachCricketKit, createCricketKitGeos, updateCricketKitVisibility, type CricketKitGeos, type CricketKitHandle } from './cricketKits';
import { applyNpcPose } from './npcPoses';
import type { NpcAgent } from './npcTypes';

export interface NpcSharedGeos {
  torso: THREE.BoxGeometry;
  head: THREE.BoxGeometry;
  hair: THREE.BoxGeometry;
  hat: THREE.CylinderGeometry;
  arm: THREE.BoxGeometry;
  leg: THREE.BoxGeometry;
  shadow: THREE.PlaneGeometry;
  shadowMat: THREE.MeshBasicMaterial;
  shadowTex: THREE.CanvasTexture;
  cricketKits: CricketKitGeos;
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
  cricketKit?: CricketKitHandle | null;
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
  const shadow = new THREE.PlaneGeometry(0.92, 0.92);
  shadow.rotateX(-Math.PI / 2);
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const gx = c.getContext('2d')!;
  const grad = gx.createRadialGradient(32, 32, 4, 32, 32, 30);
  grad.addColorStop(0, 'rgba(10,14,18,0.55)');
  grad.addColorStop(0.55, 'rgba(12,16,20,0.28)');
  grad.addColorStop(1, 'rgba(12,16,20,0.0)');
  gx.fillStyle = grad; gx.fillRect(0, 0, 64, 64);
  const shadowTex = new THREE.CanvasTexture(c);
  shadowTex.colorSpace = THREE.SRGBColorSpace;
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex, transparent: true, opacity: 0.78, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1,
  });
  const cricketKits = createCricketKitGeos();
  return {
    torso, head, hair, hat, arm, leg, shadow, shadowMat, shadowTex, cricketKits,
    dispose: () => { torso.dispose(); head.dispose(); hair.dispose(); hat.dispose(); arm.dispose(); leg.dispose(); shadow.dispose(); shadowMat.dispose(); shadowTex.dispose(); cricketKits.dispose(); },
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
  const shadowDisc = new THREE.Mesh(geos.shadow, geos.shadowMat);
  shadowDisc.position.y = 0.03;
  root.add(shadowDisc);
  const body = new THREE.Group();
  root.add(body);

  const torso = new THREE.Mesh(geos.torso, shirtMat);
  torso.position.y = 0.94;
  torso.castShadow = false;
  torso.userData = { interactType: 'npc', npcId: npc.id };
  body.add(torso);

  const head = new THREE.Group();
  head.position.y = 1.38;
  const headMesh = new THREE.Mesh(geos.head, skinMat);
  headMesh.castShadow = false;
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
    g.add(new THREE.Mesh(geos.arm, shirtMat));
    body.add(g);
    return g;
  };
  const makeLeg = (x: number) => {
    const g = new THREE.Group();
    g.position.set(x, 0.65, 0);
    g.add(new THREE.Mesh(geos.leg, pantsMat));
    body.add(g);
    return g;
  };
  const leftArm = makeArm(-0.27);
  const rightArm = makeArm(0.27);
  const leftLeg = makeLeg(-0.11);
  const rightLeg = makeLeg(0.11);
  const cricketKit = attachCricketKit(npc, geos.cricketKits, head, body, leftArm, rightArm, leftLeg, rightLeg);
  if (cricketKit) materials.push(...cricketKit.materials);

  return { id: npc.id, root, body, head, leftArm, rightArm, leftLeg, rightLeg, hitMesh: torso, cricketKit, materials };
}

/** Updates articulated citizen poses with distance-based animation LOD. */
export function animateNpcRig(rig: NpcRig, npc: NpcAgent, elapsedSec: number, distSq: number): void {
  updateCricketKitVisibility(rig.cricketKit ?? undefined, npc);
  applyNpcPose(rig, npc, elapsedSec, distSq);
}
