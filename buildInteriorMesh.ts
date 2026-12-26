// buildInteriorMesh.ts — Builds merged exterior punched shells and cullable interior geometry groups
import * as THREE from 'three';
import { buildDoorsAndSwitches, type DoorMeshBinding, type SwitchMeshBinding } from './buildInteriorProps';
import { makePunchedWallGeo, makeSlabWithCutouts } from './buildWallOpening';
import { buildBuildingFurnitureMeshes, type FurnitureHitBinding } from './furnitureBuilder';
import { floorTopY, slabBottomY, SLAB_THICKNESS, TOP_CEIL_THICKNESS, UPPER_CEIL_THICKNESS, upperCeilBottomY } from './buildingMetrics';
import { buildMergedMesh, prepGeo } from './geoMerge';
import type { BuildingInteriorData, DoorObjectData } from './interiorTypes';
import type { MaterialLib } from './materialLib';
import type { BuildingData } from './types';

export type { DoorMeshBinding, SwitchMeshBinding } from './buildInteriorProps';
export type { FurnitureHitBinding } from './furnitureBuilder';
export interface BuildingCullEntry {
  building: BuildingData;
  interiorGroup: THREE.Group;
  exteriorDoor: DoorObjectData | null;
  windowMesh: THREE.Mesh | null;
}
export interface InteriorRig {
  group: THREE.Group;
  interiorGroup: THREE.Group;
  furnitureGroup: THREE.Group;
  exteriorDoor: DoorObjectData | null;
  windowMesh: THREE.Mesh | null;
  doors: DoorMeshBinding[];
  switches: SwitchMeshBinding[];
  furnitureHits: FurnitureHitBinding[];
}

export function buildInteriorMesh(b: BuildingData, data: BuildingInteriorData, mats: MaterialLib): InteriorRig {
  const root = new THREE.Group();
  root.position.set(b.x, 0, b.z);
  root.rotation.y = b.rotY;
  const shellGroup = new THREE.Group();
  const interiorGroup = new THREE.Group();
  interiorGroup.visible = false; // Culled by default; runtime reveals only inside, open-door, or very close
  root.add(shellGroup, interiorGroup);

  const extWallMat = mats.wall(b.wallStyle, b.palette.wall);
  const inWallMat = mats.solid(data.wallColor, 0.88, 0.02);
  const floorMat = mats.solid(data.floorColor, 0.78, 0.04);
  const ceilMat = mats.solid(data.ceilingColor, 0.9, 0.0);
  const trimMat = mats.solid(b.palette.trim, 0.65, 0.05);

  const extWallGeos: THREE.BufferGeometry[] = [];
  const inWallGeos: THREE.BufferGeometry[] = [];
  const paneGeos: THREE.BufferGeometry[] = [];
  const trimGeos: THREE.BufferGeometry[] = [];
  const floorGeos: THREE.BufferGeometry[] = [];
  const ceilGeos: THREE.BufferGeometry[] = [];
  const treadGeos: THREE.BufferGeometry[] = [];
  const railGeos: THREE.BufferGeometry[] = [];

  const unitPane = new THREE.PlaneGeometry(1, 1);
  const unitBox = new THREE.BoxGeometry(1, 1, 1);

  for (const w of data.walls) {
    const dx = w.x2 - w.x1; const dz = w.z2 - w.z1;
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(-dz, dx);
    const baseY = w.floor < 0 ? 0 : w.floor * b.floorHeight;
    const mx = (w.x1 + w.x2) / 2; const mz = (w.z1 + w.z2) / 2;
    const geo = makePunchedWallGeo(len, w.height, w.thickness, w.openings);
    (w.isExterior ? extWallGeos : inWallGeos).push(prepGeo(geo, mx, baseY, mz, 0, angle, 0));
    geo.dispose();

    if (w.isExterior) {
      const linerGeo = makePunchedWallGeo(len - 0.16, w.height - 0.06, 0.03, w.openings);
      const off = w.thickness / 2 + 0.015;
      inWallGeos.push(prepGeo(linerGeo, mx - Math.sin(angle) * off, baseY + 0.03, mz - Math.cos(angle) * off, 0, angle, 0));
      linerGeo.dispose();
    }

    for (const op of w.openings) {
      if (op.kind !== 'window') continue;
      const ox = mx + (op.offset * dx) / len;
      const oz = mz + (op.offset * dz) / len;
      const oy = baseY + op.bottom + op.height / 2;
      paneGeos.push(prepGeo(unitPane, ox, oy, oz, 0, angle, 0, op.width, op.height, 1));
      trimGeos.push(
        prepGeo(unitBox, ox, oy - op.height / 2 - 0.02, oz, 0, angle, 0, op.width + 0.2, 0.08, w.thickness + 0.12),
        prepGeo(unitBox, ox, oy, oz, 0, angle, 0, 0.05, op.height, 0.06),
        prepGeo(unitBox, ox, oy, oz, 0, angle, 0, op.width, 0.05, 0.06),
      );
    }
  }

  for (let f = 0; f < b.floors; f++) {
    const cutouts = data.cutoutsByFloor[f] || [];
    const slabGeo = makeSlabWithCutouts(b.w - 0.14, b.d - 0.14, SLAB_THICKNESS, cutouts);
    floorGeos.push(prepGeo(slabGeo, 0, slabBottomY(f, b.floorHeight), 0));
    slabGeo.dispose();
    if (f > 0) {
      const ucGeo = makeSlabWithCutouts(b.w - 0.16, b.d - 0.16, UPPER_CEIL_THICKNESS, cutouts);
      ceilGeos.push(prepGeo(ucGeo, 0, upperCeilBottomY(f, b.floorHeight), 0));
      ucGeo.dispose();
      // Crisp trim collar around every stair shaft cutout so edges look solid from below and above
      for (const c of cutouts) {
        const cw = c.maxX - c.minX;
        const cd = c.maxZ - c.minZ;
        const cy = floorTopY(f, b.floorHeight) - (SLAB_THICKNESS + UPPER_CEIL_THICKNESS) * 0.5;
        const th = SLAB_THICKNESS + UPPER_CEIL_THICKNESS;
        trimGeos.push(
          prepGeo(unitBox, c.minX, cy, (c.minZ + c.maxZ) * 0.5, 0, 0, 0, 0.08, th + 0.02, cd + 0.08),
          prepGeo(unitBox, c.maxX, cy, (c.minZ + c.maxZ) * 0.5, 0, 0, 0, 0.08, th + 0.02, cd + 0.08),
          prepGeo(unitBox, (c.minX + c.maxX) * 0.5, cy, c.minZ, 0, 0, 0, cw + 0.08, th + 0.02, 0.08),
          prepGeo(unitBox, (c.minX + c.maxX) * 0.5, cy, c.maxZ, 0, 0, 0, cw + 0.08, th + 0.02, 0.08),
        );
      }
    }
  }
  ceilGeos.push(prepGeo(unitBox, 0, b.wallHeight - TOP_CEIL_THICKNESS * 0.5, 0, 0, 0, 0, b.w - 0.12, TOP_CEIL_THICKNESS, b.d - 0.12));

  for (const st of data.stairs) {
    const steps = 12; const sw = st.maxX - st.minX;
    const rise = (st.yTop - st.yBottom) / steps; const run = (st.highZ - st.lowZ) / steps;
    const cx = (st.minX + st.maxX) / 2;
    for (let i = 0; i < steps; i++) {
      treadGeos.push(prepGeo(unitBox, cx, st.yBottom + (i + 0.5) * rise, st.lowZ + (i + 0.5) * run, 0, 0, 0, sw, Math.max(0.08, rise), Math.abs(run) + 0.04));
    }
    const railLen = Math.hypot(st.highZ - st.lowZ, st.yTop - st.yBottom);
    railGeos.push(prepGeo(unitBox, st.minX + 0.05, (st.yBottom + st.yTop) / 2 + 0.92, (st.lowZ + st.highZ) / 2, Math.atan2(-(st.yTop - st.yBottom), st.highZ - st.lowZ), 0, 0, 0.06, 0.06, railLen));
  }
  unitPane.dispose(); unitBox.dispose();

  const addIf = (p: THREE.Group, m: THREE.Mesh | null) => { if (m) p.add(m); return m; };
  addIf(shellGroup, buildMergedMesh(extWallGeos, extWallMat, true, true));
  addIf(shellGroup, buildMergedMesh(trimGeos, trimMat, false, true));
  const useCoolWin = b.category === 'office' || b.category === 'hospital' || b.category === 'bank' || b.category === 'utility' || b.category === 'municipal' || b.category === 'cricket';
  const windowMesh = addIf(shellGroup, buildMergedMesh(paneGeos, useCoolWin ? mats.extWindowCool : mats.extWindowWarm, false, false));
  addIf(interiorGroup, buildMergedMesh(inWallGeos, inWallMat, false, true));
  addIf(interiorGroup, buildMergedMesh(floorGeos, floorMat, false, true));
  addIf(interiorGroup, buildMergedMesh(ceilGeos, ceilMat, false, false));
  addIf(interiorGroup, buildMergedMesh(treadGeos, mats.wood, false, true));
  addIf(interiorGroup, buildMergedMesh(railGeos, mats.darkMetal, false, false));

  const { doors, switches, exteriorDoor } = buildDoorsAndSwitches(b, data, mats, shellGroup, interiorGroup);
  const furnitureGroup = new THREE.Group();
  interiorGroup.add(furnitureGroup);
  const furnitureHits = buildBuildingFurnitureMeshes(b, data, mats, furnitureGroup);
  return { group: root, interiorGroup, furnitureGroup, exteriorDoor, windowMesh, doors, switches, furnitureHits };
}
