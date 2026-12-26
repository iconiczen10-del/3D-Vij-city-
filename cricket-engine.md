# Cricket Engine 1.3 (`v0.7.3` — Milestone 2 Complete)

The **Cricket Engine** adds a full south-of-town Cricket Precinct connected beyond `South Ring Rd`, with live matches, real citizen crowd AI, Board economy, Coach planning, and IndexedDB Supercomputer records:

- **`v0.7.3` (Current — Milestone 2 Complete: 3D Ball Physics, Jump-In Bat/Bowl, Board Ledger & Vij Bank Debt, Coach AI, IndexedDB Supercomputer)**
- `v0.7.2` (Live match scheduler, ball-by-ball engine & NPC match-day brain)
- `v0.7.1` / `v0.7.0` (World, citizens, stadium physics, Board HQ & interactables)
- `v0.7.4+` (Planned — Milestone 3: multi-camera broadcast viewer, replays, full Supercomputer search/compare/chart UI & procedural cricket Web Audio)

## World & Layout (`cricketConfig.ts`, `buildGround.ts`)
- **Unobstructed South Precinct:** Horizon hills pushed beyond `z = 290..365` (well outside `WORLD_BOUNDS.maxZ = 230`) so no terrain covers the stadium.
- **New Roads & Transit:** `Stadium Approach`, `Stadium Frontage Rd`, `South West Link`, and `Cricket Stadium Stop` (`stop_stadium`).
- **9 New South Homes (`home_21`–`home_29`):** Adds `26` resident slots (`77` total slots for `75` citizens).
- **25 New Citizens (`cricketRoles.ts`, `npcRoster.ts`):** `4` Vij Falcons players, `4` Vij Titans players, `8` Cricket Board/stadium staff, and `9` ordinary citizens (`75` total).

## Vij Cricket Stadium & Physics
- **Ground (`buildStadiumGround.ts`, `buildStadiumProps.ts`):** Oval outfield with baked mowing-stripe texture, boundary rope, 30-yard circle, 22-yard clay pitch, creases, stumps & bails, outdoor practice net bay with solid walls & playable bowling machine, parking bay, and precinct signs.
- **Stands & Step Elevation (`buildStadiumStands.ts`, `floorHeight.ts`):** `100` real sit-able seats across `4` stands of `25` (covered North Main Stand, East, South, West) rendered via a single `InstancedMesh`. `STAND_SPECS` drives both 3D geometry and `sampleStadiumStandY()` so players climb all 5 concrete risers smoothly via symmetric twin side stair aisles while solid `fence` colliders block back walls, side walls, and center front rails.
- **Solid Enterable Facilities (`buildStadiumRooms.ts`, `buildStadiumBoothInterior.ts`):** Non-overlapping Falcons Dressing Room, Titans Dressing Room, Umpires' Room, Ticket Booth & Gate, Scoreboard Room, Equipment Store, Public Toilets, Food Stall, 2 Sight Screens, and live `CanvasTexture` scoreboard — each with framed doorways, 4-wall `fence` colliders, and solid interior furniture (lockers, benches, counters, glass partition, desks, roller, stalls).
- **Floodlights & Data Centre (`buildStadiumLights.ts`):** `4` operable 22 m floodlight towers (with solid mast colliders) and blinking Data Centre LEDs/screen, all gated by `GJ Electricity` power (saved records stay intact during blackouts).

## Vij Cricket Board HQ (`interiorCricketRooms.ts`, `furnitureCricket.ts`, `furnitureMeshCricket.ts`, `buildCricketHq.ts`)
- **Ground Floor (6 rooms):** Board Lobby (empty trophy cabinet, jerseys, fixtures screen), Cricket Museum, Ticket & Merch Counter, Indoor Nets (bowling machine, helmet/bat racks), Physio & Gym, Data Centre (Vij Supercomputer server racks, cooling unit, big screen).
- **First Floor (5 rooms):** Chairman's Office (with glass balcony), Board Room, Match Analysis Room, Umpires' Room, Accounts & Press Room.
- All trophies, records, and milestone bats start **empty** until earned in real matches.

## Performance & Verification
- **Mobile-friendly:** Baked mowing-stripe texture, single `InstancedMesh` for all `100` seats, and `Low`-tier distance LOD hiding fine stadium details (`detailGroup`) beyond `95 m`.
- **Headless API (`headlessCricket.ts`):** `window.game.stadium()` and `window.game.cricketWorldCheck()`.
