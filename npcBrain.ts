// npcBrain.ts — Lightweight Utility AI decision engine and game-time need progression for citizens
import type { NpcActivity, NpcAgent } from './npcTypes';

function nextRand(npc: NpcAgent): number {
  let x = npc.rngState || 1234567;
  x ^= x << 13;
  x ^= x >>> 17;
  x ^= x << 5;
  npc.rngState = x >>> 0;
  return (npc.rngState & 0x0fffffff) / 0x10000000;
}

function clamp100(v: number): number {
  return v < 0 ? 0 : v > 100 ? 100 : v;
}

function isShiftHour(npc: NpcAgent, hour: number): boolean {
  if (!npc.workId || npc.shiftEnd <= npc.shiftStart) return false;
  return hour >= npc.shiftStart && hour < npc.shiftEnd;
}

/** Updates citizen needs and occupation side-effects proportionally to game hours elapsed. */
export function applyNeedDrift(npc: NpcAgent, gameHours: number): void {
  if (gameHours <= 0) return;
  const n = npc.needs;
  const a = npc.activity;

  if (a === 'sleep') {
    n.energy = clamp100(n.energy + gameHours * 13.5);
    n.hunger = clamp100(n.hunger + gameHours * 2.2);
    n.happiness = clamp100(n.happiness + gameHours * 1.2);
    n.social = clamp100(n.social - gameHours * 0.8);
  } else if (a === 'eat') {
    n.hunger = clamp100(n.hunger - gameHours * 46);
    n.energy = clamp100(n.energy + gameHours * 3.0);
    n.happiness = clamp100(n.happiness + gameHours * 6.0);
    if (n.hunger < 15) { npc.stats.mealsEaten++; npc.lastEvent = 'Enjoyed a meal'; }
  } else if (a === 'work') {
    n.energy = clamp100(n.energy - gameHours * 4.8);
    n.hunger = clamp100(n.hunger + gameHours * 5.2);
    n.social = clamp100(n.social - gameHours * 1.6);
    const moodDrag = npc.personality === 'hardworking' ? 0.6 : 1.5;
    n.happiness = clamp100(n.happiness - gameHours * moodDrag);
    if (npc.occupation !== 'Student') {
      const wageRate = npc.occupation === 'Doctor' || npc.occupation === 'Surgeon' || npc.occupation === 'Director' ? 28 : 16;
      npc.money += gameHours * wageRate;
      npc.stats.hoursWorked += gameHours;
    }
  } else if (a === 'socialize') {
    n.social = clamp100(n.social + gameHours * 24);
    n.happiness = clamp100(n.happiness + gameHours * 11);
    n.energy = clamp100(n.energy - gameHours * 2.0);
    n.hunger = clamp100(n.hunger + gameHours * 3.2);
  } else if (a === 'leisure' || a === 'shop') {
    n.happiness = clamp100(n.happiness + gameHours * 8.5);
    n.energy = clamp100(n.energy - gameHours * 2.2);
    n.hunger = clamp100(n.hunger + gameHours * 3.4);
    n.social = clamp100(n.social + gameHours * (a === 'leisure' ? 3.5 : 4.5));
  } else if (a === 'flee') {
    n.energy = clamp100(n.energy - gameHours * 9.0);
    n.happiness = clamp100(n.happiness - gameHours * 18.0);
    n.social = clamp100(n.social - gameHours * 3.0);
  } else {
    n.energy = clamp100(n.energy - gameHours * 3.4);
    n.hunger = clamp100(n.hunger + gameHours * 4.0);
    n.social = clamp100(n.social - gameHours * 2.4);
    if (n.hunger > 70 || n.energy < 25) n.happiness = clamp100(n.happiness - gameHours * 3.5);
  }
}

export interface BrainDecision {
  activity: NpcActivity;
  targetKind: NpcAgent['targetKind'];
  durationHours: number;
  reason: string;
}

/** Utility AI scorer picking each citizen's next autonomous goal from needs, clock, job, and personality. */
export function chooseNextDecision(npc: NpcAgent, hour: number): BrainDecision {
  const n = npc.needs;
  const p = npc.personality;
  const isNight = hour >= 22 || hour < 6;
  const onShift = isShiftHour(npc, hour);
  const noise = () => (nextRand(npc) - 0.5) * 8;

  const sleepScore =
    (100 - n.energy) * 1.15 + (isNight ? 48 : -14) + (npc.age > 60 ? 8 : 0) + (p === 'calm' ? 5 : 0) + noise();

  const eatScore =
    n.hunger * 1.25 + (hour >= 7 && hour <= 9 || hour >= 12 && hour <= 13.5 || hour >= 18.5 && hour <= 20.5 ? 24 : 0) + noise();

  const workScore = onShift
    ? 68 + (p === 'hardworking' ? 18 : 0) + (p === 'frugal' ? 10 : 0) + (npc.money < 200 ? 18 : 0) - (n.energy < 22 ? 32 : 0) + noise()
    : 4 + noise();

  const socialScore =
    (100 - n.social) * 0.95 + (p === 'sociable' || p === 'cheerful' ? 18 : p === 'reserved' ? -16 : 0)
    + (hour >= 16 && hour <= 21 ? 22 : isNight ? -38 : 6) + noise();

  const leisureScore =
    (100 - n.happiness) * 0.65 + (p === 'energetic' || p === 'curious' ? 16 : 0)
    + (hour >= 10 && hour <= 20 ? 18 : -40) + (onShift ? -24 : 0) + noise();

  const shopScore =
    (npc.money > 110 && n.hunger > 42 && hour >= 9 && hour <= 20 ? 38 + (p === 'curious' ? 10 : 0) : 2) + noise();

  const candidates: Array<{ score: number; d: BrainDecision }> = [
    { score: sleepScore, d: { activity: 'sleep', targetKind: 'home', durationHours: isNight ? 5.5 : 2.0, reason: 'Resting at home' } },
    {
      score: eatScore,
      d: {
        activity: 'eat',
        targetKind: npc.money > 95 && hour >= 9 && hour <= 20 && nextRand(npc) < 0.35 ? 'mart' : 'home',
        durationHours: 0.75,
        reason: n.hunger > 65 ? 'Very hungry — grabbing food' : 'Meal time',
      },
    },
    { score: workScore, d: { activity: 'work', targetKind: 'work', durationHours: 2.2, reason: `Working as ${npc.occupation}` } },
    { score: socialScore, d: { activity: 'socialize', targetKind: hour < 19 ? 'square' : 'park', durationHours: 1.2, reason: 'Meeting neighbors' } },
    { score: leisureScore, d: { activity: 'leisure', targetKind: nextRand(npc) < 0.55 ? 'park' : 'square', durationHours: 1.1, reason: 'Taking a walk outdoors' } },
    { score: shopScore, d: { activity: 'shop', targetKind: 'mart', durationHours: 0.9, reason: 'Shopping at Vij Mart' } },
  ];

  let best = candidates[0];
  for (let i = 1; i < candidates.length; i++) {
    if (candidates[i].score > best.score) best = candidates[i];
  }
  if (best.d.activity === 'shop' && npc.money >= 25) npc.money -= 25;
  npc.decisionsMade++;
  return best.d;
}
