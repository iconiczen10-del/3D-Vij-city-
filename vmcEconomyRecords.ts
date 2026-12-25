// vmcEconomyRecords.ts — Initial VMC property register, permit records, road/waste sites, and tax/wage tables
import { ROAD_MAINTENANCE_SITES, WASTE_BIN_SITES } from './townExpansionConfig';
import type { BuildingData } from './types';
import {
  VMC_CONSTANTS,
  type BuildingPermit,
  type PropertyRecord,
  type RoadMaintRecord,
  type WasteSiteRecord,
} from './vmcTypes';

export const MUNICIPAL_BUILDING_IDS = new Set(['vmc_hq', 'vmc_pwd']);
const NEW_PERMIT_IDS = new Set([
  'vmc_hq', 'vmc_pwd', 'shop_bakery', 'shop_hardware', 'shop_pharmacy',
  'home_15', 'home_16', 'home_17', 'home_18', 'home_19', 'home_20',
]);

export function taxForBuilding(b: BuildingData): number {
  if (b.category === 'home') return VMC_CONSTANTS.HOME_TAX_DAY;
  if (b.category === 'shop') return VMC_CONSTANTS.SHOP_TAX_DAY;
  if (b.category === 'office' || b.category === 'bank') return VMC_CONSTANTS.OFFICE_TAX_DAY;
  if (b.category === 'industrial' || b.category === 'utility') return VMC_CONSTANTS.IND_TAX_DAY;
  return 0;
}

export function wageForOccupation(occ: string): number {
  if (occ.includes('Engineer') || occ.includes('Commissioner')) return VMC_CONSTANTS.ENGINEER_WAGE;
  if (occ.includes('Officer') || occ.includes('Clerk') || occ.includes('Inspector')) return VMC_CONSTANTS.OFFICER_WAGE;
  return VMC_CONSTANTS.CREW_WAGE;
}

export function initVmcRecords(buildings: BuildingData[]): {
  properties: PropertyRecord[];
  permits: BuildingPermit[];
  roads: RoadMaintRecord[];
  wasteSites: WasteSiteRecord[];
} {
  const properties: PropertyRecord[] = buildings.map((b) => ({
    buildingId: b.id, name: b.name, category: b.category, taxPerDay: taxForBuilding(b), status: 'active',
  }));
  const permits: BuildingPermit[] = buildings
    .filter((b) => NEW_PERMIT_IDS.has(b.id))
    .map((b, i) => ({
      id: `PRM-${String(i + 101)}`, buildingId: b.id, buildingName: b.name,
      status: 'approved', feePaid: MUNICIPAL_BUILDING_IDS.has(b.id) ? 0 : VMC_CONSTANTS.PERMIT_FEE,
    }));
  const roads: RoadMaintRecord[] = ROAD_MAINTENANCE_SITES.map((s) => ({
    siteId: s.id, label: s.label, condition: 84, lastServicedDay: 1,
  }));
  const wasteSites: WasteSiteRecord[] = WASTE_BIN_SITES.map((s) => ({
    siteId: s.id, label: s.label, fillLevel: 28, lastCollectedDay: 1,
  }));
  return { properties, permits, roads, wasteSites };
}
