// trafficSystem.ts — Expanded fleet (bus, sedan, hatchback, SUV, van, auto-rickshaw, scooter) following roads with spinning wheels, blinkers, and pedestrian yielding
import * as THREE from 'three';
import type { BusStop } from './livedInWorld';
import type { MaterialLib } from './materialLib';
import type { NpcAgent } from './npcTypes';
import type { QualityLevel } from './types';
import {
  createVehicleAssetLib, HATCH_COLORS, SCOOTER_COLORS, SEDAN_COLORS, SUV_COLORS, VAN_COLORS,
  type VehicleRig, type VehicleType,
} from './vehicleModels';
import type { WeatherSnapshot } from './weatherSystem';

export interface NearestVehicleInfo {
  dist: number;
  speed: number;
  isBus: boolean;
}

export interface TrafficCullStats {
  visible: number;
  culled: number;
}

export interface TrafficCullApi {
  isSphereVisible(x: number, y: number, z: number, radius: number): boolean;
  classifyLod(distSq: number): 0 | 1 | 2;
}

export interface VehicleMapSnapshot {
  id: string;
  kind: VehicleType;
  label: string;
  x: number;
  z: number;
  yaw: number;
  speed: number;
  parked: boolean;
  atBusStop: boolean;
  color: string;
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
    cull?: TrafficCullApi,
  ): TrafficCullStats;
  nearestVehicle(px: number, pz: number): NearestVehicleInfo | null;
  getSnapshots(): VehicleMapSnapshot[];
  dispose(): void;
}

interface Waypoint {
  x: number;
  z: number;
}

interface VehicleAgent {
  rig: VehicleRig;
  kind: VehicleType;
  loop: Waypoint[];
  segIdx: number;
  segT: number;
  x: number;
  z: number;
  yaw: number;
  baseSpeed: number;
  speed: number;
  wheelAngle: number;
  stopTimer: number;
  lastStopId: string;
  hideInRain: boolean;
  hideAtNight: boolean;
  phase: number;
  signalState: -1 | 0 | 1; // -1 right, 0 off, 1 left
  cachedBlocked: boolean;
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

// Mostly sedans and hatchbacks, with SUVs, vans, and fewer auto-rickshaws
const FLEET_LOW: VehicleType[] = ['sedan', 'hatchback', 'suv', 'auto'];
const FLEET_MED: VehicleType[] = ['sedan', 'hatchback', 'sedan', 'hatchback', 'suv', 'van', 'auto'];
const FLEET_HIGH: VehicleType[] = ['sedan', 'hatchback', 'sedan', 'hatchback', 'sedan', 'hatchback', 'suv', 'van', 'auto', 'auto'];

function fleetPlan(q: QualityLevel): { fourWheelers: VehicleType[]; scooters: number } {
  if (q === 'low') return { fourWheelers: FLEET_LOW, scooters: 3 };
  if (q === 'high') return { fourWheelers: FLEET_HIGH, scooters: 6 };
  return { fourWheelers: FLEET_MED, scooters: 4 };
}

function colorForType(t: VehicleType, idx: number): string {
  if (t === 'hatchback') return HATCH_COLORS[idx % HATCH_COLORS.length];
  if (t === 'suv') return SUV_COLORS[idx % SUV_COLORS.length];
  if (t === 'van') return VAN_COLORS[idx % VAN_COLORS.length];
  if (t === 'scooter') return SCOOTER_COLORS[idx % SCOOTER_COLORS.length];
  return SEDAN_COLORS[idx % SEDAN_COLORS.length];
}

function speedForType(t: VehicleType, idx: number): number {
  if (t === 'bus') return 5.2;
  if (t === 'auto') return 5.4 + (idx % 2) * 0.45;
  if (t === 'van') return 6.2 + (idx % 2) * 0.4;
  if (t === 'scooter') return 6.1 + (idx % 2) * 0.85;
  if (t === 'suv') return 7.1 + (idx % 2) * 0.6;
  return 7.0 + (idx % 3) * 0.75;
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

  const assets = createVehicleAssetLib(mats);
  let quality = initialQuality;
  let vehicles: VehicleAgent[] = [];
  let blinkClock = 0;
  let frameTick = 0;

  const setSignalMat = (v: VehicleAgent, dir: -1 | 0 | 1, on: boolean) => {
    const offMat = assets.signalOffMat;
    const onMat = assets.signalOnMat;
    for (const m of v.rig.leftSignals) m.material = (dir === 1 && on) ? onMat : offMat;
    for (const m of v.rig.rightSignals) m.material = (dir === -1 && on) ? onMat : offMat;
  };

  const placeOnLoop = (v: VehicleAgent) => {
    const a = v.loop[v.segIdx];
    const b = v.loop[(v.segIdx + 1) % v.loop.length];
    v.x = a.x + (b.x - a.x) * v.segT;
    v.z = a.z + (b.z - a.z) * v.segT;
    v.yaw = Math.atan2(b.x - a.x, b.z - a.z);
    v.rig.group.position.set(v.x, 0, v.z);
    v.rig.group.rotation.y = v.yaw;
  };

  const buildFleet = () => {
    while (root.children.length > 0) root.remove(root.children[0]);
    vehicles = [];
    const { fourWheelers, scooters } = fleetPlan(quality);
    const loops = [OUTER_CCW_LOOP, OUTER_CW_LOOP, INNER_CW_LOOP, OUTER_CCW_LOOP, INNER_CCW_LOOP];

    // 1) Town Bus looping inner ring CCW (matches bus stop shelters)
    const bus: VehicleAgent = {
      rig: assets.build('bus', '#2b7a78', 0), kind: 'bus', loop: INNER_CCW_LOOP,
      segIdx: 0, segT: 0.25, x: 0, z: 0, yaw: 0, baseSpeed: 5.2, speed: 5.2, wheelAngle: 0,
      stopTimer: 0, lastStopId: '', hideInRain: false, hideAtNight: false, phase: 0, signalState: 0, cachedBlocked: false,
    };
    placeOnLoop(bus);
    root.add(bus.rig.group);
    vehicles.push(bus);

    // 2) Sedans, hatchbacks, SUVs, vans, and auto-rickshaws
    for (let i = 0; i < fourWheelers.length; i++) {
      const kind = fourWheelers[i];
      const sp = speedForType(kind, i);
      const agent: VehicleAgent = {
        rig: assets.build(kind, colorForType(kind, i), i + 1),
        kind, loop: loops[i % loops.length],
        segIdx: i % 4, segT: (i * 0.29 + 0.14) % 1,
        x: 0, z: 0, yaw: 0, baseSpeed: sp, speed: sp, wheelAngle: 0,
        stopTimer: 0, lastStopId: '',
        hideInRain: kind === 'auto' ? i % 2 === 0 : i % 4 === 3,
        hideAtNight: i % 3 === 2,
        phase: i * 1.13, signalState: 0, cachedBlocked: false,
      };
      placeOnLoop(agent);
      root.add(agent.rig.group);
      vehicles.push(agent);
    }

    // 3) Scooters
    const scootLoops = [INNER_CW_LOOP, OUTER_CW_LOOP, INNER_CCW_LOOP, OUTER_CCW_LOOP];
    for (let i = 0; i < scooters; i++) {
      const sp = speedForType('scooter', i);
      const sc: VehicleAgent = {
        rig: assets.build('scooter', colorForType('scooter', i), i + 3),
        kind: 'scooter', loop: scootLoops[i % scootLoops.length],
        segIdx: (i + 1) % 4, segT: (i * 0.31 + 0.4) % 1,
        x: 0, z: 0, yaw: 0, baseSpeed: sp, speed: sp, wheelAngle: 0,
        stopTimer: 0, lastStopId: '', hideInRain: i % 2 === 0, hideAtNight: i % 3 === 1,
        phase: i * 0.9, signalState: 0, cachedBlocked: false,
      };
      placeOnLoop(sc);
      root.add(sc.rig.group);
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
    update: (dt, playerX, playerZ, insideBuilding, npcs, weather, nightFactor, cull) => {
      blinkClock += dt;
      frameTick = (frameTick + 1) & 0xffff;
      const nightDim = nightFactor > 0.65;
      assets.updateNightLights(nightFactor);
      const trimMaxDistSq = quality === 'low' ? 0 : quality === 'medium' ? 58 * 58 : 95 * 95;
      const riderMaxDistSq = quality === 'low' ? 34 * 34 : quality === 'medium' ? 68 * 68 : 110 * 110;
      let visibleCount = 0;
      let culledCount = 0;

      for (let vi = 0; vi < vehicles.length; vi++) {
        const v = vehicles[vi];
        const parkHidden = (weather.isRaining && v.hideInRain) || (nightDim && v.hideAtNight);
        if (parkHidden) {
          v.rig.group.visible = false;
          v.speed = 0;
          culledCount++;
          continue;
        }

        // Frustum cull offscreen vehicles (simulation still steps smoothly below)
        const cullRadius = v.kind === 'bus' ? 5.2 : v.kind === 'scooter' ? 1.8 : 3.2;
        const inView = !cull || cull.isSphereVisible(v.x, 1.2, v.z, cullRadius);
        v.rig.group.visible = inView;

        // Distance/quality LOD for trim & enclosed riders (scooters always keep riders visible)
        const pdxCam = v.x - playerX;
        const pdzCam = v.z - playerZ;
        const distSq = pdxCam * pdxCam + pdzCam * pdzCam;
        if (inView) {
          visibleCount++;
          const tier = cull ? cull.classifyLod(distSq) : (distSq <= trimMaxDistSq ? 0 : distSq <= riderMaxDistSq ? 1 : 2);
          v.rig.trimGroup.visible = quality !== 'low' && tier <= 1;
          v.rig.riderGroup.visible = v.kind === 'scooter' || tier <= 1;
        } else {
          culledCount++;
        }

        // Bus stop pause logic
        let atBusStop = false;
        if (v.kind === 'bus') {
          if (v.stopTimer > 0) {
            v.stopTimer -= dt;
            v.speed = 0;
            atBusStop = true;
          } else {
            for (const st of busStops) {
              const d = Math.hypot(v.x - st.x, v.z - st.z);
              if (d < 4.3 && v.lastStopId !== st.id) {
                v.lastStopId = st.id;
                v.stopTimer = 4.0;
                v.speed = 0;
                atBusStop = true;
                break;
              }
            }
          }
        }

        // Yield/stop smoothly for player or outdoor pedestrians ahead
        const fx = Math.sin(v.yaw);
        const fz = Math.cos(v.yaw);
        const rx = Math.cos(v.yaw);
        const rz = -Math.sin(v.yaw);
        const stopDist = v.kind === 'bus' ? 7.4 : v.kind === 'scooter' || v.kind === 'auto' ? 5.2 : 6.4;
        const laneHalf = v.kind === 'bus' ? 2.15 : 1.75;

        const isFar = distSq > 42 * 42;
        const doYieldScan = !isFar || ((frameTick + vi) % 4 === 0);
        let blocked = atBusStop;
        if (!blocked && doYieldScan) {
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
          v.cachedBlocked = blocked;
        } else if (!blocked) {
          blocked = v.cachedBlocked;
        }

        const weatherSpeedScale = weather.isRaining ? 0.78 : 1.0;
        const targetSpeed = blocked ? 0 : v.baseSpeed * weatherSpeedScale;
        const accel = blocked ? 8.5 : 3.2;
        v.speed += (targetSpeed - v.speed) * Math.min(1, accel * dt);
        if (Math.abs(v.speed) < 0.05 && blocked) v.speed = 0;

        let turnDir: -1 | 0 | 1 = 0;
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
          const nc = v.loop[(v.segIdx + 2) % v.loop.length];
          v.x = na.x + (nb.x - na.x) * v.segT;
          v.z = na.z + (nb.z - na.z) * v.segT;
          const targetYaw = Math.atan2(nb.x - na.x, nb.z - na.z);
          let diff = targetYaw - v.yaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          v.yaw += diff * Math.min(1, dt * 6.5);
          v.rig.group.position.set(v.x, 0, v.z);
          v.rig.group.rotation.y = v.yaw;

          // Spin wheels only when visible and near/mid
          if (inView && !isFar) {
            v.wheelAngle += (v.speed / v.rig.wheelRadius) * dt;
            for (const w of v.rig.wheels) w.rotation.x = v.wheelAngle;
          }

          // Predict upcoming turn or detect active turning for indicator blinkers
          if (inView && !isFar) {
            const nextSegLen = Math.max(1, Math.hypot(nb.x - na.x, nb.z - na.z));
            const remDist = nextSegLen * (1 - v.segT);
            if (Math.abs(diff) > 0.05) {
              turnDir = diff > 0 ? 1 : -1;
            } else if (remDist < 11.5) {
              const nx = nb.x - na.x;
              const nz = nb.z - na.z;
              const ux = nc.x - nb.x;
              const uz = nc.z - nb.z;
              const ul = Math.max(0.01, Math.hypot(ux, uz));
              const lx = nz / nextSegLen;
              const lz = -nx / nextSegLen;
              const dotLeft = (ux / ul) * lx + (uz / ul) * lz;
              if (Math.abs(dotLeft) > 0.25) turnDir = dotLeft > 0 ? 1 : -1;
            }
          }
        }

        if (inView && !isFar) {
          const blinkOn = turnDir !== 0 && Math.sin(blinkClock * Math.PI * 3.6 + v.phase) > 0;
          const encoded: -1 | 0 | 1 = blinkOn ? turnDir : 0;
          if (encoded !== v.signalState) {
            v.signalState = encoded;
            setSignalMat(v, turnDir, blinkOn);
          }
        }
      }
      return { visible: visibleCount, culled: culledCount };
    },
    nearestVehicle: (px, pz) => {
      let best: NearestVehicleInfo | null = null;
      for (const v of vehicles) {
        if (!v.rig.group.visible) continue;
        const d = Math.hypot(v.x - px, v.z - pz);
        if (!best || d < best.dist) {
          best = { dist: d, speed: v.speed, isBus: v.kind === 'bus' };
        }
      }
      return best;
    },
    getSnapshots: () => vehicles.map((v, i) => ({
      id: v.kind === 'bus' ? 'veh_bus' : `veh_${v.kind}_${i}`,
      kind: v.kind,
      label: v.kind === 'bus' ? 'Vij Town Bus'
        : v.kind === 'auto' ? 'Auto-Rickshaw'
        : v.kind === 'suv' ? 'SUV'
        : v.kind.charAt(0).toUpperCase() + v.kind.slice(1),
      x: v.x, z: v.z, yaw: v.yaw, speed: v.speed,
      parked: v.speed === 0 && !v.rig.group.visible && (v.hideInRain || v.hideAtNight),
      atBusStop: v.kind === 'bus' && v.stopTimer > 0,
      color: v.kind === 'bus' ? '#0f766e' : colorForType(v.kind, Math.max(0, i - 1)),
    })),
    dispose: () => {
      scene.remove(root);
      assets.dispose();
    },
  };
}
