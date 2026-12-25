// supplyChain.ts — Food Pack supply chain state, raw supplier orders, retail sales, debt recovery, and snapshots
import type { NpcAgent } from './npcTypes';
import { buildSupplySnapshot } from './supplySnapshot';
import { stepMachinist, stepPlantTech, stepStocker, type SupplyMutableState } from './supplySteps';
import { SUPPLY_CONSTANTS as C, type SupplierOrder, type SupplyJob, type SupplyMetrics, type SupplySnapshot } from './supplyTypes';
import { clearTask, evaluatePauseReason, findWorkerByRole, setTask, sumCarriedPacks } from './supplyWorkers';
import type { BuildingData } from './types';
import { DAY_DURATION_SECONDS } from './version';

export type ChaosCallback = (buildingId: string, reason: string) => void;

export interface SupplyChain {
  onCitizenArrivedAtMart(npc: NpcAgent): boolean;
  step(gameSecondsDelta: number, timeSeconds: number, hour: number, isSunday: boolean): void;
  snapshot(timeSeconds: number): SupplySnapshot;
  getRawOrderActive(): boolean;
  getShelfStock(): number;
  getRawStock(): number;
  getFinishedStock(): number;
  getDockStock(): number;
  setChaosCallback(fn: ChaosCallback): void;
}

export function createSupplyChain(npcs: NpcAgent[], buildingMap: Map<string, BuildingData>): SupplyChain {
  const metrics: SupplyMetrics = { totalRawPurchased: 0, totalProduced: 0, totalDelivered: 0, totalStocked: 0, totalSold: 0, failedSales: 0, completedOrders: 0, chaosEvents: 0, bouncedPayments: 0 };
  let martShelfStock: number = C.MART_SHELF_START;
  let martDockStock = 0;
  let industriesRaw: number = C.RAW_START;
  let industriesFinished = 0;
  let martMoney: number = C.MART_START_MONEY;
  let industriesMoney: number = C.INDUSTRIES_START_MONEY;
  let martDebtToIndustries = 0;
  let chaosActive = false;
  let chaosReason: string | null = null;
  let activeJob: SupplyJob | null = null;
  let supplierOrder: SupplierOrder | null = null;
  let nextJobSeq = 1;
  let chaosCb: ChaosCallback | null = null;

  const triggerChaos = (buildingId: string, reason: string) => {
    chaosActive = true; chaosReason = reason; metrics.chaosEvents++; metrics.bouncedPayments++; chaosCb?.(buildingId, reason);
  };

  const onCitizenArrivedAtMart = (npc: NpcAgent): boolean => {
    if (buildingMap.get('vij_mart')?.collapsed) { npc.lastEvent = 'Vij Mart has collapsed'; return false; }
    if (martShelfStock <= 0) {
      metrics.failedSales++; npc.lastEvent = 'Vij Mart is out of food packs!';
      if (npc.intendedActivity === 'shop') { npc.intendedActivity = 'idle'; npc.activity = 'idle'; }
      return false;
    }
    if (npc.money < C.RETAIL_PRICE) { metrics.failedSales++; npc.lastEvent = 'Not enough money for a food pack'; return false; }
    martShelfStock--; npc.money -= C.RETAIL_PRICE; martMoney += C.RETAIL_PRICE; metrics.totalSold++; npc.lastEvent = 'Bought a food pack ($25)';
    if (martDebtToIndustries > 0 && martMoney >= martDebtToIndustries) {
      martMoney -= martDebtToIndustries; industriesMoney += martDebtToIndustries; martDebtToIndustries = 0; chaosActive = false; chaosReason = null;
    }
    return true;
  };

  const step = (gameSecondsDelta: number, timeSeconds: number, hour: number, isSunday: boolean) => {
    if (gameSecondsDelta <= 0) return;
    const gameHours = (gameSecondsDelta / DAY_DURATION_SECONDS) * 24;
    const collapsed = !!buildingMap.get('vij_mart')?.collapsed || !!buildingMap.get('vij_industries')?.collapsed;
    if (collapsed) {
      if (activeJob) { activeJob.status = 'held_collapse'; activeJob.updatedAtSec = timeSeconds; }
      for (const n of npcs) if (n.task) n.task.pausedReason = 'collapse';
      return;
    }

    if (!supplierOrder && industriesRaw < C.RAW_TRIGGER_BELOW) {
      const cost = C.RAW_ORDER_QTY * C.RAW_UNIT_COST;
      if (industriesMoney >= cost) {
        industriesMoney -= cost; metrics.totalRawPurchased += C.RAW_ORDER_QTY;
        supplierOrder = { id: `raw_${nextJobSeq++}`, item: 'raw_material', quantity: C.RAW_ORDER_QTY, unitCost: C.RAW_UNIT_COST, paid: true, arrivesAtSec: timeSeconds + (C.RAW_DELIVERY_GAME_HOURS / 24) * DAY_DURATION_SECONDS };
        if (chaosReason?.includes('raw supplier')) { chaosActive = false; chaosReason = null; }
      } else if (!chaosActive) triggerChaos('vij_industries', `Vij Industries bounced raw supplier payment ($${cost})!`);
    }
    if (supplierOrder && supplierOrder.paid && timeSeconds >= supplierOrder.arrivesAtSec) { industriesRaw += supplierOrder.quantity; supplierOrder = null; }

    const shopkeeper = findWorkerByRole(npcs, 'Shopkeeper');
    const foreman = findWorkerByRole(npcs, 'Foreman');
    const machinist = findWorkerByRole(npcs, 'Machinist');
    const tech = findWorkerByRole(npcs, 'Plant Tech');
    const stocker = findWorkerByRole(npcs, 'Stocker');

    if (!activeJob && martShelfStock < C.ORDER_TRIGGER_BELOW && shopkeeper && !evaluatePauseReason(shopkeeper, hour, isSunday, false)) {
      const urgency = martShelfStock === 0 ? 'critical' : martShelfStock < 4 ? 'high' : 'normal';
      activeJob = { id: `job_${nextJobSeq++}`, item: 'food_pack', quantity: C.ORDER_QUANTITY, produced: 0, delivered: 0, stocked: 0, urgency, status: 'requested', assignedNpcId: null, createdAtSec: timeSeconds, updatedAtSec: timeSeconds };
      shopkeeper.lastEvent = `Ordered ${C.ORDER_QUANTITY} food packs from Vij Industries`;
    }
    if (!activeJob) return;

    if (activeJob.status === 'requested' && foreman && machinist && !evaluatePauseReason(foreman, hour, isSunday, false)) {
      activeJob.status = 'producing'; activeJob.assignedNpcId = machinist.id; activeJob.updatedAtSec = timeSeconds;
      foreman.lastEvent = `Assigned ${machinist.name} to make ${activeJob.quantity} packs`;
      setTask(machinist, activeJob.id, 'Machinist', 'go_workbench', 'vij_industries');
    }

    const st: SupplyMutableState = { martShelfStock, martDockStock, industriesRaw, industriesFinished, martMoney, industriesMoney, martDebtToIndustries, activeJob, metrics };
    const env = { buildingMap, gameHours, timeSeconds, hour, isSunday, onChaos: triggerChaos };
    stepMachinist(st, env, machinist);
    stepPlantTech(st, env, tech);
    stepStocker(st, env, stocker);
    martShelfStock = st.martShelfStock; martDockStock = st.martDockStock; industriesRaw = st.industriesRaw; industriesFinished = st.industriesFinished;
    martMoney = st.martMoney; industriesMoney = st.industriesMoney; martDebtToIndustries = st.martDebtToIndustries;

    const inTransit = sumCarriedPacks(npcs);
    if (activeJob.produced >= activeJob.quantity && activeJob.delivered >= activeJob.quantity && activeJob.stocked >= activeJob.quantity && martDockStock === 0 && inTransit === 0) {
      metrics.completedOrders++;
      if (machinist?.task) clearTask(machinist);
      if (tech?.task) clearTask(tech);
      if (stocker?.task) clearTask(stocker);
      activeJob = null;
    }
  };

  const snapshot = (timeSeconds: number): SupplySnapshot => buildSupplySnapshot({
    npcs, buildingMap, martShelfStock, martDockStock, industriesRaw, industriesFinished,
    martMoney, industriesMoney, martDebtToIndustries, chaosActive, chaosReason, supplierOrder, activeJob, metrics, timeSeconds,
  });

  return {
    onCitizenArrivedAtMart, step, snapshot,
    getRawOrderActive: () => !!supplierOrder, getShelfStock: () => martShelfStock,
    getRawStock: () => industriesRaw, getFinishedStock: () => industriesFinished, getDockStock: () => martDockStock,
    setChaosCallback: (fn) => { chaosCb = fn; },
  };
}
