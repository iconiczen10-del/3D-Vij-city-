# Changelog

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
