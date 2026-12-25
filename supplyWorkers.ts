// supplyWorkers.ts — Role lookup, shift/need guardrails, and movement dispatch for supply chain workers
import { isWorkplaceClosedSunday } from './npcBrain';
import type { NpcAgent } from './npcTypes';
import type { NpcSupplyTask, SupplyRole, WorkerStep } from './supplyTypes';

export const SUPPLY_ROLES: SupplyRole[] = ['Shopkeeper', 'Foreman', 'Machinist', 'Plant Tech', 'Stocker'];

export function isSupplyRole(occ: string): occ is SupplyRole {
  return SUPPLY_ROLES.includes(occ as SupplyRole);
}

export function findWorkerByRole(npcs: NpcAgent[], role: SupplyRole): NpcAgent | null {
  for (let i = 0; i < npcs.length; i++) {
    if (npcs[i].occupation === role) return npcs[i];
  }
  return null;
}

export function isWorkerOnShift(npc: NpcAgent, hour: number, isSunday: boolean): boolean {
  if (!npc.workId || npc.shiftEnd <= npc.shiftStart) return false;
  if (isSunday && isWorkplaceClosedSunday(npc.workId)) return false;
  return hour >= npc.shiftStart && hour < npc.shiftEnd;
}

export function hasCriticalNeed(npc: NpcAgent): boolean {
  return npc.needs.hunger > 85 || npc.needs.energy < 15;
}

export function hasActiveSupplyTask(npc: NpcAgent): boolean {
  return !!npc.task && !npc.task.pausedReason;
}

export function sendWorkerToBuilding(
  npc: NpcAgent,
  buildingId: string,
  activity: NpcAgent['intendedActivity'],
  reason: string,
  buildingMap: Map<string, { door: { approachX: number; approachZ: number }; collapsed?: boolean }>,
): void {
  const b = buildingMap.get(buildingId);
  if (!b || b.collapsed) return;
  if (npc.locationKind === 'interior' && npc.buildingId === buildingId) {
    if (npc.intendedActivity !== activity) {
      npc.intendedActivity = activity;
      npc.targetBuildingId = buildingId;
      npc.targetKind = buildingId === 'vij_mart' ? 'mart' : 'work';
      npc.targetX = b.door.approachX;
      npc.targetZ = b.door.approachZ;
      npc.activity = activity;
      npc.activityTimer = 0.8;
      npc.lastEvent = reason;
    }
    return;
  }
  if (npc.targetBuildingId === buildingId && (npc.isMoving || npc.needsPath)) return;
  npc.targetBuildingId = buildingId;
  npc.targetKind = buildingId === 'vij_mart' ? 'mart' : 'work';
  npc.targetX = b.door.approachX;
  npc.targetZ = b.door.approachZ;
  npc.intendedActivity = activity;
  npc.activity = 'commute';
  npc.activityTimer = 1.2;
  npc.needsPath = true;
  npc.socialPartnerId = null;
  npc.lastEvent = reason;
}

export function setTask(
  npc: NpcAgent,
  jobId: string,
  role: SupplyRole,
  step: WorkerStep,
  targetBuildingId: string | null,
  carriedQty = 0,
): NpcSupplyTask {
  const prev = npc.task;
  const task: NpcSupplyTask = {
    jobId,
    role,
    step,
    carriedItem: carriedQty > 0 ? 'food_pack' : null,
    carriedQty,
    progress: prev && prev.jobId === jobId && prev.step === step ? prev.progress : 0,
    targetBuildingId,
    pausedReason: null,
  };
  npc.task = task;
  return task;
}

export function clearTask(npc: NpcAgent): void {
  npc.task = undefined;
}

export function evaluatePauseReason(
  npc: NpcAgent,
  hour: number,
  isSunday: boolean,
  buildingsCollapsed: boolean,
): NpcSupplyTask['pausedReason'] {
  if (buildingsCollapsed) return 'collapse';
  if (npc.activity === 'flee') return 'panic';
  if (!isWorkerOnShift(npc, hour, isSunday)) return 'shift';
  if (hasCriticalNeed(npc)) return 'need';
  return null;
}

export function formatTaskStep(step: WorkerStep): string {
  switch (step) {
    case 'request_order': return 'Ordering packs';
    case 'accept_order': return 'Assigning machinist';
    case 'go_workbench': return 'Heading to workbench';
    case 'craft_pack': return 'Making food pack';
    case 'go_pickup': return 'Going to pick up crate';
    case 'carry_to_mart': return 'Carrying crate to Mart';
    case 'go_dock': return 'Heading to Mart dock';
    case 'stock_shelf': return 'Stocking shelf';
    default: return 'Standby';
  }
}

export function craftHoursPerPack(npc: NpcAgent): number {
  const skill = Math.max(0, Math.min(100, npc.stats.workSkill));
  // Skilled machinists finish faster (~0.10..0.22 game hours per pack)
  return 0.22 - (skill / 100) * 0.12;
}

export function sumCarriedPacks(npcs: NpcAgent[]): number {
  let total = 0;
  for (let i = 0; i < npcs.length; i++) {
    const t = npcs[i].task;
    if (t && t.carriedItem === 'food_pack' && t.carriedQty > 0) total += t.carriedQty;
  }
  return total;
}

export function workerTaskSummary(npc: NpcAgent): { label: string; step: string; carriedQty: number; pausedReason: string | null } | null {
  const t = npc.task;
  if (!t) return null;
  const base = formatTaskStep(t.step);
  return {
    label: `Food pack job (${t.role})`,
    step: t.pausedReason ? `${base} (paused: ${t.pausedReason})` : base,
    carriedQty: t.carriedQty,
    pausedReason: t.pausedReason,
  };
}
