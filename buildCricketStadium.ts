// buildCricketStadium.ts — Orchestrates Vij Cricket Stadium ground, 100 instanced seats, rooms, floodlights, and colliders
import * as THREE from 'three';
import { buildStadiumGround } from './buildStadiumGround';
import { buildStadiumLights, drawDataCentreScreen } from './buildStadiumLights';
import { buildStadiumRooms, drawScoreboard } from './buildStadiumRooms';
import { buildStadiumStands } from './buildStadiumStands';
import { registerCricketHqInteractables } from './cricketInteractables';
import type { CricketInteractable, ScoreboardCanvasState, StadiumRuntime, StadiumSeat } from './cricketTypes';
import type { MaterialLib } from './materialLib';
import type { ColliderBox, ColliderCircle, TownPlan } from './types';

export function buildCricketStadium(plan: TownPlan, mats: MaterialLib, parent: THREE.Group): StadiumRuntime {
  const group = new THREE.Group();
  const detailGroup = new THREE.Group();
  group.add(detailGroup);

  const seats: StadiumSeat[] = [];
  const interactables: CricketInteractable[] = [];
  const doors: StadiumRuntime['doors'] = [];
  const collidersBox: ColliderBox[] = [];
  const collidersCircle: ColliderCircle[] = [];
  const scoreboardState: ScoreboardCanvasState = {
    title: 'VIJ CRICKET STADIUM',
    line1: 'FALCONS  vs  TITANS',
    line2: 'NO LIVE MATCH',
    line3: 'NEXT: WED / SAT 17:00',
    status: 'READY • EMPTY STANDS',
    online: true,
  };

  const practiceBall = { active: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0 };

  const rt: StadiumRuntime = {
    group, detailGroup, seats, interactables,
    floodlightsOn: false, floodlightMats: [], floodlightCones: [],
    dataLedMeshes: [], dataScreenCanvas: null, dataScreenTex: null,
    scoreboardCanvas: null, scoreboardTex: null, scoreboardState,
    practiceBallMesh: null, practiceBall, doors, collidersBox, collidersCircle,
    playerSeatId: null,
    refreshScoreboard: () => {
      if (rt.scoreboardCanvas && rt.scoreboardTex) {
        drawScoreboard(rt.scoreboardCanvas, rt.scoreboardState);
        rt.scoreboardTex.needsUpdate = true;
      }
    },
    refreshDataScreen: (powerOnline: boolean) => {
      if (rt.dataScreenCanvas && rt.dataScreenTex) {
        drawDataCentreScreen(rt.dataScreenCanvas, powerOnline);
        rt.dataScreenTex.needsUpdate = true;
      }
    },
    launchPracticeBall: (ox, oz, dx, dz) => {
      const len = Math.hypot(dx, dz) || 1;
      rt.practiceBall.active = true;
      rt.practiceBall.x = ox; rt.practiceBall.y = 1.65; rt.practiceBall.z = oz;
      rt.practiceBall.vx = (dx / len) * 14.5;
      rt.practiceBall.vy = 1.2;
      rt.practiceBall.vz = (dz / len) * 14.5;
      rt.practiceBall.life = 2.1;
      if (rt.practiceBallMesh) {
        rt.practiceBallMesh.visible = true;
        rt.practiceBallMesh.position.set(ox, 1.65, oz);
      }
    },
    setFloodlights: (on, powerOnline) => {
      const active = on && powerOnline;
      rt.floodlightsOn = on;
      for (const m of rt.floodlightMats) m.emissiveIntensity = active ? 2.6 : 0;
      for (const c of rt.floodlightCones) c.visible = active;
    },
  };

  buildStadiumGround(group, detailGroup, mats, collidersBox, interactables, rt.launchPracticeBall);

  buildStadiumStands(group, detailGroup, mats, seats, interactables, collidersBox, (seat) => {
    if (rt.playerSeatId === seat.id) {
      rt.playerSeatId = null;
      return `Stood up from ${seat.stand.toUpperCase()} stand R${seat.row} S${seat.col}.`;
    }
    rt.playerSeatId = seat.id;
    return `Seated in ${seat.stand.toUpperCase()} stand Row ${seat.row}, Seat ${seat.col}. Press E or move to stand.`;
  });

  const sb = buildStadiumRooms(group, detailGroup, mats, interactables, doors, collidersBox, collidersCircle, scoreboardState);
  rt.scoreboardCanvas = sb.scoreboardCanvas;
  rt.scoreboardTex = sb.scoreboardTex;

  const lg = buildStadiumLights(group, mats, interactables, collidersCircle, () => {
    rt.setFloodlights(!rt.floodlightsOn, rt.scoreboardState.online);
    return rt.scoreboardState.online
      ? (rt.floodlightsOn ? 'Stadium floodlights turned ON (all 4 towers).' : 'Stadium floodlights turned OFF.')
      : 'Floodlights have no power — GJ Electricity is offline.';
  });
  rt.floodlightMats = lg.floodlightMats;
  rt.floodlightCones = lg.floodlightCones;
  rt.dataLedMeshes = lg.dataLedMeshes;
  rt.dataScreenCanvas = lg.dataScreenCanvas;
  rt.dataScreenTex = lg.dataScreenTex;
  rt.practiceBallMesh = lg.practiceBallMesh;

  registerCricketHqInteractables(rt);

  // Append stadium wall colliders to the town collision list
  plan.collidersBox.push(...collidersBox);
  plan.collidersCircle.push(...collidersCircle);

  parent.add(group);
  return rt;
}
