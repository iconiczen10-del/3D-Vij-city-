# Vij Town — Engine & System Documentation Index (`v0.11.0`)

Central documentation hub for **Vij Town**, its connected **Imperial City Foundation**, and all engines and supporting systems.

## Documentation & Changelog Rule

- **Additive version history:** Always prepend new version entries at the top of each affected document's **Version History & Changelog** section (never delete, merge, or rewrite old entries).
- **Update together with `changelog.md`:** Whenever a release modifies an engine or system, update:
  1. `changelog.md` (project-wide release notes)
  2. Each affected engine or system `.md` file below (both its **Current Version** / technical docs and its **Version History & Changelog**)
  3. Global version references (`version.ts`, `package.json`, `metadata.json`, `index.html`, `AI-PLAY.md`, and this index)

## Project-Wide Docs

- [`changelog.md`](./changelog.md) — Cumulative project changelog (`0.1.0` → `0.11.0`)
- [`AI-PLAY.md`](./AI-PLAY.md) — Automated headless testing guide (`window.game`, including `imperialCheck()`)
- **Scenic Imperial Highway (`v0.11.0`):** `imperialConfig.ts` (bounds, S-bend curve helpers `highwayCenterX`/`highwaySlopeDXDZ`/`highwayYaw`, pond config), `buildImperialHighway.ts` (48-segment curved road, shoulders, markings, guardrails), `highwayFarms.ts` (fields, crops, fences, hay bales, roadside stall), `highwayPond.ts` (pond, reeds, lily pads, timber bridge), `highwayScenery.ts` (distant hills, mixed seasonal groves, switch screen, gate avenue, swaying grass, wildflowers), `highwayProps.ts` (welcome/distance signs, streetlights), `highwayLife.ts` (circling birds), `highwayAudio.ts` (wind/birds/pond ambience), `buildImperialWorld.ts`, `mapImperialLayer.ts`, `minimap.ts` (95 m zoom + edge city arrow), `imperialCheck.ts`.

## 4 Main Engines

| Engine | Document | Current Version | Primary Module |
| --- | --- | --- | --- |
| Town Engine | [`town-engine.md`](./town-engine.md) | `0.6.0` | `engine.ts` |
| Render Engine v2.0 | [`render-engine.md`](./render-engine.md) | `0.5.0` | `renderEngine.ts` |
| NPC Engine 1.0 | [`npc-engine.md`](./npc-engine.md) | `0.1.8` | `npcSimulation.ts` |
| Breakable Engine v1.0 | [`breakable-engine.md`](./breakable-engine.md) | `0.1.8` | `breakableEngine.ts` |

## 10 Core Supporting Systems

| System | Document | Current Version | Primary Module(s) |
| --- | --- | --- | --- |
| World & Town Generation | [`world-generation-system.md`](./world-generation-system.md) | `0.1.8` | `townLayout.ts` |
| Building & Interior Generation | [`building-interior-system.md`](./building-interior-system.md) | `0.1.8` | `interiorBuilder.ts`, `buildingMetrics.ts`, `buildWorld.ts` |
| Procedural Furniture | [`furniture-system.md`](./furniture-system.md) | `0.1.8` | `furniturePlanner.ts`, `furnitureBuilder.ts` |
| Interior Runtime | [`interior-runtime-system.md`](./interior-runtime-system.md) | `0.1.8` | `interiorRuntime.ts` |
| Sky & Day/Night Lighting | [`sky-lighting-system.md`](./sky-lighting-system.md) | `0.1.8` | `skySystem.ts` |
| Procedural Material & Texture | [`material-texture-system.md`](./material-texture-system.md) | `0.1.8` | `materialLib.ts`, `geoMerge.ts` |
| Collision & Navigation | [`collision-navigation-system.md`](./collision-navigation-system.md) | `0.1.8` | `collision.ts`, `floorHeight.ts`, `pathfinder.ts` |
| Player Controller | [`player-controller-system.md`](./player-controller-system.md) | `0.1.8` | `playerController.ts` |
| UI, HUD & Viewport | [`ui-hud-viewport-system.md`](./ui-hud-viewport-system.md) | `0.6.0` | `App.tsx`, `HudTopBar.tsx`, `HudOverlays.tsx`, `TownMapModal.tsx` |
| Headless Automation & Verification | [`headless-verification-system.md`](./headless-verification-system.md) | `0.1.8` | `headlessApi.ts`, `headlessChecks.ts`, `buildingGeometryCheck.ts` |

## Version Sync Checklist

When bumping from `vX.Y.Z` to the next version:
1. Update `version.ts`, `package.json`, `metadata.json`, `index.html`, `AI-PLAY.md`, and `DOCS.md`.
2. Prepend the release summary at the top of `changelog.md`.
3. Update every touched engine/system `.md` doc (both technical details and **Version History & Changelog** top entry).
4. Verify all source files stay `<= 150` lines (all `.md` files and `index.html` exempt).
