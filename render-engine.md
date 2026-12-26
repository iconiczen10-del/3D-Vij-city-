# Render Engine v2.0

- **Current Version:** `0.5.0` (engine label: `Render Engine v2.0`)
- **Primary Module:** `renderEngine.ts`
- **Status:** Active
- **Last Updated:** 2026-12-25

> **Maintenance Rule:** Whenever Render Engine v2.0 changes, add a new version entry at the top of **Version History & Changelog** below (never delete old entries) and update the technical sections in the same turn as `changelog.md`.

## Overview

**Render Engine v2.0** is the modular Three.js visual-quality and optimization pipeline built for crisp full-resolution rendering (no adaptive resolution scaling) with optional **30 / 60 FPS** target pacing:

1. **2D Spatial-Grid 6-plane Frustum Culling** (`frustumCullingManager.ts`)
2. **Live-Invalidated Analytic Occlusion Culling** (`occlusionCullingManager.ts`)
3. **Centralized Distance LOD & Shared Frustum Queries** (`lodManager.ts`)
4. **GPU Instanced Rendering** (`instancedRenderingManager.ts`)
5. **Strict Inside-Only Interior Culling** (`interiorCull.ts`)
6. **Dirty-Checked Player-Following Directional Sun Shadows & Rim Lighting** (`skySystem.ts`, `engineRender.ts`, `engine.ts`)

Live metrics are tracked by `renderStats.ts` and can be inspected via `?renderDebug`, `F3`, the Settings toggle, or `window.game.renderStats()`.

## File Map

| File | Responsibility |
| --- | --- |
| `renderEngine.ts` | Central controller (`RenderEngine`), pipeline orchestration, `beginFrame()`, `setQuality()`, `setConfig()`, `invalidateOccluder()`, `reportActors()`, stats facade |
| `lodManager.ts` | Centralized `L0`/`L1`/`L2` distance tier classifier (`low: 28/60 m`, `medium: 42/95 m`, `high: 55/125 m`) and shared frustum sphere visibility check |
| `frustumCullingManager.ts` | 6-plane frustum culling delegating 32 m cell lookup to `SpatialGrid2D` with separate dynamic/always-visible lists |
| `spatialGrid.ts` | Reusable 2D XZ 32 m spatial grid bucket index with frustum AABB query and integer frame-stamp deduplication |
| `occlusionCullingManager.ts` | Analytic angular-wedge occlusion culling with live `active` flags (`setOccluderActive()`) so collapsed buildings stop occluding behind rubble immediately |
| `instancedRenderingManager.ts` | `THREE.InstancedMesh` batch manager supporting per-instance transforms, colors, and visibility updates |
| `interiorCull.ts` | Strict inside-only interior visibility rules (`activeBuilding` only) |
| `renderStats.ts` | Zero-allocation telemetry (`gridCellsTotal/Queried`, `activeOccluders`, `vehiclesVisible/Culled`, `npcsVisible/Culled`, `lod0/1/2Count`, `fpsCap`, `shadowsEnabled`, draw calls, triangles, FPS, frame time, cull CPU ms) |
| `engineRender.ts` | WebGL renderer setup, fixed crisp native DPR per tier, `PCFSoftShadowMap`, `16×` anisotropy cap, live `30 / 60 FPS` gate, SoftGL fence-sync pace |

## Pipeline Execution (`RenderEngine`)

1. `beginFrame(camera)` updates the shared frustum planes once per frame and resets `lod0Count`/`lod1Count`/`lod2Count`.
2. Building secondary details (`engine.ts`), vehicles (`trafficSystem.ts`), and outdoor supply gate crates (`supplyVisuals.ts`) query `lod.classify()` and `isSphereVisible()`.
3. `update(camera, activeBuilding, px, pz, yaw)`:
   - Runs spatial-grid frustum culling (`frustum.update`) skipping empty/offscreen 32 m cells.
   - Runs occlusion culling (`occlusion.update`) skipping inactive/collapsed occluders.
   - Applies `entry.object.visible = entry.inFrustum && !entry.occluded` and hides collapsed building entries.
   - Enforces strict inside-only `interiorCull.ts` visibility.
4. `npcRenderer.update(...)` reuses `isSphereVisible` and `lod.classify` while preserving strict inside-only culling for indoor citizens.
5. `reportActors(...)` records unified vehicle, citizen, and LOD telemetry into `renderStats.ts`.
6. Dirty-checked directional sun shadows (`1024 px` medium / `2048 px` high, `d = 72 m`, `4 m`-snapped around the player) refresh only when sun angle, snapped focus, overcast state, quality, or world changes.

## Public API (`RenderEngine`)

- `setQuality(q)` — Updates LOD tier thresholds and marks culling dirty.
- `setConfig(fpsCap, shadowsEnabled)` — Records active pacing target and shadow state in stats.
- `invalidateOccluder(id)` — Marks a collapsed building occluder inactive and marks frustum/occlusion dirty immediately.
- `beginFrame(camera)` / `isSphereVisible(x, y, z, r)` — Shared frustum state for unified actor culling.
- `reportActors(vehiclesVis, vehiclesCulled, npcsVis, npcsCulled)` — Commits actor and LOD counts.
- `configureWorld(buildings, interiorEntries)` / `resetScene()` / `update(...)` / `recordRender(dtSec, renderer)` / `getStats()`.

## Interactions with Other Engines

- **Town Engine (`engine.ts`):** Owns `fpsCap` (`30 | 60`), `shadowsEnabled`, crisp fixed DPR (`1.0 / 1.5 / 2.0`, no adaptive resolution), dirty shadow updates, and calls `beginFrame()`, `update()`, `reportActors()`, and `recordRender()`.
- **Breakable Engine v1.0 (`breakableEngine.ts`):** Calls `renderEngine.invalidateOccluder(b.id)` on building collapse so skyline behind rubble reveals immediately.
- **NPC Engine 1.0 (`npcRenderer.ts`) & Traffic (`trafficSystem.ts`):** Reuse shared frustum/LOD checks and report visible/culled counts.

## Version History & Changelog

### 0.5.0 — 2026-12-25
- Upgraded to **Render Engine v2.0** (no adaptive resolution scaling; crisp fixed native DPR `1.0 / 1.5 / 2.0`).
- Activated true 32 m 2D spatial-grid queries in `frustumCullingManager.ts` with frame-stamp dedup and separate dynamic/always-visible lists.
- Added live `active` occluder invalidation (`setOccluderActive()`) in `occlusionCullingManager.ts`, called on building collapse from `breakableEngine.ts`.
- Added centralized `lodManager.ts` (`L0/L1/L2` tiers + shared frustum sphere tests) unified across building details, vehicles, citizens, and supply crates.
- Added optional `30 / 60 FPS` pacing toggle (`engineRender.ts`, `HudTopBar.tsx`), `PCFSoftShadowMap`, `16×` anisotropy cap, cool rim fill light (`rimLight`), player-following `4 m`-snapped dirty-checked sun shadows (`skySystem.ts`, `buildGround.ts`), and crisper wet-road puddle sheen (`weatherVisuals.ts`).
- Expanded `renderStats.ts`, `RenderDebugOverlay.tsx`, and `window.game` (`setQuality`, `setFpsCap`, `setShadows`, plus v2.0 telemetry fields).

### 0.1.8 — 2026-12-24
- No changes to the culling or instancing pipeline; continues coordinating with updated multi-floor interior meshes and slightly widened citizen frustum spheres (`1.45 m`) in `npcRenderer.ts`.

### 0.1.7 — 2026-12-24
- Integrated with **Breakable Engine v1.0**: collapsed buildings clear their `occluderId` in `frustum.entries` so buildings behind rubble remain visible.
- Supported per-instance hiding/removal of broken trees, lamps, glow pools, benches, flowers, and shrubs through `InstancedRenderingManager`.

### 0.1.6 — 2026-12-24
- Merged procedural furniture meshes sit inside each building's cullable `interiorGroup`, adding zero draw calls for culled or distant closed buildings.

### 0.1.5 — 2026-12-24
- Passed `renderEngine` reference into `npcRenderer.ts`, allowing indoor citizens to respect `interiorGroup.visible` culling automatically.

### 0.1.4 — 2026-12-24
- Introduced **Render Engine v1.0** (`renderEngine.ts`, `frustumCullingManager.ts`, `occlusionCullingManager.ts`, `instancedRenderingManager.ts`, `renderStats.ts`, `RenderDebugOverlay.tsx`).
- Added custom 6-plane frustum culling with spatial 2D grid bucketing and dirty checking.
- Added conservative analytic angular-wedge occlusion culling with vertical slope projection and 2-frame anti-flicker hysteresis.
- Unified 18 `THREE.InstancedMesh` batches across trees, lamps, glow pools, benches, flowers, and home front shrubs.
- Grouped each building's shell, interior, and exterior details into a single cullable group coordinated with `interiorCull.ts`.
- Exposed `window.game.renderStats()` and optional debug overlay (`?renderDebug` / `F3`).

### 0.1.3 — 2026-12-24
- Created initial `interiorCull.ts` dynamic interior visibility culling (`activeBuilding`, open door within `26 m`, closest 2 within `12 m` in view).
- Merged static geometry across buildings and town props (`geoMerge.ts`) and switched flower blooms to `InstancedMesh`, reducing draw calls by over `10×`.
