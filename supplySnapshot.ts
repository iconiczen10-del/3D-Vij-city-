// supplySnapshot.ts — Builds SupplySnapshot JSON with conservation checks for HUD and window.game.supply()
import type { NpcAgent } from './npcTypes';
import { SUPPLY_CONSTANTS as C, type SupplierOrder, type SupplyJob, type SupplyMetrics, type SupplySnapshot } from './supplyTypes';
import { sumCarriedPacks } from './supplyWorkers';
import type { BuildingData } from './types';
import { DAY_DURATION_SECONDS } from './version';

export interface SnapshotInput {
  npcs: NpcAgent[];
  buildingMap: Map<string, BuildingData>;
  martShelfStock: number;
  martDockStock: number;
  industriesRaw: number;
  industriesFinished: number;
  martMoney: number;
  industriesMoney: number;
  martDebtToIndustries: number;
  chaosActive: boolean;
  chaosReason: string | null;
  supplierOrder: SupplierOrder | null;
  activeJob: SupplyJob | null;
  metrics: SupplyMetrics;
  timeSeconds: number;
}

export function buildSupplySnapshot(inp: SnapshotInput): SupplySnapshot {
  const inTransitPacks = sumCarriedPacks(inp.npcs);
  const totalPacksNow = inp.martShelfStock + inp.martDockStock + inp.industriesFinished + inTransitPacks;
  const expectedPacksNow = C.MART_SHELF_START + inp.metrics.totalProduced - inp.metrics.totalSold;
  const rawExpected = C.RAW_START + inp.metrics.totalRawPurchased - inp.metrics.totalProduced;
  const assignee = inp.activeJob?.assignedNpcId
    ? inp.npcs.find((n) => n.id === inp.activeJob!.assignedNpcId)?.name ?? null
    : null;
  const collapsedHold = !!inp.buildingMap.get('vij_mart')?.collapsed || !!inp.buildingMap.get('vij_industries')?.collapsed;
  return {
    martShelfStock: inp.martShelfStock,
    martShelfMax: C.MART_SHELF_MAX,
    martDockStock: inp.martDockStock,
    industriesRaw: inp.industriesRaw,
    industriesFinished: inp.industriesFinished,
    inTransitPacks,
    martMoney: Math.round(inp.martMoney),
    industriesMoney: Math.round(inp.industriesMoney),
    martDebtToIndustries: Math.round(inp.martDebtToIndustries),
    chaosActive: inp.chaosActive,
    chaosReason: inp.chaosReason,
    collapsedHold,
    supplierOrder: inp.supplierOrder
      ? {
          quantity: inp.supplierOrder.quantity,
          paid: inp.supplierOrder.paid,
          etaGameHours: Number(Math.max(0, ((inp.supplierOrder.arrivesAtSec - inp.timeSeconds) / DAY_DURATION_SECONDS) * 24).toFixed(2)),
        }
      : null,
    activeJob: inp.activeJob ? { ...inp.activeJob } : null,
    activeJobAssigneeName: assignee,
    recentCompletedCount: inp.metrics.completedOrders,
    metrics: { ...inp.metrics },
    workers: inp.npcs
      .filter((n) => n.task)
      .map((n) => ({
        id: n.id,
        name: n.name,
        role: n.task!.role,
        step: n.task!.step,
        carriedQty: n.task!.carriedQty,
        pausedReason: n.task!.pausedReason,
      })),
    conservation: {
      packBalanceOk: totalPacksNow === expectedPacksNow,
      rawBalanceOk: inp.industriesRaw === rawExpected,
      totalPacksNow,
      expectedPacksNow,
    },
  };
}
