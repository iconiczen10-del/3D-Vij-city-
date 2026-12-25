// buildingMetrics.ts — Single source of truth for floor, slab, ceiling, and stair cutout heights
export const GROUND_FLOOR_Y = 0.1;       // Cleanly above 0.07m sidewalks and 0.082m roads
export const SLAB_THICKNESS = 0.12;      // Structural floor slab thickness
export const UPPER_CEIL_THICKNESS = 0.04; // Separate ceiling panel directly below upper slab (zero z-fighting)
export const TOP_CEIL_THICKNESS = 0.08;  // Sealed top-floor ceiling thickness

/** Top walkable Y surface for a given building floor index. */
export function floorTopY(floor: number, floorHeight: number): number {
  return floor <= 0 ? GROUND_FLOOR_Y : floor * floorHeight;
}

/** Bottom Y of the structural floor slab (ExtrudeGeometry extends +SLAB_THICKNESS upward). */
export function slabBottomY(floor: number, floorHeight: number): number {
  return floor <= 0 ? GROUND_FLOOR_Y - SLAB_THICKNESS : floor * floorHeight - SLAB_THICKNESS;
}

/** Bottom Y of the underside ceiling panel hanging cleanly beneath an upper floor slab. */
export function upperCeilBottomY(floor: number, floorHeight: number): number {
  return floor * floorHeight - SLAB_THICKNESS - UPPER_CEIL_THICKNESS;
}

/** Top Y of the underside ceiling panel (meets upper slab bottom with zero overlap). */
export function upperCeilTopY(floor: number, floorHeight: number): number {
  return floor * floorHeight - SLAB_THICKNESS;
}
