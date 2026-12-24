// breakableTypes.ts — Data contracts for Breakable Engine v1.0 tools, targets, debris, and stats
export type ToolMode = 'hand' | 'hammer' | 'force';

export type BreakableMaterial = 'wood' | 'metal' | 'glass' | 'stone' | 'foliage' | 'plastic';

export type BreakableKind =
  | 'furniture' | 'door' | 'light' | 'window'
  | 'tree' | 'lamp' | 'bench' | 'shrub' | 'flower'
  | 'fountain' | 'gazebo' | 'building';

export type BreakableState = 'intact' | 'damaged' | 'broken' | 'collapsing' | 'collapsed';

export interface BreakableTarget {
  id: string;
  label: string;
  kind: BreakableKind;
  material: BreakableMaterial;
  hp: number;
  maxHp: number;
  state: BreakableState;
  x: number;
  y: number;
  z: number;
  buildingId?: string;
  floor?: number;
}

export interface BreakEvent {
  x: number;
  z: number;
  radius: number;
  severity: number; // 0..1
  reason: string;
  evictedBuildingId?: string;
}

export interface BreakableStats {
  tool: ToolMode;
  powerOnline: boolean;
  totalTargets: number;
  brokenCount: number;
  damagedBuildings: number;
  collapsedBuildings: number;
  activeDebris: number;
  activeDust: number;
  debrisRecycled: number;
  blackoutTriggered: boolean;
}

export interface MaterialDebrisStyle {
  color: string;
  roughness: number;
  metalness: number;
  opacity?: number;
}

export const MATERIAL_COLORS: Record<BreakableMaterial, string[]> = {
  wood: ['#8f6640', '#6d4a2b', '#a87d52', '#523821'],
  metal: ['#8c969e', '#4c555c', '#adb7be', '#373e44'],
  glass: ['#b8d8e6', '#d6edf5', '#92bdd1'],
  stone: ['#9c9a95', '#7e7d78', '#b4afa4', '#6d6963'],
  foliage: ['#4d7341', '#3b5c31', '#698a4a', '#5b4331'],
  plastic: ['#c8c4b8', '#7d8a92', '#b0a999'],
};
