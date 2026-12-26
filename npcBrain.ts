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

export interface DecisionContext {
  isSunday?: boolean;
  isRaining?: boolean;
  rainIntensity?: number;
  weekdayIndex?: number;
  dayIndex?: number;
  year?: number;
  powerOnline?: boolean;
}

const SUNDAY_CLOSED_BUILDINGS = new Set(['school', 'vijtech', 'vij_capital', 'vij_bank', 'vmc_hq', 'vmc_pwd']);

export function isWorkplaceClosedSunday(workId: string | null): boolean {
  return !!workId && SUNDAY_CLOSED_BUILDINGS.has(workId);
}

function isShiftHour(npc: NpcAgent, hour: number, isSunday = false): boolean {
  if (!npc.workId || npc.shiftEnd <= npc.shiftStart) return false;
  if (isSunday && isWorkplaceClosedSunday(npc.workId)) return false;
  return hour >= npc.shiftStart && hour < npc.shiftEnd;
}

/** Updates citizen needs and occupation side-effects proportionally to game hours elapsed. */
export function applyNeedDrift(npc: NpcAgent, gameHours: number): void {
  if (gameHours <= 0) return;
  const n = npc.needs;
  const a = npc.activity;
  if (a !== 'eat') npc.mealCounted = false;

  if (a === 'sleep') {
    n.energy = clamp100(n.energy + gameHours * 13.5);
    n.hunger = clamp100(n.hunger + gameHours * 2.2);
    n.happiness = clamp100(n.happiness + gameHours * 1.2);
    n.social = clamp100(n.social - gameHours * 0.8);
  } else if (a === 'eat') {
    n.hunger = clamp100(n.hunger - gameHours * 46);
    n.energy = clamp100(n.energy + gameHours * 3.0);
    n.happiness = clamp100(n.happiness + gameHours * 6.0);
    if (n.hunger < 15 && !npc.mealCounted) { npc.mealCounted = true; npc.stats.mealsEaten++; npc.lastEvent = 'Enjoyed a meal'; }
  } else if (a === 'work') {
    npc.mealCounted = false;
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
  } else if (a === 'sit_bench' || a === 'spectate') {
    n.energy = clamp100(n.energy + gameHours * 5.0);
    n.happiness = clamp100(n.happiness + gameHours * (a === 'spectate' ? 12.0 : 9.5));
    n.social = clamp100(n.social + gameHours * (a === 'spectate' ? 8.5 : 4.0));
    n.hunger = clamp100(n.hunger + gameHours * 2.4);
  } else if (a === 'cricket_duty') {
    n.energy = clamp100(n.energy - gameHours * 5.5);
    n.hunger = clamp100(n.hunger + gameHours * 5.5);
    n.happiness = clamp100(n.happiness + gameHours * 4.5);
    n.social = clamp100(n.social + gameHours * 4.0);
    npc.stats.hoursWorked += gameHours;
  } else if (a === 'jog') {
    n.energy = clamp100(n.energy - gameHours * 7.5);
    n.happiness = clamp100(n.happiness + gameHours * 13.0);
    n.hunger = clamp100(n.hunger + gameHours * 7.0);
  } else if (a === 'park_walk') {
    n.energy = clamp100(n.energy - gameHours * 2.4);
    n.happiness = clamp100(n.happiness + gameHours * 10.5);
    n.social = clamp100(n.social + gameHours * 3.8);
    n.hunger = clamp100(n.hunger + gameHours * 3.0);
  } else if (a === 'flee' || a === 'stumble') {
    n.energy = clamp100(n.energy - gameHours * 9.0);
    n.happiness = clamp100(n.happiness - gameHours * (a === 'flee' ? 18.0 : 4.0));
    n.social = clamp100(n.social - gameHours * 3.0);
  } else {
    npc.mealCounted = false;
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

/** Utility AI scorer picking each citizen's next autonomous goal from needs, clock, calendar, weather, job, and personality. */
export function chooseNextDecision(npc: NpcAgent, hour: number, ctx?: DecisionContext): BrainDecision {
  const n = npc.needs;
  const p = npc.personality;
  const isSunday = !!ctx?.isSunday;
  const isRaining = !!ctx?.isRaining;
  const isNight = hour >= 22 || hour < 6;
  const onShift = isShiftHour(npc, hour, isSunday);
  const daytime = hour >= 7 && hour <= 20;
  const noise = () => (nextRand(npc) - 0.5) * 10;

  // Hurry indoors when caught in the rain
  if (isRaining && npc.locationKind === 'exterior') {
    npc.decisionsMade++;
    if (onShift && npc.workId) {
      return { activity: 'work', targetKind: 'work', durationHours: 1.8, reason: 'Hurrying to work out of the rain' };
    }
    if (npc.money > 95 && hour >= 9 && hour <= 20 && nextRand(npc) < 0.25) {
      return { activity: 'shop', targetKind: 'mart', durationHours: 1.0, reason: 'Ducking into Vij Mart from the rain' };
    }
    return { activity: 'idle', targetKind: 'home', durationHours: 1.5, reason: 'Hurrying home out of the rain' };
  }

  const rainOutdoorPenalty = isRaining ? -90 : 0;

  const sleepScore =
    (100 - n.energy) * 1.15 + (isNight ? 48 : -14) + (isSunday ? 10 : 0) + (npc.age > 60 ? 8 : 0) + (p === 'calm' ? 5 : 0) + noise();

  const eatScore =
    n.hunger * 1.25 + (hour >= 7 && hour <= 9 || hour >= 12 && hour <= 13.5 || hour >= 18.5 && hour <= 20.5 ? 24 : 0) + noise();

  const workScore = onShift
    ? 68 + (p === 'hardworking' ? 18 : 0) + (p === 'frugal' ? 10 : 0) + (npc.money < 200 ? 18 : 0) - (n.energy < 22 ? 32 : 0) + noise()
    : -10 + noise();

  const socialScore =
    (100 - n.social) * 0.95 + (p === 'sociable' || p === 'cheerful' ? 20 : p === 'reserved' ? -14 : 0)
    + (hour >= 10 && hour <= 21 ? (isSunday ? 30 : 22) : isNight ? -38 : 6) + rainOutdoorPenalty + noise();

  const benchScore =
    (daytime && !onShift ? (isSunday ? 50 : 40) : daytime ? 26 : -30) + (100 - n.energy) * 0.35 + (p === 'calm' || p === 'reserved' ? 14 : 0) + rainOutdoorPenalty + noise();

  const jogScore =
    (daytime && !onShift && n.energy > 42 ? (isSunday ? 56 : 48) : -30) + (p === 'energetic' ? 26 : p === 'cheerful' ? 12 : 0) + (npc.age > 62 ? -22 : 0) + rainOutdoorPenalty + noise();

  const parkWalkScore =
    (daytime && !onShift ? (isSunday ? 50 : 38) : daytime ? 22 : -30) + (p === 'curious' || p === 'calm' ? 14 : 0) + (100 - n.happiness) * 0.35 + rainOutdoorPenalty + noise();

  const shopScore =
    (npc.money > 110 && n.hunger > 42 && hour >= 9 && hour <= 20 ? 38 + (isSunday ? 14 : 0) + (isRaining ? 22 : 0) + (p === 'curious' ? 10 : 0) : 2) + noise();

  const shelterScore = isRaining ? 46 + noise() : -20;

  const candidates: Array<{ score: number; d: BrainDecision }> = [
    { score: sleepScore, d: { activity: 'sleep', targetKind: 'home', durationHours: isNight ? 5.5 : 2.0, reason: 'Resting at home' } },
    { score: eatScore, d: { activity: 'eat', targetKind: npc.money > 95 && hour >= 9 && hour <= 20 && nextRand(npc) < 0.35 ? 'mart' : 'home', durationHours: 0.75, reason: n.hunger > 65 ? 'Very hungry — grabbing food' : 'Meal time' } },
    { score: workScore, d: { activity: 'work', targetKind: 'work', durationHours: 2.2, reason: `Working as ${npc.occupation}` } },
    { score: socialScore, d: { activity: 'socialize', targetKind: hour < 19 ? 'square' : 'park', durationHours: 1.2, reason: isSunday ? 'Sunday chat with neighbors' : 'Chatting with neighbors' } },
    { score: benchScore, d: { activity: 'sit_bench', targetKind: 'park', durationHours: 0.9, reason: 'Relaxing on a bench' } },
    { score: jogScore, d: { activity: 'jog', targetKind: 'square', durationHours: 0.85, reason: 'Jogging around town' } },
    { score: parkWalkScore, d: { activity: 'park_walk', targetKind: 'park', durationHours: 1.0, reason: isSunday ? 'Sunday stroll in the park' : 'Strolling through the park' } },
    { score: shopScore, d: { activity: 'shop', targetKind: 'mart', durationHours: 0.9, reason: isRaining ? 'Waiting out rain at Vij Mart' : 'Shopping at Vij Mart' } },
    { score: shelterScore, d: { activity: 'idle', targetKind: 'home', durationHours: 1.2, reason: 'Staying dry indoors' } },
  ];

  let best = candidates[0];
  for (let i = 1; i < candidates.length; i++) {
    if (candidates[i].score > best.score) best = candidates[i];
  }
  npc.decisionsMade++;
  return best.d;
}
