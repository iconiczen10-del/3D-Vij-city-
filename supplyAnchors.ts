// supplyAnchors.ts — Resolves world positions for Industries workbench, gate, Mart dock, and shelves
import { GROUND_FLOOR_Y } from './buildingMetrics';
import type { BuildingData, TownPlan } from './types';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface ShelfAnchor {
  x: number;
  y: number;
  z: number;
  rotY: number;
  w: number;
  d: number;
}

export interface SupplyAnchors {
  industriesId: string;
  martId: string;
  workbenchPos: Vec3;
  gatePos: Vec3;
  martDockPos: Vec3;
  shelves: ShelfAnchor[];
}

function localToWorld(b: BuildingData, lx: number, lz: number): { x: number; z: number } {
  const c = Math.cos(b.rotY);
  const s = Math.sin(b.rotY);
  return { x: b.x + lx * c + lz * s, z: b.z - lx * s + lz * c };
}

export function resolveSupplyAnchors(plan: TownPlan): SupplyAnchors {
  const ind = plan.buildings.find((b) => b.id === 'vij_industries') ?? null;
  const mart = plan.buildings.find((b) => b.id === 'vij_mart') ?? null;

  // Industries workbench inside ground floor
  let workbenchPos: Vec3 = { x: -91.5, y: GROUND_FLOOR_Y, z: 45 };
  let gatePos: Vec3 = { x: -81.5, y: 0, z: 45 };
  if (ind) {
    const benches = ind.interiorData?.furniture?.filter((f) => f.kind === 'workbench' && f.floor === 0) ?? [];
    if (benches.length > 0) {
      const wp = localToWorld(ind, benches[0].x, benches[0].z);
      workbenchPos = { x: wp.x, y: GROUND_FLOOR_Y, z: wp.z };
    } else {
      workbenchPos = { x: ind.x, y: GROUND_FLOOR_Y, z: ind.z };
    }
    gatePos = {
      x: ind.door.approachX + ind.door.normalX * 1.4,
      y: 0,
      z: ind.door.approachZ + ind.door.normalZ * 1.4,
    };
  }

  // Mart dock (storage room crate zone) & shelf anchors
  let martDockPos: Vec3 = { x: 9, y: GROUND_FLOOR_Y, z: -42 };
  const shelves: ShelfAnchor[] = [];
  if (mart) {
    const crates = mart.interiorData?.furniture?.filter((f) => f.kind === 'crateStack' && f.floor === 0) ?? [];
    if (crates.length > 0) {
      const wp = localToWorld(mart, crates[0].x, crates[0].z);
      martDockPos = { x: wp.x, y: GROUND_FLOOR_Y, z: wp.z };
    } else {
      martDockPos = { x: mart.x - 2.5, y: GROUND_FLOOR_Y, z: mart.z - 2.0 };
    }
    const shopShelves = mart.interiorData?.furniture?.filter((f) => f.kind === 'shopShelf' && f.floor === 0) ?? [];
    for (const sh of shopShelves) {
      const wp = localToWorld(mart, sh.x, sh.z);
      shelves.push({ x: wp.x, y: GROUND_FLOOR_Y, z: wp.z, rotY: mart.rotY + sh.rotY, w: sh.w, d: sh.d });
    }
  }

  return {
    industriesId: ind?.id ?? 'vij_industries',
    martId: mart?.id ?? 'vij_mart',
    workbenchPos,
    gatePos,
    martDockPos,
    shelves,
  };
}
