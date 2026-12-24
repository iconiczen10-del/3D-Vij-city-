// npcTypes.ts — Data contracts for persistent autonomous citizens, AI needs, navigation, and social state
export type NpcPersonality =
  | 'sociable' | 'hardworking' | 'calm' | 'curious'
  | 'frugal' | 'cheerful' | 'reserved' | 'energetic';

export type NpcActivity =
  | 'sleep' | 'eat' | 'work' | 'socialize' | 'leisure' | 'shop' | 'commute' | 'idle' | 'flee';

export type NpcRelationKind = 'family' | 'coworker' | 'friend' | 'close_friend' | 'acquaintance';

export interface NpcNeeds {
  hunger: number;    // 0 = full, 100 = starving
  energy: number;    // 0 = exhausted, 100 = rested
  happiness: number; // 0 = miserable, 100 = delighted
  social: number;    // 0 = lonely, 100 = fulfilled
}

export interface NpcStats {
  workSkill: number;
  reputation: number;
  mealsEaten: number;
  hoursWorked: number;
  socialCount: number;
}

export interface NpcRelation {
  targetId: string;
  targetName: string;
  kind: NpcRelationKind;
  strength: number; // 0..100
}

export interface NpcAppearance {
  skin: string;
  hair: string;
  shirt: string;
  pants: string;
  heightScale: number;
  hasHat: boolean;
}

export interface NpcWaypoint {
  x: number;
  z: number;
}

export interface NpcAgent {
  id: string;
  name: string;
  age: number;
  personality: NpcPersonality;
  occupation: string;
  homeId: string;
  homeName: string;
  workId: string | null;
  workName: string;
  shiftStart: number;
  shiftEnd: number;
  money: number;
  needs: NpcNeeds;
  stats: NpcStats;
  relations: NpcRelation[];
  appearance: NpcAppearance;
  // Spatial & movement state (independent of render visibility)
  x: number;
  y: number;
  z: number;
  yaw: number;
  floor: number;
  locationKind: 'exterior' | 'interior';
  buildingId: string | null;
  // Autonomous decision & navigation state
  activity: NpcActivity;
  intendedActivity: NpcActivity;
  activityTimer: number; // game-hours remaining before forced re-eval
  targetKind: 'home' | 'work' | 'square' | 'park' | 'mart' | 'npc';
  targetBuildingId: string | null;
  targetX: number;
  targetZ: number;
  waypoints: NpcWaypoint[];
  pathIndex: number;
  needsPath: boolean;
  speed: number;
  walkPhase: number;
  socialPartnerId: string | null;
  socialCooldown: number;
  lastEvent: string;
  fleeTimer?: number;
  // Simulation bookkeeping
  decisionsMade: number;
  isMoving: boolean;
  aiTickOffset: number;
  rngState: number;
}

export interface NpcInspectorSnapshot {
  id: string;
  name: string;
  age: number;
  personality: NpcPersonality;
  occupation: string;
  homeName: string;
  workName: string;
  money: number;
  activity: NpcActivity;
  locationLabel: string;
  needs: NpcNeeds;
  lastEvent: string;
  topRelations: NpcRelation[];
}

export interface NpcSimMetrics {
  totalNpcs: number;
  outdoorsCount: number;
  indoorsCount: number;
  movingCount: number;
  workingCount: number;
  sleepingCount: number;
  socializingCount: number;
  fleeingCount?: number;
  decisionsMade: number;
  pathfindsRun: number;
  totalRelations: number;
  simCpuMs: number;
}
