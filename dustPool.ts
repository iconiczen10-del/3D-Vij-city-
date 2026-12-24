// dustPool.ts — Fixed-size instanced dust puff pool and expanding shockwave ring for blasts and collapses
import * as THREE from 'three';

const DUST_CAP = 64;

interface DustSlot {
  active: boolean; age: number; life: number;
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  size: number; grow: number;
}

const _dummy = new THREE.Object3D();
const _zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);

export interface DustPool {
  readonly activeDust: number;
  spawnDust(x: number, y: number, z: number, count: number, spread: number, baseSize?: number): void;
  triggerShockwave(x: number, y: number, z: number, maxRadius: number): void;
  update(step: number): void;
  clear(): void;
  dispose(): void;
}

export function createDustPool(scene: THREE.Scene): DustPool {
  const dustGeo = new THREE.IcosahedronGeometry(0.6, 0);
  const dustMat = new THREE.MeshBasicMaterial({ color: '#c4bfb2', transparent: true, opacity: 0.38, depthWrite: false });
  const dustMesh = new THREE.InstancedMesh(dustGeo, dustMat, DUST_CAP);
  dustMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  dustMesh.frustumCulled = false;

  const ringGeo = new THREE.RingGeometry(0.75, 1.0, 28);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({ color: '#e6c478', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  ringMesh.visible = false;
  scene.add(dustMesh, ringMesh);

  const slots: DustSlot[] = Array.from({ length: DUST_CAP }, () => ({
    active: false, age: 0, life: 1.4, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, size: 1, grow: 1.6,
  }));
  for (let i = 0; i < DUST_CAP; i++) dustMesh.setMatrixAt(i, _zeroMat);
  dustMesh.instanceMatrix.needsUpdate = true;

  let cursor = 0;
  let activeDust = 0;
  let ringAge = 1;
  const ringLife = 0.42;
  let ringMaxR = 8;

  const spawnDust = (x: number, y: number, z: number, count: number, spread: number, baseSize = 0.85) => {
    for (let i = 0; i < count; i++) {
      const p = slots[cursor];
      cursor = (cursor + 1) % DUST_CAP;
      p.active = true; p.age = 0; p.life = 1.0 + Math.random() * 1.1;
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * spread;
      p.x = x + Math.cos(a) * r; p.y = Math.max(0.25, y + Math.random() * 0.9); p.z = z + Math.sin(a) * r;
      p.vx = Math.cos(a) * (0.6 + Math.random() * 1.6);
      p.vz = Math.sin(a) * (0.6 + Math.random() * 1.6);
      p.vy = 0.8 + Math.random() * 1.8;
      p.size = baseSize * (0.7 + Math.random() * 0.7);
      p.grow = baseSize * 1.8;
    }
  };

  const triggerShockwave = (x: number, y: number, z: number, maxRadius: number) => {
    ringMesh.position.set(x, Math.max(0.18, y), z);
    ringMaxR = maxRadius; ringAge = 0; ringMesh.visible = true;
  };

  const update = (step: number) => {
    let count = 0;
    let dirty = false;
    for (let i = 0; i < DUST_CAP; i++) {
      const p = slots[i];
      if (!p.active) continue;
      dirty = true;
      p.age += step;
      if (p.age >= p.life) { p.active = false; dustMesh.setMatrixAt(i, _zeroMat); continue; }
      count++;
      p.x += p.vx * step; p.y += p.vy * step; p.z += p.vz * step;
      p.vx *= 0.94; p.vz *= 0.94; p.vy *= 0.95;
      const t = p.age / p.life;
      const sc = (p.size + p.grow * t) * (1 - t * 0.45);
      _dummy.position.set(p.x, p.y, p.z);
      _dummy.rotation.set(t * 1.4, t * 2.1, 0);
      _dummy.scale.setScalar(Math.max(0.01, sc));
      _dummy.updateMatrix();
      dustMesh.setMatrixAt(i, _dummy.matrix);
    }
    if (dirty) dustMesh.instanceMatrix.needsUpdate = true;
    activeDust = count;
    if (ringMesh.visible) {
      ringAge += step;
      if (ringAge >= ringLife) ringMesh.visible = false;
      else {
        const t = ringAge / ringLife;
        const r = 0.6 + t * ringMaxR;
        ringMesh.scale.set(r, 1, r);
        ringMat.opacity = (1 - t) * 0.72;
      }
    }
  };

  const clear = () => {
    for (let i = 0; i < DUST_CAP; i++) { slots[i].active = false; dustMesh.setMatrixAt(i, _zeroMat); }
    dustMesh.instanceMatrix.needsUpdate = true;
    ringMesh.visible = false; activeDust = 0; cursor = 0;
  };

  const dispose = () => {
    scene.remove(dustMesh, ringMesh);
    dustGeo.dispose(); dustMat.dispose(); ringGeo.dispose(); ringMat.dispose();
  };

  return { get activeDust() { return activeDust; }, spawnDust, triggerShockwave, update, clear, dispose };
}
