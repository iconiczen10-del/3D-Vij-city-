// vmcEconomy.ts — Independent VMC treasury, bank-linked ledger, taxes, permits, wages, maintenance & complaints
import type { NpcAgent } from './npcTypes';
import type { BuildingData } from './types';
import { initVmcRecords, MUNICIPAL_BUILDING_IDS, wageForOccupation } from './vmcEconomyRecords';
import {
  VMC_CONSTANTS,
  type BuildingPermit, type CivicComplaint, type PropertyRecord,
  type RoadMaintRecord, type VmcSnapshot, type VmcTransaction, type VmcTxKind, type WasteSiteRecord,
} from './vmcTypes';

export interface VmcEconomy {
  readonly transactions: VmcTransaction[];
  readonly properties: PropertyRecord[];
  readonly permits: BuildingPermit[];
  readonly roads: RoadMaintRecord[];
  readonly wasteSites: WasteSiteRecord[];
  readonly complaints: CivicComplaint[];
  onNewDay(day: number, npcs: NpcAgent[], buildingMap: Map<string, BuildingData>, powerOnline: boolean): void;
  recordServiceVisit(npc: NpcAgent, day: number): boolean;
  serviceRoadSite(siteId: string, day: number): boolean;
  collectWasteSite(siteId: string, day: number): boolean;
  syncInfra(buildingMap: Map<string, BuildingData>, powerOnline: boolean, gameHours: number): void;
  snapshot(): VmcSnapshot;
}

export function createVmcEconomy(buildings: BuildingData[], staffCount: number): VmcEconomy {
  const transactions: VmcTransaction[] = [];
  let balance = VMC_CONSTANTS.START_BALANCE;
  let totalIncome = 0; let totalExpenses = 0;
  let txSeq = 0; let cmpSeq = 0; let serviceVisits = 0; let salariesPaidDays = 0;
  let powerCoordinated = true; let lastProcessedDay = 0;

  const pushTx = (day: number, kind: VmcTxKind, amount: number, counterparty: string, note: string) => {
    txSeq++;
    balance = Math.round((balance + amount) * 100) / 100;
    if (amount >= 0) totalIncome = Math.round((totalIncome + amount) * 100) / 100;
    else totalExpenses = Math.round((totalExpenses + Math.abs(amount)) * 100) / 100;
    transactions.push({ id: `vmc_tx_${txSeq}`, day, kind, amount, counterparty, bankRef: VMC_CONSTANTS.BANK_ID, note });
    if (transactions.length > 240) transactions.shift();
  };

  const { properties, permits, roads, wasteSites } = initVmcRecords(buildings);
  for (const p of permits) {
    if (p.feePaid > 0) pushTx(1, 'permit_fee', p.feePaid, p.buildingId, `Permit ${p.id} approved`);
  }
  const complaints: CivicComplaint[] = [];

  const onNewDay = (day: number, npcs: NpcAgent[], buildingMap: Map<string, BuildingData>, powerOnline: boolean) => {
    if (day <= lastProcessedDay) return;
    lastProcessedDay = day;
    powerCoordinated = powerOnline;
    let dayTax = 0;
    for (const prop of properties) {
      const b = buildingMap.get(prop.buildingId);
      if (!b || b.collapsed) { prop.status = 'collapsed'; continue; }
      prop.status = 'active'; dayTax += prop.taxPerDay;
    }
    if (dayTax > 0) pushTx(day, 'property_tax', dayTax, 'city_properties', `Day ${day} municipal property tax`);
    let payroll = 0;
    for (const n of npcs) {
      if (n.workId && MUNICIPAL_BUILDING_IDS.has(n.workId)) {
        const w = wageForOccupation(n.occupation); n.money += w; payroll += w;
      }
    }
    if (payroll > 0) { pushTx(day, 'salary', -payroll, 'vmc_staff', `Day ${day} municipal salaries`); salariesPaidDays++; }
    pushTx(day, 'building_maint', -VMC_CONSTANTS.BASE_BUILDING_MAINT_DAY, 'vmc_facilities', `Day ${day} HQ/PWD upkeep`);
    if (powerOnline) pushTx(day, 'infra_coord', -VMC_CONSTANTS.INFRA_COORD_COST, 'gj_electricity', `Day ${day} grid & water coordination`);
  };

  const recordServiceVisit = (npc: NpcAgent, day: number): boolean => {
    serviceVisits++;
    if (npc.money >= VMC_CONSTANTS.SERVICE_FEE) {
      npc.money -= VMC_CONSTANTS.SERVICE_FEE;
      pushTx(day, 'service_fee', VMC_CONSTANTS.SERVICE_FEE, npc.id, `${npc.name} civic service fee`);
    }
    const open = complaints.find((c) => c.status === 'open');
    if (open) { open.status = 'resolved'; open.resolvedDay = day; npc.lastEvent = `VMC resolved ${open.category} complaint`; return true; }
    cmpSeq++;
    const cat: CivicComplaint['category'] = !powerCoordinated ? 'power' : (cmpSeq % 3 === 0 ? 'waste' : cmpSeq % 2 === 0 ? 'road' : 'permit');
    complaints.push({ id: `CMP-${cmpSeq}`, citizenId: npc.id, citizenName: npc.name, category: cat, status: 'open', createdDay: day, resolvedDay: null });
    if (complaints.length > 60) complaints.shift();
    npc.lastEvent = `Filed ${cat} request at VMC HQ`;
    return true;
  };

  const serviceRoadSite = (siteId: string, day: number): boolean => {
    const r = roads.find((s) => s.siteId === siteId);
    if (!r) return false;
    r.condition = Math.min(100, r.condition + 28); r.lastServicedDay = day;
    pushTx(day, 'road_maint', -VMC_CONSTANTS.ROAD_MAINT_COST, 'vmc_pwd', `Serviced ${r.label}`);
    return true;
  };

  const collectWasteSite = (siteId: string, day: number): boolean => {
    const w = wasteSites.find((s) => s.siteId === siteId);
    if (!w) return false;
    w.fillLevel = Math.max(0, w.fillLevel - 55); w.lastCollectedDay = day;
    pushTx(day, 'waste_ops', -VMC_CONSTANTS.WASTE_OPS_COST, 'vmc_pwd', `Emptied ${w.label}`);
    return true;
  };

  const syncInfra = (buildingMap: Map<string, BuildingData>, powerOnline: boolean, gameHours: number) => {
    powerCoordinated = powerOnline;
    for (const p of properties) if (buildingMap.get(p.buildingId)?.collapsed) p.status = 'collapsed';
    for (const pm of permits) if (buildingMap.get(pm.buildingId)?.collapsed) pm.status = 'revoked';
    for (const r of roads) r.condition = Math.max(15, r.condition - gameHours * 0.25);
    for (const w of wasteSites) w.fillLevel = Math.min(100, w.fillLevel + gameHours * 1.15);
  };

  const snapshot = (): VmcSnapshot => {
    const expected = Math.round((VMC_CONSTANTS.START_BALANCE + totalIncome - totalExpenses) * 100) / 100;
    const avgRoad = roads.length ? Math.round(roads.reduce((a, b) => a + b.condition, 0) / roads.length) : 100;
    const avgWaste = wasteSites.length ? Math.round(wasteSites.reduce((a, b) => a + b.fillLevel, 0) / wasteSites.length) : 0;
    return {
      accountId: VMC_CONSTANTS.ACCOUNT_ID, bankBuildingId: VMC_CONSTANTS.BANK_ID,
      balance, startBalance: VMC_CONSTANTS.START_BALANCE, totalIncome, totalExpenses,
      balanceOk: Math.abs(balance - expected) < 0.01,
      txCount: transactions.length, recentTx: transactions.slice(-6).reverse(),
      propertiesCount: properties.length,
      permitsApproved: permits.filter((p) => p.status === 'approved').length,
      permitsRevoked: permits.filter((p) => p.status === 'revoked').length,
      roadsAvgCondition: avgRoad, wasteAvgFill: avgWaste,
      openComplaints: complaints.filter((c) => c.status === 'open').length,
      resolvedComplaints: complaints.filter((c) => c.status === 'resolved').length,
      powerCoordinated, staffCount, serviceVisits, salariesPaidDays,
    };
  };

  return { transactions, properties, permits, roads, wasteSites, complaints, onNewDay, recordServiceVisit, serviceRoadSite, collectWasteSite, syncInfra, snapshot };
}
