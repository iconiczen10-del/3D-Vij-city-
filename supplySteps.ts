// supplySteps.ts — Per-role step runners for Machinist crafting, Plant Tech carrying, and Stocker shelf stocking
import type { NpcAgent } from './npcTypes';
import { SUPPLY_CONSTANTS as C, type SupplyJob, type SupplyMetrics } from './supplyTypes';
import { clearTask, craftHoursPerPack, evaluatePauseReason, sendWorkerToBuilding, setTask } from './supplyWorkers';
import type { BuildingData } from './types';

export interface SupplyMutableState {
  martShelfStock: number;
  martDockStock: number;
  industriesRaw: number;
  industriesFinished: number;
  martMoney: number;
  industriesMoney: number;
  martDebtToIndustries: number;
  activeJob: SupplyJob;
  metrics: SupplyMetrics;
}

export interface StepEnv {
  buildingMap: Map<string, BuildingData>;
  gameHours: number;
  timeSeconds: number;
  hour: number;
  isSunday: boolean;
  onChaos: (buildingId: string, reason: string) => void;
}

export function stepMachinist(st: SupplyMutableState, env: StepEnv, machinist: NpcAgent | null): void {
  const job = st.activeJob;
  if (!machinist || job.status === 'requested') return;
  if (job.produced >= job.quantity) {
    if (machinist.task?.jobId === job.id) clearTask(machinist);
    return;
  }
  if (!machinist.task) setTask(machinist, job.id, 'Machinist', 'go_workbench', 'vij_industries');
  const pr = evaluatePauseReason(machinist, env.hour, env.isSunday, false);
  if (pr) {
    machinist.task!.pausedReason = pr;
    job.status = pr === 'need' ? 'paused_need' : pr === 'shift' ? 'paused_shift' : 'paused_panic';
    return;
  }
  machinist.task!.pausedReason = null;
  job.status = st.martDebtToIndustries > 0 ? 'chaos_unpaid' : 'producing';
  sendWorkerToBuilding(machinist, 'vij_industries', 'work', 'Heading to workbench for food packs', env.buildingMap);
  if (machinist.locationKind !== 'interior' || machinist.buildingId !== 'vij_industries' || machinist.isMoving) return;
  machinist.task!.step = 'craft_pack';
  if (st.industriesRaw < 1) return;
  const need = craftHoursPerPack(machinist);
  machinist.task!.progress += env.gameHours;
  while (machinist.task!.progress >= need && st.industriesRaw >= 1 && job.produced < job.quantity) {
    machinist.task!.progress -= need;
    st.industriesRaw--;
    st.industriesFinished++;
    job.produced++;
    st.metrics.totalProduced++;
    job.updatedAtSec = env.timeSeconds;
  }
}

export function stepPlantTech(st: SupplyMutableState, env: StepEnv, tech: NpcAgent | null): void {
  const job = st.activeJob;
  if (!tech) return;
  const carrying = (tech.task?.carriedQty ?? 0) > 0;
  if (!carrying && st.industriesFinished <= 0) {
    if (tech.task?.jobId === job.id) clearTask(tech);
    return;
  }
  const pr = evaluatePauseReason(tech, env.hour, env.isSunday, false);
  if (pr) {
    if (tech.task) tech.task.pausedReason = pr;
    return;
  }
  if (!tech.task) setTask(tech, job.id, 'Plant Tech', 'go_pickup', 'vij_industries');
  tech.task!.pausedReason = null;

  if (tech.task!.carriedQty > 0) {
    tech.task!.step = 'carry_to_mart';
    tech.task!.targetBuildingId = 'vij_mart';
    if (job.produced >= job.quantity) job.status = st.martDebtToIndustries > 0 ? 'chaos_unpaid' : 'delivering';
    sendWorkerToBuilding(tech, 'vij_mart', 'work', `Carrying ${tech.task!.carriedQty} packs to Vij Mart`, env.buildingMap);
    if (tech.locationKind !== 'interior' || tech.buildingId !== 'vij_mart' || tech.isMoving) return;
    const qty = tech.task!.carriedQty;
    st.martDockStock += qty;
    job.delivered += qty;
    st.metrics.totalDelivered += qty;
    tech.task!.carriedQty = 0;
    tech.task!.carriedItem = null;
    tech.task!.step = 'go_pickup';
    job.updatedAtSec = env.timeSeconds;
    const cost = qty * C.WHOLESALE_PRICE;
    if (st.martMoney >= cost) {
      st.martMoney -= cost;
      st.industriesMoney += cost;
    } else {
      st.martDebtToIndustries += cost;
      job.status = 'chaos_unpaid';
      env.onChaos('vij_mart', `Vij Mart bounced $${cost} delivery payment!`);
    }
    return;
  }

  tech.task!.step = 'go_pickup';
  tech.task!.targetBuildingId = 'vij_industries';
  sendWorkerToBuilding(tech, 'vij_industries', 'work', 'Picking up finished packs', env.buildingMap);
  if (tech.locationKind === 'interior' && tech.buildingId === 'vij_industries' && !tech.isMoving && st.industriesFinished > 0) {
    const take = Math.min(C.MAX_CARRY_PACKS, st.industriesFinished);
    st.industriesFinished -= take;
    setTask(tech, job.id, 'Plant Tech', 'carry_to_mart', 'vij_mart', take);
    sendWorkerToBuilding(tech, 'vij_mart', 'work', `Carrying ${take} packs to Vij Mart`, env.buildingMap);
  }
}

export function stepStocker(st: SupplyMutableState, env: StepEnv, stocker: NpcAgent | null): void {
  const job = st.activeJob;
  if (!stocker) return;
  const carrying = (stocker.task?.carriedQty ?? 0) > 0;
  if (!carrying && st.martDockStock <= 0) {
    if (stocker.task?.jobId === job.id) clearTask(stocker);
    return;
  }
  const pr = evaluatePauseReason(stocker, env.hour, env.isSunday, false);
  if (pr) {
    if (stocker.task) stocker.task.pausedReason = pr;
    return;
  }
  if (!stocker.task) setTask(stocker, job.id, 'Stocker', 'go_dock', 'vij_mart');
  stocker.task!.pausedReason = null;
  if (job.delivered >= job.quantity) job.status = st.martDebtToIndustries > 0 ? 'chaos_unpaid' : 'stocking';
  sendWorkerToBuilding(stocker, 'vij_mart', 'work', 'Stocking food packs onto shelves', env.buildingMap);
  if (stocker.locationKind !== 'interior' || stocker.buildingId !== 'vij_mart' || stocker.isMoving) return;

  if (stocker.task!.carriedQty === 0 && st.martDockStock > 0 && st.martShelfStock < C.MART_SHELF_MAX) {
    const take = Math.min(st.martDockStock, C.MART_SHELF_MAX - st.martShelfStock);
    st.martDockStock -= take;
    setTask(stocker, job.id, 'Stocker', 'stock_shelf', 'vij_mart', take);
  } else if (stocker.task!.carriedQty > 0) {
    stocker.task!.step = 'stock_shelf';
    stocker.task!.progress += env.gameHours;
    while (stocker.task!.progress >= C.STOCK_HOURS_PER_PACK && stocker.task!.carriedQty > 0 && st.martShelfStock < C.MART_SHELF_MAX) {
      stocker.task!.progress -= C.STOCK_HOURS_PER_PACK;
      stocker.task!.carriedQty--;
      st.martShelfStock++;
      job.stocked++;
      st.metrics.totalStocked++;
      job.updatedAtSec = env.timeSeconds;
    }
  }
}
