// chainOfCommand.ts — Daily boss-to-worker hiring, firing, promotion, raise, quit, and student recruitment loop
import type { NpcAgent } from './npcTypes';
import { TOWN_JOBS_34, type JobSpec } from './workforceCatalog';

export interface WorkforceEvent {
  day: number;
  kind: 'hire' | 'fire' | 'promote' | 'raise' | 'quit';
  actorName: string;
  targetName: string;
  detail: string;
}

export interface VacancySlot {
  job: JobSpec;
  openedDay: number;
}

export interface ChainOfCommandState {
  lastDay: number;
  vacancies: VacancySlot[];
  events: WorkforceEvent[];
}

export function createChainOfCommand(): ChainOfCommandState {
  return { lastDay: -1, vacancies: [], events: [] };
}

function logEvent(state: ChainOfCommandState, day: number, kind: WorkforceEvent['kind'], actor: string, target: string, detail: string): void {
  state.events.unshift({ day, kind, actorName: actor, targetName: target, detail });
  if (state.events.length > 24) state.events.pop();
}

function findBoss(npcs: NpcAgent[], group: string): NpcAgent | null {
  const bossTitle = TOWN_JOBS_34.find((j) => j.group === group && j.rank === 2)?.title;
  return (bossTitle ? npcs.find((n) => n.occupation === bossTitle) : null) ?? null;
}

export function stepChainOfCommand(state: ChainOfCommandState, npcs: NpcAgent[], dayIndex: number): void {
  if (dayIndex === state.lastDay) return;
  state.lastDay = dayIndex;

  // Weekly organizational review (every 7 days) + immediate vacancy filling
  if (dayIndex > 0 && dayIndex % 7 === 0) {
    for (const j of TOWN_JOBS_34) {
      if (j.rank >= 2) continue;
      const worker = npcs.find((n) => n.occupation === j.title && n.workId === j.buildingId);
      if (!worker) continue;
      const boss = findBoss(npcs, j.group);
      const bossName = boss?.name ?? 'Management';

      // Raises for strong performers
      if (worker.stats.workSkill >= 72 && worker.needs.happiness >= 55) {
        worker.money += 45;
        worker.stats.reputation = Math.min(100, worker.stats.reputation + 2);
        worker.lastEvent = `Received raise from ${bossName}`;
        logEvent(state, dayIndex, 'raise', bossName, worker.name, `+$45 bonus (${j.title})`);
      } else if (worker.needs.happiness < 22 && worker.money < 120 && state.vacancies.length < 2) {
        // Worker quits under poor morale/funds -> creates a real vacancy
        const oldTitle = worker.occupation;
        worker.occupation = 'Student';
        worker.workId = 'school';
        worker.workName = 'Vij Town School';
        worker.lastEvent = `Quit ${oldTitle}`;
        state.vacancies.push({ job: j, openedDay: dayIndex });
        logEvent(state, dayIndex, 'quit', worker.name, bossName, `Quit ${oldTitle}`);
      } else if (worker.stats.workSkill < 20 && state.vacancies.length < 2) {
        // Boss fires underperforming staff
        const oldTitle = worker.occupation;
        worker.occupation = 'Student';
        worker.workId = 'school';
        worker.workName = 'Vij Town School';
        worker.lastEvent = `Dismissed by ${bossName}`;
        state.vacancies.push({ job: j, openedDay: dayIndex });
        logEvent(state, dayIndex, 'fire', bossName, worker.name, `Let go from ${oldTitle}`);
      }
    }
  }

  // Fill vacancies immediately: promote from rank below first, then hire qualified oldest student
  for (let vi = state.vacancies.length - 1; vi >= 0; vi--) {
    const vac = state.vacancies[vi];
    const boss = findBoss(npcs, vac.job.group);
    const bossName = boss?.name ?? 'Management';

    const internal = vac.job.rank > 0
      ? npcs.find((n) => n.workId === vac.job.buildingId && n.occupation !== 'Student' && n.stats.workSkill >= 55 && n.occupation !== vac.job.title)
      : null;

    if (internal) {
      const from = internal.occupation;
      internal.occupation = vac.job.title;
      internal.shiftStart = vac.job.shiftStart;
      internal.shiftEnd = vac.job.shiftEnd;
      internal.money += 60;
      internal.lastEvent = `Promoted to ${vac.job.title}`;
      logEvent(state, dayIndex, 'promote', bossName, internal.name, `${from} -> ${vac.job.title}`);
      state.vacancies.splice(vi, 1);
      continue;
    }

    const candidate = npcs
      .filter((n) => n.occupation === 'Student')
      .sort((a, b) => (b.age + b.stats.workSkill * 0.25) - (a.age + a.stats.workSkill * 0.25))[0];
    if (candidate) {
      candidate.occupation = vac.job.title;
      candidate.workId = vac.job.buildingId;
      candidate.shiftStart = vac.job.shiftStart;
      candidate.shiftEnd = vac.job.shiftEnd;
      candidate.money += 35;
      candidate.lastEvent = `Hired by ${bossName} as ${vac.job.title}`;
      logEvent(state, dayIndex, 'hire', bossName, candidate.name, `Hired as ${vac.job.title}`);
      state.vacancies.splice(vi, 1);
    }
  }
}
