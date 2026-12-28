// highwayProps.ts — Welcome signs, distance markers, and curve-aligned streetlights with night glow pools
import * as THREE from 'three';
import { buildMergedMesh, prepGeo } from './geoMerge';
import { HIGHWAY_BOUNDS, highwayCenterX, highwayYaw } from './imperialConfig';
import type { MaterialLib } from './materialLib';

export interface HighwayPropsHandles {
  group: THREE.Group;
  setLowMode(low: boolean): void;
}

export function buildHighwayProps(
  mats: MaterialLib,
  unitBox: THREE.BufferGeometry,
): HighwayPropsHandles {
  const group = new THREE.Group();
  group.name = 'highway_props';

  const postGeos: THREE.BufferGeometry[] = [];
  const addSign = (
    x: number,
    z: number,
    rotY: number,
    w: number,
    h: number,
    y: number,
    text: string,
    bg: string,
    fg = '#f6f3e8',
    twoPosts = false,
  ) => {
    const mat = mats.sign(text, bg, fg);
    const board = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.14), mat);
    board.position.set(x, y, z);
    board.rotation.y = rotY;
    board.castShadow = false;
    group.add(board);
    const ox = twoPosts ? w * 0.34 : 0;
    const cos = Math.cos(rotY); const sin = Math.sin(rotY);
    for (const s of twoPosts ? [-ox, ox] : [0]) {
      postGeos.push(prepGeo(unitBox, x + s * cos, (y - h * 0.45) / 2, z - s * sin, 0, rotY, 0, 0.16, y - h * 0.45, 0.16));
    }
  };

  // Welcome signs facing approaching traffic near both ends of the highway
  addSign(9.2, -91, 0, 4.4, 1.35, 2.7, 'IMPERIAL CITY →', '#1e4d3a', '#f7efd6', true);
  addSign(-9.2, -91, Math.PI, 4.2, 1.35, 2.7, 'WELCOME TO VIJ', '#284a70', '#f7f5ee', true);
  addSign(-9.2, -256, Math.PI, 4.4, 1.35, 2.7, 'VIJ TOWN →', '#284a70', '#f7f5ee', true);
  addSign(9.2, -256, 0, 4.6, 1.4, 2.7, 'WELCOME: IMPERIAL', '#5b432c', '#f8ebd0', true);

  // Distance markers along both shoulders following the S-bend curve
  const markers: Array<{ z: number; nb: string; sb: string }> = [
    { z: -116, nb: 'IMPERIAL 150m', sb: 'VIJ 30m' },
    { z: -164, nb: 'IMPERIAL 100m', sb: 'VIJ 80m' },
    { z: -214, nb: 'IMPERIAL 50m', sb: 'VIJ 130m' },
  ];
  for (const m of markers) {
    const cx = highwayCenterX(m.z);
    const ry = highwayYaw(m.z);
    addSign(cx + 7.5, m.z, ry, 2.4, 0.85, 1.95, m.nb, '#1e4d3a', '#f6f3e8');
    addSign(cx - 7.5, m.z, ry + Math.PI, 2.2, 0.85, 1.95, m.sb, '#284a70', '#f6f3e8');
  }

  const postsMesh = buildMergedMesh(postGeos, mats.galvMetal, false, true);
  if (postsMesh) group.add(postsMesh);

  // Alternating roadside streetlights aligned to the S-bend (instanced, no dynamic PointLights)
  const lampCount = 12;
  const poleGeo = new THREE.CylinderGeometry(0.08, 0.13, 6.2, 6);
  poleGeo.translate(0, 3.1, 0);
  const armGeo = new THREE.BoxGeometry(1.7, 0.11, 0.12);
  armGeo.translate(0.75, 6.1, 0);
  const bulbGeo = new THREE.BoxGeometry(0.58, 0.14, 0.28);
  bulbGeo.translate(1.42, 5.96, 0);
  const poolGeo = new THREE.PlaneGeometry(7.2, 7.2);
  poolGeo.rotateX(-Math.PI / 2);

  const poles = new THREE.InstancedMesh(poleGeo, mats.lampPole, lampCount);
  const arms = new THREE.InstancedMesh(armGeo, mats.lampPole, lampCount);
  const bulbs = new THREE.InstancedMesh(bulbGeo, mats.lampBulb, lampCount);
  const pools = new THREE.InstancedMesh(poolGeo, mats.glowPool, lampCount);
  const dummy = new THREE.Object3D();

  for (let i = 0; i < lampCount; i++) {
    const z = HIGHWAY_BOUNDS.maxZ - 12 - i * 14.5;
    const cx = highwayCenterX(z);
    const side = i % 2 === 0 ? -1 : 1;
    const lx = cx + side * 6.5;
    const rotY = side === -1 ? 0 : Math.PI;
    dummy.position.set(lx, 0, z); dummy.rotation.set(0, rotY, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
    poles.setMatrixAt(i, dummy.matrix);
    arms.setMatrixAt(i, dummy.matrix);
    bulbs.setMatrixAt(i, dummy.matrix);
    dummy.position.set(lx - side * 1.4, 0.12, z); dummy.rotation.set(0, 0, 0); dummy.updateMatrix();
    pools.setMatrixAt(i, dummy.matrix);
  }
  poles.computeBoundingSphere(); arms.computeBoundingSphere();
  bulbs.computeBoundingSphere(); pools.computeBoundingSphere();
  group.add(poles, arms, bulbs, pools);

  return {
    group,
    setLowMode: (low) => { pools.visible = !low; },
  };
}
