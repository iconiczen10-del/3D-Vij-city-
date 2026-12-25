# World & Town Generation System

- **Current Version:** `0.1.8`
- **Primary Module:** `townLayout.ts`
- **Status:** Active
- **Last Updated:** 2026-12-24

> **Maintenance Rule:** Whenever the World & Town Generation System changes, add a new version entry at the top of **Version History & Changelog** below (never delete old entries) and update the technical sections in the same turn as `changelog.md`.

## Overview

The **World & Town Generation System** deterministically generates the entire Vij Town layout (`TownPlan`) from a single numeric seed (`DEFAULT_SEED = 202601`, or `?seed=N` / in-app seed loader). It builds all 22 building footprints, roads, sidewalks, Central Square, Town Park, the fenced GJ Electricity gas plant yard, spawn position, trees, lamps, benches, flowers, and baseline colliders.

Every visit starts fresh and intact from the seed with zero cloud/local persistence.

## File Map

| File | Responsibility |
| --- | --- |
| `townLayout.ts` | Deterministic `generateTown(seed)` producing `TownPlan`, interiors, and collider lists |
| `townConfig.ts` | World bounds (`-104..104`, `-84..84`), `TOWN_ROADS`, `SQUARE_BOUNDS`, `PARK_BOUNDS`, `YARD_BOUNDS`, `SPAWN_POINT`, palettes |
| `buildingCatalog.ts` | Specs for all 22 buildings: 14 homes (35 resident capacity) + 8 civic/commercial/industrial/utility landmarks |
| `townFacing.ts` | Converts facing (`N`/`S`/`E`/`W`) into `rotY`, bounds, front door coordinates, and approach points |
| `townExtras.ts` | Deterministic placement of broadleaf/pine trees, street/park lamps, wooden benches, and flower beds |
| `rng.ts` | Seeded PRNG (`createRng`) with `range`, `int`, `chance`, `pick`, `shuffle` |
| `types.ts` | Core shared data contracts (`TownPlan`, `BuildingData`, `RoadSegment`, `ColliderBox`, `ColliderCircle`, `HudSnapshot`) |

## Key Town Layout Dimensions (`townConfig.ts`)

- **World bounds:** `X: [-104, 104]`, `Z: [-84, 84]`
- **Road grid:** Horizontal at `z = -68, -24, 24, 68`; vertical at `x = -76, -24, 24, 76`
- **Central Square:** `[-17.5, 17.5] × [-17.5, 17.5]` with cobblestone fountain (`r = 3.4 m`)
- **Town Park:** `X: [30.5, 70.5]`, `Z: [-62.5, -30.5]` with pond (`43, -46.5`, `r = 5.2 m`) and gazebo (`60, -47`)
- **Gas Plant Yard:** `X: [-68, -46]`, `Z: [34, 58]` with south gate (`-57, 34`, width `5.2 m`)
- **Spawn point:** `(0, 12.5)`, `yaw: 0`
- **Buildings (22 total):** 14 seeded homes (total `residentCapacity = 35`) + 8 civic/utility buildings: Vij Mart, Vij Bank, Vij Town School, Vij Hospital, Vijtech, Vij Capital, Vij Industries, and GJ Electricity.

## Rotation Convention

Throughout layout, collision, interiors, furniture, and citizen placement:
- `wx = lx * cos(rotY) + lz * sin(rotY)`
- `wz = -lx * sin(rotY) + lz * cos(rotY)`

## Version History & Changelog

### 0.1.8 — 2026-12-24
- No layout footprint changes; verified 100% compatibility across seeds `202601`, `42`, and `777` with updated building floor/ceiling heights and outdoor street-life routes.

### 0.1.7 — 2026-12-24
- Added optional `collapsed?: boolean` state on `BuildingData` (`types.ts`) and `toolMode`, `powerOnline`, `brokenCount`, `collapsedCount` fields on `HudSnapshot`.

### 0.1.6 — 2026-12-24
- Extended `types.ts` (`HudSnapshot.inspectedLabel`) for tap-to-inspect furniture captions and stored generated furniture/anchor records inside each building's `interiorData`.

### 0.1.5 — 2026-12-24
- Extended `HudSnapshot` in `types.ts` with `selectedNpc` and `npcCount`.

### 0.1.4 — 2026-12-24
- Extended `HudSnapshot` in `types.ts` with `renderStats?: RenderStatsSnapshot`.

### 0.1.2 — 2026-12-23
- Connected `generateTown(seed)` to `generateBuildingInterior(b)` so all 22 buildings ship with full room, wall, opening, stair, door, and switch data.

### 0.1.0 — 2026-12-23
- Created the deterministic seeded town generator (`townLayout.ts`, `townConfig.ts`, `buildingCatalog.ts`, `townFacing.ts`, `townExtras.ts`, `rng.ts`, `types.ts`) with 22 buildings, roads, square, park, gas yard, trees, lamps, benches, flowers, and baseline colliders.
