// highwayLife.ts — Animated circling highway birds (instanced) with Low-quality density scaling
import * as THREE from 'three';
import { HIGHWAY_BOUNDS } from './imperialConfig';
import type { MaterialLib } from './materialLib';
import type { QualityLevel } from './types';

export interface HighwayLifeHandles {
  group: THREE.Group;
  setQuality(q: QualityLevel): void;
  update(elapsedSec: number, playerZ: number, raining: boolean): void;
}

interface FlockBird {
  cx: number;
  cz: number;
  alt: number;
  rad: number;
  speed: number;
  phase: number;
  scale: number;
}

export function buildHighwayLife(mats: MaterialLib): HighwayLifeHandles {
  const group = new THREE.Group();
  group.name = 'highway_life';

  const birds: FlockBird[] = [];
  for (let i = 0; i < 14; i++) {
    const z = HIGHWAY_BOUNDS.maxZ - 20 - (i * 11.5);
    birds.push({
      cx: ((i % 3) - 1) * 14,
      cz: z,
      alt: 13 + (i % 5) * 2.6,
      rad: 10 + (i % 4) * 4.5,
      speed: 0.28 + (i % 4) * 0.08,
      phase: i * 1.37,
      scale: 0.85 + (i % 3) * 0.2,
    });
  }

  const wingGeo = new THREE.BoxGeometry(0.95, 0.06, 0.34);
  wingGeo.translate(0.46, 0, 0);
  const bodyGeo = new THREE.BoxGeometry(0.24, 0.16, 0.56);
  const birdMat = mats.solid('#383430', 0.88, 0.04);

  const bodies = new THREE.InstancedMesh(bodyGeo, birdMat, birds.length);
  const wingL = new THREE.InstancedMesh(wingGeo, birdMat, birds.length);
  const wingR = new THREE.InstancedMesh(wingGeo, birdMat, birds.length);
  bodies.frustumCulled = false;
  wingL.frustumCulled = false;
  wingR.frustumCulled = false;
  group.add(bodies, wingL, wingR);

  let activeCount = birds.length;
  const dummy = new THREE.Object3D();

  return {
    group,
    setQuality: (q) => {
      activeCount = q === 'low' ? 4 : q === 'medium' ? 9 : birds.length;
      bodies.count = activeCount;
      wingL.count = activeCount;
      wingR.count = activeCount;
    },
    update: (elapsedSec, playerZ, raining) => {
      // Distance cull overhead birds when well inside Vij or deep inside Imperial
      const inRange = playerZ <= -52 && playerZ >= -310 && !raining;
      group.visible = inRange;
      if (!inRange) return;

      for (let i = 0; i < activeCount; i++) {
        const b = birds[i];
        const a = b.phase + elapsedSec * b.speed;
        const x = b.cx + Math.cos(a) * b.rad;
        const z = b.cz + Math.sin(a) * b.rad * 0.72;
        const y = b.alt + Math.sin(elapsedSec * 0.9 + b.phase) * 0.85;
        const yaw = Math.atan2(-Math.sin(a) * b.rad, Math.cos(a) * b.rad * 0.72);
        const flap = Math.sin(elapsedSec * 6.5 + b.phase * 2.2) * 0.52;

        dummy.position.set(x, y, z);
        dummy.rotation.set(0, yaw, 0);
        dummy.scale.setScalar(b.scale);
        dummy.updateMatrix();
        bodies.setMatrixAt(i, dummy.matrix);

        dummy.rotation.set(0, yaw, flap);
        dummy.updateMatrix();
        wingL.setMatrixAt(i, dummy.matrix);

        dummy.rotation.set(0, yaw + Math.PI, -flap);
        dummy.updateMatrix();
        wingR.setMatrixAt(i, dummy.matrix);
      }
      bodies.instanceMatrix.needsUpdate = true;
      wingL.instanceMatrix.needsUpdate = true;
      wingR.instanceMatrix.needsUpdate = true;
    },
  };
}
