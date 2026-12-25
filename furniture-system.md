# Procedural Furniture System

- **Current Version:** `0.1.8`
- **Primary Modules:** `furniturePlanner.ts`, `furnitureBuilder.ts`
- **Status:** Active
- **Last Updated:** 2026-12-24

> **Maintenance Rule:** Whenever the Procedural Furniture System changes, add a new version entry at the top of **Version History & Changelog** below (never delete old entries) and update the technical sections in the same turn as `changelog.md`.

## Overview

The **Procedural Furniture System** furnishes all **125 rooms across all 22 buildings** with composite multi-part procedural furniture. Placement respects mandatory exclusion zones around doorways, staircases/landings, and light switches so zero furnishings block navigation.

Geometry is merged by material inside each building's cullable `interiorGroup`, adding zero draw calls for distant closed buildings. When **Breakable Engine v1.0** breaks a single piece of furniture, only that building's furniture mesh refreshes on demand.

## File Map

| File | Responsibility |
| --- | --- |
| `furnitureTypes.ts` | Contracts: `FurnitureKind`, `FurnitureItemData`, `FurnitureCollider`, `RoomAnchor`, `ExclusionRect`, `FurniturePlanResult` |
| `furnitureHome.ts` | Seeded residential room blueprints (living, kitchen, bedroom, bathroom) |
| `furnitureCivic.ts` | Civic/commercial/office/industrial/utility room blueprints (Mart, Bank, School, Hospital, Offices, GJ Electricity) |
| `furniturePlanner.ts` | Exclusion-zone clearance checker (doors, stairs, switches), overlap validation, solid collider & activity anchor generator |
| `furnitureMeshHome.ts` | Multi-part geometry emitters for beds, nightstands, wardrobes, sofas, coffee tables, TV consoles, rugs, kitchen/bath fixtures |
| `furnitureMeshCivic.ts` | Multi-part geometry emitters for aisles, counters, vault racks, desks, hospital beds/monitors, consoles, switchgear |
| `furnitureBuilder.ts` | Builds merged material-bucketed meshes grounded on `floorTopY`, plus `FurnitureHitBinding` and `raycastFurniture` for inspection/breaking |

## Key Furnishings & Exact Reference Dimensions

- **Homes:**
  - Living room: sofa, coffee table, rug, TV console, floor lamp, potted plant
  - Kitchen: counter/sink, gas stove, fridge, dining table & chairs (where space allows)
  - Bedroom: **bed** (frame top `0.26 m`, mattress top `0.47 m`, blanket top `0.50 m`, headboard at `-d/2 + 0.06`, pillows at `-d/2 + 0.32`), nightstand, wardrobe, rug, study desk/chair (larger bedrooms)
  - Bathroom: toilet, vanity sink & mirror, glass shower stall
- **Civic & Utility:**
  - Vij Mart: stocked aisles & checkout counters
  - Vij Bank: teller dividers & gold bullion vault racks
  - Vij Town School: chalkboards & student/teacher desks
  - Vij Hospital: reception, wards (beds, IV monitors, screens), exam rooms
  - Offices (Vijtech, Vij Capital, Vij Industries): dual-monitor workstations, conference tables, executive suites, workbenches
  - GJ Electricity: angled control consoles & switchgear cabinets (destroying all consoles triggers permanent blackout)

## Clearance Rules (`furniturePlanner.ts`)

- Doors: square clearance `r = max(0.88, d.width * 0.68)`
- Stairs: `[minX - 0.3, maxX + 0.3] × [minZ - 0.9, maxZ + 0.9]` on both `fromFloor` and `toFloor`
- Light switches: `±0.45 m` square around each switch
- Room walls: `0.08 m` inset; inter-furniture gap `0.06 m`

## Version History & Changelog

### 0.1.8 — 2026-12-24
- Grounded all furniture meshes on `floorTopY(it.floor, b.floorHeight)` from `buildingMetrics.ts` (ground floor `0.10 m`), matching updated slabs cleanly.
- Verified compatibility with **NPC Engine 1.0**'s horizontal sleeping pose resting on bed blankets (`floorTopY + 0.50 m`) and unique bed/desk slot reservations (`npcIndoorPath.ts`).

### 0.1.7 — 2026-12-24
- Added per-building on-demand furniture mesh rebuild support in `furnitureBuilder.ts` so **Breakable Engine v1.0** can smash individual items while keeping boot geometry merged.
- Connected GJ Electricity control consoles to permanent blackout triggers.

### 0.1.6 — 2026-12-24
- Introduced the **Procedural Furniture System** (`furnitureTypes.ts`, `furnitureHome.ts`, `furnitureCivic.ts`, `furniturePlanner.ts`, `furnitureMeshHome.ts`, `furnitureMeshCivic.ts`, `furnitureBuilder.ts`).
- Furnished all `125/125` rooms across all `22` buildings with merged material-bucketed meshes, solid floor-scoped colliders, citizen `activityAnchors`, and tap-to-inspect captions (`raycastFurniture`).
