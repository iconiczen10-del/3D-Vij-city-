// transportFleet.ts — Unified owned vehicle registry (no driverless moving vehicles), fuel/wear, bus fares, and rickshaws
import { isInsideCityBounds } from './cityPerimeter';
import type { NpcAgent } from './npcTypes';
import {
  BUS_FARE, chargeRefuel, chargeRepair, createTransportEconomy, FUEL_STATION_POS,
  RICKSHAW_BASE_FARE, VEHICLE_CATALOG, VIJ_MOTORS_POS, type TransportEconomyState, type TransportKind,
} from './transportEconomy';
import { BUS_STOPS_8, EXPRESS_ROUTE_LOOP, INNER_ROUTE_LOOP, type RouteWaypoint } from './transportRoutes';
import type { TownPlan } from './types';

export interface FleetVehicle {
  id: string;
  kind: TransportKind;
  ownerId: string;
  driverId: string | null;
  passengerIds: string[];
  x: number;
  z: number;
  yaw: number;
  parkX: number;
  parkZ: number;
  speed: number;
  fuel: number;
  maxFuel: number;
  condition01: number;
  headlightsOn: boolean;
  pushingToFuel: boolean;
  routeId?: 'route_inner' | 'route_express';
  loop?: RouteWaypoint[];
  segIdx: number;
  segT: number;
  stopTimer: number;
  drivenByPlayer: boolean;
  hailTargetNpcId: string | null;
  color: string;
}

export interface TransportFleetState {
  vehicles: FleetVehicle[];
  economy: TransportEconomyState;
  stopQueues: Record<string, string[]>;
  ridesCompleted: number;
  busFaresCollected: number;
  rickshawFaresCollected: number;
}

export function createTransportFleet(npcs: NpcAgent[]): TransportFleetState {
  const byOcc = (occ: string) => npcs.filter((n) => n.occupation === occ);
  const busDrivers = byOcc('Bus Driver');
  const autoDrivers = byOcc('Rickshaw Driver');
  const workers = npcs.filter((n) => n.occupation !== 'Student');

  const mk = (id: string, kind: TransportKind, owner: NpcAgent | undefined, x: number, z: number, color: string, extra?: Partial<FleetVehicle>): FleetVehicle => {
    const spec = VEHICLE_CATALOG[kind];
    return {
      id, kind, ownerId: owner?.id ?? 'municipal', driverId: owner?.id ?? null,
      passengerIds: [], x, z, yaw: 0, parkX: x, parkZ: z, speed: 0,
      fuel: spec.maxFuel * 0.88, maxFuel: spec.maxFuel, condition01: 0.94,
      headlightsOn: false, pushingToFuel: false, segIdx: 0, segT: 0.2, stopTimer: 0,
      drivenByPlayer: false, hailTargetNpcId: null, color, ...extra,
    };
  };

  const vehicles: FleetVehicle[] = [
    // 2 Real Buses (Route 1 Inner Ring, Route 2 East & Stadium Express)
    mk('bus_inner', 'bus', busDrivers[0], INNER_ROUTE_LOOP[0].x, INNER_ROUTE_LOOP[0].z, '#0f766e', { routeId: 'route_inner', loop: INNER_ROUTE_LOOP }),
    mk('bus_express', 'bus', busDrivers[1], EXPRESS_ROUTE_LOOP[0].x, EXPRESS_ROUTE_LOOP[0].z, '#1d4ed8', { routeId: 'route_express', loop: EXPRESS_ROUTE_LOOP }),
    // 2 Staffed Auto-Rickshaws
    mk('auto_1', 'auto', autoDrivers[0], -22.2, 10, '#eab308', { loop: INNER_ROUTE_LOOP, segIdx: 1 }),
    mk('auto_2', 'auto', autoDrivers[1], 106.2, 20, '#d97706', { loop: EXPRESS_ROUTE_LOOP, segIdx: 2 }),
    // Owned Personal Vehicles (cars, scooters, bikes, cycles)
    mk('car_1', 'car', workers[0], 22.2, -14, '#2563eb', { loop: INNER_ROUTE_LOOP, segIdx: 2 }),
    mk('car_2', 'car', workers[3], -74.4, -20, '#dc2626', { loop: INNER_ROUTE_LOOP, segIdx: 3 }),
    mk('scooter_1', 'scooter', workers[6], 25.8, 12, '#0d9488', { loop: INNER_ROUTE_LOOP, segIdx: 1 }),
    mk('bike_1', 'bike', workers[9], -25.8, -16, '#4f46e5', { loop: INNER_ROUTE_LOOP, segIdx: 0 }),
    mk('cycle_1', 'cycle', workers[12], 14, 18.8, '#f97316'),
  ];

  return { vehicles, economy: createTransportEconomy(), stopQueues: {}, ridesCompleted: 0, busFaresCollected: 0, rickshawFaresCollected: 0 };
}

export function stepTransportFleet(state: TransportFleetState, dt: number, npcs: NpcAgent[], nightFactor: number): void {
  const byId = new Map(npcs.map((n) => [n.id, n]));
  const attendant = npcs.find((n) => n.occupation === 'Fuel Attendant');
  const mechanic = npcs.find((n) => n.occupation === 'Mechanic');

  for (const v of state.vehicles) {
    if (v.drivenByPlayer) { v.headlightsOn = nightFactor > 0.35 || v.headlightsOn; continue; }
    v.headlightsOn = nightFactor > 0.35;

    // Never allow a driverless moving vehicle
    if (!v.driverId) { v.speed = 0; continue; }

    // Empty fuel tank: slow to zero & push toward East Fuel Station
    if (v.maxFuel > 0 && v.fuel <= 0.05) {
      v.pushingToFuel = true;
      const dx = FUEL_STATION_POS.pump1X - v.x;
      const dz = FUEL_STATION_POS.pump1Z - v.z;
      const d = Math.hypot(dx, dz);
      if (d <= 2.2) {
        const owner = byId.get(v.ownerId) ?? null;
        const paid = chargeRefuel(state.economy, owner, v.maxFuel - v.fuel, attendant);
        v.fuel = paid.ok ? Math.min(v.maxFuel, v.fuel + Math.max(v.maxFuel * 0.6, paid.liters)) : v.maxFuel * 0.5;
        v.pushingToFuel = false;
      } else {
        const pushSpeed = 1.25;
        v.x += (dx / d) * pushSpeed * dt;
        v.z += (dz / d) * pushSpeed * dt;
        v.yaw = Math.atan2(dx, dz);
        v.speed = pushSpeed;
      }
      continue;
    }

    // Occasional wear repair at Vij Motors repair bay
    if (v.condition01 < 0.25 && Math.hypot(v.x - VIJ_MOTORS_POS.bayX, v.z - VIJ_MOTORS_POS.bayZ) < 6) {
      chargeRepair(state.economy, byId.get(v.ownerId) ?? null, v.kind, v.condition01, mechanic);
      v.condition01 = 1.0;
    }

    if (!v.loop || v.loop.length < 2) { v.speed = 0; continue; }
    if (v.stopTimer > 0) { v.stopTimer -= dt; v.speed = 0; continue; }

    const spec = VEHICLE_CATALOG[v.kind];
    const targetSpeed = v.kind === 'bus' ? 5.6 : v.kind === 'auto' ? 5.8 : spec.maxSpeed * 0.68;
    const a = v.loop[v.segIdx]; const b = v.loop[(v.segIdx + 1) % v.loop.length];
    const len = Math.max(1, Math.hypot(b.x - a.x, b.z - a.z));
    v.speed = targetSpeed;
    const moved = targetSpeed * dt;
    v.segT += moved / len;
    if (v.segT >= 1) { v.segT -= 1; v.segIdx = (v.segIdx + 1) % v.loop.length; }
    const na = v.loop[v.segIdx]; const nb = v.loop[(v.segIdx + 1) % v.loop.length];
    v.x = na.x + (nb.x - na.x) * v.segT;
    v.z = na.z + (nb.z - na.z) * v.segT;
    v.yaw = Math.atan2(nb.x - na.x, nb.z - na.z);
    if (v.maxFuel > 0) v.fuel = Math.max(0, v.fuel - moved * spec.burnPerMeter);
    v.condition01 = Math.max(0.15, v.condition01 - moved * 0.00004);

    // Bus stop boarding/alighting with real fare collection & seat limits
    if (v.kind === 'bus') {
      for (const st of BUS_STOPS_8) {
        if (st.routeId !== v.routeId || Math.hypot(v.x - st.x, v.z - st.z) > 6.5) continue;
        const q = state.stopQueues[st.id];
        if (q && q.length > 0 && v.passengerIds.length < spec.seats) {
          const rid = q.shift()!;
          const rider = byId.get(rid);
          if (rider && rider.money >= BUS_FARE) {
            rider.money -= BUS_FARE;
            state.busFaresCollected += BUS_FARE;
            v.passengerIds.push(rid);
          }
          v.stopTimer = 2.8;
        }
        break;
      }
    }
  }
}

export function hailRickshaw(state: TransportFleetState, rider: NpcAgent, destX: number, destZ: number): boolean {
  const auto = state.vehicles.find((v) => v.kind === 'auto' && v.driverId && v.passengerIds.length < 2);
  if (!auto || rider.money < RICKSHAW_BASE_FARE) return false;
  rider.money -= RICKSHAW_BASE_FARE;
  state.rickshawFaresCollected += RICKSHAW_BASE_FARE;
  state.ridesCompleted++;
  rider.lastEvent = `Hailed auto-rickshaw ($${RICKSHAW_BASE_FARE}) to (${Math.round(destX)}, ${Math.round(destZ)})`;
  return true;
}

export function auditTransportFleet(state: TransportFleetState, plan: TownPlan) {
  let driverlessMoving = 0; let outsideBorder = 0; let clippingBuildings = 0;
  for (const v of state.vehicles) {
    if (v.speed > 0.25 && !v.driverId && !v.drivenByPlayer && !v.pushingToFuel) driverlessMoving++;
    if (!isInsideCityBounds(v.x, v.z, 0)) outsideBorder++;
    for (const b of plan.buildings) {
      if (v.x > b.minX + 0.5 && v.x < b.maxX - 0.5 && v.z > b.minZ + 0.5 && v.z < b.maxZ - 0.5) clippingBuildings++;
    }
  }
  return { total: state.vehicles.length, driverlessMoving, outsideBorder, clippingBuildings, ok: driverlessMoving === 0 && outsideBorder === 0 && clippingBuildings === 0 };
}
