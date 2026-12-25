<!-- hh3_architecture.md — Development architecture specification and flat-root module map for Vij Town (v0.4.0) -->
# HH3 ARCHITECTURE — Version 1.0

Internal development documentation only. Do not expose HH3 terminology, rules, or methodology details in end-user UI, help screens, about pages, logs, or error messages.

## Philosophy
Build software that is **fast, modern, powerful, local, clean, and real** — freedom with discipline.

- **One hard limit**: 150 lines or fewer per source file (`index.html` and `changelog.md` exempt).
- **Everything else**: Use whichever local technology delivers the best performance, reliability, and quality for the workload.

## Core Rules

### 1. Fastest & Most Modern Local Technology
Choose technology based on performance, capability, browser support, reliability, and maintainability:
- UI & controls: HTML, CSS, DOM (React + Tailwind CSS)
- 3D rendering: WebGL / Three.js
- 2D overlays & textures: Canvas 2D (`CanvasTexture` + minimap)
- Heavy computation (when needed): Web Workers / WebAssembly
- Audio (when needed): Web Audio API
- Local structured storage (when needed): IndexedDB / `localStorage`

### 2. Fully Local Only
The application must run without external network access.
- **Required**: All code, dependencies, libraries, assets, procedural textures, fonts, data, and config bundled locally.
- **Prohibited**: `fetch()`, `XMLHttpRequest`, Axios, remote REST/GraphQL/WebSockets, external CDNs, remote fonts/images/scripts/data.

### 3. Structural Rules
- **150-line hard cap**: If a file exceeds 150 lines, split it by responsibility. Never minify, compress, remove meaningful whitespace, or obfuscate to bypass the cap.
- **One file = one job**: Every file has a single clear responsibility and a descriptive filename.
- **File header comment**: Every source file begins with a short comment naming the file and its job.
- **Flat project root**: All project source files live directly at the root directory (no nested source folders).

### 4. Quality & Performance Rules
- **Real functionality only**: No fake buttons, dead controls, fake settings, fake loaders, or placeholder UI.
- **Realistic behavior**: Immediate feedback, consistent state, predictable navigation, proper error handling.
- **Performance-aware design**: Minimize draw calls, DOM churn, allocations, timers, GC pressure, and redundant calculations.

### 5. Documentation & Versioning Rules
- **Additive `changelog.md`**: Always prepend new version entries at the top with version number, date, and changes. Never delete, merge, or rewrite old entries (`changelog.md` is exempt from the 150-line cap).
- **Global version sync**: Keep the version synced across `version.ts`, `package.json`, `metadata.json`, `index.html`, `AI-PLAY.md`, and `changelog.md`.

---

## Vij Town Project Architecture (`v0.4.0`)

### Entry, UI & Viewport
- `index.html` — HTML entry point, viewport meta, safe-area config (exempt from 150-line cap).
- `main.tsx` — React root mount.
- `index.css` — Tailwind CSS import and safe-area utility classes.
- `App.tsx` — Canvas host, fullscreen landscape start, pointer look/tap raycast, HUD layout.
- `StartOverlay.tsx` — "Tap to play" fullscreen landscape entry, rotate warning, fullscreen restore button.
- `useViewportState.ts` — Portrait orientation and fullscreen change tracking.
- `HudTopBar.tsx` — Time/speed/pause bar, FPS counter, Settings popover, Render stats toggle.
- `HudOverlays.tsx` — Contextual door/light action buttons, nameplate caption, WebGL context-lost notice.
- `NpcInspector.tsx` — Compact citizen profile card shown when tapping any citizen.
- `RenderDebugOverlay.tsx` — Optional Render Engine v1.0 telemetry overlay (off by default; `?renderDebug` or `F3`).
- `Joystick.tsx` — Multi-touch virtual movement joystick.
- `minimap.ts` — 2D Canvas live town minimap renderer with outdoor citizen dots.

### Core Config, State & Town Generation
- `version.ts` — Single source of truth (`APP_NAME`, `APP_VERSION = '0.4.0'`, `DAY_DURATION_SECONDS`, `DEFAULT_SEED`).
- `types.ts` — Shared TypeScript interfaces for town layout, buildings, colliders, and HUD snapshots.
- `rng.ts` — Seeded deterministic PRNG.
- `townConfig.ts` — Road grid, square, park, and yard layout constants.
- `townExpansionConfig.ts` — East expansion roads, Municipal District (`vmc_hq`, `vmc_pwd`), 3 new shops, 6 new homes, Market Plaza, East Park, field sites, and signs.
- `buildingCatalog.ts` — Specifications for original 22 buildings (extended to 33 total with 51 resident slots).
- `townFacing.ts` — Building facing and front-door coordinate helpers.
- `townExtras.ts` — Deterministic tree, lamp, bench, and flower placement.
- `townLayout.ts` — Seeded town plan generator and collider registry.

### Interiors, Collision & Player
- `interiorTypes.ts` — Data types for rooms, walls, openings, cutouts, stairs, and doors.
- `interiorRooms.ts` — Seed-varied room partition templates for homes.
- `interiorCivicRooms.ts` — Room layouts for Vij Mart, Bank, School, Hospital, Offices, and GJ Electricity.
- `interiorVmcRooms.ts` — Room layouts for Vij Municipal Corp. HQ (2 floors) and Public Works Dept. (1 floor).
- `interiorBuilder.ts` — Wall segments, window/door openings, multi-floor stairs, and slab cutouts.
- `floorHeight.ts` — Multi-floor world/local transforms, stair elevation sampling, interior wall collision.
- `collision.ts` — Sliding collision against outdoor props, hollow shells, interior walls, and closed doors.
- `pathfinder.ts` — Grid BFS navigation for automated testing.
- `playerController.ts` — First-person movement, joystick/keyboard input, look deltas, nearest door lookup.
- `interiorCull.ts` — Dynamic interior visibility culling (inside, open doors, closest 2 in view).
- `interiorRuntime.ts` — Door swing animation, shared-material light switches, PointLight pool, tap raycasting.
- `interiorCheck.ts` — Reachability, door-open, and furniture clearance verification across all buildings and rooms.
- `furnitureTypes.ts`, `furnitureHome.ts`, `furnitureCivic.ts`, `furnitureVmc.ts`, `furniturePlanner.ts` — Contracts, residential/civic/municipal room layouts, and exclusion-zone planner reserving doors, switches, and stairs.
- `furnitureMeshHome.ts`, `furnitureMeshCivic.ts`, `furnitureBuilder.ts` — Composite multi-part procedural furnishings merged by material inside cullable interiors with tap inspection.

### NPC Engine 1.0 (Decoupled Citizen Simulation & Rendering)
- `npcTypes.ts`, `npcRoles.ts`, `npcRoster.ts` — Contracts, role/palette tables, and deterministic generator for 50 persistent citizens (original 30 preserved + 20 expansion/VMC citizens), households, and initial relationships.
- `npcBrain.ts`, `npcSocial.ts`, `npcPanic.ts` — Utility AI decision brain, need progression, proximity chats, panic fleeing, and collapse eviction.
- `npcNavigation.ts`, `npcSimulation.ts` — Pathfinder-backed travel, building entry/exit, staggered AI ticks, and simulation metrics.
- `npcModel.ts`, `npcRenderer.ts` — Shared-geometry articulated 3D citizen rigs, animation LOD, frustum/interior culling bridge, and tap raycasting.
- `vmcTypes.ts`, `vmcEconomyRecords.ts`, `vmcEconomy.ts`, `vmcSimulation.ts`, `VmcPanel.tsx` — Independent Vij Municipal Corporation treasury (`vmc_treasury` via `vij_bank`), property taxes, permits, payroll, maintenance/waste field rounds, citizen service visits, and top-bar VMC popover.
- `supplyTypes.ts`, `supplyAnchors.ts`, `supplyWorkers.ts`, `supplySteps.ts`, `supplyChain.ts` — Data-driven Food Pack supply chain linking Vij Industries and Vij Mart with shift/need/rain/panic/collapse guardrails, 4-hour raw supplier orders, exact conservation checks, and insolvency chaos.
- `supplyVisuals.ts`, `SupplyPanel.tsx` — 3D gate/workbench/dock/carried crates, dynamic Mart shelf fill, and compact top-bar Supply popover.
- `calendarSystem.ts`, `weatherSystem.ts`, `weatherVisuals.ts`, `CalendarWeatherPanels.tsx` — 40-day seasonal calendar, deterministic temperate weather, rain/clouds/puddles/lightning, and Calendar/Weather/SimGod popovers.
- `livedInWorld.ts`, `townLife.ts`, `trafficSystem.ts`, `townAudio.ts` — Soft painted shadows, street clutter, home wealth details, birds, stray pets, smoke, falling leaves, road traffic with bus stops, and procedural spatial soundscape.

### Breakable Engine v1.0 (Destruction, Debris, Audio & Collapses)
- `breakableTypes.ts`, `breakableAudio.ts` — Tool/target/event contracts, debris palettes, and procedural local Web Audio impact/collapse synthesizer.
- `dustPool.ts`, `debrisPool.ts` — Pre-allocated `InstancedMesh` debris chunk pool (`320`), dust puff pool (`64`), and shockwave ring.
- `rubbleBuilder.ts`, `buildingCollapse.ts` — Building integrity (`100 -> 0`), damage shake, pivot-compensated tilt/sink collapse, and permanent rubble mounds.
- `breakableProps.ts`, `breakableActions.ts`, `breakableEngine.ts` — Outdoor instanced prop/landmark hiding, furniture/door/light breaking, GJ Electricity blackout, and central impact resolver.
- `ToolBar.tsx`, `headlessBreakable.ts` — Compact 3-button God-mode switcher (`Hand · Hammer · Force`) and headless destruction test hooks.

### 3D Rendering, Procedural Textures & Render Engine v1.0
- `engineRender.ts`, `engineHud.ts`, `engine.ts` — WebGL setup, HUD snapshot builder, Render Engine v1.0 & NPE 1.0 loop.
- `renderEngine.ts` — Render Engine v1.0 central controller coordinating culling, instancing, interiors, and stats.
- `frustumCullingManager.ts` — Custom 6-plane frustum culling with spatial grid bucketing and zero-GC updates.
- `occlusionCullingManager.ts` — Conservative angular-wedge occlusion culling with height projection and hysteresis.
- `instancedRenderingManager.ts` — `THREE.InstancedMesh` batching, per-instance transforms, and visibility toggles.
- `renderStats.ts` — Zero-allocation frame, draw-call, triangle, instancing, and culling CPU metrics.
- `geoMerge.ts` — BufferGeometry normalization, transforms, and merging helper.
- `skySystem.ts` — GLSL day/night sky dome, sun/moon arc, stars, horizon fog, shadow-dirty detection.
- `texGround.ts`, `texSurfaces.ts`, `texDetails.ts`, `texSign.ts` — Procedural Canvas textures and building fascia signs.
- `materialLib.ts` — Shared PBR material cache and night emissive updates.
- `buildGround.ts` — Terrain, hills, merged roads, markings, crosswalks, walkways, square, pond, yard pad.
- `buildWallOpening.ts`, `buildInteriorMesh.ts`, `buildInteriorProps.ts` — Punched shells, merged interiors, hinged doors, switches.
- `buildRoofs.ts`, `buildOpenings.ts`, `buildHomes.ts`, `buildCivic.ts`, `buildCommercial.ts`, `buildPowerPlant.ts`, `buildVmc.ts`, `buildExpansionWorld.ts` — Building exteriors, VMC HQ & PWD, expansion shops, Market Plaza, East Park, parking bays, signs, waste bins, and fenced gas plant yard.
- `buildTrees.ts`, `buildProps.ts`, `buildWorld.ts` — Instanced vegetation/lamps/benches/flowers/shrubs and grouped town assembly.

### Headless Verification & Build
- `headlessChecks.ts` — Overlap, reachability, interior, door, and stuck-spot verification.
- `headlessExpansion.ts` — VMC treasury, road connectivity, 33-building overlap, and 50-citizen expansion checks.
- `headlessActions.ts` — `enter`, `exit`, `openDoor`, `closeDoor`, `switchLight` automation actions.
- `headlessApi.ts` — Exposes `window.game` when `?headless` is present.
- `AI-PLAY.md` — Automated tester guide.
- `vite.config.ts` — Vite build config with `base: '/3D-Vij-city-/'` for GitHub Pages.
- `.github/workflows/deploy.yml` — Automated GitHub Pages build and deploy on push to `main`.
