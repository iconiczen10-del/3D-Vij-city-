# AI-PLAY.md — Vij Town (v0.11.0)

Guide for automated testers and AI agents exploring **Vij Town** and the **Imperial City Foundation** in headless mode.

## Launch

Open the app with the `?headless` query flag (optionally specifying a deterministic town seed):

```
/?headless
/?headless&seed=202601
```

Headless mode automatically bypasses the "Tap to play" fullscreen start screen so `window.game` is ready as soon as `typeof window.game === 'object'`.

## API (`window.game`)

### `window.game.imperialCheck()`
Audits the **Imperial City & Scenic Highway (`v0.11.0`)**:
- Connectivity from `h:-68` north road and town spawn through Vij's north gate (`x=0, z=-84`), the scenic S-bend Imperial Highway (`x:-12..12, z:-264..-84`), and Imperial's south gate (`x=0, z=-264`) to Imperial Square (`0, -314`).
- Wall/gate enforcement (only the south gate opens into Imperial; all other exits, highway edges, and Vij north fence wings are blocked).
- S-bend corridor clearance (`sBendInsideCorridor`, `maxSwingM` ≈ 3.0 m), bus-friendly turning radius (`minTurnRadiusM >= 50`), sightline screening across `z=-174` (`switchScreenedBothWays`), distant hill clearance, connected-area boundary checks & clamping, corridor/plot/hill overlap checks, and `z=-174` zone-switch hysteresis.

### `window.game.observe()`
Returns plain JSON describing the current state:
- `version`: `"0.11.0"`
- `seed`: active town seed
- `citizens`: `75` persistent citizens
- `time`: `{ seconds, formatted, phase, day, speed, paused }`
- `player`: `{ x, y, z, floor, yaw, pitch }` (first-person SimGod, eye height `1.66 m` above `y`)
- `insideBuilding`: `null` outdoors, or `{ buildingId, buildingName, roomName, roomId, floor, lightOn }`
- `actionDoor`: nearest door within reach (`{ id, label, isOpen }`) or `null`
- `actionSwitch`: nearest room light switch within reach (`{ id, roomName, lightOn }`) or `null`
- `nearDoor`: closest exterior building door within `6.5 m` (or `null`)
- `nearby`: 5 nearest buildings sorted by distance to their front door
- `buildings`: all 33 buildings with `id`, `name`, `category`, `floors`, `residentCapacity`, `rooms[]`, and `door`

### `window.game.walkTo(target)`
Walks the player step-by-step using collision-aware navigation to a building ID/name, `"square"`, `"park"`, `"yard"`, or `{ x, z }`.

### `window.game.enter(building)`
Walks to the building's front door, opens it, steps inside into the ground-floor entry room, and returns `{ ok, buildingId, buildingName, doorOpen, floor, room, roomId, position }`.

### `window.game.exit()`
Opens the active building's front door and walks back out to the front approach spot. Returns `{ ok, buildingId, position }`.

### `window.game.openDoor(target?)` / `window.game.closeDoor(target?)`
Opens or closes a specific door ID, a building front door (by ID/name), or the nearest door within reach. Returns `{ ok, doorId, label, isOpen }`.

### `window.game.switchLight(room?, state?)`
Toggles (or sets `true`/`false`) the light switch for the specified room ID/name or the room the player is currently standing in. Returns `{ ok, roomId, roomName, lightOn }`.

### `window.game.step(seconds)`
Advances game time deterministically (`720` seconds = 1 full game day), updates sky/sun/moon/lamps/windows/interior lights, renders immediately, and returns `observe()`.

### `window.game.check()`
Verifies:
- All 33 building footprints have zero overlaps
- All 20 homes sum to `51` resident capacity
- All 33 exterior front doors are reachable from spawn
- Every exterior and interior door opens/closes cleanly (`doorsFailedToOpen`)
- Every room on every floor of all 33 buildings (`171` rooms) is reachable (`unreachableRooms`) and furnished (`furnishedRooms`, `totalFurniture`, `furnitureColliders`, `activityAnchors`)
- Spawn and door approaches have zero stuck spots
- Zero runtime errors captured since boot

### `window.game.renderStats()` / `setQuality(q)` / `setFpsCap(cap)` / `setShadows(enabled)`
Returns live **Render Engine v2.0** telemetry (`engineName`, `totalObjects`, `visibleObjects`, `frustumCulled`, `occlusionCulled`, `interiorCulled`, `gridCellsTotal`, `gridCellsQueried`, `activeOccluders`, `vehiclesVisible`, `vehiclesCulled`, `npcsVisible`, `npcsCulled`, `lod0Count`, `lod1Count`, `lod2Count`, `fpsCap`, `shadowsEnabled`, `drawCalls`, `instancedMeshCount`, `instanceCount`, `triangles`, `fps`, `frameTimeMs`, `cullCpuMs`). Controls graphics quality (`"low" | "medium" | "high"`), FPS target (`30 | 60`), and dirty-checked directional sun shadows (`boolean`) without adaptive resolution scaling.

### `window.game.npcs()` / `window.game.npc(id)` / `window.game.npcStats()`
Inspects the **50 persistent autonomous citizens** (`npcs()` returns summaries, `npc(id)` returns full snapshot with needs and top relationships, `npcStats()` returns live simulation and rendered counts).

### `window.game.setTool(mode)` / `window.game.breakAt(x, z, radius?, dmg?)` / `window.game.damageBuilding(id, amount?)` / `window.game.breakableStats()`
Controls **Breakable Engine v1.0** (`mode`: `"hand" | "hammer" | "force"`), fires shockwave blasts, damages or collapses buildings into rubble (including **GJ Electricity** blackout), and returns live stats (`tool`, `powerOnline`, `totalTargets`, `brokenCount`, `damagedBuildings`, `collapsedBuildings`, `activeDebris`, `activeDust`, `debrisRecycled`, `blackoutTriggered`).

### `window.game.vmc()` / `window.game.expansionCheck()`
- `vmc()` returns the independent Vij Municipal Corporation treasury snapshot (`accountId`, `bankBuildingId`, `balance`, `totalIncome`, `totalExpenses`, `balanceOk`, `recentTx`, `permitsApproved`, `permitsRevoked`, `roadsAvgCondition`, `wasteAvgFill`, `openComplaints`, `resolvedComplaints`, `powerCoordinated`, `staffCount`, `serviceVisits`).
- `expansionCheck()` verifies all 33 buildings have zero AABB overlaps, both VMC buildings (`vmc_hq` with 6+ rooms, `vmc_pwd` with 3+ rooms) exist and have reachable doors from spawn, expansion roads connect cleanly, citizen count is `50`, municipal staff are assigned, and the VMC ledger balances exactly.

### `window.game.supply()` / `date()` / `weather()` / `skipDays(days)` / `setSpeed(speed)` / `setWeather(condition)`
Returns the live Food Pack supply chain snapshot (shelf/dock/raw/finished/in-transit stock, Mart & Industries accounts, debt, chaos status, open order, worker tasks, and conservation checks), calendar snapshot, weather snapshot, and deterministic time/weather controls.

### `window.game.screenshot()`
Synchronously renders the current frame and returns a PNG data URL (`data:image/png;base64,...`).
