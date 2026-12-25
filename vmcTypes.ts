// vmcTypes.ts — Independent municipal finance, governance records, infrastructure, and complaint contracts
export type VmcTxKind =
  | 'opening_grant'
  | 'property_tax'
  | 'service_fee'
  | 'permit_fee'
  | 'salary'
  | 'building_maint'
  | 'road_maint'
  | 'waste_ops'
  | 'infra_coord';

export interface VmcTransaction {
  id: string;
  day: number;
  kind: VmcTxKind;
  amount: number; // +income, -expense
  counterparty: string;
  bankRef: string;
  note: string;
}

export interface PropertyRecord {
  buildingId: string;
  name: string;
  category: string;
  taxPerDay: number;
  status: 'active' | 'damaged' | 'collapsed';
}

export interface BuildingPermit {
  id: string;
  buildingId: string;
  buildingName: string;
  status: 'approved' | 'inspection' | 'revoked';
  feePaid: number;
}

export interface RoadMaintRecord {
  siteId: string;
  label: string;
  condition: number; // 0..100
  lastServicedDay: number;
}

export interface WasteSiteRecord {
  siteId: string;
  label: string;
  fillLevel: number; // 0..100
  lastCollectedDay: number;
}

export interface CivicComplaint {
  id: string;
  citizenId: string;
  citizenName: string;
  category: 'road' | 'waste' | 'power' | 'permit';
  status: 'open' | 'resolved';
  createdDay: number;
  resolvedDay: number | null;
}

export interface VmcSnapshot {
  accountId: string;
  bankBuildingId: string;
  balance: number;
  startBalance: number;
  totalIncome: number;
  totalExpenses: number;
  balanceOk: boolean;
  txCount: number;
  recentTx: VmcTransaction[];
  propertiesCount: number;
  permitsApproved: number;
  permitsRevoked: number;
  roadsAvgCondition: number;
  wasteAvgFill: number;
  openComplaints: number;
  resolvedComplaints: number;
  powerCoordinated: boolean;
  staffCount: number;
  serviceVisits: number;
  salariesPaidDays: number;
}

export const VMC_CONSTANTS = {
  ACCOUNT_ID: 'vmc_treasury',
  BANK_ID: 'vij_bank',
  START_BALANCE: 25000,
  SERVICE_FEE: 15,
  PERMIT_FEE: 40,
  HOME_TAX_DAY: 6,
  SHOP_TAX_DAY: 18,
  OFFICE_TAX_DAY: 32,
  IND_TAX_DAY: 42,
  BASE_BUILDING_MAINT_DAY: 90,
  ROAD_MAINT_COST: 45,
  WASTE_OPS_COST: 28,
  INFRA_COORD_COST: 65,
  OFFICER_WAGE: 42,
  ENGINEER_WAGE: 48,
  CREW_WAGE: 32,
} as const;
