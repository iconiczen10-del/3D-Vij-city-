// buildFuelStation.ts — East District fuel station forecourt with canopy, pumps, live price board, attendant booth, and queue lane
import * as THREE from 'three';
import type { MaterialLib } from './materialLib';
import { FUEL_STATION_POS } from './transportEconomy';

function makePriceBoardTex(price: number): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = 256; c.height = 192;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#111827'; ctx.fillRect(0, 0, 256, 192);
  ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 6; ctx.strokeRect(4, 4, 248, 184);
  ctx.fillStyle = '#fbbf24'; ctx.textAlign = 'center';
  ctx.font = 'bold 26px system-ui, sans-serif'; ctx.fillText('VIJ FUEL', 128, 42);
  ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 20px system-ui, sans-serif'; ctx.fillText('PETROL / L', 128, 86);
  ctx.fillStyle = '#4ade80'; ctx.font = 'bold 46px monospace'; ctx.fillText(`$${price.toFixed(2)}`, 128, 146);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export interface FuelStationHandle {
  group: THREE.Group;
  updatePrice(price: number): void;
  dispose(): void;
}

export function buildFuelStation(mats: MaterialLib, parent: THREE.Object3D, initialPrice = 1.45): FuelStationHandle {
  const g = new THREE.Group();
  g.name = 'fuel_station';
  const { x, z, w, d } = FUEL_STATION_POS;
  g.position.set(x, 0, z);

  const canopyMat = mats.solid('#1e293b', 0.58, 0.25);
  const fasciaMat = mats.solid('#d97706', 0.45, 0.12);
  const slabMat = mats.solid('#a6abb0', 0.85, 0.04);
  const pumpMat = mats.solid('#dc2626', 0.42, 0.25);
  const whiteMat = mats.solid('#f1f5f9', 0.5, 0.1);
  const boothGlass = new THREE.MeshStandardMaterial({ color: '#bae6fd', roughness: 0.12, transparent: true, opacity: 0.45 });

  // Concrete apron
  const apron = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, d), slabMat);
  apron.position.y = 0.07; apron.receiveShadow = true; g.add(apron);

  // Overhead canopy + amber fascia + 4 steel columns
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(w - 2, 0.35, d - 1.5), canopyMat);
  canopy.position.set(-0.6, 4.4, 0); canopy.castShadow = true; g.add(canopy);
  const fascia = new THREE.Mesh(new THREE.BoxGeometry(w - 1.85, 0.65, d - 1.35), fasciaMat);
  fascia.position.set(-0.6, 4.82, 0); g.add(fascia);
  for (const [cx, cz] of [[-4.8, -4.6], [3.6, -4.6], [-4.8, 4.6], [3.6, 4.6]]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 4.4, 8), whiteMat);
    col.position.set(cx, 2.2, cz); g.add(col);
  }

  // Two fuel pump islands + hoses
  for (const pz of [-2.5, 2.5]) {
    const island = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.26, 2.8), whiteMat);
    island.position.set(-2.5, 0.2, pz); g.add(island);
    const pump = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.55, 0.62), pumpMat);
    pump.position.set(-2.5, 1.08, pz); g.add(pump);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.42, 0.64), whiteMat);
    head.position.set(-2.5, 1.65, pz); g.add(head);
    const screen = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.24, 0.42), mats.solid('#0f172a', 0.2, 0.4));
    screen.position.set(-2.89, 1.64, pz); g.add(screen);
  }

  // Attendant booth (East side of forecourt)
  const booth = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.75, 4.2), whiteMat);
  booth.position.set(4.5, 1.44, 0); g.add(booth);
  const windowBand = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.15, 3.2), boothGlass);
  windowBand.position.set(2.76, 1.72, 0); g.add(windowBand);
  const boothRoof = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.24, 4.5), fasciaMat);
  boothRoof.position.set(4.5, 2.9, 0); g.add(boothRoof);

  // Roadside illuminated price board pylon facing East Boulevard (W)
  const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.8, 0.35), canopyMat);
  pylon.position.set(-w / 2 + 0.5, 1.9, -d / 2 + 0.9); g.add(pylon);
  let boardTex = makePriceBoardTex(initialPrice);
  const boardMat = new THREE.MeshStandardMaterial({ map: boardTex, emissive: '#1e293b', emissiveIntensity: 0.25, roughness: 0.35 });
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.85, 2.45), boardMat);
  board.position.set(-w / 2 + 0.5, 3.55, -d / 2 + 0.9); g.add(board);

  // Queue lane paint strip
  const lane = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 10.5), mats.solid('#facc15', 0.85, 0));
  lane.rotation.x = -Math.PI / 2; lane.position.set(-5.2, 0.16, 0); g.add(lane);

  parent.add(g);
  return {
    group: g,
    updatePrice: (price) => {
      const next = makePriceBoardTex(price);
      boardMat.map = next; boardMat.needsUpdate = true;
      boardTex.dispose(); boardTex = next;
    },
    dispose: () => {
      parent.remove(g);
      boardTex.dispose(); boardMat.dispose();
    },
  };
}
