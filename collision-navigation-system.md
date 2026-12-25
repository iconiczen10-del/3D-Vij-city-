# Collision & Navigation System

- **Current Version:** `0.1.8`
- **Primary Modules:** `collision.ts`, `floorHeight.ts`, `pathfinder.ts`
- **Status:** Active
- **Last Updated:** 2026-12-24

> **Maintenance Rule:** Whenever the Collision & Navigation System changes, add a new version entry at the top of **Version History & Changelog** below (never delete old entries) and update the technical sections in the same turn as `changelog.md`.

## Overview

The **Collision & Navigation System** handles sliding collision resolution across outdoor props, hollow building shells, interior walls, closed doors, and solid furniture; multi-floor stair elevation sampling; and grid-based BFS pathfinding shared by both headless automation and autonomous citizens.

## File Map

| File | Responsibility |
| --- | --- |
| `collision.ts` | `PLAYER_RADIUS`, `resolveCollision(plan, x, z, radius, floor)` sliding against world bounds, outdoor boxes/circles, collapsed rubble, hollow shells, interior walls, doors, and furniture |
| `floorHeight.ts` | `findContainingBuilding`, local/world transforms, `sampleFloorY` multi-floor & stair ramp elevation sampling, interior wall/door/furniture collision checks |
| `pathfinder.ts` | `buildNavGrid(plan)` and `findPath(nav, sx, sz, tx, tz)` walkable grid BFS route finder |

## Key Invariants

- **Elevation Alignment:** `sampleFloorY` uses `floorTopY(estFloor, b.floorHeight)` from `buildingMetrics.ts`, guaranteeing exact agreement with rendered slabs (`0.10 m` ground floor, `floor * floorHeight` upper floors) and stair endpoints.
- **Rotation Convention:** Transforms match `townFacing.ts` and `furniturePlanner.ts` (`wx = lx*cos + lz*sin`, `wz = -lx*sin + lz*cos`).
- **Floor-Scoped Furniture Collision:** Major furniture colliders only block movement on matching `floor` indices and ignore destroyed items/collapsed buildings.
- **Shared Physics Clamping:** `npcPhysics.ts` routes every pushed/stumbling/separated citizen through `resolveCollision` so neither player nor citizens can ever be shoved through walls or locked doors.

## Version History & Changelog

### 0.1.8 — 2026-12-24
- Updated `sampleFloorY` in `floorHeight.ts` to return `floorTopY(estFloor, b.floorHeight)` from `buildingMetrics.ts` (`GROUND_FLOOR_Y = 0.10 m`), unifying collision heights with rendered floors and stairs.
- Reused `resolveCollision` across `npcPhysics.ts` for all solid Player ↔ NPC pushes, blast knockback, and NPC ↔ NPC separation passes.

### 0.1.7 — 2026-12-24
- Updated building/door collision checks to skip collapsed buildings (`b.collapsed`) and broken doors (`d.broken`), making rubble mounds walkable and knocked-off doorways passable.

### 0.1.6 — 2026-12-24
- Added floor-scoped solid furniture collision checks (`b.interiorData.furnitureColliders`) in `floorHeight.ts`.

### 0.1.5 — 2026-12-24
- Reused `pathfinder.ts` (`buildNavGrid`, `findPath`) across **NPC Engine 1.0** for autonomous citizen outdoor travel.

### 0.1.2 — 2026-12-23
- Added `floorHeight.ts` with hollow-shell wall collision, hinged door blocking, multi-floor local transforms, and smooth stair ramp elevation sampling.

### 0.1.0 — 2026-12-23
- Created `collision.ts` (sliding collision against solid buildings, fences, tanks, fountain, pond, lamps, trees, bounds) and `pathfinder.ts` (grid BFS navigation).
