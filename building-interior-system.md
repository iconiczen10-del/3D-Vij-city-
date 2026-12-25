# Building & Interior Generation System

- **Current Version:** `0.1.8`
- **Primary Modules:** `interiorBuilder.ts`, `buildingMetrics.ts`, `buildWorld.ts`
- **Status:** Active
- **Last Updated:** 2026-12-24

> **Maintenance Rule:** Whenever the Building & Interior Generation System changes, add a new version entry at the top of **Version History & Changelog** below (never delete old entries) and update the technical sections in the same turn as `changelog.md`.

## Overview

The **Building & Interior Generation System** generates the complete walkable 3D architecture for Vij Town: terrain, roads, square, park, pond, gas plant yard, instanced outdoor props, and **22 hollow, enterable multi-floor buildings totaling 125 rooms**.

Every building is split into an always-visible `shellGroup` and a cullable `interiorGroup`, grouped under a single `rootGroup` for **Render Engine v1.0** culling and **Breakable Engine v1.0** collapse.

## File Map

| File | Responsibility |
| --- | --- |
| `buildingMetrics.ts` | Single source of truth for slab, floor, underside ceiling, and top ceiling elevations (`floorTopY`, `slabBottomY`, `upperCeilBottomY`, `upperCeilTopY`) |
| `interiorTypes.ts` | Contracts: `OpeningSpec`, `WallSegData`, `RoomData`, `DoorObjectData`, `StairFlightData`, `SlabCutout`, `BuildingInteriorData` |
| `interiorRooms.ts` | Seed-varied room partition templates for residential homes (living, kitchen, bedrooms, bathroom) |
| `interiorCivicRooms.ts` | Room templates for Vij Mart, Bank, School, Hospital, Offices (Vijtech, Vij Capital, Vij Industries), and GJ Electricity |
| `interiorBuilder.ts` | Generates wall segments, punched door/window openings, alternating multi-floor stairs, and stair shaft cutouts |
| `buildInteriorMesh.ts` | Merges floors, non-overlapping upper underside ceilings, sealed top ceilings, stair trim collars, and interior walls |
| `buildInteriorProps.ts` | Hinged doors, ceiling light fixtures, and wall light switches anchored to `floorTopY` and true ceiling depths |
| `buildWallOpening.ts` | Punches real window and door openings through exterior and interior wall segments |
| `buildOpenings.ts` | Window frames, daylight glazing, exterior door trim, and fascia signage |
| `buildRoofs.ts` | Gable, hip, flat, sawtooth, and pediment roofs |
| `buildHomes.ts` | Residential exterior details (porches, trims, shutters, chimneys) |
| `buildCivic.ts` | Civic exteriors (School, Hospital, Vij Bank) |
| `buildCommercial.ts` | Commercial/office exteriors (Vij Mart, Vijtech, Vij Capital, Vij Industries) |
| `buildPowerPlant.ts` | GJ Electricity building, fenced gas plant yard, storage tanks, exhaust stack, and blinking beacon |
| `buildGround.ts` | Terrain, perimeter hills, asphalt roads (`0.082 m`), sidewalks (`0.07 m`), markings, crosswalks, cobblestone square, park pond, yard pad |
| `buildTrees.ts` | Instanced broadleaf and pine trees (5 batches) |
| `buildProps.ts` | Instanced street/park lamps & glow pools, wooden benches, flower beds & blooms, plus cullable fountain & gazebo |
| `buildWorld.ts` | Top-level scene assembly creating all 22 building rigs, home shrubs batch, props, and registering with Render Engine v1.0 |

## Unified Elevation Metrics (`buildingMetrics.ts`)

| Constant / Helper | Value / Formula | Purpose |
| --- | --- | --- |
| `GROUND_FLOOR_Y` | `0.10 m` | Cleanly clears `0.07 m` sidewalks and `0.082 m` roads |
| `SLAB_THICKNESS` | `0.12 m` | Structural slab thickness (`ExtrudeGeometry` extends upward) |
| `UPPER_CEIL_THICKNESS` | `0.04 m` | Separate underside ceiling panel below upper slab (**zero z-fighting**) |
| `TOP_CEIL_THICKNESS` | `0.08 m` | Sealed top-floor ceiling tucked into outer walls (`b.w - 0.12 × b.d - 0.12`) |
| `floorTopY(floor, fh)` | `floor <= 0 ? 0.10 : floor * fh` | Grounding reference for player, furniture, doors, switches, stairs |
| `slabBottomY(floor, fh)` | `floorTopY - 0.12` | Bottom face of structural floor slab |
| `upperCeilBottomY(f, fh)` | `f * fh - 0.16` | Underside face of lower room ceiling |
| `upperCeilTopY(f, fh)` | `f * fh - 0.12` | Meets upper slab bottom flush with zero overlap |

## Version History & Changelog

### 0.1.8 — 2026-12-24
- Added `buildingMetrics.ts` as the single source of truth for slab, floor, and ceiling heights.
- Fixed ground floor height to `GROUND_FLOOR_Y = 0.10 m` (was `0.06 m` mesh vs `0.04 m` height sampling), clearing `0.07 m` sidewalks and `0.082 m` roads cleanly.
- Eliminated coplanar upper-ceiling z-fighting across all multi-floor buildings by separating underside ceiling panels (`[f*fh - 0.16, f*fh - 0.12]`) cleanly beneath structural upper slabs (`[f*fh - 0.12, f*fh]`).
- Sealed top-floor ceilings (`b.w - 0.12 × b.d - 0.12`, thickness `0.08 m`) into outer walls and added crisp trim collars around every stair shaft cutout (`buildInteriorMesh.ts`).
- Aligned door hinges, wall switches, ceiling fixtures (`buildInteriorProps.ts`), furniture bases (`furnitureBuilder.ts`), and stair endpoints (`interiorBuilder.ts`) to `buildingMetrics.ts`.

### 0.1.7 — 2026-12-24
- Exposed `buildingRigs`, `fountainGroup`, and `gazeboGroup` from `buildWorld.ts` / `buildProps.ts` so **Breakable Engine v1.0** can collapse every building and hide landmarks.
- Added `broken?: boolean` on `RoomData` and `DoorObjectData` in `interiorTypes.ts`.

### 0.1.6 — 2026-12-24
- Extended `BuildingInteriorData` (`interiorTypes.ts`) with optional `furniture`, `furnitureColliders`, and `activityAnchors`.
- Mounted merged procedural furniture meshes inside each building's cullable `interiorGroup`.

### 0.1.4 — 2026-12-24
- Grouped each building's shell, interior, and exterior details into a single cullable `rootGroup` in `buildWorld.ts` and migrated trees, lamps, glow pools, benches, flowers, and shrubs to `InstancedRenderingManager` (18 batches).

### 0.1.3 — 2026-12-24
- Split each building into always-visible `shellGroup` and cullable `interiorGroup` (`buildInteriorMesh.ts`).
- Merged static building, window, stair, ground, road, fence, and prop geometry using `geoMerge.ts`.

### 0.1.2 — 2026-12-23
- Converted all 22 buildings into hollow, enterable multi-floor shells with real punched door/window openings, 125 rooms, alternating staircases, slab cutouts, hinged doors, light switches, and ceiling fixtures (`interiorBuilder.ts`, `interiorRooms.ts`, `interiorCivicRooms.ts`, `buildInteriorMesh.ts`, `buildInteriorProps.ts`, `buildWallOpening.ts`).

### 0.1.0 — 2026-12-23
- Built initial solid exterior architecture (`buildGround.ts`, `buildHomes.ts`, `buildCivic.ts`, `buildCommercial.ts`, `buildPowerPlant.ts`, `buildRoofs.ts`, `buildOpenings.ts`, `buildTrees.ts`, `buildProps.ts`, `buildWorld.ts`).
