# NPC Engine 1.0 (NPE 1.0)

- **Current Version:** `0.1.8` (engine label: `NPC Engine 1.0`)
- **Primary Module:** `npcSimulation.ts`
- **Status:** Active
- **Last Updated:** 2026-12-24

> **Maintenance Rule:** Whenever NPC Engine 1.0 changes, add a new version entry at the top of **Version History & Changelog** below (never delete old entries) and update the technical sections in the same turn as `changelog.md`.

## Overview

**NPC Engine 1.0** drives **30 persistent autonomous citizens** living across all 14 homes, workplaces, Central Square, Town Park, and outdoor sidewalks. Simulation state runs independently of camera visibility with staggered round-robin AI ticks (`5` citizens/tick) and capped pathfinding (`3` pathfinds/tick).

Citizens have seeded identities, ages, personalities, occupations, shifts, money, 4 dynamic needs (`hunger`, `energy`, `happiness`, `social`), mutual relationships, expressive articulated poses, outdoor street life, multi-floor indoor stair pathfinding, unique slot reservations, and solid bidirectional physics.

## File Map

| File | Responsibility |
| --- | --- |
| `npcTypes.ts` | Shared types: `NpcPersonality`, `NpcActivity`, `NpcPose`, `NpcAgent`, `NpcInspectorSnapshot`, `NpcSimMetrics` |
| `npcRoles.ts` | Occupation/shift definitions, names, appearance color palettes |
| `npcRoster.ts` | Deterministic generator creating 30 citizens, household assignments, workplaces, and initial relationships |
| `npcBrain.ts` | Utility AI scorer (`chooseNextDecision`) and need/wage progression (`applyNeedDrift`) |
| `npcSocial.ts` | Proximity recognition, mutual greetings, mood/social boosts, relationship upgrades (`acquaintance` → `friend` → `close_friend`) |
| `npcStreetLife.ts` | Outdoor bench seat slots, Central Square perimeter jog loop, Town Park pond/gazebo walk loop, facing chatting pair spots |
| `npcIndoorPath.ts` | Unique bed/desk/bench slot reservation registry + 3D multi-floor stair entry/exit waypoint builders |
| `npcNavigation.ts` | Destination resolution and combined outdoor BFS + indoor stair route planning (`planNpcPath`) |
| `npcNavMove.ts` | Continuous 3D waypoint steering, stair `y`/`floor` interpolation, doorway interior/exterior switching, arrival pose assignment |
| `npcPhysics.ts` | Solid Player ↔ NPC momentum pushing, counter-pushback, stumble/wake reactions, 2-pass NPC ↔ NPC separation, radial blast impulses |
| `npcPanic.ts` | Destruction panic trigger, happiness drop, building collapse eviction, flee waypoint routing, calm-down timer |
| `npcPoses.ts` | Expressive distance-LOD pose animator (`stand`, `walk`, `sleep`, `sit`, `work`, `eat`, `shop`, `chat`, `jog`, `stumble`, `flee`) |
| `npcModel.ts` | Shared-geometry articulated 3D citizen rig builder (`createNpcSharedGeos`, `createNpcRig`, `animateNpcRig`) |
| `npcRenderer.ts` | Three.js bridge syncing 30 rigs with frustum culling, interior visibility culling, and tap raycasting |
| `npcMetrics.ts` | Live activity, pose, relation, and physics overlap aggregator (`updateNpcMetrics`) |
| `npcSimulation.ts` | Central simulation manager (`createNpcSimulation`) |

## Key Behaviors & Constants

- **Population:** `30` citizens (`MAX_PATHFINDS_PER_TICK = 3`, `AI_BATCH_SIZE = 5`).
- **Physics (`npcPhysics.ts`):** `NPC_RADIUS = 0.36 m`, `NPC_MASS = 1.0`, `PLAYER_MASS = 1.35`, velocity cap `11 m/s`, exponential damping `exp(-6.5 * dt)`, 2-pass solid NPC ↔ NPC separation, wall/furniture clamping via `resolveCollision`. Hard shoves wake sleeping or seated citizens into `stumble`.
- **Street Life (`npcStreetLife.ts`):**
  - **Bench sitters:** 2 outward-facing seat slots per wooden bench with unique claiming.
  - **Joggers:** Sidewalk perimeter loop around Central Square (`1.85×` speed, forward lean).
  - **Park walkers:** Scenic loop around Town Park pond & gazebo (`0.78×` speed).
  - **Chatting pairs:** Facing pair spots in Central Square and Town Park.
- **Indoor Multi-Floor Routing (`npcIndoorPath.ts`):**
  - Sleeping citizens reserve unique beds and lie horizontally **on top of the mattress/blanket** (`floorTopY + 0.50 m`) with head toward the pillows (`-Z`).
  - Citizens walk through front doors, climb/descend stairs step-by-step across floors (`4` steps climbing, `3` exiting), and switch `locationKind` seamlessly when crossing door thresholds.
  - Slot claims are automatically pruned/released on panic, eviction, building collapse, or hard shove.
- **Animation LOD (`npcPoses.ts`):** Full limb & head animation `< 38 m`, simplified leg swing `38–75 m`, transform-only `> 75 m`. Frustum sphere radius `1.45 m` centered at `y + 0.85 m`.

## Public API (`NpcSimulation`)

- `npcs`, `metrics` (`totalNpcs`, `outdoorsCount`, `indoorsCount`, `movingCount`, `workingCount`, `sleepingCount`, `socializingCount`, `fleeingCount`, `sittingCount`, `joggingCount`, `stumblingCount`, `physicsOverlaps`, `decisionsMade`, `pathfindsRun`, `totalRelations`, `simCpuMs`)
- `step(gameSecondsDelta, realDtSec, timeOfDay01)`
- `stepPhysics(player, realDtSec, pvx?, pvz?)` → returns residual `overlaps`
- `pushNpc(id, vx, vz)` → applies stumble impulse directly
- `triggerPanic(x, z, radius, reason, severity?, evictedBuildingId?)` → returns count fleeing
- `getById(id)`, `getSnapshot(id)`, `listSummaries()`, `setNavGrid(grid)`

## Version History & Changelog

### 0.1.8 — 2026-12-24
- Added expressive articulated poses (`npcPoses.ts`): horizontal `sleep` on bed mattresses, `sit` on benches/chairs, `work` typing/operating desks & consoles, `eat`, `shop`, `chat`, `jog`, `stumble`, and `flee`.
- Added solid bidirectional physics (`npcPhysics.ts`): Player ↔ NPC push impulses, counter-pushback, stumble/wake reactions, wall/furniture clamping, 2-pass NPC ↔ NPC separation (`0` overlaps after settling), and blast knockback impulses.
- Upgraded multi-floor pathfinder (`npcIndoorPath.ts`, `npcNavigation.ts`, `npcNavMove.ts`) with smooth doorway crossing, step-by-step stair climbing/descending, and unique bed/desk/bench slot reservation registry.
- Added outdoor street life (`npcStreetLife.ts`, `npcBrain.ts`): bench sitters, chatting pairs, park walkers, and Central Square joggers; tuned daytime `jogScore` so joggers reliably appear across seeds.
- Split metrics into `npcMetrics.ts`, widened `npcRenderer.ts` frustum sphere to `1.45 m`, exposed `pushNpc()`, and added `sittingCount`, `joggingCount`, `stumblingCount`, and `physicsOverlaps` metrics.

### 0.1.7 — 2026-12-24
- Added `npcPanic.ts` connecting **Breakable Engine v1.0** destruction events to citizens: happiness drop, fleeing away from impacts, eviction from collapsed buildings, and skipping collapsed buildings in destination resolution (`npcNavigation.ts`).
- Added `flee` activity and `fleeingCount` metric.

### 0.1.6 — 2026-12-24
- Connected `npcNavigation.ts` to procedural furniture `activityAnchors` (`sleep`, `work`, `eat`, `shop`, `leisure`) so indoor citizens position beside real furnishings instead of random floor offsets.

### 0.1.5 — 2026-12-24
- Introduced **NPC Engine 1.0** with 30 persistent autonomous citizens (`npcTypes.ts`, `npcRoles.ts`, `npcRoster.ts`, `npcBrain.ts`, `npcNavigation.ts`, `npcSocial.ts`, `npcSimulation.ts`, `npcModel.ts`, `npcRenderer.ts`).
- Added staggered round-robin AI, capped BFS pathfinding, building entry/exit transitions, proximity social recognition, distance-LOD articulated 3D rigs, minimap dots, and tap-to-inspect profile cards.
