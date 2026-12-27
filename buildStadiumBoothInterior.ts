// buildStadiumBoothInterior.ts — Furnishings and solid interior colliders inside every stadium dressing room and booth
import * as THREE from 'three';
import type { MaterialLib } from './materialLib';
import type { ColliderBox } from './types';

function addSolidProp(
  group: THREE.Group, out: ColliderBox[], id: string, cx: number, cz: number, yaw: number,
  lx: number, lz: number, ly: number, sx: number, sy: number, sz: number, mat: THREE.Material,
): void {
  const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
  m.position.set(lx, ly + sy / 2, lz);
  m.castShadow = true; m.receiveShadow = true;
  group.add(m);
  const c = Math.cos(yaw); const s = Math.sin(yaw);
  const wx = cx + lx * c + lz * s;
  const wz = cz - lx * s + lz * c;
  const rw = Math.abs(sx * c) + Math.abs(sz * s);
  const rd = Math.abs(sx * s) + Math.abs(sz * c);
  out.push({ id, kind: 'tank', minX: wx - rw / 2, maxX: wx + rw / 2, minZ: wz - rd / 2, maxZ: wz + rd / 2 });
}

export function buildStadiumBoothInterior(
  id: string, group: THREE.Group, mats: MaterialLib,
  cx: number, cz: number, yaw: number, w: number, d: number, out: ColliderBox[],
): void {
  const lockerMat = mats.solid('#3a5670', 0.5, 0.25);
  const woodMat = mats.solid('#8f6843', 0.68, 0.05);
  const metalMat = mats.darkMetal;
  const whiteMat = mats.solid('#e8ecef', 0.35, 0.05);

  if (id === 'room_falcons' || id === 'room_titans') {
    const teamMat = mats.solid(id === 'room_falcons' ? '#1d5fa7' : '#b8422a', 0.52, 0.14);
    for (let i = -2; i <= 2; i++) {
      addSolidProp(group, out, `${id}_lk_${i}`, cx, cz, yaw, i * 1.15, -d / 2 + 0.62, 0.08, 0.96, 1.95, 0.56, teamMat);
    }
    addSolidProp(group, out, `${id}_bench`, cx, cz, yaw, 0, 0.25, 0.08, 3.6, 0.44, 0.52, woodMat);
    return;
  }
  if (id === 'booth_ticket') {
    addSolidProp(group, out, `${id}_cnt`, cx, cz, yaw, 0, -0.35, 0.08, w - 1.1, 0.96, 0.65, woodMat);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w - 1.1, 0.14, 0.18), mats.solid('#1b6e42', 0.52, 0.12));
    frame.position.set(0, 2.28, -0.35); group.add(frame);
    return;
  }
  if (id === 'stall_food') {
    addSolidProp(group, out, `${id}_cnt`, cx, cz, yaw, 0, -0.3, 0.08, w - 1.0, 0.94, 0.72, mats.solid('#b35a2a', 0.62, 0.06));
    addSolidProp(group, out, `${id}_sh`, cx, cz, yaw, 0, -d / 2 + 0.52, 0.08, w - 1.1, 1.65, 0.46, metalMat);
    const snackBox = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.34, 0.42), mats.solid('#f2c14e', 0.5, 0.06));
    snackBox.position.set(-0.9, 1.18, -0.3); group.add(snackBox);
    const drinkCr = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.38, 0.42), mats.solid('#c83e32', 0.46, 0.08));
    drinkCr.position.set(0.8, 1.2, -0.3); group.add(drinkCr);
    return;
  }
  if (id === 'room_umpires' || id === 'room_scoreboard') {
    addSolidProp(group, out, `${id}_dk`, cx, cz, yaw, 0, -d / 2 + 0.85, 0.08, 1.9, 0.78, 0.78, woodMat);
    addSolidProp(group, out, `${id}_lk`, cx, cz, yaw, -w / 2 + 0.62, -0.2, 0.08, 0.58, 1.78, 1.2, lockerMat);
    return;
  }
  if (id === 'room_equipment') {
    addSolidProp(group, out, `${id}_roll`, cx, cz, yaw, -1.2, -0.6, 0.08, 1.4, 1.0, 1.2, metalMat);
    addSolidProp(group, out, `${id}_rack`, cx, cz, yaw, 1.4, -d / 2 + 0.62, 0.08, 2.1, 1.85, 0.58, woodMat);
    return;
  }
  if (id === 'room_toilets') {
    addSolidProp(group, out, `${id}_st1`, cx, cz, yaw, -1.5, -d / 2 + 0.92, 0.08, 1.1, 1.9, 1.2, whiteMat);
    addSolidProp(group, out, `${id}_st2`, cx, cz, yaw, 1.5, -d / 2 + 0.92, 0.08, 1.1, 1.9, 1.2, whiteMat);
    addSolidProp(group, out, `${id}_sink`, cx, cz, yaw, 0, -d / 2 + 0.52, 0.08, 1.4, 0.86, 0.52, whiteMat);
  }
}
