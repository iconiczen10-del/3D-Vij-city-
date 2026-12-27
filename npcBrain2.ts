// npcBrain2.ts — Daily planning, balanced vehicle savings purchases, lifts, and breakdown reactions
import {
  chooseTravelMode, pickVehicleGoal, type NpcBrain2Profile, type TravelMode,
} from './npcBrain2Modes';
import type { NpcAgent } from './npcTypes';
import { purchaseVehicleFromShowroom, VEHICLE_CATALOG } from './transportEconomy';
import { hailRickshaw, type FleetVehicle, type TransportFleetState } from './transportFleet';
import { BUS_STOPS_8 } from './transportRoutes';

export type { BadMemoryKind, NpcBrain2Profile, NpcMemoryEntry, TravelMode } from './npcBrain2Modes';

export interface NpcBrain2State {
  profiles: Map<string, NpcBrain2Profile>;
  purchases: number;
  liftsOffered: number;
  breakdownsHandled: number;
  busTripsPlanned: number;
  rickshawTripsPlanned: number;
}

export function createNpcBrain2(npcs: NpcAgent[], fleet: TransportFleetState): NpcBrain2State {
  const profiles = new Map<string, NpcBrain2Profile>();
  const ownedBy = new Map<string, FleetVehicle>();
  for (const v of fleet.vehicles) ownedBy.set(v.ownerId, v);
  for (const n of npcs) {
    const owned = ownedBy.get(n.id) ?? null;
    profiles.set(n.id, {
      savingsGoal: owned ? null : pickVehicleGoal(n),
      lastMode: owned ? 'own_vehicle' : 'walk',
      ownedVehicleId: owned?.id ?? null,
      memories: [],
      liftsGiven: 0,
      lastPlanDay: -1,
    });
  }
  return { profiles, purchases: 0, liftsOffered: 0, breakdownsHandled: 0, busTripsPlanned: 0, rickshawTripsPlanned: 0 };
}

export function stepNpcBrain2(
  state: NpcBrain2State,
  npcs: NpcAgent[],
  fleet: TransportFleetState,
  dayIndex: number,
  hour: number,
  isRaining: boolean,
): void {
  const motorsOwner = npcs.find((n) => n.occupation === 'Vij Motors Owner');
  const nextVehIdx = fleet.vehicles.length;
  let purchasesThisTick = 0;

  for (const n of npcs) {
    const prof = state.profiles.get(n.id);
    if (!prof) continue;

    // 1) Daily planning & balanced savings check (gradual purchases over several days at Vij Motors)
    if (prof.lastPlanDay !== dayIndex) {
      prof.lastPlanDay = dayIndex;
      if (n.occupation !== 'Student') n.money += 38;
      if (dayIndex >= 1 && purchasesThisTick < 2 && prof.savingsGoal && !prof.ownedVehicleId) {
        const item = VEHICLE_CATALOG[prof.savingsGoal];
        if (n.money >= item.price + 120) {
          const buy = purchaseVehicleFromShowroom(fleet.economy, n, prof.savingsGoal, motorsOwner);
          if (buy.ok) {
            const slotIdx = fleet.vehicles.length % 6;
            const px = 99.2 + (slotIdx % 2) * 2.2;
            const pz = 38 + Math.floor(slotIdx / 2) * 4.5;
            const vid = `${prof.savingsGoal}_own_${nextVehIdx + purchasesThisTick}_${n.id}`;
            fleet.vehicles.push({
              id: vid, kind: prof.savingsGoal, ownerId: n.id, driverId: n.id, passengerIds: [],
              x: px, z: pz, yaw: 0, parkX: px, parkZ: pz, speed: 0,
              fuel: item.maxFuel * 0.9, maxFuel: item.maxFuel, condition01: 1.0,
              headlightsOn: false, pushingToFuel: false, segIdx: 0, segT: 0, stopTimer: 0,
              drivenByPlayer: false, hailTargetNpcId: null, color: n.appearance.shirt,
            });
            prof.ownedVehicleId = vid;
            prof.savingsGoal = null;
            prof.lastMode = 'own_vehicle';
            state.purchases++;
            purchasesThisTick++;
          }
        }
      }
    }

    // 2) Active commute mode planning, bus queueing, rickshaw hailing, and friendly lifts
    if (!n.isMoving) continue;
    const dist = Math.hypot(n.targetX - n.x, n.targetZ - n.z);
    if (dist < 22) continue;
    const isLate = n.intendedActivity === 'work' && hour > n.shiftStart + 0.1;
    const mode = chooseTravelMode(n, prof, fleet, dist, isRaining, isLate, hour, dayIndex);
    if (mode === prof.lastMode) continue;
    prof.lastMode = mode;

    if (mode === 'bus') {
      const st = BUS_STOPS_8.reduce((b, s) => (Math.hypot(s.x - n.x, s.z - n.z) < Math.hypot(b.x - n.x, b.z - n.z) ? s : b), BUS_STOPS_8[0]);
      const q = (fleet.stopQueues[st.id] ??= []);
      if (!q.includes(n.id) && q.length < 8) { q.push(n.id); state.busTripsPlanned++; n.lastEvent = `Waiting for bus at ${st.label}`; }
    } else if (mode === 'rickshaw') {
      if (hailRickshaw(fleet, n, n.targetX, n.targetZ)) state.rickshawTripsPlanned++;
    } else if (mode === 'own_vehicle') {
      const mate = npcs.find((o) => o.id !== n.id && o.isMoving && Math.hypot(o.x - n.x, o.z - n.z) < 8 && Math.hypot(o.targetX - n.targetX, o.targetZ - n.targetZ) < 18);
      if (mate) {
        const veh = fleet.vehicles.find((v) => v.id === prof.ownedVehicleId);
        if (veh && veh.passengerIds.length < Math.max(0, VEHICLE_CATALOG[veh.kind].seats - 1)) {
          veh.passengerIds.push(mate.id);
          prof.liftsGiven++;
          state.liftsOffered++;
          mate.lastEvent = `Got a lift from ${n.name}`;
        }
      }
    }
    if (prof.memories[0]?.kind === 'breakdown' && prof.memories[0]?.day === dayIndex) {
      state.breakdownsHandled++;
      n.lastEvent = 'Breakdown — pushing or taking rickshaw';
    }
  }
}

export function getBrain2Summary(state: NpcBrain2State, npcId: string): { mode: TravelMode; goal: string | null; ownedId: string | null; lastMemory: string | null } {
  const p = state.profiles.get(npcId);
  if (!p) return { mode: 'walk', goal: null, ownedId: null, lastMemory: null };
  return {
    mode: p.lastMode,
    goal: p.savingsGoal ? VEHICLE_CATALOG[p.savingsGoal].label : null,
    ownedId: p.ownedVehicleId,
    lastMemory: p.memories[0]?.note ?? null,
  };
}
