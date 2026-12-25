# Procedural Material & Texture System

- **Current Version:** `0.1.8`
- **Primary Modules:** `materialLib.ts`, `geoMerge.ts`
- **Status:** Active
- **Last Updated:** 2026-12-24

> **Maintenance Rule:** Whenever the Procedural Material & Texture System changes, add a new version entry at the top of **Version History & Changelog** below (never delete old entries) and update the technical sections in the same turn as `changelog.md`.

## Overview

The **Procedural Material & Texture System** generates 100% local `CanvasTexture` PBR maps at boot — zero external images, fonts, or network assets. It caches shared `MeshStandardMaterial` instances, updates night emissives with dirty checking, and normalizes/merges static `BufferGeometry` meshes to keep draw calls minimal.

## File Map

| File | Responsibility |
| --- | --- |
| `materialLib.ts` | Shared PBR material cache (`createMaterialLib`), bulb/switch shared materials, night emissive & blinking beacon updates (`updateNight`), disposal |
| `texSurfaces.ts` | Brick, plaster, stone, roof shingle, metal panel, and wood Canvas 2D textures |
| `texGround.ts` | Asphalt, sidewalk, cobblestone, and grass Canvas 2D textures |
| `texDetails.ts` | Lit/unlit window glass, striped awnings, hospital cross, hazard stripes, and lamp glow pool radial textures |
| `texSign.ts` | Custom fascia signage textures for all named town buildings |
| `geoMerge.ts` | `BufferGeometry` attribute normalization, transform baking (`prepGeo`), and multi-mesh merging (`buildMergedMesh`) |

## Key Features

- **Zero External Assets:** Every surface texture, window pane, sign, and glow pool is drawn locally onto offscreen `<canvas>` elements with anisotropy support.
- **Shared Reusable Materials:** Window glass panes, ceiling light bulbs (`bulbOn`/`bulbOff`), and switch levers (`switchLeverOn`/`switchLeverOff`) share single material instances across all 125 rooms.
- **Night Emissive Control:** `mats.updateNight(nightFactor, elapsedSec)` smoothly dims/brightens windows, street lamp bulbs, ground glow pools, signage, and the blinking GJ Electricity exhaust stack beacon. Passing `0` during a blackout cleanly shuts down all powered emissives.
- **Clean Disposal:** `mats.dispose()` disposes every allocated texture and material on unmount/reload.

## Version History & Changelog

### 0.1.8 — 2026-12-24
- No texture or material pipeline changes; continues serving all building, interior, furniture, and prop materials locally.

### 0.1.7 — 2026-12-24
- Driven with `powerOnline ? sky.nightFactor : 0` from `engine.ts` so permanent **GJ Electricity** blackouts extinguish powered street lamps, glow pools, lit windows, and signs immediately.

### 0.1.3 — 2026-12-24
- Added `geoMerge.ts` to merge static building, window, stair, ground, road, fence, and prop geometry (cutting draw calls by over `10×`).
- Replaced unique per-room bulb, switch plate/lever, and window glass materials with shared cache instances and added dirty-checking to night emissive updates.

### 0.1.0 — 2026-12-23
- Created `materialLib.ts`, `texSurfaces.ts`, `texGround.ts`, `texDetails.ts`, and `texSign.ts` with fully local procedural Canvas 2D textures for all town surfaces and signage.
