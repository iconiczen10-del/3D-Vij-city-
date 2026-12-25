# Render Engine v1.0

- **Current Version:** `0.1.8` (engine label: `Render Engine v1.0`)
- **Primary Module:** `renderEngine.ts`
- **Status:** Active
- **Last Updated:** 2026-12-24

> **Maintenance Rule:** Whenever Render Engine v1.0 changes, add a new version entry at the top of **Version History & Changelog** below (never delete old entries) and update the technical sections in the same turn as `changelog.md`.

## Overview

**Render Engine v1.0** is the modular Three.js optimization pipeline that keeps Vij Town smooth on mobile and desktop browsers. It coordinates four complementary stages every frame with zero per-frame allocations in hot culling paths:

1. **6-plane Frustum Culling** (`frustumCullingManager.ts`)
2. **Conservative Analytic Occlusion Culling** (`occlusionCullingManager.ts`)
3. **GPU Instanced Rendering** (`instancedRenderingManager.ts`)
4. **Dynamic Interior Visibility Culling** (`interiorCull.ts`)

Live metrics are tracked by `renderStats.ts` and can be inspected via `?renderDebug`, `F3`, the Settings toggle, or `window.game.renderStats()`.

## File Map

| File | Responsibility |
| --- | --- |
| `renderEngine.ts` | Central controller (`RenderEngine`), pipeline orchestration, toggles (`enableFrustum`, `enableOcclusion`), stats facade |
| `frustumCullingManager.ts` | Custom 6-plane camera frustum culling with 2D spatial grid bucketing, camera-motion dirty checks, zero-GC scratch volumes |
| `occlusionCullingManager.ts` | Analytic angular-wedge occlusion culling using closest large buildings with vertical slope projection & 2-frame anti-flicker hysteresis |
| `instancedRenderingManager.ts` | `THREE.InstancedMesh` batch manager supporting per-instance transforms, colors, and visibility updates |
| `interiorCull.ts` | Interior visibility rules (inside building, open exterior door within `26 m` up to 3, closest 2 in view within `12 m`) |
| `renderStats.ts` | Zero-allocation frame timing, FPS, draw calls, triangles, instance counts, and culling CPU time tracker |

## Pipeline Execution (`RenderEngine.update`)

1. If `enableFrustum`, run `frustum.update(camera, activeId)` to mark each registered object's `inFrustum`.
2. If `enableOcclusion`, run `occlusion.update(entries, camPos, activeId, dirty)` to mark `occluded` conservatively (never hides taller rooftops/stacks peeking over an occluder).
3. Apply `entry.object.visible = entry.inFrustum && !entry.occluded` across all registered entries.
4. Run `updateInteriorVisibility(interiorEntries, activeBuilding, px, pz, yaw)`.
5. Force `ie.interiorGroup.visible = false` whenever its host building group is frustum/occlusion-culled so no hidden building pays interior costs.
6. Update `stats` with `instancing.meshCount`, `instancing.totalInstances`, culled counts, and `cullCpuMs`.

## Instanced Batches (18 Standard Batches)

- **Trees:** 5 batches (trunks, broadleaf/pine canopy parts)
- **Lamps & Glow Pools:** 7 batches (poles, street arms/hoods/bulbs, park globes/caps, night ground glow pools)
- **Benches:** 3 batches (seats, backrests, metal legs)
- **Flowers:** 2 batches (beds, color-varied blooms)
- **Home Front Shrubs:** 1 batch (28 shrubs)

## Public API (`RenderEngine`)

- `configureWorld(buildings, interiorEntries)` — Registers building occluders and interior cull entries after world build.
- `resetScene()` — Clears frustum, occlusion, instancing batches, and stats before regeneration or disposal.
- `update(camera, activeBuilding, px, pz, yaw)` — Runs the full culling pipeline and returns visible interior count.
- `recordRender(dtSec, renderer)` — Records draw calls, triangles, frame time, and FPS from `renderer.info`.
- `getStats()` — Returns `RenderStatsSnapshot`.

## Interactions with Other Engines

- **Town Engine (`engine.ts`):** Calls `update()` once per render and `recordRender()` immediately after `renderer.render()`.
- **Breakable Engine v1.0 (`breakableEngine.ts`):** On building collapse, clears `occluderId` on the collapsed building's frustum entry so collapsed structures stop occluding behind them. Instanced props (trees, lamps, glow pools, benches, flowers, shrubs) are hidden individually via `InstancedRenderingManager`.
- **NPC Engine 1.0 (`npcRenderer.ts`):** Checks `entry.interiorGroup.visible` before rendering indoor citizens so culled interiors also hide their citizens.

## Version History & Changelog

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
