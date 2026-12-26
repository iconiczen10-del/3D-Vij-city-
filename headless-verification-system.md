# Headless Automation & Verification System

- **Current Version:** `0.5.0`
- **Primary Modules:** `headlessApi.ts`, `headlessChecks.ts`, `buildingGeometryCheck.ts`
- **Status:** Active
- **Last Updated:** 2026-12-25

> **Maintenance Rule:** Whenever the Headless Automation & Verification System changes, add a new version entry at the top of **Version History & Changelog** below (never delete old entries) and update the technical sections in the same turn as `changelog.md`.

## Overview

The **Headless Automation & Verification System** mounts the `window.game` API when `?headless` is present (bypassing the fullscreen "Tap to play" overlay) and supplies deterministic geometry, interior, furniture, reachability, NPC, and Breakable Engine self-checks.

User-oriented usage examples live in `AI-PLAY.md`.

## File Map

| File | Responsibility |
| --- | --- |
| `headlessApi.ts` | Attaches `window.game`, captures runtime errors/rejections, provides `observe`, `walkTo`, `step`, `check`, `renderStats`, `npcs`, `npc`, `npcStats`, `screenshot` |
| `headlessActions.ts` | Automated navigation & interaction actions: `enter`, `exit`, `openDoor`, `closeDoor`, `switchLight` |
| `headlessBreakable.ts` | Breakable & physics/geometry hooks: `setTool`, `breakAt`, `damageBuilding`, `pushNpc`, `geometryCheck`, `breakableStats` |
| `headlessChecks.ts` | `runTownCheck` verifying footprint overlaps, home resident capacity (`35`), door reachability, room reachability/furnishing (`125/125`), stuck spots, runtime errors |
| `interiorCheck.ts` | Detailed per-building room reachability, door opening, and furniture clearance checker |
| `buildingGeometryCheck.ts` | `runBuildingGeometryCheck` verifying all 22 buildings for zero upper-ceiling z-fighting, ground slab height above sidewalks/roads, sealed top ceilings, and stair shaft cutouts |

## `window.game` Method Inventory

- **Core:** `observe()`, `walkTo(target)`, `enter(building)`, `exit()`, `openDoor(target?)`, `closeDoor(target?)`, `switchLight(room?, state?)`, `step(seconds)`, `check()`, `screenshot()`
- **Render Engine:** `renderStats()`
- **NPC Engine:** `npcs()`, `npc(id)`, `npcStats()`, `pushNpc(id, vx, vz)`*
- **Breakable Engine:** `setTool(mode)`, `breakAt(x, z, radius?, dmg?)`, `damageBuilding(id, amount?)`, `breakableStats()`
- **Building Geometry:** `geometryCheck()`*

*\*Note: `pushNpc` and `geometryCheck` are attached at runtime via `...brk` spread in `headlessApi.ts`; adding their signatures to `declare global { interface Window { game?: ... } }` keeps TypeScript consumers aligned.*

## Version History & Changelog

### 0.5.0 — 2026-12-25
- Exposed `setQuality(q)`, `setFpsCap(30 | 60)`, and `setShadows(enabled)` on `window.game`, expanded `renderStats()` with **Render Engine v2.0** telemetry, added `culledNpcs` to `npcStats()`, and added TypeScript declarations for `pushNpc` and `geometryCheck`.

### 0.1.8 — 2026-12-24
- Added `buildingGeometryCheck.ts` verifying all 22 buildings (`zFightingIssues`, `floorHeightIssues`, `stairCutoutIssues`, `ceilingSealIssues`).
- Added `pushNpc(id, vx, vz)` and `geometryCheck()` to `headlessBreakable.ts`.
- Updated `headlessActions.ts` `enter()` to set `p.y = GROUND_FLOOR_Y` (`0.10 m`).
- Multi-seed CLI checks (`202601`, `42`, `777`) verified `geoOk: true`, `townOk: true`, `furnished: 125/125`, `climbedStairs: true`, `sleepOnBed: true`, `doubleClaim: false`, `streetLifeOk: true`, `overlapsAfterSettle: 0`.

### 0.1.7 — 2026-12-24
- Added `headlessBreakable.ts` exposing `setTool()`, `breakAt()`, `damageBuilding()`, and `breakableStats()` on `window.game`.

### 0.1.6 — 2026-12-24
- Extended `check()` (`headlessChecks.ts`, `interiorCheck.ts`) with furniture counts, collider counts, activity anchor counts, and `furnishedRooms` verification across all `125` rooms.

### 0.1.5 — 2026-12-24
- Added `npcs()`, `npc(id)`, and `npcStats()` to `window.game`, plus `citizens` count in `observe()`.

### 0.1.4 — 2026-12-24
- Added `renderStats()` to `window.game` exposing live **Render Engine v1.0** telemetry.

### 0.1.2 — 2026-12-23
- Added `headlessActions.ts` (`enter`, `exit`, `openDoor`, `closeDoor`, `switchLight`) and expanded `check()` to test all rooms and doors across all 22 buildings.

### 0.1.0 — 2026-12-23
- Created `headlessApi.ts`, `headlessChecks.ts`, and `AI-PLAY.md` with `?headless` boot, `observe`, `walkTo`, `step`, `check`, and `screenshot`.
