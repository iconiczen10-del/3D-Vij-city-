// buildStadiumLights.ts — 4 operable floodlight towers, Data Centre blinking LEDs/big screen, and practice ball mesh
import * as THREE from 'three';
import { CRICKET_HQ_SPEC, STADIUM_CENTER } from './cricketConfig';
import type { CricketInteractable } from './cricketTypes';
import type { MaterialLib } from './materialLib';
import type { ColliderCircle } from './types';

export function buildStadiumLights(
  group: THREE.Group,
  mats: MaterialLib,
  interactables: CricketInteractable[],
  collidersCircle: ColliderCircle[],
  onToggleLights: () => string,
): {
  floodlightMats: THREE.MeshStandardMaterial[];
  floodlightCones: THREE.Mesh[];
  dataLedMeshes: Array<{ mesh: THREE.Mesh; phase: number; onMat: THREE.Material; offMat: THREE.Material }>;
  dataScreenCanvas: HTMLCanvasElement;
  dataScreenTex: THREE.CanvasTexture;
  practiceBallMesh: THREE.Mesh;
} {
  const { x: cx, z: cz } = STADIUM_CENTER;
  const floodlightMats: THREE.MeshStandardMaterial[] = [];
  const floodlightCones: THREE.Mesh[] = [];
  const towerPositions: Array<[number, number]> = [
    [cx - 46, cz - 34], [cx + 46, cz - 34],
    [cx - 46, cz + 34], [cx + 46, cz + 34],
  ];

  const poleMat = mats.galvMetal;
  const coneMat = new THREE.MeshBasicMaterial({
    color: '#fff6d8', transparent: true, opacity: 0.08, depthWrite: false, side: THREE.DoubleSide,
  });

  towerPositions.forEach(([tx, tz], i) => {
    collidersCircle.push({ id: `flood_mast_${i}`, kind: 'post', x: tx, z: tz, r: 0.68 });
    const t = new THREE.Group();
    t.position.set(tx, 0, tz);
    t.lookAt(cx, 0, cz);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.58, 22, 8), poleMat);
    mast.position.set(0, 11, 0);
    mast.castShadow = true;
    const head = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.5, 0.65), mats.darkMetal);
    head.position.set(0, 22.2, 0.2);
    const lampMat = new THREE.MeshStandardMaterial({
      color: '#f2f0e4', emissive: '#fff4c4', emissiveIntensity: 0.0, roughness: 0.28, metalness: 0.1,
    });
    const bank = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 2.0), lampMat);
    bank.position.set(0, 22.2, 0.55);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(16, 28, 12, 1, true), coneMat);
    cone.position.set(0, 12, 11);
    cone.rotation.x = Math.PI * 0.34;
    cone.visible = false;
    t.add(mast, head, bank, cone);
    group.add(t);
    floodlightMats.push(lampMat);
    floodlightCones.push(cone);

    if (i === 0) {
      interactables.push({
        id: 'floodlight_master_switch', kind: 'floodlight_switch',
        label: 'Stadium Floodlights Control',
        story: 'Master switch controlling all four 22-metre floodlight towers (requires GJ Electricity power).',
        x: tx, y: 1.4, z: tz + 2.2, radius: 3.0, mesh: mast,
        onUse: onToggleLights,
      });
    }
  });

  // Vij Supercomputer Data Centre blinking LEDs + big telemetry screen (inside cricket_hq ground floor)
  const hq = CRICKET_HQ_SPEC;
  const dataLedMeshes: Array<{ mesh: THREE.Mesh; phase: number; onMat: THREE.Material; offMat: THREE.Material }> = [];
  const ledOff = new THREE.MeshBasicMaterial({ color: '#1b2226' });
  const ledColors = ['#35e07f', '#42b8f5', '#f5c542'];
  for (let i = 0; i < 9; i++) {
    const onMat = new THREE.MeshBasicMaterial({ color: ledColors[i % 3] });
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.04), onMat);
    // World approx inside Data Centre (cricket_hq faces W, local x: 4.5..8.5, z: -6.5..-1.5)
    const lx = 5.2 + (i % 3) * 1.25;
    const lz = -5.6 + Math.floor(i / 3) * 0.45;
    const cos = Math.cos(Math.PI / 2); const sin = Math.sin(Math.PI / 2);
    led.position.set(hq.x + lx * cos + lz * sin, 1.3 + (i % 3) * 0.28, hq.z - lx * sin + lz * cos);
    group.add(led);
    dataLedMeshes.push({ mesh: led, phase: i * 1.3, onMat, offMat: ledOff });
  }

  const dataScreenCanvas = document.createElement('canvas');
  dataScreenCanvas.width = 512; dataScreenCanvas.height = 256;
  const dataScreenTex = new THREE.CanvasTexture(dataScreenCanvas);
  dataScreenTex.colorSpace = THREE.SRGBColorSpace;
  drawDataCentreScreen(dataScreenCanvas, true);
  dataScreenTex.needsUpdate = true;

  const practiceBallMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 10, 8),
    mats.solid('#b82a2a', 0.35, 0.1),
  );
  practiceBallMesh.visible = false;
  group.add(practiceBallMesh);

  return { floodlightMats, floodlightCones, dataLedMeshes, dataScreenCanvas, dataScreenTex, practiceBallMesh };
}

export function drawDataCentreScreen(canvas: HTMLCanvasElement, online: boolean): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.fillStyle = online ? '#091a24' : '#111417';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = online ? '#38b6ff' : '#434a50';
  ctx.lineWidth = 4; ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);
  ctx.textAlign = 'center';
  ctx.fillStyle = online ? '#7bd5ff' : '#687078';
  ctx.font = 'bold 26px monospace';
  ctx.fillText('VIJ SUPERCOMPUTER v1.0', 256, 54);
  ctx.font = '18px monospace';
  ctx.fillStyle = online ? '#5be095' : '#d86c5b';
  ctx.fillText(online ? 'STATUS: ONLINE  •  GJ GRID NOMINAL' : 'STATUS: OFFLINE  •  POWER LOST (DATA SAFE)', 256, 102);
  ctx.fillStyle = online ? '#d4ebf7' : '#555c62';
  ctx.font = '16px monospace';
  ctx.fillText('MATCH RECORDS: 0  |  BALLS LOGGED: 0', 256, 152);
  ctx.fillText('TROPHIES: 0  |  STORAGE: LOCAL DEVICE', 256, 188);
  ctx.fillText('AWAITING FIRST FIXTURE (WED / SAT 17:00)', 256, 224);
}
