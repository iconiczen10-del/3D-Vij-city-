// debrisPool.ts — Fixed-size 320-chunk InstancedMesh debris physics delegating dust/shockwave to dustPool.ts
import * as THREE from 'three';
import { MATERIAL_COLORS, type BreakableMaterial } from './breakableTypes';
import { createDustPool } from './dustPool';

const DEBRIS_CAP = 320;

interface DebrisSlot {
  active: boolean; age: number; life: number;
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  rx: number; ry: number; rz: number;
  avx: number; avy: number; avz: number;
  sx: number; sy: number; sz: number;
  floorY: number;
}

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();
const _zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);

export interface DebrisPool {
  readonly activeDebris: number;
  readonly activeDust: number;
  readonly recycledCount: number;
  spawnBurst(x: number, y: number, z: number, material: BreakableMaterial, count: number, spread: number, speed: number, floorY?: number): void;
  spawnDust(x: number, y: number, z: number, count: number, spread: number, baseSize?: number): void;
  triggerShockwave(x: number, y: number, z: number, maxRadius: number): void;
  update(dt: number): void;
  clear(): void;
  dispose(): void;
}

export function createDebrisPool(scene: THREE.Scene): DebrisPool {
  const dust = createDustPool(scene);
  const debrisGeo = new THREE.BoxGeometry(1, 1, 1);
  const debrisMat = new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0.08 });
  const debrisMesh = new THREE.InstancedMesh(debrisGeo, debrisMat, DEBRIS_CAP);
  debrisMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  debrisMesh.frustumCulled = false;
  scene.add(debrisMesh);

  const slots: DebrisSlot[] = Array.from({ length: DEBRIS_CAP }, () => ({
    active: false, age: 0, life: 4, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0,
    rx: 0, ry: 0, rz: 0, avx: 0, avy: 0, avz: 0, sx: 0.2, sy: 0.2, sz: 0.2, floorY: 0,
  }));
  for (let i = 0; i < DEBRIS_CAP; i++) {
    debrisMesh.setMatrixAt(i, _zeroMat);
    debrisMesh.setColorAt(i, _color.set('#8f8b82'));
  }
  debrisMesh.instanceMatrix.needsUpdate = true;
  if (debrisMesh.instanceColor) debrisMesh.instanceColor.needsUpdate = true;

  let cursor = 0;
  let recycledCount = 0;
  let activeDebris = 0;

  const spawnBurst = (x: number, y: number, z: number, material: BreakableMaterial, count: number, spread: number, speed: number, floorY = 0) => {
    const palette = MATERIAL_COLORS[material];
    for (let i = 0; i < count; i++) {
      const idx = cursor;
      cursor = (cursor + 1) % DEBRIS_CAP;
      const s = slots[idx];
      if (s.active) recycledCount++;
      s.active = true; s.age = 0; s.life = 4.5 + Math.random() * 4.0;
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * spread;
      s.x = x + Math.cos(a) * r; s.y = Math.max(floorY + 0.1, y + Math.random() * spread * 0.6); s.z = z + Math.sin(a) * r;
      const sp = speed * (0.45 + Math.random() * 0.85);
      s.vx = Math.cos(a) * sp; s.vz = Math.sin(a) * sp; s.vy = 2.0 + Math.random() * speed * 1.15;
      s.rx = Math.random() * Math.PI; s.ry = Math.random() * Math.PI; s.rz = Math.random() * Math.PI;
      s.avx = (Math.random() - 0.5) * 9; s.avy = (Math.random() - 0.5) * 9; s.avz = (Math.random() - 0.5) * 9;
      if (material === 'glass') { s.sx = 0.08 + Math.random() * 0.22; s.sy = 0.03; s.sz = 0.12 + Math.random() * 0.24; }
      else if (material === 'wood') { s.sx = 0.08 + Math.random() * 0.14; s.sy = 0.06 + Math.random() * 0.1; s.sz = 0.28 + Math.random() * 0.42; }
      else { const b = 0.14 + Math.random() * 0.34; s.sx = b; s.sy = b * (0.55 + Math.random() * 0.6); s.sz = b * (0.7 + Math.random() * 0.5); }
      s.floorY = floorY;
      _color.set(palette[Math.floor(Math.random() * palette.length)]);
      debrisMesh.setColorAt(idx, _color);
    }
    if (debrisMesh.instanceColor) debrisMesh.instanceColor.needsUpdate = true;
  };

  const update = (dt: number) => {
    const step = Math.min(0.05, Math.max(0, dt));
    let count = 0; let dirty = false;
    for (let i = 0; i < DEBRIS_CAP; i++) {
      const s = slots[i];
      if (!s.active) continue;
      dirty = true; s.age += step;
      if (s.age >= s.life) { s.active = false; debrisMesh.setMatrixAt(i, _zeroMat); continue; }
      count++;
      s.vy -= 18.5 * step;
      s.x += s.vx * step; s.y += s.vy * step; s.z += s.vz * step;
      const minY = s.floorY + s.sy * 0.5;
      if (s.y <= minY) {
        s.y = minY; s.vy = -s.vy * 0.34;
        s.vx *= 0.76; s.vz *= 0.76; s.avx *= 0.65; s.avy *= 0.65; s.avz *= 0.65;
      }
      s.rx += s.avx * step; s.ry += s.avy * step; s.rz += s.avz * step;
      const fade = s.age > s.life - 0.8 ? Math.max(0, (s.life - s.age) / 0.8) : 1;
      _dummy.position.set(s.x, s.y, s.z);
      _dummy.rotation.set(s.rx, s.ry, s.rz);
      _dummy.scale.set(s.sx * fade, s.sy * fade, s.sz * fade);
      _dummy.updateMatrix();
      debrisMesh.setMatrixAt(i, _dummy.matrix);
    }
    if (dirty) debrisMesh.instanceMatrix.needsUpdate = true;
    activeDebris = count;
    dust.update(step);
  };

  const clear = () => {
    for (let i = 0; i < DEBRIS_CAP; i++) { slots[i].active = false; debrisMesh.setMatrixAt(i, _zeroMat); }
    debrisMesh.instanceMatrix.needsUpdate = true;
    activeDebris = 0; recycledCount = 0; cursor = 0;
    dust.clear();
  };

  const dispose = () => {
    scene.remove(debrisMesh);
    debrisGeo.dispose(); debrisMat.dispose();
    dust.dispose();
  };

  return {
    get activeDebris() { return activeDebris; },
    get activeDust() { return dust.activeDust; },
    get recycledCount() { return recycledCount; },
    spawnBurst, spawnDust: dust.spawnDust, triggerShockwave: dust.triggerShockwave,
    update, clear, dispose,
  };
}
