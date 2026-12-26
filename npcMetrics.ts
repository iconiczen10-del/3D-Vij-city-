// npcMetrics.ts — Aggregates live citizen activity, pose, relation, and physics counters
import { countTotalRelations } from './npcSocial';
import type { NpcAgent, NpcSimMetrics } from './npcTypes';

export function updateNpcMetrics(
  metrics: NpcSimMetrics,
  npcs: NpcAgent[],
  decisionsMade: number,
  pathfindsRun: number,
  physicsOverlaps: number,
  simCpuMs: number,
): void {
  let out = 0, ind = 0, mov = 0, wrk = 0, slp = 0, soc = 0, flee = 0;
  let sit = 0, jog = 0, stumble = 0;
  for (let i = 0; i < npcs.length; i++) {
    const n = npcs[i];
    if (n.locationKind === 'exterior') out++; else ind++;
    if (n.isMoving) mov++;
    if (n.activity === 'work' || n.activity === 'cricket_duty') wrk++;
    else if (n.activity === 'sleep') slp++;
    else if (n.activity === 'socialize') soc++;
    else if (n.activity === 'flee') flee++;
    else if (n.activity === 'sit_bench' || n.activity === 'spectate') sit++;
    else if (n.activity === 'jog') jog++;
    if ((n.stumbleTimer ?? 0) > 0 || n.pose === 'stumble') stumble++;
  }
  metrics.totalNpcs = npcs.length;
  metrics.outdoorsCount = out;
  metrics.indoorsCount = ind;
  metrics.movingCount = mov;
  metrics.workingCount = wrk;
  metrics.sleepingCount = slp;
  metrics.socializingCount = soc;
  metrics.fleeingCount = flee;
  metrics.sittingCount = sit;
  metrics.joggingCount = jog;
  metrics.stumblingCount = stumble;
  metrics.physicsOverlaps = physicsOverlaps;
  metrics.decisionsMade = decisionsMade;
  metrics.pathfindsRun = pathfindsRun;
  metrics.totalRelations = countTotalRelations(npcs);
  metrics.simCpuMs = simCpuMs;
}
