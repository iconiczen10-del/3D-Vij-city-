// cricketTypes.ts — Data contracts for stadium seats, interactable fixtures, scoreboard, and runtime handle
import type * as THREE from 'three';
import type { ColliderBox, ColliderCircle } from './types';

export type StandId = 'north' | 'east' | 'south' | 'west';

export interface StadiumSeat {
  id: string;
  stand: StandId;
  row: number;
  col: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  occupiedBy: string | null;
}

export type CricketInteractKind =
  | 'seat'
  | 'gate'
  | 'door'
  | 'locker'
  | 'ticket_counter'
  | 'food_stall'
  | 'gear'
  | 'bowling_machine'
  | 'trophy'
  | 'jersey'
  | 'scoreboard_switch'
  | 'floodlight_switch'
  | 'supercomputer'
  | 'fixtures_screen'
  | 'toilet'
  | 'equipment';

export interface CricketInteractable {
  id: string;
  kind: CricketInteractKind;
  label: string;
  story: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  floor?: number;
  buildingId?: string;
  mesh?: THREE.Object3D;
  seatId?: string;
  isOpen?: boolean;
  onUse?: () => string;
}

export interface ScoreboardCanvasState {
  title: string;
  line1: string;
  line2: string;
  line3: string;
  status: string;
  online: boolean;
}

export interface PracticeBallState {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
}

export interface StadiumRuntime {
  group: THREE.Group;
  detailGroup: THREE.Group;
  seats: StadiumSeat[];
  interactables: CricketInteractable[];
  floodlightsOn: boolean;
  floodlightMats: THREE.MeshStandardMaterial[];
  floodlightCones: THREE.Mesh[];
  dataLedMeshes: Array<{ mesh: THREE.Mesh; phase: number; onMat: THREE.Material; offMat: THREE.Material }>;
  dataScreenCanvas: HTMLCanvasElement | null;
  dataScreenTex: THREE.CanvasTexture | null;
  scoreboardCanvas: HTMLCanvasElement | null;
  scoreboardTex: THREE.CanvasTexture | null;
  scoreboardState: ScoreboardCanvasState;
  practiceBallMesh: THREE.Mesh | null;
  practiceBall: PracticeBallState;
  doors: Array<{ id: string; pivot: THREE.Group; isOpen: boolean; openAngle: number; closedAngle: number; curAngle: number }>;
  collidersBox: ColliderBox[];
  collidersCircle: ColliderCircle[];
  playerSeatId: string | null;
  refreshScoreboard: () => void;
  refreshDataScreen: (powerOnline: boolean) => void;
  launchPracticeBall: (originX: number, originZ: number, dirX: number, dirZ: number) => void;
  setFloodlights: (on: boolean, powerOnline: boolean) => void;
}
