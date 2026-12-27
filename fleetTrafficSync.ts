// fleetTrafficSync.ts — Renders and animates real owned TransportFleet vehicles with near-only animation LOD
import * as THREE from 'three';
import type { MaterialLib } from './materialLib';
import type { NearestVehicleInfo, TrafficCullApi, TrafficCullStats, VehicleMapSnapshot } from './trafficSystem';
import type { FleetVehicle, TransportFleetState } from './transportFleet';
import type { QualityLevel } from './types';
import { createVehicleAssetLib, type VehicleRig, type VehicleType } from './vehicleModels';

export interface FleetTrafficRenderer {
  setQuality(q: QualityLevel): void;
  update(dt: number, fleet: TransportFleetState, playerX: number, playerZ: number, nightFactor: number, cull?: TrafficCullApi): TrafficCullStats;
  nearestVehicle(px: number, pz: number): NearestVehicleInfo | null;
  getSnapshots(): VehicleMapSnapshot[];
  dispose(): void;
}

function rigKindFor(k: FleetVehicle['kind']): VehicleType {
  if (k === 'bus') return 'bus';
  if (k === 'auto') return 'auto';
  if (k === 'scooter' || k === 'bike' || k === 'cycle') return 'scooter';
  return 'sedan';
}

export function createFleetTrafficRenderer(
  scene: THREE.Scene,
  initialQuality: QualityLevel,
  mats: MaterialLib,
): FleetTrafficRenderer {
  const root = new THREE.Group();
  root.name = 'fleet_traffic_renderer';
  scene.add(root);

  const assets = createVehicleAssetLib(mats);
  const rigs = new Map<string, { rig: VehicleRig; wheelAngle: number; kind: VehicleType; label: string; color: string; x: number; z: number; yaw: number; speed: number; atStop: boolean }>();
  let quality = initialQuality;

  const ensureRig = (v: FleetVehicle, idx: number) => {
    let entry = rigs.get(v.id);
    if (entry) return entry;
    const kind = rigKindFor(v.kind);
    const rig = assets.build(kind, v.color, idx);
    if (v.kind === 'cycle') rig.group.scale.set(0.76, 0.88, 0.82);
    else if (v.kind === 'bike') rig.group.scale.set(0.95, 0.98, 1.05);
    root.add(rig.group);
    const label = v.kind === 'bus' ? (v.routeId === 'route_express' ? 'Express Bus' : 'Inner Bus')
      : v.kind === 'auto' ? 'Auto-Rickshaw'
      : v.kind === 'cycle' ? 'Bicycle'
      : v.kind.charAt(0).toUpperCase() + v.kind.slice(1);
    entry = { rig, wheelAngle: 0, kind, label, color: v.color, x: v.x, z: v.z, yaw: v.yaw, speed: v.speed, atStop: false };
    rigs.set(v.id, entry);
    return entry;
  };

  return {
    setQuality: (q) => { quality = q; },
    update: (dt, fleet, playerX, playerZ, nightFactor, cull) => {
      assets.updateNightLights(nightFactor);
      let visible = 0; let culled = 0;
      const animDistSq = quality === 'low' ? 36 * 36 : quality === 'medium' ? 58 * 58 : 92 * 92;
      const trimDistSq = quality === 'low' ? 0 : quality === 'medium' ? 52 * 52 : 90 * 90;

      for (let i = 0; i < fleet.vehicles.length; i++) {
        const v = fleet.vehicles[i];
        const e = ensureRig(v, i);
        e.x = v.x; e.z = v.z; e.yaw = v.yaw; e.speed = v.speed; e.atStop = v.kind === 'bus' && v.stopTimer > 0;
        const r = v.kind === 'bus' ? 5.2 : v.kind === 'cycle' || v.kind === 'scooter' || v.kind === 'bike' ? 1.8 : 3.2;
        const inView = !cull || cull.isSphereVisible(v.x, 1.1, v.z, r);
        e.rig.group.visible = inView;
        if (!inView) { culled++; continue; }
        visible++;

        e.rig.group.position.set(v.x, 0, v.z);
        e.rig.group.rotation.y = v.yaw;

        const dx = v.x - playerX; const dz = v.z - playerZ;
        const dSq = dx * dx + dz * dz;
        // Driver/rider visible when vehicle is driven or staffed (no hollow moving vehicles!)
        const hasOccupant = !!(v.driverId || v.drivenByPlayer || v.pushingToFuel);
        e.rig.riderGroup.visible = hasOccupant && (dSq <= animDistSq || v.kind === 'scooter' || v.kind === 'bike' || v.kind === 'cycle');
        e.rig.trimGroup.visible = quality !== 'low' && dSq <= trimDistSq;

        if (dSq <= animDistSq && v.speed > 0.05) {
          e.wheelAngle += (v.speed / e.rig.wheelRadius) * dt;
          for (const w of e.rig.wheels) w.rotation.x = e.wheelAngle;
        }
        // Highlight headlights when manually toggled on during daytime
        if (v.headlightsOn && nightFactor < 0.35 && dSq <= animDistSq) {
          assets.updateNightLights(Math.max(nightFactor, 0.55));
        }
      }
      return { visible, culled };
    },
    nearestVehicle: (px, pz) => {
      let best: NearestVehicleInfo | null = null;
      for (const e of rigs.values()) {
        if (!e.rig.group.visible) continue;
        const d = Math.hypot(e.x - px, e.z - pz);
        if (!best || d < best.dist) best = { dist: d, speed: e.speed, isBus: e.kind === 'bus' };
      }
      return best;
    },
    getSnapshots: () => {
      const out: VehicleMapSnapshot[] = [];
      for (const [id, e] of rigs.entries()) {
        out.push({ id, kind: e.kind, label: e.label, x: e.x, z: e.z, yaw: e.yaw, speed: e.speed, parked: e.speed < 0.08, atBusStop: e.atStop, color: e.color });
      }
      return out;
    },
    dispose: () => {
      scene.remove(root);
      assets.dispose();
      rigs.clear();
    },
  };
}
