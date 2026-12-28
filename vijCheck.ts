// vijCheck.ts — Mega-update audit checks: locked border, driverless vehicles, geometry clips, HQ visibility, workforce, match finish
import { isInsideCityBounds } from './cityPerimeter';
import type { TownEngine } from './engine';
import { auditTransportFleet } from './transportFleet';
import { auditWorkforceCounts } from './workforceCatalog';

export interface VijMegaCheckReport {
  ok: boolean;
  outsideBorderCitizens: string[];
  outsideBorderVehicles: number;
  driverlessMovingVehicles: number;
  clippingVehicles: number;
  hiddenHq: boolean;
  workforce: { total: number; jobs: number; students: number; retired: number; ok: boolean };
  matchesEndingBefore22: number;
  busFaresCollected: number;
  rickshawFaresCollected: number;
  showroomSales: number;
  fuelPricePerL: number;
  fuelSales: number;
  repairsDone: number;
  vehiclePurchasesByNpcs: number;
  liftsOffered: number;
}

export function runVijMegaCheck(engine: TownEngine): VijMegaCheckReport {
  const outsideBorderCitizens: string[] = [];
  for (const n of engine.npcSim.npcs) {
    if (!isInsideCityBounds(n.x, n.z, 0)) outsideBorderCitizens.push(n.id);
  }
  const fleetAudit = auditTransportFleet(engine.npcSim.vij.fleet, engine.plan);
  const workforce = auditWorkforceCounts(engine.npcSim.npcs);
  const cAudit = engine.npcSim.cricket.getAuditData();

  // Verify Vij Cricket Board HQ exists, is registered, and renders whenever inside the camera view outside Imperial
  const hqB = engine.plan.buildings.find((b) => b.id === 'cricket_hq');
  const hqEntry = engine.interior.cullEntries.find((e) => e.building.id === 'cricket_hq');
  const hqRoot = hqEntry?.interiorGroup.parent?.parent;
  const hqFrustum = engine.renderEngine.frustum.entries.find((e) => e.id === 'cricket_hq');
  const zone = engine.renderEngine.getStats().zone;
  const hiddenHq =
    !hqB ||
    !hqFrustum ||
    (zone !== 'imperial' && !hqB.collapsed && hqFrustum.inFrustum && hqRoot ? !hqRoot.visible : false);

  const ok =
    outsideBorderCitizens.length === 0 &&
    fleetAudit.ok &&
    !hiddenHq &&
    workforce.ok &&
    cAudit.matchesEndingBefore22 === 0;

  return {
    ok,
    outsideBorderCitizens,
    outsideBorderVehicles: fleetAudit.outsideBorder,
    driverlessMovingVehicles: fleetAudit.driverlessMoving,
    clippingVehicles: fleetAudit.clippingBuildings,
    hiddenHq,
    workforce,
    matchesEndingBefore22: cAudit.matchesEndingBefore22,
    busFaresCollected: engine.npcSim.vij.fleet.busFaresCollected,
    rickshawFaresCollected: engine.npcSim.vij.fleet.rickshawFaresCollected,
    showroomSales: engine.npcSim.vij.fleet.economy.showroomSales,
    fuelPricePerL: engine.npcSim.vij.fleet.economy.fuelPricePerL,
    fuelSales: engine.npcSim.vij.fleet.economy.fuelSales,
    repairsDone: engine.npcSim.vij.fleet.economy.repairsDone,
    vehiclePurchasesByNpcs: engine.npcSim.vij.brain2.purchases,
    liftsOffered: engine.npcSim.vij.brain2.liftsOffered,
  };
}
