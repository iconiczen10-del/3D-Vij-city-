// supplyTypes.ts — Data-driven contracts for the Food Pack supply chain, jobs, worker tasks, and snapshots
export type SupplyItemId = 'food_pack';
export type SupplyUrgency = 'normal' | 'high' | 'critical';

export type SupplyJobStatus =
  | 'requested'
  | 'accepted'
  | 'producing'
  | 'delivering'
  | 'stocking'
  | 'paused_need'
  | 'paused_shift'
  | 'paused_panic'
  | 'held_collapse'
  | 'chaos_unpaid'
  | 'completed';

export type SupplyRole = 'Shopkeeper' | 'Foreman' | 'Machinist' | 'Plant Tech' | 'Stocker';

export type WorkerStep =
  | 'idle'
  | 'request_order'
  | 'accept_order'
  | 'go_workbench'
  | 'craft_pack'
  | 'go_pickup'
  | 'carry_to_mart'
  | 'go_dock'
  | 'stock_shelf';

export interface NpcSupplyTask {
  jobId: string;
  role: SupplyRole;
  step: WorkerStep;
  carriedItem: SupplyItemId | null;
  carriedQty: number;
  progress: number;
  targetBuildingId: string | null;
  pausedReason: 'need' | 'shift' | 'panic' | 'collapse' | 'chaos' | null;
}

export interface SupplyJob {
  id: string;
  item: SupplyItemId;
  quantity: number;
  produced: number;
  delivered: number;
  stocked: number;
  urgency: SupplyUrgency;
  status: SupplyJobStatus;
  assignedNpcId: string | null;
  createdAtSec: number;
  updatedAtSec: number;
}

export interface SupplierOrder {
  id: string;
  item: 'raw_material';
  quantity: number;
  unitCost: number;
  paid: boolean;
  arrivesAtSec: number;
}

export interface SupplyMetrics {
  totalRawPurchased: number;
  totalProduced: number;
  totalDelivered: number;
  totalStocked: number;
  totalSold: number;
  failedSales: number;
  completedOrders: number;
  chaosEvents: number;
  bouncedPayments: number;
}

export interface SupplySnapshot {
  martShelfStock: number;
  martShelfMax: number;
  martDockStock: number;
  industriesRaw: number;
  industriesFinished: number;
  inTransitPacks: number;
  martMoney: number;
  industriesMoney: number;
  martDebtToIndustries: number;
  chaosActive: boolean;
  chaosReason: string | null;
  collapsedHold: boolean;
  supplierOrder: {
    quantity: number;
    paid: boolean;
    etaGameHours: number;
  } | null;
  activeJob: SupplyJob | null;
  activeJobAssigneeName: string | null;
  recentCompletedCount: number;
  metrics: SupplyMetrics;
  workers: Array<{
    id: string;
    name: string;
    role: string;
    step: WorkerStep;
    carriedQty: number;
    pausedReason: string | null;
  }>;
  conservation: {
    packBalanceOk: boolean;
    rawBalanceOk: boolean;
    totalPacksNow: number;
    expectedPacksNow: number;
  };
}

export const SUPPLY_CONSTANTS = {
  MART_SHELF_START: 12,
  MART_SHELF_MAX: 30,
  ORDER_TRIGGER_BELOW: 8,
  ORDER_QUANTITY: 20,
  MAX_CARRY_PACKS: 5,
  RETAIL_PRICE: 25,
  WHOLESALE_PRICE: 15,
  RAW_START: 40,
  RAW_TRIGGER_BELOW: 15,
  RAW_ORDER_QTY: 40,
  RAW_UNIT_COST: 5,
  RAW_DELIVERY_GAME_HOURS: 4.0,
  MART_START_MONEY: 1000,
  INDUSTRIES_START_MONEY: 1000,
  STOCK_HOURS_PER_PACK: 0.06,
} as const;
