// transportEconomy.ts — Vij Motors catalog, balanced vehicle prices, fuel station pricing, queue, and sales ledger
import type { NpcAgent } from './npcTypes';

export type TransportKind = 'cycle' | 'scooter' | 'bike' | 'auto' | 'car' | 'bus';

export interface VehicleCatalogItem {
  kind: TransportKind;
  label: string;
  price: number;
  maxFuel: number; // liters (0 for cycle)
  burnPerMeter: number;
  maxSpeed: number;
  seats: number;
  repairRate: number;
}

export const VEHICLE_CATALOG: Record<TransportKind, VehicleCatalogItem> = {
  cycle: { kind: 'cycle', label: 'Bicycle', price: 110, maxFuel: 0, burnPerMeter: 0, maxSpeed: 5.2, seats: 1, repairRate: 12 },
  scooter: { kind: 'scooter', label: 'Scooter', price: 290, maxFuel: 6, burnPerMeter: 0.008, maxSpeed: 8.5, seats: 2, repairRate: 28 },
  bike: { kind: 'bike', label: 'Motorbike', price: 420, maxFuel: 10, burnPerMeter: 0.011, maxSpeed: 10.5, seats: 2, repairRate: 36 },
  auto: { kind: 'auto', label: 'Auto-Rickshaw', price: 620, maxFuel: 14, burnPerMeter: 0.014, maxSpeed: 7.8, seats: 3, repairRate: 48 },
  car: { kind: 'car', label: 'City Car', price: 880, maxFuel: 32, burnPerMeter: 0.018, maxSpeed: 11.2, seats: 4, repairRate: 72 },
  bus: { kind: 'bus', label: 'Town Bus', price: 4200, maxFuel: 90, burnPerMeter: 0.025, maxSpeed: 7.2, seats: 10, repairRate: 140 },
};

export const VIJ_MOTORS_POS = { x: 92, z: 44, w: 14, d: 11, bayX: 92, bayZ: 51.5 };
export const FUEL_STATION_POS = { x: 173.5, z: -27, w: 14, d: 13.5, pump1X: 171, pump1Z: -29.5, pump2X: 171, pump2Z: -24.5 };
export const BUS_FARE = 10;
export const RICKSHAW_BASE_FARE = 25;

export interface TransportEconomyState {
  fuelPricePerL: number;
  showroomSales: number;
  fuelSales: number;
  repairsDone: number;
  totalRevenue: number;
  fuelQueue: string[];
  lastPriceDay: number;
}

export function createTransportEconomy(): TransportEconomyState {
  return {
    fuelPricePerL: 1.45,
    showroomSales: 0,
    fuelSales: 0,
    repairsDone: 0,
    totalRevenue: 0,
    fuelQueue: [],
    lastPriceDay: -1,
  };
}

export function updateFuelPriceDaily(state: TransportEconomyState, dayIndex: number): void {
  if (dayIndex === state.lastPriceDay) return;
  state.lastPriceDay = dayIndex;
  const wave = Math.sin(dayIndex * 0.7) * 0.12 + Math.cos(dayIndex * 1.3) * 0.05;
  state.fuelPricePerL = Number(Math.max(1.25, Math.min(1.85, 1.45 + wave)).toFixed(2));
}

export function purchaseVehicleFromShowroom(
  state: TransportEconomyState,
  buyer: NpcAgent,
  kind: Exclude<TransportKind, 'bus'>,
  ownerNpc?: NpcAgent,
): { ok: boolean; price: number; reason?: string } {
  const item = VEHICLE_CATALOG[kind];
  if (buyer.money < item.price) return { ok: false, price: item.price, reason: 'insufficient_funds' };
  buyer.money -= item.price;
  if (ownerNpc) ownerNpc.money += Math.round(item.price * 0.35);
  state.showroomSales++;
  state.totalRevenue += item.price;
  buyer.lastEvent = `Bought a ${item.label} at Vij Motors ($${item.price})`;
  return { ok: true, price: item.price };
}

export function chargeRefuel(
  state: TransportEconomyState,
  payer: NpcAgent | null,
  litersNeeded: number,
  attendantNpc?: NpcAgent,
): { ok: boolean; cost: number; liters: number } {
  if (litersNeeded <= 0.1) return { ok: true, cost: 0, liters: 0 };
  const fullCost = Math.ceil(litersNeeded * state.fuelPricePerL);
  if (payer) {
    if (payer.money <= 0) return { ok: false, cost: fullCost, liters: 0 };
    const spend = Math.min(payer.money, fullCost);
    const actualLiters = spend / state.fuelPricePerL;
    payer.money -= spend;
    if (attendantNpc) attendantNpc.money += Math.max(1, Math.round(spend * 0.2));
    state.fuelSales++;
    state.totalRevenue += spend;
    return { ok: true, cost: spend, liters: actualLiters };
  }
  state.fuelSales++;
  state.totalRevenue += fullCost;
  return { ok: true, cost: fullCost, liters: litersNeeded };
}

export function chargeRepair(
  state: TransportEconomyState,
  payer: NpcAgent | null,
  kind: TransportKind,
  condition01: number,
  mechanicNpc?: NpcAgent,
): { ok: boolean; cost: number } {
  const dmg = Math.max(0, 1 - condition01);
  if (dmg < 0.05) return { ok: true, cost: 0 };
  const cost = Math.max(10, Math.round(dmg * VEHICLE_CATALOG[kind].repairRate));
  if (payer) {
    if (payer.money < cost) return { ok: false, cost };
    payer.money -= cost;
    if (mechanicNpc) mechanicNpc.money += Math.round(cost * 0.3);
  }
  state.repairsDone++;
  state.totalRevenue += cost;
  return { ok: true, cost };
}
