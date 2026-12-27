// npcBrain2Modes.ts — Types, goal picker, bad-memory helpers, and travel-mode decision logic for NPC Brain 2.0
import type { NpcAgent } from './npcTypes';
import { BUS_FARE, RICKSHAW_BASE_FARE, type TransportKind } from './transportEconomy';
import type { TransportFleetState } from './transportFleet';
import { BUS_STOPS_8, nextArrivalMinutes } from './transportRoutes';

export type TravelMode = 'walk' | 'bus' | 'rickshaw' | 'own_vehicle' | 'lift';
export type BadMemoryKind = 'missed_bus' | 'no_fuel' | 'soaked' | 'breakdown' | 'late';

export interface NpcMemoryEntry {
  day: number;
  kind: BadMemoryKind;
  note: string;
}

export interface NpcBrain2Profile {
  savingsGoal: Exclude<TransportKind, 'bus'> | null;
  lastMode: TravelMode;
  ownedVehicleId: string | null;
  memories: NpcMemoryEntry[];
  liftsGiven: number;
  lastPlanDay: number;
}

const GOAL_LADDER: Array<Exclude<TransportKind, 'bus'>> = ['cycle', 'scooter', 'bike', 'auto', 'car'];

export function pickVehicleGoal(npc: NpcAgent): Exclude<TransportKind, 'bus'> | null {
  if (npc.occupation === 'Student') return npc.money >= 40 ? 'cycle' : null;
  if (npc.occupation === 'CEO' || npc.occupation === 'Chairman' || npc.occupation === 'Chief Doctor' || npc.occupation === 'Commissioner') return 'car';
  if (npc.occupation === 'Rickshaw Driver') return 'auto';
  return GOAL_LADDER[(npc.age + npc.name.length) % 4];
}

export function pushBadMemory(prof: NpcBrain2Profile, day: number, kind: BadMemoryKind, note: string): void {
  prof.memories.unshift({ day, kind, note });
  if (prof.memories.length > 5) prof.memories.pop();
}

export function chooseTravelMode(
  npc: NpcAgent,
  prof: NpcBrain2Profile,
  fleet: TransportFleetState,
  distM: number,
  isRaining: boolean,
  isLate: boolean,
  hour: number,
  dayIndex: number,
): TravelMode {
  const ownVeh = prof.ownedVehicleId ? fleet.vehicles.find((v) => v.id === prof.ownedVehicleId) : undefined;
  if (ownVeh) {
    if (ownVeh.maxFuel > 0 && ownVeh.fuel <= 0.25) {
      pushBadMemory(prof, dayIndex, 'no_fuel', 'Ran out of fuel');
      return npc.money >= RICKSHAW_BASE_FARE ? 'rickshaw' : 'walk';
    }
    if (ownVeh.condition01 < 0.22) {
      pushBadMemory(prof, dayIndex, 'breakdown', 'Vehicle broke down');
      return npc.money >= RICKSHAW_BASE_FARE ? 'rickshaw' : 'walk';
    }
    return 'own_vehicle';
  }
  const remembersSoaked = prof.memories.some((m) => m.kind === 'soaked');
  if ((isLate || (isRaining && remembersSoaked)) && npc.money >= RICKSHAW_BASE_FARE && distM > 28) {
    return 'rickshaw';
  }
  if ((distM > 42 || isRaining) && npc.money >= BUS_FARE) {
    const nearestStop = BUS_STOPS_8.reduce((best, s) => {
      const d = Math.hypot(s.x - npc.x, s.z - npc.z);
      return d < best.d ? { s, d } : best;
    }, { s: BUS_STOPS_8[0], d: 9999 });
    const waitMin = nextArrivalMinutes(nearestStop.s, hour);
    if (waitMin <= 14 || !isLate) return 'bus';
    pushBadMemory(prof, dayIndex, 'missed_bus', `Long wait at ${nearestStop.s.label}`);
  }
  if (isRaining && distM > 35 && npc.money < BUS_FARE) {
    pushBadMemory(prof, dayIndex, 'soaked', 'Walked in rain without fare');
  }
  return 'walk';
}
