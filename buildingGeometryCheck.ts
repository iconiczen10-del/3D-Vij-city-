// buildingGeometryCheck.ts — Verifies floor heights, ceiling separation, top sealing, and stair cutouts across all buildings
import {
  GROUND_FLOOR_Y, SLAB_THICKNESS, TOP_CEIL_THICKNESS, UPPER_CEIL_THICKNESS,
  floorTopY, slabBottomY, upperCeilBottomY, upperCeilTopY,
} from './buildingMetrics';
import type { TownPlan } from './types';

export interface BuildingGeometryReport {
  ok: boolean;
  buildingsChecked: number;
  groundSlabTopY: number;
  sidewalkTopY: number;
  roadTopY: number;
  zFightingIssues: string[];
  floorHeightIssues: string[];
  stairCutoutIssues: string[];
  ceilingSealIssues: string[];
}

const SIDEWALK_TOP_Y = 0.07;
const ROAD_TOP_Y = 0.082;

/** Validates every building's slabs, upper ceilings, top roof ceiling seal, and stair shaft cutouts. */
export function runBuildingGeometryCheck(plan: TownPlan): BuildingGeometryReport {
  const zFightingIssues: string[] = [];
  const floorHeightIssues: string[] = [];
  const stairCutoutIssues: string[] = [];
  const ceilingSealIssues: string[] = [];

  for (const b of plan.buildings) {
    const gTop = floorTopY(0, b.floorHeight);
    if (gTop < Math.max(SIDEWALK_TOP_Y, ROAD_TOP_Y) + 0.01) {
      floorHeightIssues.push(`${b.id}: ground floor top ${gTop.toFixed(3)} too close to road/sidewalk`);
    }

    if (b.wallHeight < b.floors * b.floorHeight - 0.01) {
      ceilingSealIssues.push(`${b.id}: wallHeight ${b.wallHeight.toFixed(2)} below floor stack`);
    }
    if (TOP_CEIL_THICKNESS <= 0 || SLAB_THICKNESS <= 0 || UPPER_CEIL_THICKNESS <= 0) {
      ceilingSealIssues.push(`${b.id}: invalid ceiling/slab thickness`);
    }

    for (let f = 1; f < b.floors; f++) {
      const sBot = slabBottomY(f, b.floorHeight);
      const ucTop = upperCeilTopY(f, b.floorHeight);
      const ucBot = upperCeilBottomY(f, b.floorHeight);
      // Coplanar bottom faces cause z-fighting; underside ceiling panel must lie strictly below the slab
      if (ucTop > sBot + 0.0001 || ucBot >= sBot - 0.01) {
        zFightingIssues.push(`${b.id}: floor ${f} slabBottom=${sBot.toFixed(3)} overlaps ceil=[${ucBot.toFixed(3)}, ${ucTop.toFixed(3)}]`);
      }
      const cutouts = b.interiorData?.cutoutsByFloor[f] ?? [];
      if (cutouts.length === 0) {
        stairCutoutIssues.push(`${b.id}: floor ${f} missing stair shaft cutout`);
      } else {
        for (const c of cutouts) {
          if (c.maxX <= c.minX + 0.6 || c.maxZ <= c.minZ + 1.0) {
            stairCutoutIssues.push(`${b.id}: floor ${f} cutout too narrow (${(c.maxX - c.minX).toFixed(2)}x${(c.maxZ - c.minZ).toFixed(2)})`);
          }
        }
      }
    }

    for (const st of b.interiorData?.stairs ?? []) {
      const expectBot = floorTopY(st.fromFloor, b.floorHeight);
      const expectTop = floorTopY(st.toFloor, b.floorHeight);
      if (Math.abs(st.yBottom - expectBot) > 0.005 || Math.abs(st.yTop - expectTop) > 0.005) {
        stairCutoutIssues.push(`${b.id}: stair ${st.id} endpoints mismatch floor tops`);
      }
    }
  }

  return {
    ok: zFightingIssues.length === 0 && floorHeightIssues.length === 0 && stairCutoutIssues.length === 0 && ceilingSealIssues.length === 0,
    buildingsChecked: plan.buildings.length,
    groundSlabTopY: GROUND_FLOOR_Y,
    sidewalkTopY: SIDEWALK_TOP_Y,
    roadTopY: ROAD_TOP_Y,
    zFightingIssues,
    floorHeightIssues,
    stairCutoutIssues,
    ceilingSealIssues,
  };
}
