# Player Controller System

- **Current Version:** `0.1.8`
- **Primary Module:** `playerController.ts`
- **Status:** Active
- **Last Updated:** 2026-12-24

> **Maintenance Rule:** Whenever the Player Controller System changes, add a new version entry at the top of **Version History & Changelog** below (never delete old entries) and update the technical sections in the same turn as `changelog.md`.

## Overview

The **Player Controller System** manages the first-person SimGod avatar state: keyboard (`WASD` / Arrows / `Shift` jog) and mobile virtual joystick movement, pointer look rotation (`yaw`, clamped `pitch`), head bobbing, smooth multi-floor stair elevation stepping, and nearest exterior door lookup.

## File Map

| File | Responsibility |
| --- | --- |
| `playerController.ts` | `createPlayer`, `applyLookDelta`, `stepPlayer`, `getNearestDoor`, and constants (`EYE_HEIGHT`, `WALK_SPEED`, `JOG_SPEED`) |

## Key Constants & State

- **`EYE_HEIGHT`:** `1.66 m` above `player.y`
- **`WALK_SPEED`:** `5.0 m/s`
- **`JOG_SPEED`:** `8.0 m/s` (hold `ShiftLeft` / `ShiftRight`)
- **Look pitch clamp:** `[-1.28, +1.28] rad`, default sensitivity `0.0046`
- **State (`PlayerState`):** `x`, `y`, `z`, `floor`, `yaw`, `pitch`, `joyX`, `joyY`, `bobPhase`, `keys`

## Interactions

- Calls `resolveCollision` (`collision.ts`) for horizontal sliding movement.
- Calls `sampleFloorY` (`floorHeight.ts`) for smooth stair and floor elevation interpolation (`dt * 16`).
- Participates in solid bidirectional collisions with citizens inside `npcSim.stepPhysics(player, dt)` (`npcPhysics.ts`) — moving into citizens pushes them with momentum while gently pushing the player back.

## Version History & Changelog

### 0.1.8 — 2026-12-24
- Connected player movement velocity (derived frame-to-frame inside `npcSim.stepPhysics`) to solid bidirectional Player ↔ NPC pushing and counter-pushback.
- Aligned ground-floor entry height (`0.10 m`) with `buildingMetrics.ts` (`GROUND_FLOOR_Y`).

### 0.1.2 — 2026-12-23
- Added smooth multi-floor stair elevation tracking via `sampleFloorY` and `floor` state on `PlayerState`.

### 0.1.0 — 2026-12-23
- Created `playerController.ts` with `createPlayer`, `applyLookDelta`, `stepPlayer`, `getNearestDoor`, desktop keyboard controls, virtual joystick support, and head bobbing.
