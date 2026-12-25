# Changelog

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
