# Vij Town — Changelog

> **Current Release:** `v0.11.0` (2026-12-28) · **Scope:** Scenic Imperial Highway (Bus-friendly 3 m S-bend two-lane road, shoulders, lane markings, welcome/distance signs, night streetlights; ordered farms, split-rail fences, hay bales, roadside stall, pond with arched timber bridge, wildflower meadows, seasonal mixed tree groves, gate avenue, distant hills, circling birds, swaying grass, and nature audio; tight 95 m zoomed minimap with edge arrow; soft peach-gold dawn 05:30–07:00; `hiddenHq` check fix)
>
> **Quick Jump:** [Version Index](#version-index) · [Documentation](#engine--system-documentation) · [Release Template](#future-release-format) · [Latest Release (`0.11.0`)](#0110--2026-12-28)

A complete, chronological record of changes to **Vij Town**, written for both **players** (what is new, improved, or fixed in the town) and **developers / testers** (affected engines, systems, and source modules).

All historical entries below (`0.1.0` → `0.11.0`) are preserved permanently in reverse chronological order.

---

## Version Index

| Version | Date | Primary Focus | Key Engines & Systems |
| --- | --- | --- | --- |
| [`0.11.0`](#0110--2026-12-28) | 2026-12-28 | Scenic Imperial Highway: bus-friendly 3 m S-bend, farms/stall/pond/bridge/meadows/groves/hills, birds & nature audio, 95 m minimap with edge arrow, soft dawn sunrise & `hiddenHq` fix | Highway, Sky, Maps, Audio, Checks |
| [`0.10.0`](#0100--2026-12-28) | 2026-12-28 | Imperial City Foundation: connected 3-area boundaries, north gate & highway, stone-walled 100×100 m city, fixed roads & square, zone swap with tree screen, map updates & `imperialCheck()` | World Gen, Zones, Collision, Pathfinder, Maps |
| [`0.9.0`](#090--2026-12-26) | 2026-12-26 | Vij Mega Update: locked border & route minimap, phone UI, High glass, 50/25 jobs, Vij Motors & fuel, Transport 1.0, NPC Brain 2.0, 4-over cricket & HQ dome/bat tower | Transport 1.0, NPC 2.0, Cricket, Render, UI |
| [`0.8.1`](#081--2026-12-26) | 2026-12-26 | Cricket Engine 1.1: real match-day timetable, readiness gate, ticket queue, cricket poses/kits, real routes & audit checks | Cricket 1.1, NPC 1.0, Headless |
| [`0.8.0`](#080--2026-12-26) | 2026-12-26 | Render Engine 3.0: profiler splits, Town/Stadium zones, block merging, painted-window shells, instanced crowd & benchmark | Render 3.0, LOD, UI, Headless |
| [`0.7.3`](#073--2026-12-26) | 2026-12-26 | Cricket Engine Milestone 2 complete: 3D ball physics, live bat/bowl UI, Vij Bank debt, Coach AI & IndexedDB archive | Cricket 1.3, Economy, Supercomputer, UI |
| [`0.7.2`](#072--2026-12-25) | 2026-12-25 | Live Cricket Match Engine (ball-by-ball, crowd AI, records), NPC Brain match-day update & sky dome fix | Cricket 1.2, NPC Brain, Sky |
| [`0.7.1`](#071--2026-12-25) | 2026-12-25 | Cricket Engine 1.1: removed stadium mountain, real stand/wall/prop physics & furnished booths | Cricket 1.1, Collision, World Gen |
| [`0.7.0`](#070--2026-12-25) | 2026-12-25 | Cricket Engine 1.0 Milestone 1: 100-seat Stadium, 2-floor Board HQ, 75 citizens, Town Map | Cricket 1.0, World Gen, NPC 1.0, Map |
| [`0.6.0`](#060--2026-12-25) | 2026-12-25 | Clickable light-theme Town Map & HUD transparency/size/hide settings | UI & HUD, Town Engine, Traffic |
| [`0.5.0`](#050--2026-12-25) | 2026-12-25 | Render Engine v2.0 (native DPR, spatial grid, LOD, dirty-checked shadows, 30/60 FPS) | Render v2.0, Town Engine, UI & HUD |
| [`0.4.0`](#040--2026-12-25) | 2026-12-25 | Vij Municipal Corporation (VMC), East district expansion (33 buildings, 50 citizens) | World Gen, Interiors, NPC 1.0, UI |
| [`0.3.0`](#030--2026-12-25) | 2026-12-25 | Varied building details & weathering; expanded animated vehicle fleet | Building & Interior, Traffic, Materials |
| [`0.2.1`](#021--2026-12-25) | 2026-12-25 | Food Pack supply chain, doorway/timer/meal simulation fixes | NPC 1.0, Supply Chain, UI, Headless |
| [`0.2.0`](#020--2026-12-24) | 2026-12-24 | 40-day seasonal calendar, dynamic weather, ambient life, traffic & spatial audio | Calendar, Weather, Audio, Sky, Interior Cull |
| [`0.1.8`](#018--2026-12-24) | 2026-12-24 | Expressive citizen poses, solid physics, multi-floor paths & geometry fixes | NPC 1.0, Building & Interior, Verification |
| [`0.1.7`](#017--2026-12-24) | 2026-12-24 | Breakable Engine v1.0, full building collapse, debris & town blackout | Breakable v1.0, NPC 1.0, Audio, UI |
| [`0.1.6`](#016--2026-12-24) | 2026-12-24 | Procedural furniture across all 125 rooms & tap-to-inspect captions | Furniture, Collision, NPC 1.0 |
| [`0.1.5`](#015--2026-12-24) | 2026-12-24 | NPC Engine 1.0 with 30 autonomous citizens, Utility AI & relationships | NPC 1.0, UI & HUD, Headless |
| [`0.1.4`](#014--2026-12-24) | 2026-12-24 | Render Engine v1.0 (frustum/occlusion culling, instancing, F3 debug overlay) | Render Engine, UI & HUD, Headless |
| [`0.1.3`](#013--2026-12-24) | 2026-12-24 | Dynamic interior culling, static geometry merging & shadow dirty-checking | Interior Runtime, Materials, Render |
| [`0.1.2`](#012--2026-12-23) | 2026-12-23 | Fullscreen landscape UX, safe-area HUD, enterable buildings, doors & lights | Interiors, UI & HUD, Headless |
| [`0.1.1`](#011--2026-12-23) | 2026-12-23 | GitHub Pages CI deployment & Vite base path compatibility | Build & Deployment |
| [`0.1.0`](#010--2026-12-23) | 2026-12-23 | Initial playable 3D town (22 buildings, sky cycle, controls, headless API) | Town Engine, World Gen, Controls |

---

## Engine & System Documentation

### Project Guides
- [`DOCS.md`](./DOCS.md) — Central documentation hub & version sync checklist
- [`AI-PLAY.md`](./AI-PLAY.md) — Automated headless testing guide (`window.game` API)

### 4 Main Engines

| Engine | Doc | Primary Module | Version |
| --- | --- | --- | --- |
| Town Engine | [`town-engine.md`](./town-engine.md) | `engine.ts` | `0.6.0` |
| Render Engine v2.0 | [`render-engine.md`](./render-engine.md) | `renderEngine.ts` | `0.5.0` |
| NPC Engine 1.0 | [`npc-engine.md`](./npc-engine.md) | `npcSimulation.ts` | `0.1.8` |
| Breakable Engine v1.0 | [`breakable-engine.md`](./breakable-engine.md) | `breakableEngine.ts` | `0.1.8` |
| Cricket Engine 1.1 | [`cricket-engine.md`](./cricket-engine.md) | `buildCricketStadium.ts`, `buildStadiumBoothInterior.ts`, `floorHeight.ts` | `0.7.1` |

### 10 Core Supporting Systems

| System | Doc | Primary Module(s) |
| --- | --- | --- |
| World & Town Generation | [`world-generation-system.md`](./world-generation-system.md) | `townLayout.ts` |
| Building & Interior Generation | [`building-interior-system.md`](./building-interior-system.md) | `interiorBuilder.ts`, `buildingMetrics.ts`, `buildWorld.ts` |
| Procedural Furniture | [`furniture-system.md`](./furniture-system.md) | `furniturePlanner.ts`, `furnitureBuilder.ts` |
| Interior Runtime | [`interior-runtime-system.md`](./interior-runtime-system.md) | `interiorRuntime.ts` |
| Sky & Day/Night Lighting | [`sky-lighting-system.md`](./sky-lighting-system.md) | `skySystem.ts` |
| Procedural Material & Texture | [`material-texture-system.md`](./material-texture-system.md) | `materialLib.ts`, `geoMerge.ts` |
| Collision & Navigation | [`collision-navigation-system.md`](./collision-navigation-system.md) | `collision.ts`, `floorHeight.ts`, `pathfinder.ts` |
| Player Controller | [`player-controller-system.md`](./player-controller-system.md) | `playerController.ts` |
| UI, HUD & Viewport | [`ui-hud-viewport-system.md`](./ui-hud-viewport-system.md) | `App.tsx`, `HudTopBar.tsx`, `HudOverlays.tsx`, `TownMapModal.tsx` |
| Headless Automation & Verification | [`headless-verification-system.md`](./headless-verification-system.md) | `headlessApi.ts`, `headlessChecks.ts`, `buildingGeometryCheck.ts` |

---

## Future Release Format

<details>
<summary><strong>Copy-paste template for new releases (<code>0.6.1+</code>)</strong></summary>

Every new release entry is **prepended** at the top of Release History (never delete, merge, or rewrite past entries). Lead each bullet with a **plain-language player summary**, followed by affected files or systems in parentheses for developers:

```markdown
## X.Y.Z — YYYY-MM-DD

### Added
- **Feature name:** Plain-language summary of what players can see or do (`moduleA.ts`, `ComponentB.tsx`).

### Changed
- **Adjustment name:** What behavior, visual, or setting changed and why (`moduleC.ts`).

### Fixed
- **Issue fixed:** Symptom resolved and root-cause safeguard (`moduleD.ts`).

### Performance
- **Optimization name:** Measured improvement (FPS, draw calls, memory, mobile friendliness) (`moduleE.ts`).

### Docs & Verification
- Synced version to `X.Y.Z` across `version.ts`, `package.json`, `metadata.json`, `index.html`, `AI-PLAY.md`, `DOCS.md`, and affected engine/system docs.
```

Also add a matching row at the top of the **Version Index** table above linking to `#xyz--yyyy-mm-dd`.

</details>

---

## Release History

### `0.11.0` — 2026-12-28

**Scenic Imperial Highway:** Transformed the 180 m corridor between Vij Town and Imperial City into a bus-friendly scenic S-bend countryside route while fixing minimap zoom, dawn lighting, and the `hiddenHq` diagnostic check (no bus, new buildings, or new NPCs yet).

#### Added
- **Shared S-bend road, signs & streetlights (`imperialConfig.ts`, `buildImperialHighway.ts`, `highwayProps.ts`):** Added a smooth bus-friendly S-bend (`±3.0 m` peak swing, 0 offset and 0 slope at both gates, turning radius > 110 m) shared by road geometry, markings, props, maps, and checks. Built 48-segment asphalt and shoulder ribbons, dashed amber centerline, white edge lines, welcome signs ("IMPERIAL CITY →", "WELCOME TO VIJ", "VIJ TOWN →", "WELCOME: IMPERIAL"), curve-aligned distance markers, and alternating night-emissive streetlights with glow pools (no extra dynamic PointLights).
- **Ordered countryside scenery (`highwayFarms.ts`, `highwayPond.ts`, `highwayScenery.ts`):** Populated Vij → Imperial with plowed farm fields, swaying instanced crops, hay bales, split-rail fences, and a covered roadside produce stall; a weather-reactive roadside pond with rim stones, swaying reeds, lily pads, and a small arched timber footbridge; wildflower meadows and swaying grass; mixed seasonal broadleaf/pine tree groves (with bare winter branches) screening the `z=-174` city swap from both directions; a symmetrical tree-lined approach framing Imperial's south gate; and gentle low distant rolling hills clear of the highway and Imperial walls.
- **Birds & nature audio (`highwayLife.ts`, `highwayAudio.ts`, `engine.ts`):** Added instanced circling birds along the corridor (hiding in rain and culling when far away) and local procedural Web Audio ambience blending wind-through-grass, birdsong, and evening pond frogs/water shimmer near the pond, respecting all audio settings.

#### Changed
- **Player-centered minimap with edge arrow (`minimap.ts`, `mapImperialLayer.ts`):** Zoomed the minimap to a tight `95 m` player-centered window showing local streets, the curved S-bend highway, and the roadside pond, with an edge pointer arrow and distance readout toward the other city (`IMP` / `VIJ`). The full map continues to show both cities and the curved highway together.
- **Low-quality scaling & instancing (`buildImperialHighway.ts`, `buildImperialWorld.ts`, `buildWorld.ts`, `engine.ts`):** Batched repeated plants, crops, stones, reeds, flowers, trees, lamps, and birds into instanced/merged meshes; reduced crop, reed, grass, flower, glow-pool, and bird density on Low quality; and distance-culled detailed highway props from deep inside Vij/Stadium.

#### Fixed
- **Soft peach-gold dawn (`skySystem.ts`):** Added a clock-based dawn envelope across `05:30–07:00` layered onto the seasonal solar arc so winter sunrise shifts never turn dawn pitch black. Kept the sunrise horizon glow visible during twilight, lifted hemisphere/ground bounce, and provided gentle warm low-angle sunlight consistently in Vij, the highway, and Imperial.
- **`hiddenHq=true` check false positive (`vijCheck.ts`):** Preserved frustum culling on Cricket Board HQ and updated `runVijMegaCheck` to inspect `renderEngine.frustum.entries` and current zone—failing only if HQ is missing or wrongly hidden while actually inside the camera frustum outside Imperial.

#### Docs & Verification
- Extended `imperialCheck.ts` to verify S-bend corridor containment, bus-friendly minimum turning radius, switch sightline screening from both directions, and distant hill clearance. Synced version to `0.11.0` across `version.ts`, `package.json`, `metadata.json`, `index.html`, `DOCS.md`, and `AI-PLAY.md`.

### `0.10.0` — 2026-12-28

**Imperial City Foundation:** Connected Vij Town north through a new gate and two-lane highway to the walled 100×100 m Imperial City foundation (roads, central square, and reserved empty plots; no buildings, bus, or new NPCs yet).

- **Connected 3-area boundaries (`imperialConfig.ts`, `cityPerimeter.ts`, `collision.ts`, `pathfinder.ts`, `npcPanic.ts`, `townLayout.ts`):** Replaced the single-rectangle world cap with the union of Vij (`x:-104..186, z:-84..230`), Highway (`x:-12..12, z:-264..-84`), and Imperial (`x:-50..50, z:-364..-264`). Opened a 10 m gate in Vij's north fence at `x=0` and registered solid colliders for Imperial stone walls, south gate wings, highway guardrails, and Vij north fence wings.
- **Highway, walls & fixed layout (`buildImperialHighway.ts`, `buildImperialWorld.ts`, `buildGround.ts`, `townExtras.ts`):** Added the two-lane highway connecting `h:-68` north to Imperial's sole south gate, moved the overlapping `[20, -225]` hill north to `[20, -520]` and extended the terrain plane, built seed-independent Imperial avenue, cross street, central square, and reserved corner-staked plots, and cleared stray trees from the north gate/highway corridor across all seeds.
- **Zone switching (`zoneManager.ts`, `renderEngine.ts`, `renderStats.ts`, `renderStatsTypes.ts`, `blockMerger.ts`, `farBuildingShells.ts`, `buildWorld.ts`, `engine.ts`):** Added the `'imperial'` zone switching around `z=-174` with hysteresis (`-182` / `-166`), hiding the far city's meshes while keeping its simulation active and screening the swap with flanking highway tree groves.
- **Maps & player arrow (`mapImperialLayer.ts`, `mapCamera.ts`, `mapCatalog.ts`, `mapActors.ts`, `minimap.ts`, `mapRenderer.ts`):** Framed both minimap and full map across all three connected areas, rendered the highway, Imperial walls, single south gate, roads, square, and reserved plots, and upgraded the player marker to a crisp directional arrow inside the heading cone.
- **Verification & docs (`imperialCheck.ts`, `headlessApi.ts`, `version.ts`, `package.json`, `metadata.json`, `index.html`, `DOCS.md`, `AI-PLAY.md`):** Added `window.game.imperialCheck()` validating connectivity, gate/wall enforcement, boundary clamping, overlaps, and zone hysteresis.

### `0.9.0` — 2026-12-26
- **City Lock & Minimap**: Locked Vij city perimeter with visible fences, border trees, and closed road ends clamping player, citizens, and vehicles. Upgraded minimap and interactive map with city border, districts (Town, East, Stadium), Vij Motors and Fuel Station POIs, 8 bus stops, vehicles, facing cone, zoom, pan, and tap-to-route navigation.
- **Phone UI & Safe Areas**: Added compact safe-area insets, smaller default HUD scale with continuous size slider (`60%–120%`), scrollable panels with sticky close buttons, and camera-event isolation on every HUD surface.
- **High Quality Glass**: Added forward-view see-through glass for the nearest 4 buildings within 45m on High quality (no extra lights, showing rooms/furniture/people from outside); Low and Medium remain strictly inside-only.
- **Workforce & Chain of Command**: Balanced roster to 75 citizens with exact **50 jobs, 25 students, 0 retired** across Cricket, companies, civic departments, shops (Bakery Owner runs the stadium food stall on match days), and Transport. Added daily/weekly hiring, firing, promotion, raises, quits, and student recruitment.
- **Vij Motors & Fuel Station**: Built glass showroom displaying cycles, scooters, bikes, autos, and cars plus a repair bay, and an East District fuel station with pumps, live updating price board, attendant, and queue.
- **Transport Engine 1.0**: Unified owned vehicle fleet (`fleetTrafficSync.ts`) with zero driverless moving vehicles, fuel consumption and empty-tank pushing to the fuel station, 2 bus routes across 8 sheltered stops with fares and seat caps, 2 hail-able rickshaws, near-only animation LOD, and SimGod driving mode with joystick plus Horn, Lights, and Exit buttons.
- **NPC Brain 2.0**: Daily planner selecting walk, bus, rickshaw, own vehicle, or lifts by distance, money, weather, lateness, and ownership; bad-experience memory; balanced vehicle savings goals over multiple days; and safe outdoor showroom purchasing.
- **Cricket Fixes & Board HQ Redesign**: Locked fixtures to **4 overs a side (`T4`)**, 3 wickets all out, max 2 overs per bowler, keeper excluded from bowling, **3 real seconds per ball at 1x**, **30 game-minute innings break**, 17:00 start, and improved RNG mixing so matches finish ~22:00–23:00. Added striped Falcons and banded Titans jersey textures, distinct caps/helmets, deeper dressing-room locker flow, open ticket and food booths staffed by Ticket Staff and Bakery Owner, and redesigned Vij Cricket Board HQ with a curved glass front, crimson cricket-ball dome with raised white seam, and willow bat-shaped tower kept visible across zones.
- **Checks**: Extended `window.game.check()` (`vijCheck.ts`) to audit border violations, driverless moving vehicles, clipping vehicles, cross-zone HQ visibility, workforce counts (50/25/0), and matches ending before 22:00.

### `0.8.1` — 2026-12-26

#### Fixed
- **Real Match-Day Timetable & Readiness Gate (`cricketSimulation.ts`, `cricketNpcBrain.ts`, `cricketFieldSpots.ts`, `cricketReadiness.ts`, `cricketSimDirectives.ts`, `cricketScoreboardSync.ts`):** Citizens now depart early based on real walking distance to arrive by `13:00` (staff), `13:30` (umpires), and `14:00` (players to dressing rooms, changing, and warm-up), with ticket gates opening at `15:00`, toss at `16:30`, and play starting at `17:00` only when both teams and both umpires are physically present. Late arrivals delay the start and display why on the scoreboard. Post-match runs handshake, changing, crowd exit, and closing; non-match days send players to practice nets and staff to Board HQ. Works cleanly at `1x`, `20x`, `50x`, and when skipping days.
- **Physical Ticket Window Queue & Serve-Only Billing (`cricketTicketQueue.ts`, `cricketTicketServe.ts`, `cricketInteractables.ts`, `engine.ts`):** Real citizens now queue in front of the ticket booth, pay only when physically served by Ticket Staff, receive a seat number, and walk to that seat. Attendance increments only once seated, so absent citizens are never charged or counted. Players can also interact with the Ticket Booth to buy a real ticket and receive a seat number.
- **Real Cricket Animations, Ball Timing & Kits (`cricketPoses.ts`, `cricketBallTiming.ts`, `cricketKits.ts`, `cricketMatchVisuals.ts`, `npcModel.ts`, `npcPoses.ts`, `instancedCrowd.ts`):** Replaced the hunched office/laptop animation at the ground and for players/umpires everywhere with real cricket poses (batting stance & shot, running between wickets, bowling run-up & release, keeper crouch, fielding walk/run/dive/catch/throw, warm-up stretches, celebrations, handshakes, changing, and umpire signals). Synced ball motion directly to bowler release and bat hit timing. Added shared-geometry Falcons/Titans kits, pads, helmets, gloves, bats, umpire coats/hats, and staff uniforms.
- **Collision-Free Routes & Stand Heights (`cricketRoutes.ts`, `cricketExitRoutes.ts`, `npcNavigation.ts`, `npcNavMove.ts`):** Routed spectators along road → main gate → ticket window → concourse arc outside the playing oval → side stairs → aisle → seat (and exact reverse on exit, or directly along the concourse if the match ends mid-walk). Routed players, umpires, and dugout staff through the open players' corridor clearing dressing rooms and North Stand walls. Sampled exact stand riser height on every step.
- **Match-Day Audits in `window.game.check()` (`cricketMatchChecks.ts`, `headlessChecks.ts`, `headlessApi.ts`):** Added checks for geometry clipping/wrong stand height, spectators on the playing field, matches starting with missing players or umpires, office animations at the ground, and tickets charged to absent citizens.

---

### `0.8.0` — 2026-12-26

#### Added
- **7-Bucket Frame Profiler (`renderStats.ts`, `renderStatsTypes.ts`, `RenderDebugOverlay.tsx`):** F3 debug panel now shows real-time ms bars for `Drawing`, `Citizens`, `Traffic`, `Weather`, `Audio`, `Cricket`, and `UI`, plus draw calls, triangles, GPU/JS memory counts (`geometries`, `textures`, heap MB), active zone, Low clutter tier, merged blocks, far shells, and instanced crowd counts.
- **Camera-Path Benchmark (`renderBenchmark.ts`, `renderBenchmarkTypes.ts`, `BenchmarkSection.tsx`):** Deterministic Town → Approach → Stadium sweep in both Clear and Rain weather returning average/lowest FPS, draw calls, triangles, and frame splits. Accessible from Settings (**Run Benchmark** with live progress & cancel) and `window.game.benchmark()`.
- **Automatic Town / Stadium Zones (`zoneManager.ts`):** Distance swap with hysteresis (`z=102 / z=88`) between full Town and full Cricket Stadium precincts, rendering lightweight color-matched skyline/bowl backdrops for the opposite zone.
- **Break-Safe Block Merging (`blockMerger.ts`, `blockMergePrep.ts`):** Merges static exterior meshes per street block by material on Low and Medium while excluding interiors/doors; damaging or collapsing a building restores its real meshes immediately for full collapse and debris physics.
- **Painted-Window Far Building Shells (`farBuildingShells.ts`, `farFacadeTexture.ts`):** Swaps distant buildings on Low/Medium to simple box/roof shells textured with locally cached procedural window facades matching each building's real wall, trim, and roof colors.
- **Instanced Seated Crowd (`instancedCrowd.ts`, `npcRenderer.ts`):** Draws seated cricket stadium spectators in 4 GPU-instanced batches (`torso`, `head`, `hair`, `legs`) colored per real citizen, preserving tap inspection.
- **Actor LOD Tick Throttling (`npcRenderer.ts`, `trafficSystem.ts`, `townLife.ts`):** Near actors animate every frame; mid/far citizens, vehicles, and pets throttle animation/yield scans with zero change to routes, schedules, lives, or match outcomes.
- **Low Draw-Call Budget Controller (`clutterBudget.ts`):** Automatically sheds non-essential clutter on Low in priority order (flowers & street clutter → chimney smoke & far birds → distant lamps & wires → far rain & puddles) to stay near ~100 draw calls. High keeps all detail uncompromised.

#### Fixed
- **Sky Dome Clipping on Low/Medium (`engine.ts`, `lodManager.ts`):** Kept `camera.far = 650` so the radius-420 sky dome never clips white on Low (`190`) or Medium (`260`), while enforcing per-quality object draw distances inside `LodManager`.

---

### `0.7.3` — 2026-12-26

#### Added
- **3D Live Ball Physics & Umpire Signals (`cricketPhysics.ts`, `cricketMatchVisuals.ts`):** Every delivery calculates deterministic pitch bounce coords, swing, spin, speed, shot landing vector, loft, and umpire signal (`FOUR!`, `SIX!`, `OUT!`, `WIDE`, `NO BALL`), animated on the pitch with zero extra dynamic lights.
- **Jump-In Live Batting & Bowling (`CricketPlayBar.tsx`, `engine.ts`, `App.tsx`):** Touch-friendly stadium match bar letting players switch **Watch / Bat / Bowl**, pick shot direction (`Straight / Off / Leg / Loft`) or bowling line & length (`Off / Stumps / Leg` + `Yorker / Good / Short`), play each delivery, or **Skip** to the result.
- **Vij Cricket Board Economy & Vij Bank Debt (`cricketEconomy.ts`, `cricketEconomyTypes.ts`):** Independent treasury ledger tracking tickets, merch sales, Vijtech sponsorship, salaries, facility upkeep, prize payouts, automatic Vij Bank credit line draws on deficit, daily loan interest, auto-repayment, and `auditBoardTreasury()` verification.
- **Coach Data Planning, Contracts & Injuries (`cricketCoach.ts`):** Career stats, contract match counters, daily fitness recovery, minor fatigue injury logs, and data-backed Coach batting/bowling orders gated by `GJ Electricity`.
- **IndexedDB Vij Supercomputer Archive (`cricketSupercomputerDb.ts`):** Per-seed local persistence for full treasury ledger, player careers, per-format records (`T3 / T5 / T8 / T10`), attendance/injury logs, and recent ball shot/pitch maps — blackout-safe (never erased when power fails).
- **Full Headless API (`headlessCricket.ts`, `headlessApi.ts`):** Added `cricketFixtures()`, `cricketLive()`, `cricketRecords()`, `skipToMatch()`, `simulateYear()`, and `playBall(input)`.

### `0.7.2` — 2026-12-25

#### Added
- **Live Cricket Match Engine (`cricketMatchTypes.ts`, `cricketMatchSetup.ts`, `cricketMatchEngine.ts`, `cricketRecords.ts`, `cricketSimulation.ts`):** Deterministic ball-by-ball 4-a-side simulator (toss, skill/form bias, wides/no-balls, bowled/caught/lbw/run-out, max bowler overs, keeper no-bowl rule, rain delays/reduced overs, super over on tie, rotating `T3 / T5 / T8 / T10` Wed & Sat 17:00 schedule).
- **Local Records & Finances:** Matches persist per seed in `localStorage` with league standings (`played`, `won`, `lost`, `points`, `runsFor`, `runsAgainst`), trophies, high scores, best bowling, ticket revenue, sponsor income, and salaries. Live scoreboard canvas and floodlights update automatically.
- **Headless API (`headlessCricket.ts`, `headlessApi.ts`):** Added `window.game.cricket()` and `window.game.simulateMatch()`.

#### Changed
- **NPC Brain Engine (`npcTypes.ts`, `npcBrain.ts`, `npcNavigation.ts`, `npcNavMove.ts`, `npcPoses.ts`, `npcMetrics.ts`, `npcSimulation.ts`, `cricketNpcBrain.ts`):** Added `'stadium'` navigation target (preserving elevated stand riser Y), `'cricket_duty'` and `'spectate'` activities, and match-day role/crowd scheduling. Players, umpires, and staff now walk to pitch/dugout/booth stations instead of staying inside `cricket_hq`, and real citizens buy tickets and sit in unique stadium seats based on mood, money, weather, and friends/family playing.

#### Fixed
- **Matches Never Starting:** Previously only the stadium world existed with no match scheduler, simulator, or NPC match-day brain logic. Matches now trigger automatically every Wednesday & Saturday at 17:00 (warm-up at 15:30).
- **Sky Clipping Hole (`engine.ts`, `skySystem.ts`):** Raised camera far clipping plane from `320` to `650` and centered the sky dome (`420m`, `frustumCulled = false`, `renderOrder = -1000`) on the player so the pale background hole no longer appears.

## 0.7.1 — 2026-12-25

### Fixed
- **Removed mountain covering the stadium:** Pushed the south horizon hill domes far outside the playable south bounds (`z = 290..365` instead of `z = 215`) and enlarged the ground meadow plane so the entire Vij Cricket Stadium is unobstructed and crisp from every angle (`buildGround.ts`).
- **Real solid physics across the entire stadium:** Switched every stadium wall, stand barrier, sight screen, bowling machine, scoreboard leg, gate pillar, and floodlight mast away from `kind: 'building'` (which `collision.ts` skips for hollow interiors) to active `fence` / `tank` / `post` colliders so players can no longer clip through stands, walls, booths, or props (`buildStadiumStands.ts`, `buildStadiumRooms.ts`, `buildStadiumProps.ts`, `buildStadiumLights.ts`).
- **Walkable stepped stand elevation physics:** Added `STAND_SPECS` as a single source of truth shared between 3D stand rendering and `sampleStadiumStandY()` in `floorHeight.ts`, letting players walk smoothly up all 5 concrete riser steps via symmetric twin side stair aisles without clipping into the stands (`cricketConfig.ts`, `floorHeight.ts`, `buildStadiumStands.ts`).
- **Removed stray floating front-rail bar:** Removed an accidental world-origin `frontRail.clone()` in `buildStadiumStands.ts` that floated near the Central Square.
- **Fixed glitched dressing rooms, Ticket Booth & Food Stall:** Repositioned all 8 stadium buildings cleanly with wide clear walkways and zero overlap against the stands or Gate A, framed every doorway with solid left/right flanking walls and overhead lintels, oriented Ticket Booth and Food Stall toward incoming plaza spectators, and added real interior furnishings with colliders (team lockers & benches, ticket counter & glass partition, snack counter & shelves, desks, pitch roller, and toilet stalls) (`buildStadiumRooms.ts`, `buildStadiumBoothInterior.ts`).

### Docs & Verification
- Upgraded `cricket-engine.md` to **Cricket Engine 1.1** and synced version to `0.7.1` across `version.ts`, `package.json`, `metadata.json`, `index.html`, and `changelog.md`. All historical entries (`0.1.0`–`0.7.0`) remain intact.

## 0.7.0 — 2026-12-25

### Added
- **South Cricket Precinct & 9 new homes:** Walk south past `South Ring Rd` along `Stadium Approach` and `Stadium Frontage Rd` to visit the new Cricket Precinct, `Cricket Stadium Stop` bus shelter, and 9 south enclave homes (`home_21`–`home_29`, adding 26 resident slots for 77 total across **43 buildings**) (`cricketConfig.ts`, `townConfig.ts`, `townLayout.ts`, `livedInWorld.ts`).
- **25 new citizens (75 total):** Added **4 Vij Falcons** players, **4 Vij Titans** players, **8 Cricket Board/stadium staff** (Chairman, 2 Umpires, Head Coach, Physio, Analyst, Ground Staff, Ticket Staff), and **9 ordinary citizens** with homes, jobs, and relationships while keeping all original 50 citizens intact (`cricketRoles.ts`, `npcRoster.ts`).
- **Vij Cricket Board HQ (enterable 2-floor building):** Ground Floor houses the Board Lobby (empty trophy cabinet, jerseys, fixtures screen), Cricket Museum, Ticket & Merch Counter, Indoor Nets (bowling machine & helmet/bat racks), Physio & Gym, and the **Data Centre** (Vij Supercomputer server racks, cooling unit, blinking LEDs, power-gated screen). First Floor houses Chairman's Office (glass balcony), Board Room, Match Analysis Room, Umpires' Room, and Accounts & Press Room (`interiorCricketRooms.ts`, `furnitureCricket.ts`, `furnitureMeshCricket.ts`, `buildCricketHq.ts`).
- **100-seat Vij Cricket Stadium & interactables:** Oval outfield with baked mowing stripes, boundary rope, 30-yard circle, 22-yard clay pitch, creases, stumps & bails, **100 real sit-able seats** across 4 stands (covered North Main Stand), enterable Pavilion (`Falcons Dressing Room`, `Titans Dressing Room`, `Umpires' Room`), Ticket Booth & Gate, Scoreboard Room & working `CanvasTexture` scoreboard, Equipment Store, Public Toilets, Food Stall, Parking Bay, outdoor practice nets with animated bowling-machine ball, 2 sight screens, and 4 operable floodlight towers gated by `GJ Electricity` power (`cricketTypes.ts`, `buildStadiumGround.ts`, `buildStadiumStands.ts`, `buildStadiumRooms.ts`, `buildStadiumLights.ts`, `buildCricketStadium.ts`, `cricketInteractables.ts`).
- **Town Map, minimap & headless verification:** Updated both light-theme maps with the stadium oval, pitch strip, parking bay, `Cricket Precinct`/`South Enclave` labels, south road names, `Cricket Stadium Stop`, and `Cricket HQ` category pin (`mapCatalog.ts`, `mapLandmarks.ts`, `mapRenderer.ts`, `minimap.ts`). Added `window.game.stadium()` and `window.game.cricketWorldCheck()` (`headlessCricket.ts`, `headlessApi.ts`).

### Changed
- **World bounds & tree guards:** Extended `WORLD_BOUNDS.maxZ` to `230`, added `'cricket'` to `BuildingCategory`, guarded random tree spawns around the stadium, parking, and plaza, and added approach streetlamps (`types.ts`, `townExtras.ts`, `buildWorld.ts`, `engine.ts`).
- **Expansion check compatibility:** Updated `headlessExpansion.ts` to assert `>= 33` buildings and `>= 50` citizens so East expansion validation remains green after south precinct growth.

### Performance
- **Mobile-optimized stadium rendering:** Baked the mowing-stripe outfield into a single `CanvasTexture`, batched all **100 stadium seats** into one `InstancedMesh`, and enabled `Low`-tier distance LOD hiding fine stadium details (`detailGroup`) beyond `95 m` to keep `30 FPS` targets smooth on entry-level mobile GPUs.

### Docs & Verification
- Added [`cricket-engine.md`](./cricket-engine.md) and synced version to `0.7.0` across `version.ts`, `package.json`, `metadata.json`, `index.html`, and `changelog.md`. All historical entries (`0.1.0`–`0.6.0`) remain intact.

## 0.6.0 — 2026-12-25
- **Interactive Clickable Town Map** (`mapCatalog.ts`, `mapLandmarks.ts`, `mapCamera.ts`, `mapLabelHelper.ts`, `mapActors.ts`, `mapMarkers.ts`, `mapRenderer.ts`, `useMapInteractions.ts`, `MapInfoExtra.tsx`, `MapInfoSections.tsx`, `MapInfoCard.tsx`, `TownMapModal.tsx`): click the top-left minimap (or press `M`; close with `×`, `Esc`, or `M`) to open a full-screen clean light-theme cartographic map powered by local Canvas 2D with high-DPI scaling, zero external tiles, and `ResizeObserver` support.
- **Layers, notations & live tracking**: renders all **33 buildings** (category pastel footprints, outlines, door ticks, collapsed rubble markers, category pins, indoor occupant badges), aligned white-haloed **named streets**, **district labels**, **7 civic landmarks/zones**, **4 bus stops**, and live tracking of **50 citizens**, the **Town Bus**, and **road vehicles** with directional arrows. Progressive zoom-aware labeling with screen-space collision avoidance (`LabelPlacer`) prevents overlapping labels.
- **Pan, zoom & clickable info cards**: pointer drag pan, wheel zoom, two-finger pinch zoom, **`+` / `−`**, **My Location**, **Fit Town**, north-up compass badge, metric scale bar, and hover cursor states. Clicking a building, landmark, bus stop, citizen, or vehicle opens a crisp white floating card with live telemetry (building rooms + tappable indoor occupants list, landmark details, citizen needs/activity/wallet/task/relationships, vehicle status/speed/distance).
- **Light-theme corner minimap** (`minimap.ts`): restyled to match the daylight atlas palette and now shows live vehicles (Town Bus highlighted), wrapped in an accessible button with `Map (M)` hint.
- **HUD Transparency, Size & Hide Controls** (`hudPrefs.ts`, `HudSettingsSection.tsx`, `HudTopBar.tsx`, `App.tsx`): added persistent `localStorage` (`vij_hud_prefs`) controls inside Settings for **HUD transparency (`0%`–`80%`)**, **HUD size (`Small` / `Normal` / `Large`)** with corner-anchored scaling, and **Turn off HUD / Turn on HUD**. Turning off the HUD leaves **only the Settings gear button** (and its popover when opened) visible at `100%` opacity; the gear button and Settings popover stay fully opaque even at high transparency.
- **Vehicle & bus stop engine accessories** (`trafficSystem.ts`, `engine.ts`): added `VehicleMapSnapshot` and `getSnapshots()` on traffic, exposing `getVehicles()` and `getBusStops()` on `TownEngine`. Synced version to `0.6.0` across `version.ts`, `package.json`, `metadata.json`, `index.html`, `AI-PLAY.md`, `DOCS.md`, `ui-hud-viewport-system.md`, `town-engine.md`, `hh3_architecture.md`, and `changelog.md`.

## 0.5.0 — 2026-12-25
- **Render Engine v2.0** (`renderEngine.ts`, `lodManager.ts`, `frustumCullingManager.ts`, `occlusionCullingManager.ts`, `renderStats.ts`, `engineRender.ts`, `RenderDebugOverlay.tsx`): upgraded the rendering pipeline for sharper visuals at full native resolution with **no adaptive resolution scaling** (`low: 1.0`, `medium: 1.5`, `high: 2.0`, software WebGL: `1.0`).
- **True 2D spatial-grid frustum culling & live collapse occlusion fixes**: activated the 32 m spatial grid in `frustumCullingManager.ts` using world-projected frustum XZ AABB cell queries with zero-GC integer frame-stamp deduplication (`gridCellsQueried / gridCellsTotal`), separating dynamic/always-visible entries. Added live `active` occluder flags and `setOccluderActive()` in `occlusionCullingManager.ts`, wired through `breakableEngine.ts` so collapsed buildings stop occluding the skyline behind rubble immediately.
- **Centralized distance LOD & unified actor culling**: introduced `lodManager.ts` with quality-scaled `L0` / `L1` / `L2` distance cutoffs (`low: 28/60 m`, `medium: 42/95 m`, `high: 55/125 m`) and a shared frustum sphere helper. Routed building secondary details (`engine.ts`), citizens (`npcRenderer.ts`), vehicles (`trafficSystem.ts`), and outdoor supply gate crates (`supplyVisuals.ts`) through the unified pipeline while preserving strict inside-only interior culling.
- **Higher visual quality, dirty-checked sun shadows & optional 30/60 FPS target**: added live `fpsCap` (`30` / `60`) pacing in `engineRender.ts` (default `30` on narrow touch/mobile, `60` on desktop; software WebGL keeps fence-sync pace), raised texture anisotropy cap to `16×`, enabled `PCFSoftShadowMap`, added a cool non-shadow-casting rim fill light (`rimLight`), player-following `4 m`-snapped directional sun shadow frustum (`d = 72 m`, `1024 px` medium / `2048 px` high) refreshed only when sun angle, snapped focus, overcast state, quality, or world changes (`buildGround.ts`, `skySystem.ts`, `engine.ts`), and sharpened wet-road puddle sheen (`weatherVisuals.ts`).
- **Settings UI, debug overlay & headless API** (`HudTopBar.tsx`, `App.tsx`, `RenderDebugOverlay.tsx`, `headlessApi.ts`): added **FPS target (`30` · `60`)** and **Sun shadows (`ON` / `OFF`)** controls in Settings, expanded the `F3` / `?renderDebug` panel with grid cells, active occluders, actor visible/culled counts, `LOD (0/1/2)`, FPS target, and shadow state, and exposed `setQuality(q)`, `setFpsCap(30 | 60)`, `setShadows(enabled)`, plus TypeScript signatures for `pushNpc` and `geometryCheck` on `window.game`. Synced version to `0.5.0` across `version.ts`, `package.json`, `metadata.json`, `index.html`, `AI-PLAY.md`, `DOCS.md`, `render-engine.md`, `hh3_architecture.md`, and `changelog.md`.

## 0.4.0 — 2026-12-25
- **Vij Municipal Corporation (VMC)** (`vmcTypes.ts`, `vmcEconomyRecords.ts`, `vmcEconomy.ts`, `vmcSimulation.ts`, `interiorVmcRooms.ts`, `furnitureVmc.ts`, `buildVmc.ts`, `VmcPanel.tsx`): established VMC as an independent municipal authority with its own bank-linked treasury (`vmc_treasury` via `vij_bank`, `$25,000` opening balance, never merged with Vijtech or Vij Capital). Added traceable ledger transactions for property tax, service fees (`$15`), building permits (`$40`), daily salaries paid directly to municipal NPCs, facility upkeep, road maintenance, waste collection, and grid/water coordination (`powerOnline`).
- **Two enterable municipal buildings**: **Vij Municipal Corp. HQ** (`vmc_hq`, 2 floors: Reception & Waiting, Public Service Counters, Admin Offices, Council Chamber, Commissioner Office, Records & Permits) and **VMC Public Works Dept.** (`vmc_pwd`, 1 floor: Equipment & Ops Bay, Engineering Dept., Waste Ops & Staff, plus outdoor maintenance yard and service truck). Furnished with dedicated municipal furniture (`furnitureVmc.ts`), cool civic glazing, weathering, doors, interior culling, and Breakable Engine collapse (collapsed buildings mark properties collapsed and revoke permits).
- **East urban expansion** (`townExpansionConfig.ts`, `buildExpansionWorld.ts`, `townConfig.ts`, `townLayout.ts`, `townExtras.ts`): extended town to **33 enterable buildings** (`171` furnished rooms) across connected roads (`v:108`, `v:158`, `h:-22`, `h:22`, extending `h:-68` and `h:68`), including **6 new homes** (`home_15`–`home_20`, `51` total resident slots across `20` homes), **3 new shops** (`Corner Bakery`, `Vij Hardware`, `East Pharmacy`), **Neighbourhood Market Plaza** with 4 canopy stalls, **East Community Park**, VMC parking bay, crosswalks, road signs, waste bins, and road-work cones. Moved the east outer tree belt beyond `plan.bounds.maxX` so expansion lots stay clear.
- **50 citizens & municipal schedules** (`npcRoles.ts`, `npcRoster.ts`, `npcSimulation.ts`, `npcBrain.ts`): added **20 new citizens** (`30 → 50`) while preserving the original 30 citizens and all 5 Food Pack supply chain roles intact. Assigned municipal officers, commissioner, clerks, inspectors, engineers, maintenance workers, sanitation workers, market/shop staff, and park keeper with real field rounds (road sites, waste bins, park) and citizen service visits to `vmc_hq`.
- **Audit & integration fixes**: fixed collapsed buildings potentially re-appearing during frustum/occlusion culling (`buildingCollapse.ts`, `renderEngine.ts`), added VMC task cancellation on HQ/PWD collapse or shift close (`vmcSimulation.ts`), added municipal teal tint and East expansion zones to the minimap (`minimap.ts`), cleared Bakery/Pharmacy front walkway bins (`townExpansionConfig.ts`) and East Park central-path benches (`townExtras.ts`), and replaced all remaining stale building/citizen/version references across docs and file headers.
- **UI, headless API & docs** (`HudTopBar.tsx`, `engineHud.ts`, `headlessExpansion.ts`, `headlessApi.ts`, `AI-PLAY.md`, `hh3_architecture.md`): added compact top-bar `VMC` popover sharing the single popover slot, `window.game.vmc()`, and `window.game.expansionCheck()`. Synced version to `0.4.0` across `version.ts`, `package.json`, `metadata.json`, `index.html`, `AI-PLAY.md`, `hh3_architecture.md`, and `changelog.md`.

## 0.3.0 — 2026-12-25
- **Stage 1 — Varied buildings & progressive aging** (`buildBuildingDetails.ts`, `buildingWeathering.ts`, `buildInteriorProps.ts`, `buildWorld.ts`, `engine.ts`): added deterministic seeded exterior details tailored by building type (upper-floor balconies with railings, window awnings, rooftop water tanks on flat roofs and industrial side tanks, exterior AC units, and 4+ door styles preserving hinges and breakable IDs). Placed strictly from each building's real wall/opening map (`w.floor === -1` supported) so details never block doors, windows, stairs, or paths. Added shared procedural weathering overlays (damp plinths split around doorways, eaves and under-sill rainwater streaks, plaster cracks/wear) that progress gradually over game days and rainy exposure. Attached all details inside each building's root group so collapse removes them cleanly; stripped secondary details on Low quality and past distance thresholds.
- **Stage 2 — Expanded animated vehicles** (`vehicleModels.ts`, `trafficSystem.ts`): added sedan, hatchback, SUV, van, and auto-rickshaw body styles with a broader paint palette weighted toward sedans and hatchbacks with fewer autos, plus upgraded town bus (roof AC pods, destination board, bumpers, mirrors) and scooters (apron, seat, grab rail, exhaust, mirrors, helmeted riders). Added speed-proportional wheel spinning with visible rim/spoke hubs, blinking amber left/right turn indicators before and during turns, and seated drivers/riders visible through tinted windshields across every moving vehicle while keeping routes, bus stops, pedestrian yielding, rain/night parking, and engine sound proximity intact.

## 0.2.1 — 2026-12-25
- **Simulation bug fixes**: skipped NPC-to-NPC separation when either citizen is moving to eliminate doorway jams (`npcPhysics.ts`), froze `activityTimer` countdown during travel so trips no longer consume work/sleep/meals (`npcSimulation.ts`), fixed `mealsEaten` to increment once per meal (`npcBrain.ts`), and changed `advanceTime` (`engine.ts`, `step`, `skipDays`) to step in `<= 0.05 s` chunks running calendar, weather, NPC logic, and physics each chunk.
- **Food Pack supply chain** (`supplyTypes.ts`, `supplyAnchors.ts`, `supplyWorkers.ts`, `supplySteps.ts`, `supplyChain.ts`): real demand charged only on arrival at Vij Mart (`$25` retail, removed decision-time charge), starting Mart shelf stock `12` (max `30`), raw material `40`, Mart and Industries accounts starting at `$1,000` each, data-driven jobs (Shopkeeper orders 20 below 8 → Foreman assigns Machinist → crafts 1/raw scaled by `workSkill` → Plant Tech carries up to 5 on foot → Stocker loads shelf → Mart pays `$15`/pack), 4-game-hour off-map raw supplier restock (`40` units at `$5` below `15`), separate worker task slot immune to chats and rain redirects, shift/critical-need/panic/collapse pausing without losing carried crates, and insolvency chaos ripples on bounced payments.
- **3D supply visibility, UI & headless API** (`supplyVisuals.ts`, `SupplyPanel.tsx`, `NpcInspector.tsx`, `HudTopBar.tsx`, `headlessApi.ts`): crates at the Industries gate, workbench, Mart dock, and carrier hands (respecting strict inside-only culling), dynamic Mart shelf fill, task/step rows in Citizen Inspector, compact top-bar Supply popover sharing the single popover slot, and `window.game.supply()`. Synced version to `0.2.1` across `version.ts`, `package.json`, `metadata.json`, `index.html`, `AI-PLAY.md`, `hh3_architecture.md`, and `changelog.md`.

## 0.2.0 — 2026-12-24
- **Calendar, date, weather & performance** (`calendarSystem.ts`, `weatherSystem.ts`, `weatherVisuals.ts`, `CalendarWeatherPanels.tsx`, `interiorCull.ts`): strict inside-only interior and citizen culling, 30 FPS cap, max 1 real room light, 40-day seasonal calendar (Spring/Summer/Rainy/Winter × 10 days, continuous weekdays, 10-day moon phases, Sunday closures), deterministic temperate weather with clouds, rain, puddles, wet roads, fog, lightning/thunder, 7-day forecast, and SimGod override.
- **Lived-in town, ambient life, traffic & audio** (`livedInWorld.ts`, `townLife.ts`, `trafficSystem.ts`, `townAudio.ts`): soft painted contact shadows (real-time shadows disabled), street clutter, home wealth tiers, utility poles/wires, wear decals, seasonal trees/ground with wind sway, wire birds, stray dogs/cats, chimney smoke, falling leaves, cars/scooters/town bus with marked stops yielding to pedestrians, and procedural spatial Web Audio soundscape with mute and volume sliders.

## 0.1.8 — 2026-12-24
- **Expressive citizen animations** (`npcPoses.ts`, `npcModel.ts`): articulated distance-LOD poses for `sleep` (lying flat horizontally on top of bed mattresses with head on pillows and gentle breathing), `sit` (seated on benches/chairs with bent knees), `work` (typing/operating desks & consoles with head nods), `eat`, `shop`, `chat` (two-arm conversational gestures), `jog` (forward lean, higher bounce, pumped arms), `stumble` (off-balance recovery lean away from push vector), and `flee`.
- **Solid bidirectional citizen physics** (`npcPhysics.ts`, `npcSimulation.ts`, `npcPanic.ts`, `engine.ts`): Player ↔ NPC momentum impulse pushing, counter-pushback, stumble/wake reactions, wall & furniture clamping via `resolveCollision`, 2-pass iterative NPC ↔ NPC solid separation preventing citizens from overlapping or glitching together, and radial knockback impulses from Wrecking Force blasts.
- **Upgraded multi-floor indoor + outdoor pathfinder** (`npcIndoorPath.ts`, `npcNavigation.ts`, `npcNavMove.ts`): unique bed, desk/console, and bench slot reservations prevent double-stacking; citizens walk to front doors, cross thresholds smoothly without teleporting, climb/descend stairs step-by-step across floors (`y` and `floor` interpolating along the ramp), and exit via stairs/doors when departing.
- **Lively outdoor street life** (`npcStreetLife.ts`, `npcBrain.ts`, `NpcInspector.tsx`): added outward-facing **bench sitters**, facing **chatting pairs** in Central Square and Town Park, scenic **park walkers** looping around the pond/gazebo, and **joggers** running along the paved Central Square perimeter sidewalk loop.
- **Building floor, ceiling, and stair cutout fixes** (`buildingMetrics.ts`, `buildInteriorMesh.ts`, `floorHeight.ts`, `furnitureBuilder.ts`, `buildInteriorProps.ts`, `interiorBuilder.ts`, `headlessActions.ts`): unified `GROUND_FLOOR_Y = 0.10m` cleanly above `0.07m` sidewalks and `0.082m` roads, separated upper-floor underside ceiling panels strictly below upper slabs to eliminate coplanar z-fighting, sealed top-floor ceiling edges into outer walls, and added trim collars around every stair shaft cutout.
- **Headless verification & diagnostics** (`buildingGeometryCheck.ts`, `npcMetrics.ts`, `headlessBreakable.ts`): added `window.game.geometryCheck()` verifying all 22 buildings (zero ceiling z-fighting, floor height clearance, sealed ceilings, stair cutouts) and `window.game.pushNpc(id, vx, vz)`, plus live metrics (`sittingCount`, `joggingCount`, `stumblingCount`, `physicsOverlaps`). Synced version to `0.1.8` across `version.ts`, `package.json`, `metadata.json`, `index.html`, `AI-PLAY.md`, `hh3_architecture.md`, and `changelog.md`.

## 0.1.7 — 2026-12-24
- Added **Breakable Engine v1.0** turning Vij Town into a permanently destructible session sandbox (no repair button; fresh intact town from seed on reload or regenerate).
- Added compact 3-button God-mode tool switcher (`ToolBar.tsx`): **Hand** (normal explore, doors, switches, inspect citizens & furniture), **Hammer** (targeted breaking within `14 m`), and **Force** (Wrecking Force shockwave blast across `8 m` radius up to `30 m`).
- Made **all indoor and outdoor targets breakable**: interior furniture (per-building on-demand mesh refresh keeping boot geometry merged), doors (permanently knocked off hinges and passable), room lights/switches (permanently shattered), street/park lamps (with glow pools extinguished), benches, broadleaf/pine trees, home front shrubs, flower beds, square fountain, and park gazebo (`breakableProps.ts`, `breakableActions.ts`, `breakableEngine.ts`).
- Implemented **full collapse for all 22 buildings** (`buildingCollapse.ts`, `rubbleBuilder.ts`): integrity drains `100 -> 0` with damage shake, cracking debris, and pivot-compensated tilt/sink collapse into a low permanent stone/brick rubble mound that clears building colliders and hides `interiorGroup`.
- Added **town-wide blackout**: collapsing **GJ Electricity** or destroying all its control consoles permanently cuts `powerOnline` to `false`, turning off street lamps, lit windows, signs, and room lights with a quiet blackout HUD notice (`HudOverlays.tsx`, `engine.ts`).
- Added fixed **pooled debris & dust physics** (`debrisPool.ts`, `dustPool.ts`): `320` recycled `InstancedMesh` debris chunks with gravity, bounce, drag, and spin, `64` dust puffs, and an expanding shockwave ring.
- Added **procedural local Web Audio synthesis** (`breakableAudio.ts`) for material-matched glass, wood, metal, stone, foliage impacts, shockwave blasts, building collapses, and power blackouts.
- Connected destruction events directly to autonomous citizens (`npcPanic.ts`, `npcSimulation.ts`, `npcBrain.ts`, `npcNavigation.ts`): nearby citizens drop happiness and flee away from impacts, indoor citizens evict outdoors on building collapse, and collapsed buildings are skipped by citizen AI.
- Extended `window.game` headless API (`headlessBreakable.ts`, `headlessApi.ts`) with `setTool()`, `breakAt()`, `damageBuilding()`, and `breakableStats()`, and synced version to `0.1.7` across `version.ts`, `package.json`, `metadata.json`, `index.html`, `AI-PLAY.md`, `hh3_architecture.md`, and `changelog.md`.

## 0.1.6 — 2026-12-24
- Furnished all **125 rooms across all 22 buildings** with seeded, composite multi-part procedural furniture (`furnitureTypes.ts`, `furnitureHome.ts`, `furnitureCivic.ts`, `furniturePlanner.ts`, `furnitureMeshHome.ts`, `furnitureMeshCivic.ts`, `furnitureBuilder.ts`).
- Homes include living rooms (sofa, coffee table, rug, TV console, floor lamp, plant), kitchens (counter/sink, gas stove, fridge, dining table & chairs), bedrooms (bed, nightstand, wardrobe, rug, study desk/chair where space allows), and bathrooms (toilet, sink & mirror vanity, glass shower stall).
- Civic, commercial, industrial, and utility buildings feature stocked Vij Mart aisles & checkout counters, Vij Bank teller dividers & gold bullion vault racks, school classrooms with chalkboards & desks, hospital reception, wards with beds/IV monitors/screens & exam rooms, offices with dual-monitor workstations/conference tables/executive suites, Vij Industries workbenches, and GJ Electricity angled control consoles & switchgear cabinets.
- Added exclusion-zone clearance checks reserving doorways, stairs, landings, and light switches so zero furniture blocks movement, plus floor-scoped solid collision around major furnishings (`floorHeight.ts`).
- Merged furniture geometry by material inside each building's cullable interior group so distant closed buildings add zero draw calls, with bottom-center grounding flush on each floor slab.
- Connected autonomous citizens (`npcNavigation.ts`) to room activity anchors (`sleep`, `work`, `eat`, `shop`, `leisure`) so citizens stand beside beds, desks, counters, and aisles indoors.
- Added lightweight tap-to-inspect captions (`HudOverlays.tsx`, `engine.ts`) for featured furnishings, extended `check()` with furniture/anchor metrics, and synced version to `0.1.6` across `version.ts`, `package.json`, `metadata.json`, `index.html`, `AI-PLAY.md`, `hh3_architecture.md`, and `changelog.md`.

## 0.1.5 — 2026-12-24
- Added **NPC Engine 1.0 (NPE 1.0)** with **30 persistent autonomous citizens** (`npcTypes.ts`, `npcRoster.ts`, `npcBrain.ts`, `npcNavigation.ts`, `npcSocial.ts`, `npcSimulation.ts`, `npcModel.ts`, `npcRenderer.ts`, `NpcInspector.tsx`, `engineHud.ts`).
- Each citizen has a unique seeded identity, name, age, personality, home (across the 14 homes), occupation & workplace (matching Vij Mart, Vij Bank, School, Hospital, Vijtech, Vij Capital, Vij Industries, GJ Electricity, plus students/retirees), money, personal stats, and persistent family/coworker/friend relationships.
- Implemented lightweight Utility AI decision brain (`npcBrain.ts`) managing hunger, energy, happiness, social needs, work shifts, wages, shopping, resting, eating, leisure, and event reactions independently of rendering visibility.
- Implemented staggered round-robin AI updates (5 citizens/tick) with capped grid pathfinding (`pathfinder.ts`), obstacle-aware movement, and real building entry/exit transitions so citizens live across both exterior and interior spaces.
- Added proximity social recognition (`npcSocial.ts`) that boosts social/happiness needs, triggers brief face-to-face greeting animations, and upgrades persistent mutual relationships (`acquaintance` → `friend` → `close_friend`).
- Built lightweight shared-geometry articulated 3D character rigs (`npcModel.ts`) with distance-based animation LOD (full stride/wave under 38 m, simplified legs under 75 m, transform-only beyond), frustum and interior-visibility culling (`npcRenderer.ts`), outdoor citizen dots on the 2D minimap, and tap-to-inspect citizen profile cards (`NpcInspector.tsx`).
- Extended `window.game` headless API with `npcs()`, `npc(id)`, and `npcStats()`, plus `citizens` count in `observe()`, while preserving all existing methods.
- Synced version to `0.1.5` across `version.ts`, `package.json`, `metadata.json`, `index.html`, `AI-PLAY.md`, `hh3_architecture.md`, and `changelog.md`.

## 0.1.4 — 2026-12-24
- Added **Render Engine v1.0** modular optimization system (`renderEngine.ts`, `frustumCullingManager.ts`, `occlusionCullingManager.ts`, `instancedRenderingManager.ts`, `renderStats.ts`, `RenderDebugOverlay.tsx`).
- Implemented custom 6-plane frustum culling (`FrustumCullingManager`) with spatial 2D grid bucketing, reusable zero-GC math/bounds volumes, camera-motion dirty checks, dynamic object support, and immediate reveal on entering view.
- Implemented conservative analytic angular-wedge occlusion culling (`OcclusionCullingManager`) using the closest large buildings as occluders, vertical height slope projection (so taller rooftops/stacks peeking over are never hidden), and 2-frame anti-flicker hysteresis with immediate reveal.
- Implemented `InstancedRenderingManager` managing `THREE.InstancedMesh` batches with per-instance transform and visibility updates for trees (5 batches), street/park lamps & night glow pools (7 batches), wooden benches (3 batches), flower beds & blooms (2 batches), and all 28 home front shrubs (1 batch) — 18 instanced batches total.
- Grouped each building's shell, interior, and exterior details into a single cullable group coordinated with existing interior visibility culling so culled buildings skip interior checks cleanly without duplication.
- Added optional **Render Engine v1.0** debug overlay (`?renderDebug`, `F3`, or Settings toggle; disabled by default) showing total/visible objects, frustum/occlusion/interior culled counts, draw calls, instanced mesh/instance counts, triangles, FPS, frame time ms, and cull CPU ms.
- Exposed `window.game.renderStats()` in headless mode and documented it in `AI-PLAY.md`.
- Synced version to `0.1.4` across `version.ts`, `package.json`, `metadata.json`, `index.html`, `AI-PLAY.md`, and `changelog.md`.

## 0.1.3 — 2026-12-24
- Added dynamic interior visibility culling (`interiorCull.ts`): interiors are hidden by default outdoors and only render when the player is inside that building, when an exterior door is open within 26 m (up to 3), or for at most 2 nearby buildings within 12 m in front of the camera.
- Split each building into an always-visible exterior shell (`shellGroup`) and a cullable `interiorGroup` so exterior walls, windows, and doors stay intact while hidden interiors cost zero draw calls.
- Merged static geometry across buildings, windows, stairs, ground roads/markings/crosswalks/walkways, street/park lamps, glow pools, benches, gazebo posts, flower beds, and the gas plant fence/tanks (`geoMerge.ts`), cutting draw calls by over 10× without changing visuals or features.
- Shared reusable PBR materials for window glass panes, ceiling light bulbs (on/off), and wall switch plates/levers instead of creating unique per-room materials, and switched `flower` blooms to `InstancedMesh`.
- Disabled per-frame shadow map auto-updates and refresh directional shadows only when the sun moves, quality changes, time jumps, or the town regenerates.
- Filtered tap raycasting to only exterior or currently visible interior doors and switches, and added dirty-checking to interior PointLights, sky color updates, and night emissive updates.
- Synced version to `0.1.3` across `version.ts`, `package.json`, `metadata.json`, `index.html`, `AI-PLAY.md`, and `changelog.md`.

## 0.1.2 — 2026-12-23
- Added fullscreen landscape start screen ("Tap to play") with safe fullscreen and orientation-lock requests and graceful fallback when browsers block them.
- Added portrait-mode "Rotate your phone" overlay that pauses the simulation until rotated back to landscape, plus a "Tap for fullscreen" restore button if fullscreen is exited.
- Applied safe-area inset margins (`env(safe-area-inset-*)`) so minimap, FPS, joystick, controls, and captions stay clear of notches and rounded screen edges.
- Converted all 22 buildings into hollow, enterable shells with real punched window and door openings matching outside dimensions and floor counts, seed-varied interior wall/floor/ceiling colors, daylight window glazing, and zero loading screens.
- Added building-specific room layouts for homes (living room, kitchen, bedrooms, bathroom), Vij Mart (shop floor, counter, storage), Vij Bank (hall, counters, vault), Vij Town School (halls, classrooms, office), Vij Hospital (reception, wards, doctor rooms), Vijtech/Vij Capital/Vij Industries (work areas, meeting room, CEO room), and GJ Electricity (control room, switchgear, monitoring room, fenced gas plant yard).
- Added alternating multi-floor staircases with matching floor slab cutouts and smooth elevation collision so every upper floor is walkable without loading or clipping.
- Added interactive hinged doors (exterior and interior) and per-room wall light switches with ceiling fixtures and dynamic interior lighting; doors and switches work by direct tap raycasting or contextual buttons.
- Extended `window.game` headless play API with `enter()`, `exit()`, `openDoor()`, `closeDoor()`, and `switchLight()`, and expanded `check()` to verify all rooms and doors across all 22 buildings.
- Synced version to `0.1.2` across `version.ts`, `package.json`, `metadata.json`, `index.html`, `AI-PLAY.md`, and `changelog.md`.

## 0.1.1 — 2026-12-23
- Added `.github/workflows/deploy.yml` to build `dist/` with Vite and deploy to GitHub Pages on every push to `main`.
- Set Vite `base: '/3D-Vij-city-/'` in `vite.config.ts` so built scripts and assets resolve correctly under GitHub Pages instead of loading a blank white page.
- Updated `esbuild` in `package.json` from `^0.25.0` to `^0.28.0` for clean-install compatibility with Vite 8 and synced the lockfile.
- Synced app version to `0.1.1` across `version.ts`, `package.json`, `metadata.json`, `index.html`, `AI-PLAY.md`, and `changelog.md`.

## 0.1.0 — 2026-12-23
- Initial playable 3D small town (`Vij Town`) built for mobile landscape web browsers with Three.js.
- Seeded deterministic town layout (`?seed=N` and in-app seed loader) with 14 homes (room for 35 residents) and 8 town buildings: Vij Mart, Vij Bank, Vij Town School, Vij Hospital, Vijtech, Vij Capital, Vij Industries, and GJ Electricity with its fenced gas plant yard.
- Central cobblestone square with tiered stone fountain, benches, flower beds, and street lamps; Town Park with gravel paths, duck pond, gazebo, benches, and broadleaf/pine trees.
- Procedural textures for brick, plaster, stone, metal panels, asphalt, sidewalks, cobblestone, roof shingles, grass, wood, awnings, hazard stripes, windows, and custom fascia name signs for all 22 buildings.
- Dynamic day/night sky dome (1 game day = 12 real minutes) with pause and `1x`/`5x`/`20x`/`60x` speed controls, twinkling stars, sun/moon arc, lit windows, street lamp night pools, and blinking gas plant exhaust stack beacon.
- Multi-touch mobile controls: left virtual joystick + right-side swipe to look (plus WASD/Arrow + mouse drag on desktop).
- Sliding collision against buildings, yard fences, gas tanks, fountain, pond, lamps, trees, and world boundary.
- HUD with live 2D minimap, time/speed control bar, FPS counter, quality selector (`low`/`medium`/`high`), seed loader, and contextual door nameplate caption.
- Headless testing mode (`?headless`) exposing `window.game` (`observe`, `walkTo`, `step`, `check`, `screenshot`) and `AI-PLAY.md` guide.
- Structured building footprints, door specs, and `interior` metadata stubs ready for Part 2 interiors and Part 3 furniture.
