# Interior Runtime System

- **Current Version:** `0.1.8`
- **Primary Module:** `interiorRuntime.ts`
- **Status:** Active
- **Last Updated:** 2026-12-24

> **Maintenance Rule:** Whenever the Interior Runtime System changes, add a new version entry at the top of **Version History & Changelog** below (never delete old entries) and update the technical sections in the same turn as `changelog.md`.

## Overview

The **Interior Runtime System** manages live interactive building interiors every frame: smooth hinged door swinging, per-room wall light switches with shared emissive materials, a pooled set of 4 dynamic interior `THREE.PointLight`s with dirty checking, proximity lookups for contextual HUD buttons, and direct tap raycasting.

## File Map

| File | Responsibility |
| --- | --- |
| `interiorRuntime.ts` | Door animation, light switches, 4-light `PointLight` pool, power checker hook, nearest lookups, tap raycasting |
| `interiorCull.ts` | Dynamic interior visibility rule engine (shared with **Render Engine v1.0**) |

## Runtime Details

- **Door Animation:** Smooth interpolation toward `isOpen ? 1 : 0` at `min(1, dt * 7.0)` rotating hinge by `localRotY + openProgress * 1.48 rad`. Broken doors are skipped and stay passable.
- **Light Switches:** Swap shared materials (`mats.bulbOn` / `mats.bulbOff`, `mats.switchLeverOn` / `mats.switchLeverOff`) and shift lever Y by `±0.03 m`.
- **PointLight Pool:** Fixed pool of **4** warm `PointLight('#ffe2ad', 0, 15, 1.45)` instances reassigned only when `lightsDirty`, building, floor, night factor (`Δ >= 0.01`), or power availability changes.
- **Power Gating:** `setPowerChecker(fn)` links to `breakable.isPowerAvailable()`. When GJ Electricity suffers blackout, switches refuse to turn on and all interior lights turn off.
- **Raycast Filtering:** Only tests non-broken exterior doors or doors/switches inside currently visible `interiorGroup`s within `6.5 m` (activation reach `5.5 m`).

## Public API (`InteriorRuntime`)

- `doors`, `switches`, `doorById`, `switchById`, `visibleInteriors`
- `toggleDoor(id?, x?, z?, floor?)`, `setDoorOpen(id, open, instant?)`
- `toggleLight(roomId?, x?, z?, floor?, forceState?)`
- `nearestDoor(x, z, floor, maxDist?)`, `nearestSwitch(x, z, floor, maxDist?)`
- `tapRaycast(ndcX, ndcY, camera, px, pz, floor)`
- `update(dt, activeBuilding, px, pz, yaw, floor, nightFactor, skipCull?)`
- `setPowerChecker(fn)`, `dispose()`

## Version History & Changelog

### 0.1.8 — 2026-12-24
- No runtime logic changes; operates seamlessly with updated ceiling fixture heights and switch anchors from `buildingMetrics.ts`.

### 0.1.7 — 2026-12-24
- Added `setPowerChecker(fn)` to enforce permanent **GJ Electricity** blackout across all room lights and switches.
- Skipped broken doors (`d.data.broken`) and broken switches/lights (`s.data.broken`) in proximity checks, animations, lighting, and raycasting.

### 0.1.4 — 2026-12-24
- Added `skipCull` parameter to `update()` so **Render Engine v1.0** executes interior visibility culling once per frame without duplication.

### 0.1.3 — 2026-12-24
- Switched ceiling bulbs and wall switch plates/levers to shared reusable materials.
- Filtered tap raycasting to only exterior or visible interior doors/switches and added dirty-checking for the 4-light `PointLight` pool.

### 0.1.2 — 2026-12-23
- Created `interiorRuntime.ts` with hinged door swinging, per-room switches, pooled interior `PointLight`s, proximity lookups, and tap raycasting.
