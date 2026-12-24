# AI-PLAY.md — Vij Town (v0.1.1)

Guide for automated testers and AI agents exploring **Vij Town** in headless mode.

## Launch

Open the app with the `?headless` query flag (optionally specifying a deterministic town seed):

```
/?headless
/?headless&seed=202601
```

Wait until `typeof window.game === 'object'` before issuing commands.

## API (`window.game`)

### `window.game.observe()`
Returns plain JSON describing the current state:
- `version`: `"0.1.1"`
- `seed`: active town seed
- `time`: `{ seconds, formatted, phase, day, speed, paused }`
- `player`: `{ x, y, z, yaw, pitch }` (first-person SimGod, eye height `1.68 m`)
- `nearDoor`: closest building door within `6.5 m` (or `null`)
- `nearby`: 5 nearest buildings sorted by distance to their front door
- `visitedDoors`: array of building IDs reached via `walkTo()`
- `buildings`: list of all 22 buildings with `id`, `name`, `category`, `residentCapacity`, and `door` `{ x, z }`
- `possibleActions`: available API calls

### `window.game.walkTo(target)`
Walks the player step-by-step from the current position along a collision-aware path (same circle-vs-AABB/circle solver used in live play) and faces the target on arrival.
- Accepts a building ID (e.g. `"vij_mart"`, `"home_01"`, `"gj_electricity"`), building name (e.g. `"Vij Bank"`, `"Town School"`), `"door:<id>"`, `"square"`, `"park"`, `"yard"`, or `{ x, z }`.
- Returns `{ ok, arrived, blocked, target, distance, steps, position, visitedDoors }`.

### `window.game.step(seconds)`
Advances game time deterministically (`720` seconds = 1 full game day), updates sky/sun/moon/lamps/windows, renders immediately, and returns `observe()`.
- Example: `window.game.step(360)` advances 12 game hours (morning to night).

### `window.game.check()`
Runs structural and navigation verification:
- Checks all 22 building footprints for overlaps
- Checks resident capacity sum across the 14 homes (`35`)
- Checks spawn and every door approach point for stuck spots
- Runs BFS pathfinding from spawn to all 22 doors
- Reports any runtime JS errors captured since boot
- Returns `{ ok, buildingCount, homeCount, residentCapacity, reachableDoors, totalDoors, overlappingBuildings, unreachableDoors, stuckSpots, errors }`.

### `window.game.screenshot()`
Synchronously renders the current camera frame and returns a PNG data URL (`data:image/png;base64,...`).

## Suggested Verification Script

1. `const r = window.game.check();` — confirm `r.ok === true`, `r.buildingCount === 22`, `r.homeCount === 14`, `r.residentCapacity === 35`, `r.reachableDoors === 22`.
2. Loop over `window.game.observe().buildings` and call `window.game.walkTo(b.id)` — confirm every call returns `arrived: true`.
3. Call `window.game.step(360)` to advance into night, verify `observe().time.phase === 'Night'`, and capture `window.game.screenshot()`.
