// vmcSimulation.ts — Drives municipal workers' field rounds (roads, waste, park) and citizen service visits to VMC HQ
import { ROAD_MAINTENANCE_SITES, WASTE_BIN_SITES } from './townExpansionConfig';
import type { NpcAgent } from './npcTypes';
import type { BuildingData } from './types';
import { createVmcEconomy, type VmcEconomy } from './vmcEconomy';
import type { VmcSnapshot } from './vmcTypes';

interface ActiveFieldTask {
  kind: 'road' | 'waste' | 'citizen_service';
  siteId: string;
  targetX: number;
  targetZ: number;
  phase: 'going' | 'working' | 'returning';
  timer: number;
}

export interface VmcSimulation {
  readonly economy: VmcEconomy;
  isNpcOnDuty(npc: NpcAgent): boolean;
  step(gameHours: number, day: number, hour: number, isSunday: boolean, powerOnline: boolean, buildingMap: Map<string, BuildingData>): void;
  snapshot(): VmcSnapshot;
}

export function createVmcSimulation(npcs: NpcAgent[], buildings: BuildingData[]): VmcSimulation {
  const staff = npcs.filter((n) => n.workId === 'vmc_hq' || n.workId === 'vmc_pwd');
  const npcById = new Map(npcs.map((n) => [n.id, n]));
  const economy = createVmcEconomy(buildings, staff.length);
  const activeTasks = new Map<string, ActiveFieldTask>();
  let roadCursor = 0, wasteCursor = 0, visitAccumHours = 0, citizenCursor = 0;

  const setGoal = (npc: NpcAgent, tx: number, tz: number, bId: string | null, label: string) => {
    npc.intendedActivity = 'work'; npc.activity = 'commute'; npc.targetBuildingId = bId;
    npc.targetX = tx; npc.targetZ = tz; npc.needsPath = true; npc.lastEvent = label; npc.activityTimer = 0.8;
  };

  const assignFieldTask = (npc: NpcAgent, bMap: Map<string, BuildingData>) => {
    const pwd = bMap.get('vmc_pwd');
    if (!pwd || pwd.collapsed) return;
    if (npc.occupation.includes('Sanitation')) {
      const site = WASTE_BIN_SITES[wasteCursor++ % WASTE_BIN_SITES.length];
      activeTasks.set(npc.id, { kind: 'waste', siteId: site.id, targetX: site.x, targetZ: site.z, phase: 'going', timer: 0.45 });
      setGoal(npc, site.x, site.z, null, `Collecting ${site.label}`);
    } else if (npc.occupation.includes('Maint.') || npc.occupation.includes('Engineer')) {
      const site = ROAD_MAINTENANCE_SITES[roadCursor++ % ROAD_MAINTENANCE_SITES.length];
      activeTasks.set(npc.id, { kind: 'road', siteId: site.id, targetX: site.x, targetZ: site.z, phase: 'going', timer: 0.55 });
      setGoal(npc, site.x, site.z, null, `Inspecting ${site.label}`);
    }
  };

  const step = (
    gameHours: number, day: number, hour: number, isSunday: boolean,
    powerOnline: boolean, bMap: Map<string, BuildingData>,
  ) => {
    economy.syncInfra(bMap, powerOnline, gameHours);
    economy.onNewDay(day, npcs, bMap, powerOnline);

    const hq = bMap.get('vmc_hq');
    const pwd = bMap.get('vmc_pwd');
    const onShiftWindow = !isSunday && hour >= 8.5 && hour < 16.5;

    // 1) Progress active municipal field rounds & citizen service visits
    for (const [id, task] of activeTasks) {
      const npc = npcById.get(id);
      const cancelled = !npc || npc.activity === 'flee'
        || (task.kind === 'citizen_service' && (!hq || hq.collapsed || !onShiftWindow))
        || (task.kind !== 'citizen_service' && (!pwd || pwd.collapsed));
      if (cancelled) {
        activeTasks.delete(id);
        if (npc && npc.targetBuildingId === (task.kind === 'citizen_service' ? 'vmc_hq' : 'vmc_pwd')) {
          npc.targetBuildingId = null; npc.activityTimer = 0; npc.needsPath = false;
        }
        continue;
      }
      const d = Math.hypot(npc.x - task.targetX, npc.z - task.targetZ);
      if (task.phase === 'going') {
        if (d < 2.2 || !npc.isMoving && d < 4.0) {
          if (task.kind === 'citizen_service') {
            economy.recordServiceVisit(npc, day);
            activeTasks.delete(id);
            npc.activityTimer = 0.6;
          } else {
            task.phase = 'working';
            npc.activity = 'work';
            npc.lastEvent = task.kind === 'waste' ? 'Emptying municipal waste bin' : 'Maintaining public infrastructure';
          }
        }
      } else if (task.phase === 'working') {
        task.timer -= gameHours;
        if (task.timer <= 0) {
          if (task.kind === 'waste') economy.collectWasteSite(task.siteId, day);
          else economy.serviceRoadSite(task.siteId, day);
          if (pwd && !pwd.collapsed) {
            task.phase = 'returning';
            task.targetX = pwd.door.approachX;
            task.targetZ = pwd.door.approachZ;
            setGoal(npc, pwd.door.approachX, pwd.door.approachZ, 'vmc_pwd', 'Returning to Public Works');
          } else {
            activeTasks.delete(id);
          }
        }
      } else if (d < 2.6 || (!npc.isMoving && npc.buildingId === 'vmc_pwd')) {
        activeTasks.delete(id);
      }
    }

    // 2) Dispatch PWD maintenance & sanitation workers on shift
    if (onShiftWindow && pwd && !pwd.collapsed) {
      for (const npc of staff) {
        if (npc.workId !== 'vmc_pwd' || activeTasks.has(npc.id) || npc.activity === 'flee') continue;
        if (npc.occupation.includes('Sanitation') || npc.occupation.includes('Maint.') || npc.occupation.includes('Engineer')) {
          if (npc.activityTimer <= 0.15 && !npc.isMoving) assignFieldTask(npc, bMap);
        }
      }
    }

    // 3) Periodically send a free citizen to VMC HQ for civic service / complaint
    if (onShiftWindow && hq && !hq.collapsed) {
      visitAccumHours += gameHours;
      if (visitAccumHours >= 0.85) {
        visitAccumHours = 0;
        for (let tries = 0; tries < 8; tries++) {
          const cand = npcs[citizenCursor++ % npcs.length];
          if (!cand || cand.workId === 'vmc_hq' || cand.workId === 'vmc_pwd' || activeTasks.has(cand.id)) continue;
          if (cand.activity === 'flee' || cand.activity === 'sleep' || cand.age < 18) continue;
          activeTasks.set(cand.id, {
            kind: 'citizen_service', siteId: 'vmc_hq',
            targetX: hq.door.approachX, targetZ: hq.door.approachZ, phase: 'going', timer: 0.25,
          });
          cand.intendedActivity = 'shop';
          cand.targetBuildingId = 'vmc_hq';
          cand.targetX = hq.door.approachX;
          cand.targetZ = hq.door.approachZ;
          cand.needsPath = true;
          cand.lastEvent = 'Heading to VMC HQ for civic service';
          cand.activityTimer = 1.2;
          break;
        }
      }
    }
  };

  return { economy, isNpcOnDuty: (npc) => activeTasks.has(npc.id), step, snapshot: () => economy.snapshot() };
}
