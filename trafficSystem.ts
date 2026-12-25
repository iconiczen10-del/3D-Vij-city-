// trafficSystem.ts — Town bus with marked stops, cars, and scooters following roads and stopping for pedestrians
import * as THREE from 'three';
import type { BusStop } from './livedInWorld';
import type { MaterialLib } from './materialLib';
import type { NpcAgent } from './npcTypes';
import type { QualityLevel } from './types';
import type { WeatherSnapshot } from './weatherSystem';

export interface NearestVehicleInfo {
  dist: number;
  speed: number;
  isBus: boolean;
}

export interface TrafficSystem {
  setQuality(q: QualityLevel): void;
  update(
    dt: number,
    playerX: number,
    playerZ: number,
    insideBuilding: boolean,
    npcs: NpcAgent[],
    weather: WeatherSnapshot,
    nightFactor: number,
  ): void;
  nearestVehicle(px: number, pz: number): NearestVehicleInfo | null;
  dispose(): void;
}

interface Waypoint {
  x: number;
  z: number;
}

interface VehicleAgent {
  group: THREE.Group;
  kind: 'bus' | 'car' | 'scooter';
  loop: Waypoint[];
  segIdx: number;
  segT: number;
  x: number;
  z: number;
  yaw: number;
  baseSpeed: number;
  speed: number;
  stopTimer: number;
  lastStopId: string;
  hideInRain: boolean;
  hideAtNight: boolean;
}

// Right-hand lane loop matching bus stop shelters at (±29.2, 0) and (0, ±29.2)
const INNER_CCW_LOOP: Waypoint[] = [
  { x: -25.8, z: 25.8 },
  { x: 25.8, z: 25.8 },
  { x: 25.8, z: -25.8 },
  { x: -25.8, z: -25.8 },
];

const INNER_CW_LOOP: Waypoint[] = [
  { x: -22.2, z: -22.2 },
  { x: 22.2, z: -22.2 },
  { x: 22.2, z: 22.2 },
  { x: -22.2, z: 22.2 },
];

const OUTER_CCW_LOOP: Waypoint[] = [
  { x: -77.6, z: 69.6 },
  { x: 77.6, z: 69.6 },
  { x: 77.6, z: -69.6 },
  { x: -77.6, z: -69.6 },
];

const OUTER_CW_LOOP: Waypoint[] = [
  { x: -74.4, z: -66.4 },
  { x: 74.4, z: -66.4 },
  { x: 74.4, z: 66.4 },
  { x: -74.4, z: 66.4 },
];

const CAR_COLORS = ['#9b4439', '#3f6278', '#b8b4aa', '#5c7552', '#7a5c46'];
const SCOOTER_COLORS = ['#c4573e', '#3c8078', '#d49a3a', '#4d608a', '#9ea2a8', '#5e455c'];

function vehicleCounts(q: QualityLevel) {
  if (q === 'low') return { cars: 2, scooters: 2 };
  if (q === 'high') return { cars: 5, scooters: 6 };
  return { cars: 3, scooters: 4 };
}

export function createTrafficSystem(
  scene: THREE.Scene,
  initialQuality: QualityLevel,
  busStops: BusStop[],
  mats: MaterialLib,
): TrafficSystem {
  const root = new THREE.Group();
  root.name = 'traffic_system';
  scene.add(root);

  const ownGeos: THREE.BufferGeometry[] = [];
  const ownMats: THREE.Material[] = [];
  const trackG = <T extends THREE.BufferGeometry>(g: T): T => (ownGeos.push(g), g);
  const trackM = <T extends THREE.Material>(m: T): T => (ownMats.push(m), m);

  // Shared lights & dark parts
  const headlightMat = trackM(new THREE.MeshStandardMaterial({
    color: '#fff4d2', emissive: '#ffe7a6', emissiveIntensity: 0.15, roughness: 0.2,
  }));
  const taillightMat = trackM(new THREE.MeshStandardMaterial({
    color: '#8f2424', emissive: '#d63229', emissiveIntensity: 0.2, roughness: 0.3,
  }));
  const wheelMat = trackM(new THREE.MeshStandardMaterial({ color: '#1b1e22', roughness: 0.85 }));
  const glassMat = trackM(new THREE.MeshStandardMaterial({ color: '#273847', roughness: 0.22, metalness: 0.35 }));
  const trimMat = trackM(new THREE.MeshStandardMaterial({ color: '#e4dfd2', roughness: 0.55 }));
  const riderMat = trackM(new THREE.MeshStandardMaterial({ color: '#46586b', roughness: 0.85 }));
  const skinMat = trackM(new THREE.MeshStandardMaterial({ color: '#d4a684', roughness: 0.85 }));

  const wheelGeo = trackG(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 10));
  wheelGeo.rotateZ(Math.PI / 2);
  const smallWheelGeo = trackG(new THREE.CylinderGeometry(0.24, 0.24, 0.12, 8));
  smallWheelGeo.rotateZ(Math.PI / 2);
  const headlightGeo = trackG(new THREE.BoxGeometry(0.28, 0.16, 0.08));
  const shadowGeo = trackG(new THREE.PlaneGeometry(1, 1));
  shadowGeo.rotateX(-Math.PI / 2);

  // Bus geometries
  const busBodyGeo = trackG(new THREE.BoxGeometry(2.25, 1.85, 6.2));
  const busRoofGeo = trackG(new THREE.BoxGeometry(2.2, 0.55, 6.1));
  const busWinGeo = trackG(new THREE.BoxGeometry(2.29, 0.72, 5.1));
  const busFrontWinGeo = trackG(new THREE.BoxGeometry(1.98, 0.76, 0.1));
  const busBodyMat = trackM(new THREE.MeshStandardMaterial({ color: '#2d7a78', roughness: 0.45, metalness: 0.15 }));

  // Car geometries
  const carBodyGeo = trackG(new THREE.BoxGeometry(1.78, 0.68, 3.65));
  const carCabinGeo = trackG(new THREE.BoxGeometry(1.56, 0.58, 1.95));
  const carWinGeo = trackG(new THREE.BoxGeometry(1.6, 0.42, 1.65));

  // Scooter geometries
  const scootDeckGeo = trackG(new THREE.BoxGeometry(0.46, 0.34, 1.35));
  const scootStemGeo = trackG(new THREE.BoxGeometry(0.42, 0.65, 0.14));
  const riderTorsoGeo = trackG(new THREE.BoxGeometry(0.36, 0.52, 0.24));
  const riderHeadGeo = trackG(new THREE.BoxGeometry(0.24, 0.24, 0.24));

  const buildBusMesh = () => {
    const g = new THREE.Group();
    const sh = new THREE.Mesh(shadowGeo, mats.contactShadow);
    sh.scale.set(2.9, 1, 7.1);
    sh.position.y = 0.04;
    const body = new THREE.Mesh(busBodyGeo, busBodyMat);
    body.position.y = 1.25;
    const roof = new THREE.Mesh(busRoofGeo, trimMat);
    roof.position.y = 2.42;
    const win = new THREE.Mesh(busWinGeo, glassMat);
    win.position.set(0, 1.88, -0.15);
    const fWin = new THREE.Mesh(busFrontWinGeo, glassMat);
    fWin.position.set(0, 1.85, 3.08);
    g.add(sh, body, roof, win, fWin);
    for (const [wx, wz] of [[-1.06, 1.95], [1.06, 1.95], [-1.06, -1.95], [1.06, -1.95]]) {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.position.set(wx, 0.32, wz);
      g.add(w);
    }
    for (const hx of [-0.72, 0.72]) {
      const hl = new THREE.Mesh(headlightGeo, headlightMat);
      hl.position.set(hx, 0.78, 3.12);
      const tl = new THREE.Mesh(headlightGeo, taillightMat);
      tl.position.set(hx, 0.78, -3.12);
      g.add(hl, tl);
    }
    return g;
  };

  const buildCarMesh = (color: string) => {
    const g = new THREE.Group();
    const bodyMat = trackM(new THREE.MeshStandardMaterial({ color, roughness: 0.38, metalness: 0.25 }));
    const sh = new THREE.Mesh(shadowGeo, mats.contactShadow);
    sh.scale.set(2.3, 1, 4.35);
    sh.position.y = 0.04;
    const body = new THREE.Mesh(carBodyGeo, bodyMat);
    body.position.y = 0.62;
    const cabin = new THREE.Mesh(carCabinGeo, bodyMat);
    cabin.position.set(0, 1.18, -0.2);
    const win = new THREE.Mesh(carWinGeo, glassMat);
    win.position.set(0, 1.18, -0.2);
    g.add(sh, body, cabin, win);
    for (const [wx, wz] of [[-0.86, 1.15], [0.86, 1.15], [-0.86, -1.15], [0.86, -1.15]]) {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.position.set(wx, 0.32, wz);
      g.add(w);
    }
    for (const hx of [-0.58, 0.58]) {
      const hl = new THREE.Mesh(headlightGeo, headlightMat);
      hl.position.set(hx, 0.65, 1.84);
      const tl = new THREE.Mesh(headlightGeo, taillightMat);
      tl.position.set(hx, 0.65, -1.84);
      g.add(hl, tl);
    }
    return g;
  };

  const buildScooterMesh = (color: string) => {
    const g = new THREE.Group();
    const bodyMat = trackM(new THREE.MeshStandardMaterial({ color, roughness: 0.36, metalness: 0.25 }));
    const sh = new THREE.Mesh(shadowGeo, mats.contactShadow);
    sh.scale.set(0.95, 1, 1.8);
    sh.position.y = 0.04;
    const deck = new THREE.Mesh(scootDeckGeo, bodyMat);
    deck.position.y = 0.42;
    const stem = new THREE.Mesh(scootStemGeo, wheelMat);
    stem.position.set(0, 0.78, 0.5);
    const wF = new THREE.Mesh(smallWheelGeo, wheelMat);
    wF.position.set(0, 0.24, 0.52);
    const wR = new THREE.Mesh(smallWheelGeo, wheelMat);
    wR.position.set(0, 0.24, -0.52);
    const hl = new THREE.Mesh(headlightGeo, headlightMat);
    hl.scale.set(0.65, 0.75, 1);
    hl.position.set(0, 0.85, 0.59);
    const torso = new THREE.Mesh(riderTorsoGeo, riderMat);
    torso.position.set(0, 0.88, -0.14);
    const head = new THREE.Mesh(riderHeadGeo, skinMat);
    head.position.set(0, 1.29, -0.12);
    g.add(sh, deck, stem, wF, wR, hl, torso, head);
    return g;
  };

  let quality = initialQuality;
  let vehicles: VehicleAgent[] = [];

  const placeOnLoop = (v: VehicleAgent) => {
    const a = v.loop[v.segIdx];
    const b = v.loop[(v.segIdx + 1) % v.loop.length];
    v.x = a.x + (b.x - a.x) * v.segT;
    v.z = a.z + (b.z - a.z) * v.segT;
    v.yaw = Math.atan2(b.x - a.x, b.z - a.z);
    v.group.position.set(v.x, 0, v.z);
    v.group.rotation.y = v.yaw;
  };

  const buildFleet = () => {
    while (root.children.length > 0) root.remove(root.children[0]);
    vehicles = [];
    const counts = vehicleCounts(quality);

    // 1) Town Bus looping inner ring CCW (matches bus stop shelters)
    const bus: VehicleAgent = {
      group: buildBusMesh(), kind: 'bus', loop: INNER_CCW_LOOP,
      segIdx: 0, segT: 0.25, x: 0, z: 0, yaw: 0, baseSpeed: 5.2, speed: 5.2,
      stopTimer: 0, lastStopId: '', hideInRain: false, hideAtNight: false,
    };
    placeOnLoop(bus);
    root.add(bus.group);
    vehicles.push(bus);

    // 2) Cars spread across inner & outer rings
    const carLoops = [OUTER_CCW_LOOP, OUTER_CW_LOOP, INNER_CW_LOOP, OUTER_CCW_LOOP, INNER_CCW_LOOP];
    for (let i = 0; i < counts.cars; i++) {
      const car: VehicleAgent = {
        group: buildCarMesh(CAR_COLORS[i % CAR_COLORS.length]),
        kind: 'car', loop: carLoops[i % carLoops.length],
        segIdx: i % 4, segT: (i * 0.27 + 0.15) % 1,
        x: 0, z: 0, yaw: 0, baseSpeed: 6.8 + (i % 3) * 0.85, speed: 6.8,
        stopTimer: 0, lastStopId: '', hideInRain: i % 3 === 2, hideAtNight: i % 2 === 1,
      };
      placeOnLoop(car);
      root.add(car.group);
      vehicles.push(car);
    }

    // 3) Scooters
    const scootLoops = [INNER_CW_LOOP, OUTER_CW_LOOP, INNER_CCW_LOOP, OUTER_CCW_LOOP];
    for (let i = 0; i < counts.scooters; i++) {
      const sc: VehicleAgent = {
        group: buildScooterMesh(SCOOTER_COLORS[i % SCOOTER_COLORS.length]),
        kind: 'scooter', loop: scootLoops[i % scootLoops.length],
        segIdx: (i + 1) % 4, segT: (i * 0.31 + 0.4) % 1,
        x: 0, z: 0, yaw: 0, baseSpeed: 6.1 + (i % 2) * 0.9, speed: 6.1,
        stopTimer: 0, lastStopId: '', hideInRain: i % 2 === 0, hideAtNight: i % 3 === 1,
      };
      placeOnLoop(sc);
      root.add(sc.group);
      vehicles.push(sc);
    }
  };
  buildFleet();

  return {
    setQuality: (q) => {
      if (q === quality) return;
      quality = q;
      buildFleet();
    },
    update: (dt, playerX, playerZ, insideBuilding, npcs, weather, nightFactor) => {
      const nightDim = nightFactor > 0.65;
      headlightMat.emissiveIntensity = 0.15 + nightFactor * 2.2;
      taillightMat.emissiveIntensity = 0.25 + nightFactor * 1.4;

      for (const v of vehicles) {
        const parkHidden = (weather.isRaining && v.hideInRain) || (nightDim && v.hideAtNight);
        v.group.visible = !parkHidden;
        if (parkHidden) {
          v.speed = 0;
          continue;
        }

        // Bus stop pause logic
        if (v.kind === 'bus') {
          if (v.stopTimer > 0) {
            v.stopTimer -= dt;
            v.speed = 0;
            continue;
          }
          for (const st of busStops) {
            const d = Math.hypot(v.x - st.x, v.z - st.z);
            if (d < 4.3 && v.lastStopId !== st.id) {
              v.lastStopId = st.id;
              v.stopTimer = 4.0;
              v.speed = 0;
              break;
            }
          }
          if (v.stopTimer > 0) continue;
        }

        // Yield/stop smoothly for player or outdoor pedestrians ahead
        const fx = Math.sin(v.yaw);
        const fz = Math.cos(v.yaw);
        const rx = Math.cos(v.yaw);
        const rz = -Math.sin(v.yaw);
        const stopDist = v.kind === 'bus' ? 7.4 : v.kind === 'car' ? 6.2 : 5.0;
        const laneHalf = v.kind === 'bus' ? 2.15 : 1.75;

        let blocked = false;
        if (!insideBuilding) {
          const pdx = playerX - v.x;
          const pdz = playerZ - v.z;
          const fwd = pdx * fx + pdz * fz;
          const lat = Math.abs(pdx * rx + pdz * rz);
          if (fwd > 0.5 && fwd < stopDist && lat < laneHalf) blocked = true;
        }
        if (!blocked) {
          for (let i = 0; i < npcs.length; i++) {
            const n = npcs[i];
            if (n.locationKind === 'interior') continue;
            const ndx = n.x - v.x;
            const ndz = n.z - v.z;
            if (ndx * ndx + ndz * ndz > stopDist * stopDist) continue;
            const fwd = ndx * fx + ndz * fz;
            const lat = Math.abs(ndx * rx + ndz * rz);
            if (fwd > 0.6 && fwd < stopDist && lat < laneHalf) { blocked = true; break; }
          }
        }

        const weatherSpeedScale = weather.isRaining ? 0.78 : 1.0;
        const targetSpeed = blocked ? 0 : v.baseSpeed * weatherSpeedScale;
        const accel = blocked ? 8.5 : 3.2;
        v.speed += (targetSpeed - v.speed) * Math.min(1, accel * dt);
        if (Math.abs(v.speed) < 0.05 && blocked) v.speed = 0;

        if (v.speed > 0.01) {
          const a = v.loop[v.segIdx];
          const b = v.loop[(v.segIdx + 1) % v.loop.length];
          const segLen = Math.max(1, Math.hypot(b.x - a.x, b.z - a.z));
          v.segT += (v.speed * dt) / segLen;
          if (v.segT >= 1) {
            v.segT -= 1;
            v.segIdx = (v.segIdx + 1) % v.loop.length;
            if (v.kind === 'bus') v.lastStopId = '';
          }
          const na = v.loop[v.segIdx];
          const nb = v.loop[(v.segIdx + 1) % v.loop.length];
          v.x = na.x + (nb.x - na.x) * v.segT;
          v.z = na.z + (nb.z - na.z) * v.segT;
          const targetYaw = Math.atan2(nb.x - na.x, nb.z - na.z);
          let diff = targetYaw - v.yaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          v.yaw += diff * Math.min(1, dt * 6.5);
          v.group.position.set(v.x, 0, v.z);
          v.group.rotation.y = v.yaw;
        }
      }
    },
    nearestVehicle: (px, pz) => {
      let best: NearestVehicleInfo | null = null;
      for (const v of vehicles) {
        if (!v.group.visible) continue;
        const d = Math.hypot(v.x - px, v.z - pz);
        if (!best || d < best.dist) {
          best = { dist: d, speed: v.speed, isBus: v.kind === 'bus' };
        }
      }
      return best;
    },
    dispose: () => {
      scene.remove(root);
      ownGeos.forEach((g) => g.dispose());
      ownMats.forEach((m) => m.dispose());
    },
  };
}
