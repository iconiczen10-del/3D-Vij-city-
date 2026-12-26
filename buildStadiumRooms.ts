// buildStadiumRooms.ts — Solid enterable Pavilion rooms, Ticket Booth, Food Stall, Equipment Store, Toilets, Scoreboard & Sight Screens
import * as THREE from 'three';
import { buildStadiumBoothInterior } from './buildStadiumBoothInterior';
import { STADIUM_CENTER, STADIUM_GATE_POS } from './cricketConfig';
import type { CricketInteractable, ScoreboardCanvasState, StadiumRuntime } from './cricketTypes';
import type { MaterialLib } from './materialLib';
import type { ColliderBox, ColliderCircle } from './types';

function makeLabelTex(text: string, sub: string, bg: string): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const ctx = c.getContext('2d')!; ctx.fillStyle = bg; ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#f8f5ec'; ctx.textAlign = 'center';
  ctx.font = 'bold 20px system-ui, sans-serif'; ctx.fillText(text, 128, 28);
  ctx.font = '600 13px system-ui, sans-serif'; ctx.fillStyle = '#d8e4dc'; ctx.fillText(sub, 128, 49);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function drawScoreboard(canvas: HTMLCanvasElement, state: ScoreboardCanvasState): void {
  const ctx = canvas.getContext('2d'); if (!ctx) return;
  ctx.fillStyle = state.online ? '#0d1f16' : '#14171a'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = state.online ? '#3aa865' : '#4a5258'; ctx.lineWidth = 6; ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);
  ctx.textAlign = 'center'; ctx.fillStyle = state.online ? '#f2d16b' : '#6c747a';
  ctx.font = 'bold 34px monospace'; ctx.fillText(state.title, 256, 56);
  ctx.fillStyle = state.online ? '#e8f5ee' : '#52585e';
  ctx.font = 'bold 28px monospace'; ctx.fillText(state.line1, 256, 114);
  ctx.font = '24px monospace'; ctx.fillText(state.line2, 256, 158);
  ctx.fillStyle = state.online ? '#7fe0a4' : '#52585e';
  ctx.font = 'bold 20px monospace'; ctx.fillText(state.line3, 256, 202);
  ctx.font = '18px monospace'; ctx.fillText(state.online ? state.status : 'POWER OFFLINE', 256, 238);
}

function pushLocalBox(out: ColliderBox[], id: string, cx: number, cz: number, yaw: number, lx: number, lz: number, sx: number, sz: number): void {
  const c = Math.cos(yaw); const s = Math.sin(yaw);
  const wx = cx + lx * c + lz * s; const wz = cz - lx * s + lz * c;
  const rw = Math.abs(sx * c) + Math.abs(sz * s); const rd = Math.abs(sx * s) + Math.abs(sz * c);
  out.push({ id, kind: 'fence', minX: wx - rw / 2, maxX: wx + rw / 2, minZ: wz - rd / 2, maxZ: wz + rd / 2 });
}

function addPavilionBooth(
  group: THREE.Group, mats: MaterialLib, id: string, title: string, sub: string,
  x: number, z: number, yaw: number, w: number, d: number, bg: string,
  interactables: CricketInteractable[], doors: StadiumRuntime['doors'],
  collidersBox: ColliderBox[], story: string, kind: CricketInteractable['kind'],
): void {
  const b = new THREE.Group(); b.position.set(x, 0, z); b.rotation.y = yaw;
  const wallMat = mats.solid('#e4dfd4', 0.85, 0.04); const roofMat = mats.solid(bg, 0.65, 0.1);
  const h = 3.25; const t = 0.24; const doorW = 1.48; const wingW = (w - doorW) / 2;
  const addW = (sx: number, sy: number, sz: number, lx: number, ly: number, lz: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), wallMat);
    m.position.set(lx, ly, lz); m.castShadow = true; m.receiveShadow = true; b.add(m);
  };
  addW(w, h, t, 0, h / 2, -d / 2 + t / 2); // back
  addW(t, h, d, -w / 2 + t / 2, h / 2, 0); // left
  addW(t, h, d, w / 2 - t / 2, h / 2, 0); // right
  addW(wingW, h, t, -doorW / 2 - wingW / 2, h / 2, d / 2 - t / 2); // front-left
  addW(wingW, h, t, doorW / 2 + wingW / 2, h / 2, d / 2 - t / 2); // front-right
  addW(doorW + 0.1, h - 2.25, t, 0, 2.25 + (h - 2.25) / 2, d / 2 - t / 2); // door lintel
  const floor = new THREE.Mesh(new THREE.BoxGeometry(w - 0.1, 0.08, d - 0.1), mats.solid('#b8b3a8', 0.82, 0)); floor.position.set(0, 0.04, 0);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.24, d + 0.5), roofMat); roof.position.set(0, h + 0.12, 0); roof.castShadow = true;
  const sign = new THREE.Mesh(new THREE.BoxGeometry(Math.min(w - 0.2, 4.4), 0.72, 0.12), new THREE.MeshStandardMaterial({ map: makeLabelTex(title, sub, bg), roughness: 0.45 }));
  sign.position.set(0, h + 0.58, d / 2 + 0.06);
  const pivot = new THREE.Group(); pivot.position.set(-doorW / 2, 0, d / 2 - t / 2);
  const leaf = new THREE.Mesh(new THREE.BoxGeometry(doorW - 0.06, 2.22, 0.08), mats.solid('#3a4a42', 0.55, 0.14));
  leaf.position.set((doorW - 0.06) / 2, 1.11, 0); pivot.add(leaf);
  b.add(floor, roof, sign, pivot);
  buildStadiumBoothInterior(id, b, mats, x, z, yaw, w, d, collidersBox);
  group.add(b);
  doors.push({ id: `${id}_door`, pivot, isOpen: true, closedAngle: 0, openAngle: -Math.PI * 0.52, curAngle: -Math.PI * 0.52 });
  // Real solid 'fence' wall colliders on all 4 sides (with clean doorway opening)
  pushLocalBox(collidersBox, `${id}_b`, x, z, yaw, 0, -d / 2 + t / 2, w, t + 0.08);
  pushLocalBox(collidersBox, `${id}_l`, x, z, yaw, -w / 2 + t / 2, 0, t + 0.08, d);
  pushLocalBox(collidersBox, `${id}_r`, x, z, yaw, w / 2 - t / 2, 0, t + 0.08, d);
  pushLocalBox(collidersBox, `${id}_fl`, x, z, yaw, -doorW / 2 - wingW / 2, d / 2 - t / 2, wingW, t + 0.08);
  pushLocalBox(collidersBox, `${id}_fr`, x, z, yaw, doorW / 2 + wingW / 2, d / 2 - t / 2, wingW, t + 0.08);
  const c = Math.cos(yaw); const s = Math.sin(yaw);
  interactables.push({ id, kind, label: title, story, x: x + (d / 2 + 0.5) * s, y: 1.2, z: z + (d / 2 + 0.5) * c, radius: 2.8, mesh: leaf });
}

export function buildStadiumRooms(
  group: THREE.Group, _detailGroup: THREE.Group, mats: MaterialLib,
  interactables: CricketInteractable[], doors: StadiumRuntime['doors'],
  collidersBox: ColliderBox[], collidersCircle: ColliderCircle[], sbState: ScoreboardCanvasState,
): { scoreboardCanvas: HTMLCanvasElement; scoreboardTex: THREE.CanvasTexture } {
  const { x: cx, z: cz } = STADIUM_CENTER; const gx = STADIUM_GATE_POS.x; const gz = STADIUM_GATE_POS.z;
  // Main entrance Gate A with solid pillar colliders
  for (const px of [-2.6, 2.6]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.65, 3.6, 0.65), mats.solid('#1b6e42', 0.62, 0.1));
    pillar.position.set(gx + px, 1.8, gz); group.add(pillar);
    collidersCircle.push({ id: `gate_p_${px}`, kind: 'post', x: gx + px, z: gz, r: 0.42 });
  }
  const arch = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.85, 0.48), new THREE.MeshStandardMaterial({ map: makeLabelTex('VIJ CRICKET STADIUM', 'GATE A  •  MATCH ENTRY', '#15472c'), roughness: 0.45 }));
  arch.position.set(gx, 3.65, gz); group.add(arch);
  const gPivot = new THREE.Group(); gPivot.position.set(gx - 2.1, 0, gz);
  const gBar = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.25, 0.08), mats.darkMetal); gBar.position.set(2.1, 0.75, 0);
  gPivot.add(gBar); group.add(gPivot);
  doors.push({ id: 'stadium_gate_a', pivot: gPivot, isOpen: true, closedAngle: 0, openAngle: -Math.PI * 0.48, curAngle: -Math.PI * 0.48 });
  interactables.push({ id: 'stadium_gate_a', kind: 'gate', label: 'Stadium Main Gate A', story: 'Main spectator entrance gate leading into the stands.', x: gx, y: 1.2, z: gz, radius: 3.0, mesh: gBar });

  // Cleanly spaced non-overlapping stadium buildings with real interiors & solid 4-wall physics
  addPavilionBooth(group, mats, 'booth_ticket', 'Ticket Booth', 'MATCH PASSES', 8.8, 117.2, Math.PI, 5.2, 4.2, '#1b6e42', interactables, doors, collidersBox, 'Box office for Wednesday & Saturday 5 PM fixtures.', 'ticket_counter');
  addPavilionBooth(group, mats, 'stall_food', 'Stadium Food Stall', 'SNACKS & DRINKS', -8.8, 117.2, Math.PI, 5.2, 4.2, '#a65d2e', interactables, doors, collidersBox, 'Chai, cold drinks, and snacks counter.', 'food_stall');
  addPavilionBooth(group, mats, 'room_falcons', 'Falcons Dressing Room', 'HOME TEAM LOCKERS', -24.5, 124.2, 0, 7.4, 5.2, '#1d5fa7', interactables, doors, collidersBox, 'Home dressing room with kit lockers and benches for Vij Falcons.', 'locker');
  addPavilionBooth(group, mats, 'room_titans', 'Titans Dressing Room', 'AWAY TEAM LOCKERS', 24.5, 124.2, 0, 7.4, 5.2, '#b8422a', interactables, doors, collidersBox, 'Away dressing room with kit lockers and benches for Vij Titans.', 'locker');
  addPavilionBooth(group, mats, 'room_umpires', "Umpires' Room", 'MATCH OFFICIALS', 35.5, 124.4, 0, 6.0, 4.8, '#2f3d47', interactables, doors, collidersBox, 'Match officials briefing room with kit locker and desk.', 'door');
  addPavilionBooth(group, mats, 'room_toilets', 'Public Toilets', 'MEN / WOMEN', -36.5, 130.0, 0, 6.0, 4.8, '#4a5a66', interactables, doors, collidersBox, 'Public restrooms for players, staff, and spectators.', 'toilet');
  addPavilionBooth(group, mats, 'room_equipment', 'Equipment Store', 'ROLLERS & GEAR', 45.0, 132.5, 0, 6.4, 4.8, '#4d5c4e', interactables, doors, collidersBox, 'Pitch roller, covers, stumps, and maintenance tools.', 'equipment');
  addPavilionBooth(group, mats, 'room_scoreboard', 'Scoreboard Room', 'OPERATOR CONSOLE', -21.0, 199.5, Math.PI, 5.8, 4.4, '#1f362c', interactables, doors, collidersBox, 'Electronic scoreboard operator cabin overlooking the oval.', 'scoreboard_switch');

  // Giant Working CanvasTexture Scoreboard behind South Stand (solid leg colliders)
  const sbCanvas = document.createElement('canvas'); sbCanvas.width = 512; sbCanvas.height = 256; drawScoreboard(sbCanvas, sbState);
  const sbTex = new THREE.CanvasTexture(sbCanvas); sbTex.colorSpace = THREE.SRGBColorSpace;
  const sbBoard = new THREE.Mesh(new THREE.BoxGeometry(11.6, 5.8, 0.35), mats.darkMetal); sbBoard.position.set(cx, 7.6, 204.2);
  const sbFace = new THREE.Mesh(new THREE.PlaneGeometry(11.0, 5.3), new THREE.MeshStandardMaterial({ map: sbTex, roughness: 0.35, emissive: '#1d4d32', emissiveMap: sbTex, emissiveIntensity: 0.35 }));
  sbFace.position.set(cx, 7.6, 204.0); sbFace.rotation.y = Math.PI;
  for (const px of [-4.6, 4.6]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 7.2, 8), mats.darkMetal);
    leg.position.set(cx + px, 3.6, 204.2); group.add(leg);
    collidersCircle.push({ id: `sb_leg_${px}`, kind: 'post', x: cx + px, z: 204.2, r: 0.38 });
  }
  group.add(sbBoard, sbFace);

  // White Sight Screens at both bowler ends with solid colliders
  for (const [sx, sz, id] of [[-6.5, cz - 27.5, 'sight_n'], [6.5, cz + 27.5, 'sight_s']] as Array<[number, number, string]>) {
    const sc = new THREE.Mesh(new THREE.BoxGeometry(7.8, 3.2, 0.24), mats.solid('#f2f2ec', 0.85, 0));
    sc.position.set(cx + sx, 1.65, sz); group.add(sc);
    collidersBox.push({ id, kind: 'fence', minX: cx + sx - 3.9, maxX: cx + sx + 3.9, minZ: sz - 0.24, maxZ: sz + 0.24 });
  }
  return { scoreboardCanvas: sbCanvas, scoreboardTex: sbTex };
}
