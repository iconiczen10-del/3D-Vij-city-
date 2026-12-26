# Sky & Day/Night Lighting System

- **Current Version:** `0.5.0`
- **Primary Module:** `skySystem.ts`
- **Status:** Active
- **Last Updated:** 2026-12-25

> **Maintenance Rule:** Whenever the Sky & Day/Night Lighting System changes, add a new version entry at the top of **Version History & Changelog** below (never delete old entries) and update the technical sections in the same turn as `changelog.md`.

## Overview

The **Sky & Day/Night Lighting System** renders the dynamic GLSL sky dome, sun and moon arc, twinkling star field, horizon fog, ambient hemisphere light, and directional shadow-casting sunlight across a continuous 12-minute game day (`DAY_DURATION_SECONDS = 720`).

It exposes `nightFactor` (`0` = bright day, `1` = full night) so **Town Engine**, **Material Library**, and **Interior Runtime** synchronize lit windows, street lamps, glow pools, fascia signs, and room light intensity seamlessly.

## File Map

| File | Responsibility |
| --- | --- |
| `skySystem.ts` | GLSL sky dome shader, sun/moon arc, twinkling stars, hemisphere & directional lights, fog, shadow-dirty detection |

## Key Features

- **Day/Night Cycle:** Driven by `timeOfDay01 = timeSeconds / 720` (`1x` / `5x` / `20x` / `60x` speed or paused).
- **Shadow Dirty Checking:** `sky.update(timeOfDay01)` returns `boolean` (`sunMoved`) so directional shadow maps only re-render when the sun actually moves, quality changes, time jumps, or the town regenerates.
- **Shadow Quality:** `setShadowQuality(enabled, mapSize)` (`1024` on medium, `2048` on high, disabled on low or SoftGL).
- **Blackout Integration:** When GJ Electricity is offline, `engine.ts` passes `0` instead of `sky.nightFactor` to `mats.updateNight(...)` and `interior.update(...)` while the sky dome, stars, and moon continue cycling normally.

## Version History & Changelog

### 0.5.0 — 2026-12-25
- Added cool non-shadow-casting `rimLight` fill so shaded building facades retain architectural form.
- Tightened directional sun shadow frustum (`d = 72 m`) and recentered `sunLight.target` on the active player position snapped to `4 m` grid increments so shadows cover the East expansion without swimming.
- Expanded `sky.update()` dirty-check trigger to detect sun angle, snapped focus, and overcast changes (`>= 0.12`).

### 0.1.8 — 2026-12-24
- No changes to sky dome or shadow arc; continues driving day/night lighting across updated building interiors and outdoor street life.

### 0.1.7 — 2026-12-24
- Decoupled artificial night lighting from natural sky `nightFactor`: town-wide blackout keeps the sky/moon/stars normal while turning off lamps, windows, signs, and room lights.

### 0.1.3 — 2026-12-24
- Added dirty-checking to sky color updates and shadow-moved reporting (`sunMoved`) so directional shadows do not re-render redundantly every frame.

### 0.1.0 — 2026-12-23
- Created `skySystem.ts` with GLSL day/night sky dome, sun/moon arc, twinkling stars, fog, ambient hemisphere light, and directional shadow-casting sunlight.
