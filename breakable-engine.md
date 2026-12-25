# Breakable Engine v1.0

- **Current Version:** `0.1.8` (engine label: `Breakable Engine v1.0`)
- **Primary Module:** `breakableEngine.ts`
- **Status:** Active
- **Last Updated:** 2026-12-24

> **Maintenance Rule:** Whenever Breakable Engine v1.0 changes, add a new version entry at the top of **Version History & Changelog** below (never delete old entries) and update the technical sections in the same turn as `changelog.md`.

## Overview

**Breakable Engine v1.0** turns Vij Town into a permanently destructible sandbox for the current session. There is **no repair button** — reloading or regenerating a seed creates a fresh intact town.

Every indoor and outdoor object can be broken, all 22 buildings can be damaged and collapsed into walkable rubble mounds, collapsing **GJ Electricity** triggers a permanent town-wide blackout, and impacts trigger pooled debris, dust, shockwaves, procedural Web Audio sounds, camera shake, and citizen panic/fleeing.

## File Map

| File | Responsibility |
| --- | --- |
| `breakableEngine.ts` | Central controller (`createBreakableEngine`), blackout logic, blast resolver, shake timer, stats, disposal |
| `breakableTypes.ts` | Contracts: `ToolMode`, `BreakEvent`, `BreakableStats`, debris material palettes |
| `breakableActions.ts` | Individual break handlers for furniture (with per-building mesh refresh), doors, lights/switches, and outdoor props |
| `breakableProps.ts` | Tracks breakable outdoor instanced props (trees, street/park lamps & glow pools, benches, shrubs, flowers, fountain, gazebo) |
| `breakableRaycast.ts` | Targeted raycasting for Hammer (`14 m` range) and Wrecking Force (`30 m` range, `8 m` blast radius) |
| `buildingCollapse.ts` | Building integrity (`100 → 0`), damage shake, pivot-compensated tilt/sink collapse animation, collider removal |
| `rubbleBuilder.ts` | Generates low permanent walkable stone/brick rubble mounds replacing collapsed buildings |
| `debrisPool.ts` | Pre-allocated `InstancedMesh` debris chunk pool (`320` recycled chunks) with gravity, bounce, drag, spin, and shockwave ring |
| `dustPool.ts` | Pre-allocated dust puff pool (`64` puffs) spawned on impacts, blasts, and collapses |
| `breakableAudio.ts` | Local procedural Web Audio synthesizer for glass, wood, metal, stone, foliage, blast, collapse, and blackout sounds |

## Tool Modes (`ToolBar.tsx`)

| Mode | Range | Effect |
| --- | --- | --- |
| `hand` | Normal | Explore, open/close doors, toggle switches, inspect citizens & furniture (zero breaking) |
| `hammer` | `14 m` | Targeted single-object breaking of furniture, doors, lights, outdoor props, or building damage |
| `force` | `30 m` | Wrecking Force shockwave blast across `8 m` radius damaging props, doors, lights, furniture, and buildings |

## Collapse & Blackout Mechanics

- **Building Collapse:** Each of the 22 buildings starts at integrity `100`. Hits shake the structure and emit dust/debris. At `0`, the building tilts and sinks smoothly with pivot compensation around its footprint center, hides `interiorGroup`, removes building colliders, clears its occlusion ID in **Render Engine v1.0**, evicts indoor citizens, and leaves a walkable rubble mound.
- **Permanent Blackout:** Collapsing **GJ Electricity** (`gj_electricity`) or destroying all its control consoles permanently sets `powerOnline = false`, turns off all room lights, street lamps, lit windows, and signs, plays the blackout sound, alerts all citizens (`radius: 95`), and shows a quiet blackout notice in the HUD.

## Pools & Performance Limits

- Debris pool: **`320`** recycled `InstancedMesh` chunks
- Dust pool: **`64`** recycled puffs
- Shockwave ring: **`1`** expanding animated mesh
- Per-building furniture mesh refresh runs on demand only when a furniture item breaks (boot geometry stays merged).

## Public API (`BreakableEngine`)

- `tool`, `powerOnline`, `shakeOffset`, `furnitureHits`
- `setTool(t)`, `unlockAudio()`
- `attackAt(ndcX, ndcY, camera, px, pz, floor)`
- `breakAt(x, y, z, radius = 8, dmg = 50)`
- `damageBuilding(id, amount)`
- `isPowerAvailable()`, `update(dt)`, `getStats()`, `dispose()`

## Interactions with Other Engines

- **Town Engine (`engine.ts`):** Supplies camera shake, gates night emissives/room lights via `powerOnline`, and routes non-hand taps to `attackAt`.
- **Render Engine v1.0 (`renderEngine.ts`):** Removes `occluderId` on collapsed buildings and hides broken instanced prop instances.
- **NPC Engine 1.0 (`npcSimulation.ts`):** Fires `onBreakEvent` → `triggerPanic(...)` which clears reserved slots, applies radial blast knockback impulses (`applyBlastImpulse`), evicts indoor citizens, and sends nearby citizens fleeing.

## Version History & Changelog

### 0.1.8 — 2026-12-24
- Connected destruction/blast panic events to **NPC Engine 1.0**'s new radial knockback physics (`applyBlastImpulse`) and slot cleanup (`clearBuildingSlots` / `releaseNpcSlot`).
- Documented `pushNpc()` and `geometryCheck()` additions in `headlessBreakable.ts`.

### 0.1.7 — 2026-12-24
- Created **Breakable Engine v1.0** (`breakableEngine.ts`, `breakableTypes.ts`, `breakableActions.ts`, `breakableProps.ts`, `breakableRaycast.ts`, `buildingCollapse.ts`, `rubbleBuilder.ts`, `debrisPool.ts`, `dustPool.ts`, `breakableAudio.ts`).
- Made all indoor furniture, doors, lights/switches, outdoor instanced props, fountain, gazebo, and all 22 buildings permanently breakable/collapsible with no repair button.
- Added **GJ Electricity** permanent town-wide blackout, `320`-chunk debris pool, `64`-puff dust pool, shockwave ring, procedural local Web Audio synthesizer, `ToolBar.tsx` switcher, and `headlessBreakable.ts` hooks.
- Fixed collapse tilt pivot compensation so buildings tilt around their own footprint center rather than world origin `(0, 0, 0)`.
