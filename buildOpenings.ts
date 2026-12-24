// buildOpenings.ts — Reusable framed window and exterior door assembly builders
import * as THREE from 'three';
import type { MaterialLib } from './materialLib';

export function addWindow(
  group: THREE.Group,
  x: number,
  y: number,
  z: number,
  rotY: number,
  winW: number,
  winH: number,
  mats: MaterialLib,
  litKind: 'off' | 'warm' | 'cool',
  frameColor: string,
): void {
  const wg = new THREE.Group();
  wg.position.set(x, y, z);
  wg.rotation.y = rotY;
  const fMat = mats.solid(frameColor, 0.55, 0.08);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.18, winH + 0.18, 0.09), fMat);
  const sill = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.28, 0.11, 0.2), fMat);
  sill.position.set(0, -winH / 2 - 0.08, 0.05);
  const gMat = litKind === 'warm' ? mats.winWarm : litKind === 'cool' ? mats.winCool : mats.winDay;
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(winW, winH), gMat);
  pane.position.z = 0.052;
  wg.add(frame, sill, pane);
  group.add(wg);
}

export function addDoorAssembly(
  group: THREE.Group,
  d: number,
  doorW: number,
  doorH: number,
  doorColor: string,
  trimColor: string,
  mats: MaterialLib,
  withAwning = false,
  awningColor = '#4a5d6c',
): void {
  const z = d / 2;
  const frame = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.28, doorH + 0.18, 0.14), mats.solid(trimColor, 0.65, 0.06));
  frame.position.set(0, doorH / 2 + 0.05, z + 0.03);
  const leaf = new THREE.Mesh(new THREE.BoxGeometry(doorW, doorH, 0.08), mats.solid(doorColor, 0.58, 0.12));
  leaf.position.set(0, doorH / 2 + 0.05, z + 0.09);
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.08), mats.galvMetal);
  handle.position.set(doorW * 0.32, 1.05, z + 0.15);
  const step = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.9, 0.16, 0.72), mats.concrete);
  step.position.set(0, 0.08, z + 0.34);
  group.add(frame, leaf, handle, step);

  if (withAwning) {
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(doorW + 1.1, 0.12, 0.95), mats.solid(awningColor, 0.7, 0.1));
    canopy.position.set(0, doorH + 0.25, z + 0.48);
    canopy.rotation.x = 0.18;
    group.add(canopy);
  }
}
