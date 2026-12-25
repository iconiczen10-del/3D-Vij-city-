# UI, HUD & Viewport System

- **Current Version:** `0.1.8`
- **Primary Modules:** `App.tsx`, `HudTopBar.tsx`, `HudOverlays.tsx`
- **Status:** Active
- **Last Updated:** 2026-12-24

> **Maintenance Rule:** Whenever the UI, HUD & Viewport System changes, add a new version entry at the top of **Version History & Changelog** below (never delete old entries) and update the technical sections in the same turn as `changelog.md`.

## Overview

The **UI, HUD & Viewport System** hosts the full-viewport WebGL canvas, mobile fullscreen landscape start experience, portrait-mode pause gate, safe-area inset HUD layout, multi-touch look & joystick controls, live 2D Canvas minimap, citizen profile card, God-mode destruction toolbar, and optional Render Engine telemetry overlay.

UI avoids `backdrop-filter` / `backdrop-blur` over WebGL to preserve smooth mobile GPU frame rates.

## File Map

| File | Responsibility |
| --- | --- |
| `App.tsx` | Full-viewport canvas host, URL config (`?seed`, `?headless`, `?renderDebug`), pointer look/tap raycast, HUD layout |
| `main.tsx` | React root mount |
| `index.css` | Tailwind CSS import and `.hud-safe` safe-area inset rules |
| `StartOverlay.tsx` | "Tap to play" fullscreen landscape entry, portrait "Rotate your phone" overlay, fullscreen restore button |
| `useViewportState.ts` | Tracks portrait orientation and fullscreen changes, syncing `orientationPaused` on the engine |
| `HudTopBar.tsx` | Time/phase/day/speed/pause controls, FPS counter, Settings popover (quality, seed loader, render stats toggle) |
| `HudOverlays.tsx` | Contextual door/switch buttons, nameplate & inspection captions, blackout notice, WebGL context-lost banner |
| `NpcInspector.tsx` | Compact citizen profile card (identity, activity, location, funds, 4 need bars, top 2 relationships) |
| `ToolBar.tsx` | 3-button God-mode switcher (`Hand · Hammer · Force`) |
| `RenderDebugOverlay.tsx` | Optional Render Engine v1.0 telemetry panel (off by default; `?renderDebug` or `F3`) |
| `Joystick.tsx` | Multi-touch virtual movement joystick |
| `minimap.ts` | 2D Canvas live town minimap showing roads, buildings, player arrow, and outdoor citizen dots |

## Activity Labels (`NpcInspector.tsx`)

Friendly UI labels map internal activity values:
- `sit_bench` → `Sitting on bench`
- `park_walk` → `Park walk`
- `jog` → `Jogging`
- `stumble` → `Stumbled`
- All other activities display capitalized (`sleep`, `work`, `eat`, `shop`, `socialize`, `commute`, `flee`, `idle`).

## Version History & Changelog

### 0.1.8 — 2026-12-24
- Updated `NpcInspector.tsx` to format `sit_bench`, `park_walk`, `jog`, and `stumble` into clear labels.
- Compacted `parseUrlConfig` in `App.tsx` cleanly to stay under 150 lines.

### 0.1.7 — 2026-12-24
- Added `ToolBar.tsx` (`Hand · Hammer · Force`) in bottom-right HUD safe area.
- Added quiet blackout status notice inside `HudOverlays.tsx` when GJ Electricity goes offline.

### 0.1.6 — 2026-12-24
- Added lightweight tap-to-inspect furniture caption inside `HudOverlays.tsx`.

### 0.1.5 — 2026-12-24
- Added `NpcInspector.tsx` citizen profile card and outdoor citizen dots on the 2D minimap (`minimap.ts`).

### 0.1.4 — 2026-12-24
- Added `RenderDebugOverlay.tsx` toggled by `?renderDebug`, `F3`, or the Settings popover in `HudTopBar.tsx`.

### 0.1.2 — 2026-12-23
- Added `StartOverlay.tsx`, `useViewportState.ts`, safe-area inset styling (`index.css`), and contextual door/light switch buttons in `HudOverlays.tsx`.

### 0.1.0 — 2026-12-23
- Built initial `App.tsx`, `main.tsx`, `index.css`, `HudTopBar.tsx`, `HudOverlays.tsx`, `Joystick.tsx`, and `minimap.ts` with multi-touch mobile controls, seed loader, and quality selector.
