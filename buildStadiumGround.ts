// buildStadiumGround.ts — Oval mowing-stripe outfield, boundary rope, 22-yard pitch, creases, stumps & bails
import * as THREE from 'three';
import { buildStadiumProps } from './buildStadiumProps';
import { STADIUM_CENTER, STADIUM_OVAL } from './cricketConfig';
import type { CricketInteractable } from './cricketTypes';
import type { MaterialLib } from './materialLib';
import type { ColliderBox } from './types';

function makeOutfieldTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d')!;
  const stripeW = 32;
  for (let i = 0; i < 512 / stripeW; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#3f7d3a' : '#4b8f42';
    ctx.fillRect(i * stripeW, 0, stripeW, 512);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let y = 0; y < 512; y += 64) ctx.fillRect(0, y, 512, 2);
  const g = ctx.createRadialGradient(256, 256, 18, 256, 256, 225);
  g.addColorStop(0, 'rgba(95,165,70,0.22)');
  g.addColorStop(0.55, 'rgba(65,125,52,0.05)');
  g.addColorStop(1, 'rgba(30,62,24,0.22)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function buildStadiumGround(
  group: THREE.Group,
  detailGroup: THREE.Group,
  mats: MaterialLib,
  collidersBox: ColliderBox[],
  interactables: CricketInteractable[],
  launchPracticeBall: (ox: number, oz: number, dx: number, dz: number) => void,
): void {
  const { x: cx, z: cz } = STADIUM_CENTER;
  const { rx, rz, ropeMargin, circleRx, circleRz } = STADIUM_OVAL;

  // Precinct stone apron linking Approach Blvd, Stadium, and Board HQ
  const apron = new THREE.Mesh(new THREE.BoxGeometry(118, 0.04, 102), mats.sidewalk);
  apron.position.set(cx, 0.01, cz - 1);
  apron.receiveShadow = true;
  group.add(apron);

  const walkway = new THREE.Mesh(new THREE.BoxGeometry(62, 0.045, 16), mats.sidewalk);
  walkway.position.set(34, 0.015, 120);
  walkway.receiveShadow = true;
  group.add(walkway);

  // Oval outfield with baked mowing stripes
  const turfMat = new THREE.MeshStandardMaterial({ map: makeOutfieldTexture(), roughness: 0.94, metalness: 0 });
  const turf = new THREE.Mesh(new THREE.CircleGeometry(1, 56), turfMat);
  turf.rotation.x = -Math.PI / 2;
  turf.scale.set(rx, rz, 1);
  turf.position.set(cx, 0.045, cz);
  turf.receiveShadow = true;
  group.add(turf);

  // White boundary rope ring + dashed 30-yard inner circle
  const addEllipseRing = (erx: number, erz: number, tube: number, color: string, y: number, target: THREE.Group) => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      pts.push(new THREE.Vector3(cx + Math.cos(a) * erx, y, cz + Math.sin(a) * erz));
    }
    const curve = new THREE.CatmullRomCurve3(pts, true);
    target.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 64, tube, 6, true), mats.solid(color, 0.72, 0)));
  };
  addEllipseRing(rx - ropeMargin, rz - ropeMargin, 0.14, '#f0ede4', 0.12, group);
  addEllipseRing(circleRx, circleRz, 0.06, '#e6ece2', 0.06, detailGroup);

  // 22-yard clay cricket pitch (20.12 m × 3.05 m) centered inside oval
  const pitch = new THREE.Mesh(new THREE.BoxGeometry(3.05, 0.03, 20.12), mats.solid('#d4bc92', 0.92, 0));
  pitch.position.set(cx, 0.055, cz);
  pitch.receiveShadow = true;
  group.add(pitch);

  // Popping, bowling & return creases + wooden stumps and bails at both ends
  const whiteMat = mats.solid('#f5f5f0', 0.75, 0);
  const stumpMat = mats.solid('#d9b677', 0.65, 0.05);
  for (const dir of [-1, 1]) {
    const sz = cz + dir * 10.06;
    const pz = cz + dir * (10.06 - 1.22);
    const bowlLine = new THREE.Mesh(new THREE.BoxGeometry(2.64, 0.015, 0.06), whiteMat);
    bowlLine.position.set(cx, 0.075, sz);
    const popLine = new THREE.Mesh(new THREE.BoxGeometry(3.66, 0.015, 0.06), whiteMat);
    popLine.position.set(cx, 0.075, pz);
    group.add(bowlLine, popLine);
    for (const sx of [-1.32, 1.32]) {
      const ret = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.015, 2.44), whiteMat);
      ret.position.set(cx + sx, 0.075, sz - dir * 0.62);
      detailGroup.add(ret);
    }
    for (const ox of [-0.115, 0, 0.115]) {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.71, 6), stumpMat);
      st.position.set(cx + ox, 0.41, sz);
      st.castShadow = true;
      detailGroup.add(st);
    }
    const bail = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.03, 0.03), stumpMat);
    bail.position.set(cx, 0.77, sz);
    detailGroup.add(bail);
  }

  buildStadiumProps(group, detailGroup, mats, collidersBox, interactables, launchPracticeBall);
}
