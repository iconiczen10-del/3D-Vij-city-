# Town Engine

- **Current Version:** `0.6.0`
- **Primary Module:** `engine.ts` (supported by `engineRender.ts`, `engineHud.ts`, `version.ts`)
- **Status:** Active
- **Last Updated:** 2026-12-25

> **Maintenance Rule:** Whenever the Town Engine changes, add a new version entry at the top of **Version History & Changelog** below (never delete old entries) and update the technical sections in the same turn as `changelog.md`.

## Overview

The **Town Engine** is the central lifecycle orchestrator for Vij Town. It creates and owns the Three.js `Scene`, `PerspectiveCamera`, `WebGLRenderer`, environment map, world assembly, day/night clock, simulation loop, tap routing, quality scaling, seed regeneration, and clean disposal.

It coordinates the other 3 engines (**Render Engine v2.0**, **NPC Engine 1.0**, **Breakable Engine v1.0**) and all supporting systems into a single deterministic frame loop running fully locally in the browser.

## File Map

| File | Responsibility |
| --- | --- |
| `engine.ts` | Lifecycle controller (`createTownEngine`), animation loop, tap dispatch, regeneration, public `TownEngine` handle |
| `engineRender.ts` | WebGLRenderer setup, context-loss listener, procedural environment texture, frame scheduling, disposal |
| `engineHud.ts` | Builds immutable `HudSnapshot` objects from live town, player, sky, interior, render, NPC, and breakable state |
| `version.ts` | Single source of truth: `APP_NAME`, `APP_VERSION`, `DAY_DURATION_SECONDS` (`720`), `DEFAULT_SEED` (`202601`) |

## Public Interface (`TownEngine`)

- **State getters:** `plan`, `player`, `interior`, `renderEngine`, `npcSim`, `npcRenderer`, `breakable`, `quality`, `timeSeconds`, `speed`, `paused`, `orientationPaused`
- **Runtime controls:** `setQuality(q)`, `setSpeed(s)`, `setPaused(p)`, `setOrientationPaused(p)`, `setTool(t)`
- **Interaction & Map Data:** `tapAt(ndcX, ndcY)` (routes to `breakable.attackAt` when Hammer/Force tool is active; otherwise checks interior doors/switches → citizens → furniture captions), `clearSelectedNpc()`, `getVehicles()`, `getBusStops()`
- **Time & World:** `regenerate(seed)`, `advanceTime(seconds)`, `renderNow()`, `screenshot()`, `getHud()`, `dispose()`

## Frame Loop Order (`tick()`)

1. Clamp frame delta `dt` to `<= 0.1 s` to prevent simulation jumps after tab switches.
2. When not `orientationPaused`:
   - Advance `elapsedSec` and expire any temporary furniture/action inspection label.
   - Advance `timeSeconds` by `gameDt = paused ? 0 : dt * speed`.
   - Step player movement & elevation: `stepPlayer(player, plan, dt)`.
   - Step autonomous citizens: `npcSim.step(gameDt, dt, timeSeconds / DAY_DURATION_SECONDS)`.
   - Step solid bidirectional physics: `npcSim.stepPhysics(player, dt)`.
   - Step debris, dust, collapses, and camera shake: `breakable.update(dt)`.
3. Execute `renderNow(dt)`:
   - Position camera at `(player.x + shake.x, player.y + EYE_HEIGHT + bob + shake.y, player.z)`.
   - Update sky dome & shadow-dirty flag (`sky.update`).
   - Update night emissive materials gated by `breakable.powerOnline`.
   - Run **Render Engine v1.0** culling (`renderEngine.update`).
   - Run **Interior Runtime** door animation & pooled PointLights (`interior.update(..., skipCull: true)`).
   - Update citizen rigs & frustum/interior culling (`npcRenderer.update`).
   - Render scene and record telemetry (`renderEngine.recordRender`).

## Quality Presets

| Preset | Max Pixel Ratio | Shadows | Shadow Map | Camera Far |
| --- | --- | --- | --- | --- |
| `low` | `1.0` | Off | — | `190 m` |
| `medium` | `1.25` | On (non-SoftGL) | `1024` | `260 m` |
| `high` | `2.0` | On (non-SoftGL) | `2048` | `440 m` |

## Dependencies

- **Engines:** `renderEngine.ts`, `npcSimulation.ts` + `npcRenderer.ts`, `breakableEngine.ts`
- **Systems:** `townLayout.ts`, `buildWorld.ts`, `interiorRuntime.ts`, `materialLib.ts`, `skySystem.ts`, `playerController.ts`, `floorHeight.ts`, `furnitureBuilder.ts`

## Known Invariants

- Every `regenerate(seed)` disposes previous `interior`, `npcRenderer`, and `breakable` instances before building the new seed's intact world (zero persistence across regenerations).
- `orientationPaused` halts simulation time, player movement, NPC ticks, and breakable timers while continuing to render the frozen frame cleanly.
- `interior.setPowerChecker(() => breakable.isPowerAvailable())` links GJ Electricity blackout state to all room lights.
- SoftGL environments automatically disable shadows and clamp pixel ratio to `1.0`.

## Version History & Changelog

### 0.6.0 — 2026-12-25
- Exposed `getVehicles(): VehicleMapSnapshot[]` and `getBusStops(): BusStop[]` on `TownEngine` so the clickable full-screen Town Map and light corner minimap track live vehicles and bus stops directly from the simulation.

### 0.5.0 — 2026-12-25
- Integrated **Render Engine v2.0**: crisp fixed native DPR (`low: 1.0`, `medium: 1.5`, `high: 2.0`, no adaptive resolution scaling), live `fpsCap` (`30 | 60`) pacing toggle (`engineRender.ts`), `PCFSoftShadowMap`, `16×` anisotropy cap, dirty-checked directional sun shadows (`1024 px` medium / `2048 px` high) with building exterior `castShadow` flags, `renderEngine.beginFrame()`, centralized `lod.classify()` for building secondary details, and `reportActors()` telemetry.

### 0.1.8 — 2026-12-24
- Wired `npcSim.stepPhysics(player, dt)` directly into the per-frame `tick()` loop after `npcSim.step(...)` for solid player-citizen and citizen-citizen physics.
- Preserved clean `150`-line structure while integrating living citizen physics and updated building floor/ceiling heights.
- Synced `APP_VERSION` in `version.ts` to `'0.1.8'`.

### 0.1.7 — 2026-12-24
- Integrated **Breakable Engine v1.0** (`breakableEngine.ts`) into `rebuildWorld()`, `tick()`, `tapAt()`, `renderNow()`, `advanceTime()`, `getHud()`, and `dispose()`.
- Connected camera shake offsets (`breakable.shakeOffset`) and `breakable.powerOnline` gating for both `mats.updateNight(...)` and `interior.update(...)`.
- Added `setTool(t)` on `TownEngine` and linked break events to `npcSim.triggerPanic(...)`.
- Added `interior.setPowerChecker(() => breakable.isPowerAvailable())` so blackouts persist cleanly.
- Synced `APP_VERSION` to `'0.1.7'`.

### 0.1.6 — 2026-12-24
- Wired tap-to-inspect furniture raycasting (`raycastFurniture`) into `tapAt()` with a timed `inspectedLabel` caption passed through `engineHud.ts`.
- Synced `APP_VERSION` to `'0.1.6'`.

### 0.1.5 — 2026-12-24
- Integrated **NPC Engine 1.0** (`createNpcSimulation`, `createNpcRenderer`) into lifecycle, frame loop, `advanceTime()`, `tapAt()` citizen selection, `clearSelectedNpc()`, HUD snapshot, and disposal.
- Synced `APP_VERSION` to `'0.1.5'`.

### 0.1.4 — 2026-12-24
- Integrated **Render Engine v1.0** (`new RenderEngine()`) into `rebuildWorld()`, `renderNow()`, `recordRender()`, and `dispose()`.
- Delegated interior visibility culling to `renderEngine.update(...)` and passed `skipCull = true` to `interior.update(...)` to eliminate duplicate culling passes.
- Synced `APP_VERSION` to `'0.1.4'`.

### 0.1.3 — 2026-12-24
- Disabled automatic per-frame shadow map updates; directional shadows refresh only on sun movement, quality change, time jump, or regeneration.
- Synced `APP_VERSION` to `'0.1.3'`.

### 0.1.2 — 2026-12-23
- Integrated `interiorRuntime.ts`, `tapAt()` raycasting for doors and switches, and `orientationPaused` portrait-mode pausing.
- Synced `APP_VERSION` to `'0.1.2'`.

### 0.1.1 — 2026-12-23
- Synced `APP_VERSION` to `'0.1.1'` for GitHub Pages deployment compatibility.

### 0.1.0 — 2026-12-23
- Created the initial `engine.ts` town loop (`createTownEngine`), `engineRender.ts`, `engineHud.ts`, and `version.ts` with `DAY_DURATION_SECONDS = 720`, `DEFAULT_SEED = 202601`, quality presets, deterministic `advanceTime()`, `regenerate(seed)`, and `screenshot()`.
