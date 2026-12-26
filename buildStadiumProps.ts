// buildStadiumProps.ts — Outdoor practice nets bay, bowling machine, stadium parking, and precinct signage
import * as THREE from 'three';
import { CRICKET_SIGNS, STADIUM_PARKING_BOUNDS } from './cricketConfig';
import type { CricketInteractable } from './cricketTypes';
import type { MaterialLib } from './materialLib';
import type { ColliderBox } from './types';

function makePrecinctSignTex(title: string, bg: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = '#e8d7a8'; ctx.lineWidth = 3; ctx.strokeRect(3, 3, 250, 58);
  ctx.fillStyle = '#f8f6ef'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = 'bold 20px system-ui, sans-serif'; ctx.fillText(title, 128, 33);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildStadiumProps(
  group: THREE.Group,
  detailGroup: THREE.Group,
  mats: MaterialLib,
  collidersBox: ColliderBox[],
  interactables: CricketInteractable[],
  launchPracticeBall: (ox: number, oz: number, dx: number, dz: number) => void,
): void {
  const whiteMat = mats.solid('#f5f5f0', 0.75, 0);

  // Outdoor practice nets bay on east apron (playable bowling machine)
  const netX = 48; const netZ = 186;
  const netTurf = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.035, 16), mats.solid('#3a7a3e', 0.9, 0));
  netTurf.position.set(netX, 0.04, netZ);
  detailGroup.add(netTurf);
  const netWallMat = new THREE.MeshStandardMaterial({ color: '#1f3626', roughness: 0.9, transparent: true, opacity: 0.42, side: THREE.DoubleSide });
  for (const ox of [-3.5, 3.5]) {
    const side = new THREE.Mesh(new THREE.PlaneGeometry(16, 3.1), netWallMat);
    side.rotation.y = Math.PI / 2;
    side.position.set(netX + ox, 1.6, netZ);
    detailGroup.add(side);
    collidersBox.push({ id: `net_s_${ox}`, kind: 'fence', minX: netX + ox - 0.12, maxX: netX + ox + 0.12, minZ: netZ - 8, maxZ: netZ + 8 });
  }
  const backNet = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 3.1), netWallMat);
  backNet.position.set(netX, 1.6, netZ + 8);
  detailGroup.add(backNet);
  collidersBox.push({ id: 'net_back', kind: 'fence', minX: netX - 3.6, maxX: netX + 3.6, minZ: netZ + 7.8, maxZ: netZ + 8.2 });
  const bm = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.05, 0.72), mats.darkMetal);
  bm.position.set(netX, 0.54, netZ - 6.8);
  group.add(bm);
  collidersBox.push({ id: 'outdoor_bm_box', kind: 'tank', minX: netX - 0.38, maxX: netX + 0.38, minZ: netZ - 7.2, maxZ: netZ - 6.4 });
  interactables.push({
    id: 'outdoor_bowling_machine', kind: 'bowling_machine',
    label: 'Practice Bowling Machine',
    story: 'Outdoor turf net bowling machine calibrated for medium-pace seam practice.',
    x: netX, y: 0.9, z: netZ - 6.8, radius: 2.6, mesh: bm,
    onUse: () => {
      launchPracticeBall(netX, netZ - 6.0, 0, 1);
      return 'Bowling machine fired a crisp good-length delivery down the practice net.';
    },
  });

  // Stadium Parking Bay (west of entrance)
  const pk = STADIUM_PARKING_BOUNDS;
  const pkLot = new THREE.Mesh(new THREE.BoxGeometry(pk.maxX - pk.minX, 0.045, pk.maxZ - pk.minZ), mats.asphalt);
  pkLot.position.set((pk.minX + pk.maxX) / 2, 0.02, (pk.minZ + pk.maxZ) / 2);
  pkLot.receiveShadow = true;
  group.add(pkLot);
  for (let px = pk.minX + 4; px < pk.maxX - 2; px += 4.2) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.02, 5.2), whiteMat);
    stripe.position.set(px, 0.052, pk.minZ + 6.0);
    detailGroup.add(stripe);
  }

  // Precinct directional signboards
  for (const s of CRICKET_SIGNS) {
    const sg = new THREE.Group();
    sg.position.set(s.x, 0, s.z); sg.rotation.y = s.ry;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.3, 0.14), mats.darkMetal);
    post.position.set(0, 1.15, 0);
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.85, 0.1),
      new THREE.MeshStandardMaterial({ map: makePrecinctSignTex(s.title, s.bg), roughness: 0.48 }),
    );
    board.position.set(0, 2.45, 0);
    sg.add(post, board);
    group.add(sg);
  }
}
