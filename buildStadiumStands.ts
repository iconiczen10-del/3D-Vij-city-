// buildStadiumStands.ts — 4 solid stands (100 instanced seats) with real physics walls, side rails, open aisles, and no floating bars
import * as THREE from 'three';
import { STAND_SPECS } from './cricketConfig';
import type { CricketInteractable, StadiumSeat } from './cricketTypes';
import type { MaterialLib } from './materialLib';
import type { ColliderBox } from './types';

function pushLocalWallCollider(
  out: ColliderBox[], id: string, cx: number, cz: number, yaw: number,
  lx: number, lz: number, w: number, d: number,
): void {
  const c = Math.cos(yaw); const s = Math.sin(yaw);
  const wx = cx + lx * c + lz * s;
  const wz = cz - lx * s + lz * c;
  const rw = Math.abs(w * c) + Math.abs(d * s);
  const rd = Math.abs(w * s) + Math.abs(d * c);
  out.push({ id, kind: 'fence', minX: wx - rw / 2, maxX: wx + rw / 2, minZ: wz - rd / 2, maxZ: wz + rd / 2 });
}

export function buildStadiumStands(
  group: THREE.Group,
  _detailGroup: THREE.Group,
  mats: MaterialLib,
  seats: StadiumSeat[],
  interactables: CricketInteractable[],
  collidersBox: ColliderBox[],
  onSitSeat: (seat: StadiumSeat) => string,
): void {
  const concreteMat = mats.solid('#bfc4c7', 0.85, 0.04);
  const aisleMat = mats.solid('#9aa0a5', 0.88, 0.02);
  const railMat = mats.darkMetal;
  const roofMat = mats.solid('#264234', 0.56, 0.22);

  // Single instanced batch for all 100 plastic stadium seats (lightweight on mobile GPUs)
  const seatGeo = new THREE.BoxGeometry(0.64, 0.44, 0.54);
  const seatMat = new THREE.MeshStandardMaterial({ roughness: 0.52, metalness: 0.08 });
  const seatMesh = new THREE.InstancedMesh(seatGeo, seatMat, 100);
  seatMesh.castShadow = false; seatMesh.receiveShadow = true;
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  let idx = 0;

  for (const st of STAND_SPECS) {
    const sg = new THREE.Group();
    sg.position.set(st.cx, 0, st.cz);
    sg.rotation.y = st.yaw;
    const { rowDepth, stepH } = st;
    const totalD = st.rows * rowDepth + 0.8;
    const centerZ = -(st.rows - 1) * rowDepth / 2;

    // Stepped concrete risers (walkable via sampleStadiumStandY in floorHeight.ts)
    for (let r = 0; r < st.rows; r++) {
      const h = (r + 1) * stepH;
      const rz = -r * rowDepth;
      const riser = new THREE.Mesh(new THREE.BoxGeometry(st.span, h, rowDepth + 0.02), concreteMat);
      riser.position.set(0, h / 2, rz);
      riser.receiveShadow = true; riser.castShadow = true;
      sg.add(riser);
      // Central step walkway marker strip
      const step = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.02, rowDepth - 0.04), aisleMat);
      step.position.set(0, h + 0.01, rz);
      sg.add(step);
    }

    // Solid back wall & concrete side cheek walls (real 'fence' colliders so players cannot clip through)
    const backH = st.rows * stepH + 1.25;
    const backLocalZ = -(st.rows - 0.5) * rowDepth - 0.35;
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(st.span + 0.4, backH, 0.32), concreteMat);
    backWall.position.set(0, backH / 2, backLocalZ);
    sg.add(backWall);
    pushLocalWallCollider(collidersBox, `stand_${st.id}_back`, st.cx, st.cz, st.yaw, 0, backLocalZ, st.span + 0.4, 0.4);

    for (const side of [-1, 1]) {
      const sx = side * (st.span / 2 + 0.16);
      const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.32, backH * 0.78, totalD), concreteMat);
      sideWall.position.set(sx, (backH * 0.78) / 2, centerZ - 0.1);
      sg.add(sideWall);
      pushLocalWallCollider(collidersBox, `stand_${st.id}_side_${side}`, st.cx, st.cz, st.yaw, sx, centerZ - 0.1, 0.4, totalD);
    }

    // Side concrete stair marker strips (symmetric twin aisles — zero seats blocking access)
    for (let r = 0; r < st.rows; r++) {
      const h = (r + 1) * stepH;
      const rz = -r * rowDepth;
      for (const side of [-1, 1]) {
        const ax = side * (st.span / 2 - 1.3);
        const step = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.02, rowDepth - 0.04), aisleMat);
        step.position.set(ax, h + 0.01, rz);
        sg.add(step);
      }
    }

    // Solid center front safety rail leaving symmetric 2.6 m side stair entrances
    const railLen = st.span - 5.2;
    const rail = new THREE.Mesh(new THREE.BoxGeometry(railLen, 0.09, 0.09), railMat);
    rail.position.set(0, stepH + 0.78, rowDepth * 0.44);
    sg.add(rail);
    for (const px of [-railLen / 2 + 0.15, 0, railLen / 2 - 0.15]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.82, 0.08), railMat);
      post.position.set(px, stepH + 0.4, rowDepth * 0.44);
      sg.add(post);
    }
    pushLocalWallCollider(collidersBox, `stand_${st.id}_rail_c`, st.cx, st.cz, st.yaw, 0, rowDepth * 0.44, railLen, 0.25);

    // Covered roof canopy for North Main Stand
    if (st.covered) {
      const roof = new THREE.Mesh(new THREE.BoxGeometry(st.span + 1.4, 0.24, totalD + 1.6), roofMat);
      roof.position.set(0, backH + 1.85, centerZ);
      roof.rotation.x = 0.07; roof.castShadow = true;
      sg.add(roof);
      for (const px of [-st.span / 2 + 0.6, -st.span / 6, st.span / 6, st.span / 2 - 0.6]) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, backH + 1.9, 8), railMat);
        col.position.set(px, (backH + 1.9) / 2, backLocalZ + 0.2);
        sg.add(col);
      }
    }

    // Place 25 real sit-able seats (5 rows × 5 cols) cleanly between the twin side aisles
    const cos = Math.cos(st.yaw); const sin = Math.sin(st.yaw);
    const colXs = [-st.span * 0.30, -st.span * 0.15, 0, st.span * 0.15, st.span * 0.30];
    color.set(st.color);
    for (let r = 0; r < st.rows; r++) {
      for (let c = 0; c < st.cols; c++) {
        const lx = colXs[c];
        const lz = -r * rowDepth;
        const ly = (r + 1) * stepH + 0.22;
        const wx = st.cx + lx * cos + lz * sin;
        const wz = st.cz - lx * sin + lz * cos;
        const seat: StadiumSeat = { id: `seat_${st.id}_${r + 1}_${c + 1}`, stand: st.id, row: r + 1, col: c + 1, x: wx, y: ly, z: wz, yaw: st.yaw, occupiedBy: null };
        seats.push(seat);
        dummy.position.set(wx, ly, wz); dummy.rotation.set(0, st.yaw, 0); dummy.updateMatrix();
        seatMesh.setMatrixAt(idx, dummy.matrix); seatMesh.setColorAt(idx, color); idx++;
        interactables.push({
          id: seat.id, kind: 'seat', label: `${st.label} · R${r + 1} S${c + 1}`,
          story: `Empty spectator seat in the ${st.label}. Real citizens buy tickets and sit here on match days.`,
          x: wx, y: ly, z: wz, radius: 1.6, seatId: seat.id, onUse: () => onSitSeat(seat),
        });
      }
    }
    group.add(sg);
  }

  seatMesh.instanceMatrix.needsUpdate = true;
  if (seatMesh.instanceColor) seatMesh.instanceColor.needsUpdate = true;
  seatMesh.computeBoundingSphere();
  group.add(seatMesh);
}
