// buildBuildingDetails.ts — Seeded opening-aware exterior details (balconies, awnings, tanks, AC units, weathering)
import * as THREE from 'three';
import { createAwningTex } from './texDetails';
import { buildMergedMesh, prepGeo } from './geoMerge';
import type { WeatheringMaterials } from './buildingWeathering';
import type { WallSegData } from './interiorTypes';
import type { MaterialLib } from './materialLib';
import { createRng } from './rng';
import type { BuildingData } from './types';

export interface BuildingDetailHandle {
  building: BuildingData;
  coreGroup: THREE.Group;
  secondaryGroup: THREE.Group;
}

const AWNING_PALETTES: Record<string, string[]> = {
  home: ['#7c4a3a', '#3f6359', '#4a5f78', '#8a6b3e', '#6f4c5d'],
  shop: ['#b54a3a', '#2e6f68', '#3c5a8a', '#9c6e2c', '#7f3e4b'],
  civic: ['#3c5a6c', '#5b6770', '#3d6352'],
  industrial: ['#48525a', '#615442', '#3f4c54'],
};

const TANK_COLORS = ['#235a8a', '#2f3840', '#8b9296', '#3a6c59'];

function hashId(seed: number, id: string): number {
  let h = (seed ^ 0x811c9dc5) >>> 0;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

function overlapsAnyOpening(w: WallSegData, offset: number, halfSpan: number): boolean {
  for (const op of w.openings) {
    if (Math.abs(offset - op.offset) < op.width * 0.5 + halfSpan) return true;
  }
  return false;
}

function wallFrame(w: WallSegData): {
  len: number; mx: number; mz: number; tx: number; tz: number; nx: number; nz: number; outYaw: number;
} {
  const dx = w.x2 - w.x1;
  const dz = w.z2 - w.z1;
  const len = Math.max(0.01, Math.hypot(dx, dz));
  const tx = dx / len;
  const tz = dz / len;
  const mx = (w.x1 + w.x2) * 0.5;
  const mz = (w.z1 + w.z2) * 0.5;
  let nx = -tz;
  let nz = tx;
  if (mx * nx + mz * nz < 0) { nx = -nx; nz = -nz; }
  return { len, mx, mz, tx, tz, nx, nz, outYaw: Math.atan2(nx, nz) };
}

function buildWaterTank(
  tx: number,
  ty: number,
  tz: number,
  scale: number,
  metalGeos: THREE.BufferGeometry[],
  tankGeos: THREE.BufferGeometry[],
  darkGeos: THREE.BufferGeometry[],
  unitBox: THREE.BoxGeometry,
  cylGeo: THREE.CylinderGeometry,
): void {
  const standH = 1.15 * scale;
  const r = 0.58 * scale;
  const h = 1.25 * scale;
  const off = r * 0.68;
  for (const [lx, lz] of [[-off, -off], [off, -off], [-off, off], [off, off]]) {
    metalGeos.push(prepGeo(unitBox, tx + lx, ty + standH * 0.5, tz + lz, 0, 0, 0, 0.07 * scale, standH, 0.07 * scale));
  }
  // Cross ring frame & platform deck
  metalGeos.push(
    prepGeo(unitBox, tx, ty + standH, tz, 0, 0, 0, r * 1.9, 0.08 * scale, r * 1.9),
    prepGeo(unitBox, tx, ty + standH * 0.45, tz - off, 0, 0, 0, off * 2, 0.05 * scale, 0.05 * scale),
    prepGeo(unitBox, tx, ty + standH * 0.45, tz + off, 0, 0, 0, off * 2, 0.05 * scale, 0.05 * scale),
  );
  // Tank cylinder + ribbed collars + cap + outlet stub
  tankGeos.push(
    prepGeo(cylGeo, tx, ty + standH + h * 0.52, tz, 0, 0, 0, r * 2, h, r * 2),
    prepGeo(cylGeo, tx, ty + standH + h * 0.25, tz, 0, 0, 0, r * 2.09, 0.08 * scale, r * 2.09),
    prepGeo(cylGeo, tx, ty + standH + h * 0.72, tz, 0, 0, 0, r * 2.09, 0.08 * scale, r * 2.09),
  );
  darkGeos.push(
    prepGeo(cylGeo, tx, ty + standH + h + 0.08 * scale, tz, 0, 0, 0, r * 0.72, 0.14 * scale, r * 0.72),
    prepGeo(cylGeo, tx + r * 0.75, ty + standH + 0.22 * scale, tz, 0, 0, Math.PI * 0.5, 0.07 * scale, 0.5 * scale, 0.07 * scale),
  );
}

function prepYawTiltBox(
  unitBox: THREE.BoxGeometry,
  px: number,
  py: number,
  pz: number,
  yaw: number,
  tiltX: number,
  sx: number,
  sy: number,
  sz: number,
): THREE.BufferGeometry {
  const g = unitBox.index ? unitBox.toNonIndexed() : unitBox.clone();
  if (!g.getAttribute('normal')) g.computeVertexNormals();
  const m = new THREE.Matrix4().makeTranslation(px, py, pz)
    .multiply(new THREE.Matrix4().makeRotationY(yaw))
    .multiply(new THREE.Matrix4().makeRotationX(tiltX))
    .multiply(new THREE.Matrix4().makeScale(sx, sy, sz));
  g.applyMatrix4(m);
  return g;
}

function buildAcUnit(
  px: number,
  py: number,
  pz: number,
  outYaw: number,
  acGeos: THREE.BufferGeometry[],
  darkGeos: THREE.BufferGeometry[],
  metalGeos: THREE.BufferGeometry[],
  unitBox: THREE.BoxGeometry,
  fanDiscGeo: THREE.CylinderGeometry,
): void {
  const c = Math.cos(outYaw);
  const s = Math.sin(outYaw);
  const lx = (x: number, z: number) => px + x * c + z * s;
  const lz = (x: number, z: number) => pz - x * s + z * c;
  // Housing box
  acGeos.push(prepGeo(unitBox, lx(0, 0.2), py, lz(0, 0.2), 0, outYaw, 0, 0.86, 0.56, 0.36));
  // Fan grille disc & side louver plate (fanDiscGeo already rotated so axis is local +Z)
  darkGeos.push(
    prepGeo(fanDiscGeo, lx(-0.14, 0.39), py, lz(-0.14, 0.39), 0, outYaw, 0, 0.42, 0.42, 0.03),
    prepGeo(unitBox, lx(0.24, 0.385), py, lz(0.24, 0.385), 0, outYaw, 0, 0.22, 0.38, 0.02),
  );
  // L-brackets underneath
  for (const bx of [-0.3, 0.3]) {
    metalGeos.push(prepGeo(unitBox, lx(bx, 0.18), py - 0.31, lz(bx, 0.18), 0, outYaw, 0, 0.05, 0.06, 0.38));
  }
}

export function buildBuildingDetails(
  b: BuildingData,
  seed: number,
  mats: MaterialLib,
  weathering: WeatheringMaterials,
): BuildingDetailHandle {
  const coreGroup = new THREE.Group();
  const secondaryGroup = new THREE.Group();
  coreGroup.position.set(b.x, 0, b.z);
  coreGroup.rotation.y = b.rotY;
  secondaryGroup.position.set(b.x, 0, b.z);
  secondaryGroup.rotation.y = b.rotY;

  const data = b.interiorData;
  if (!data) return { building: b, coreGroup, secondaryGroup };

  const rng = createRng(hashId(seed, b.id));
  const typeKey = b.category === 'home' ? 'home' : b.category === 'shop' ? 'shop' : (b.category === 'industrial' || b.category === 'utility' || b.kind === 'vmc_pwd') ? 'industrial' : 'civic';
  const awningColor = rng.pick(AWNING_PALETTES[typeKey]);
  const tankColor = rng.pick(TANK_COLORS);
  const stripedAwning = typeKey === 'shop' || (typeKey === 'home' && rng.chance(0.45));

  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const unitPlane = new THREE.PlaneGeometry(1, 1);
  const cylGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);
  const fanDiscGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);
  fanDiscGeo.rotateX(Math.PI * 0.5);

  // Core buckets (kept on Low quality)
  const concreteCore: THREE.BufferGeometry[] = [];
  const metalCore: THREE.BufferGeometry[] = [];
  const darkCore: THREE.BufferGeometry[] = [];
  const awningCore: THREE.BufferGeometry[] = [];
  const tankCore: THREE.BufferGeometry[] = [];

  // Secondary buckets (stripped on Low quality & at long distance)
  const railSec: THREE.BufferGeometry[] = [];
  const acSec: THREE.BufferGeometry[] = [];
  const darkSec: THREE.BufferGeometry[] = [];
  const metalSec: THREE.BufferGeometry[] = [];
  const awningSec: THREE.BufferGeometry[] = [];

  // Weathering overlay buckets
  const streakLightGeos: THREE.BufferGeometry[] = [];
  const streakHeavyGeos: THREE.BufferGeometry[] = [];
  const dampGeos: THREE.BufferGeometry[] = [];
  const wearGeos: THREE.BufferGeometry[] = [];

  const isHeavyWeather = typeKey === 'industrial' || rng.chance(0.32);
  let balconiesAdded = 0;
  let acAdded = 0;
  const maxBalconies = typeKey === 'home' ? 2 : typeKey === 'shop' ? 1 : 0;
  const maxAc = typeKey === 'home' ? 2 : typeKey === 'industrial' ? 3 : 2;
  const canBalcony = b.floors >= 2 && b.kind !== 'vij_capital' && b.kind !== 'bank' && b.kind !== 'hospital' && b.kind !== 'vmc_hq';
  const skipFrontBalcony = b.kind === 'vijtech' || b.kind === 'school' || b.kind === 'mart' || b.kind === 'vmc_hq' || b.kind === 'vmc_pwd';

  for (const w of data.walls) {
    if (!w.isExterior) continue;
    const f = wallFrame(w);
    const baseY = w.floor < 0 ? 0 : w.floor * b.floorHeight;
    const surf = w.thickness * 0.5 + 0.028;
    const isFront = f.nz > 0.7;

    // 1) Damp ground plinth band split cleanly around any ground-floor doorway opening
    if (w.floor <= 0) {
      const doorOps = w.openings
        .filter((op) => op.kind === 'door' && op.bottom < 1.0)
        .sort((a, z) => a.offset - z.offset);
      let cursor = -f.len * 0.5 + 0.1;
      const wallEnd = f.len * 0.5 - 0.1;
      for (const dop of doorOps) {
        const segEnd = dop.offset - dop.width * 0.5 - 0.18;
        if (segEnd - cursor > 0.45) {
          const segLen = segEnd - cursor;
          const mid = (cursor + segEnd) * 0.5;
          dampGeos.push(prepGeo(unitPlane, f.mx + f.tx * mid + f.nx * surf, 0.48, f.mz + f.tz * mid + f.nz * surf, 0, f.outYaw, 0, segLen, 0.96, 1));
        }
        cursor = dop.offset + dop.width * 0.5 + 0.18;
      }
      if (wallEnd - cursor > 0.45) {
        const segLen = wallEnd - cursor;
        const mid = (cursor + wallEnd) * 0.5;
        dampGeos.push(prepGeo(unitPlane, f.mx + f.tx * mid + f.nx * surf, 0.48, f.mz + f.tz * mid + f.nz * surf, 0, f.outYaw, 0, segLen, 0.96, 1));
      }
    }

    // 2) Rainwater streaks along eaves/top of each floor band (never crossing glass panes)
    if (f.len > 2.2) {
      const bandTarget = isHeavyWeather ? streakHeavyGeos : streakLightGeos;
      const bandY = baseY + w.height - 0.38;
      bandTarget.push(prepGeo(unitPlane, f.mx + f.nx * surf, bandY, f.mz + f.nz * surf, 0, f.outYaw, 0, f.len - 0.3, 0.72, 1));
    }

    // 3) Subtle plaster wear patches on clear solid wall spans
    if (f.len > 3.2 && rng.chance(0.55)) {
      const tryOff = rng.range(-f.len * 0.32, f.len * 0.32);
      if (!overlapsAnyOpening(w, tryOff, 0.95)) {
        wearGeos.push(prepGeo(unitPlane, f.mx + f.tx * tryOff + f.nx * surf, baseY + Math.min(w.height * 0.52, 1.8), f.mz + f.tz * tryOff + f.nz * surf, 0, f.outYaw, 0, 1.4, 1.35, 1));
      }
    }

    // 4) Window awnings + under-sill streaks + upper-floor balconies
    for (const op of w.openings) {
      if (op.kind !== 'window') continue;
      const wx = f.mx + f.tx * op.offset;
      const wz = f.mz + f.tz * op.offset;
      const wTop = baseY + op.bottom + op.height;
      const wBot = baseY + op.bottom;
      const winFloor = w.floor >= 0 ? w.floor : Math.floor((op.bottom + 0.3) / b.floorHeight);
      const slabY = winFloor * b.floorHeight;

      // Under-sill rainwater streak decal
      if (wBot > 0.55 && rng.chance(isHeavyWeather ? 0.85 : 0.6)) {
        const sTarget = isHeavyWeather ? streakHeavyGeos : streakLightGeos;
        sTarget.push(prepGeo(unitPlane, wx + f.nx * surf, wBot - 0.28, wz + f.nz * surf, 0, f.outYaw, 0, op.width * 0.92, 0.48, 1));
      }

      // Balcony on upper floor (never blocking ground doors/stairs/paths)
      const placedBalconyHere =
        canBalcony && winFloor >= 1 && balconiesAdded < maxBalconies &&
        !(isFront && skipFrontBalcony) &&
        f.len >= op.width + 1.4 && rng.chance(0.55);

      if (placedBalconyHere) {
        balconiesAdded++;
        const bW = Math.min(f.len - 1.1, op.width + 1.15);
        const bD = 0.96;
        const c = Math.cos(f.outYaw);
        const s = Math.sin(f.outYaw);
        const bp = (lx: number, lz: number): [number, number] => [wx + lx * c + lz * s, wz - lx * s + lz * c];
        const [slabX, slabZ] = bp(0, w.thickness * 0.5 + bD * 0.5);
        concreteCore.push(prepGeo(unitBox, slabX, slabY + 0.06, slabZ, 0, f.outYaw, 0, bW, 0.14, bD));
        // Support corbels
        for (const cx of [-bW * 0.36, bW * 0.36]) {
          const [bx, bz] = bp(cx, w.thickness * 0.5 + bD * 0.35);
          concreteCore.push(prepGeo(unitBox, bx, slabY - 0.11, bz, 0, f.outYaw, 0, 0.14, 0.2, bD * 0.65));
        }
        // Top railing + corner posts (core)
        const railY = slabY + 1.02;
        const [rfX, rfZ] = bp(0, w.thickness * 0.5 + bD - 0.04);
        metalCore.push(prepGeo(unitBox, rfX, railY, rfZ, 0, f.outYaw, 0, bW, 0.06, 0.06));
        for (const side of [-1, 1]) {
          const sx = side * (bW * 0.5 - 0.04);
          const [srX, srZ] = bp(sx, w.thickness * 0.5 + bD * 0.5);
          metalCore.push(prepGeo(unitBox, srX, railY, srZ, 0, f.outYaw, 0, 0.06, 0.06, bD));
          const [pX, pZ] = bp(sx, w.thickness * 0.5 + bD - 0.04);
          metalCore.push(prepGeo(unitBox, pX, slabY + 0.56, pZ, 0, f.outYaw, 0, 0.06, 0.92, 0.06));
        }
        // Thin vertical pickets (secondary LOD — stripped on Low quality)
        const pickets = Math.max(4, Math.floor(bW / 0.28));
        for (let i = 1; i < pickets; i++) {
          const pxL = -bW * 0.5 + (bW * i) / pickets;
          const [pkX, pkZ] = bp(pxL, w.thickness * 0.5 + bD - 0.04);
          railSec.push(prepGeo(unitBox, pkX, slabY + 0.56, pkZ, 0, f.outYaw, 0, 0.032, 0.88, 0.032));
        }
        for (const side of [-1, 1]) {
          const sx = side * (bW * 0.5 - 0.04);
          const [pkX, pkZ] = bp(sx, w.thickness * 0.5 + bD * 0.5);
          railSec.push(prepGeo(unitBox, pkX, slabY + 0.56, pkZ, 0, f.outYaw, 0, 0.032, 0.88, 0.032));
        }
      }

      // Window awnings (keep clear of front ground porch canopies on homes/shops)
      const awningChance = typeKey === 'shop' ? 0.82 : typeKey === 'home' ? 0.44 : typeKey === 'civic' ? 0.3 : 0.25;
      const skipFrontGround = isFront && winFloor === 0 && (typeKey === 'home' || b.kind === 'mart' || b.kind === 'school' || b.kind === 'bank' || b.kind === 'hospital' || b.kind === 'vmc_hq' || b.kind === 'vmc_pwd' || b.kind === 'bakery' || b.kind === 'hardware' || b.kind === 'pharmacy');
      if (!placedBalconyHere && !skipFrontGround && wTop < baseY + w.height - 0.14 && rng.chance(awningChance)) {
        const awW = op.width + 0.28;
        const awD = typeKey === 'shop' ? 0.85 : 0.62;
        const c = Math.cos(f.outYaw);
        const s = Math.sin(f.outYaw);
        const ax = wx + (w.thickness * 0.5 + awD * 0.45) * s;
        const az = wz + (w.thickness * 0.5 + awD * 0.45) * c;
        const target = typeKey === 'shop' || rng.chance(0.45) ? awningCore : awningSec;
        target.push(prepYawTiltBox(unitBox, ax, wTop + 0.11, az, f.outYaw, 0.34, awW, 0.08, awD));
        // Side brackets (secondary LOD)
        for (const bx of [-awW * 0.44, awW * 0.44]) {
          const brX = wx + bx * c + (w.thickness * 0.5 + awD * 0.35) * s;
          const brZ = wz - bx * s + (w.thickness * 0.5 + awD * 0.35) * c;
          metalSec.push(prepGeo(unitBox, brX, wTop - 0.02, brZ, 0, f.outYaw, 0, 0.04, 0.05, awD * 0.72));
        }
      }
    }

    // 5) Exterior AC outdoor unit on clear solid wall span
    if (acAdded < maxAc && f.len >= 3.2 && !(isFront && w.floor <= 0) && rng.chance(typeKey === 'industrial' ? 0.8 : 0.48)) {
      const candidates = [-f.len * 0.3, f.len * 0.3, 0];
      for (const off of candidates) {
        if (Math.abs(off) + 0.62 > f.len * 0.5) continue;
        if (overlapsAnyOpening(w, off, 0.68)) continue;
        const ax = f.mx + f.tx * off + f.nx * (w.thickness * 0.5);
        const az = f.mz + f.tz * off + f.nz * (w.thickness * 0.5);
        buildAcUnit(ax, baseY + Math.min(2.15, w.height - 0.7), az, f.outYaw, acSec, darkSec, metalSec, unitBox, fanDiscGeo);
        acAdded++;
        break;
      }
    }
  }

  // 6) Rooftop water tanks strictly on flat roofs clear of landmarks/solar/crowns
  if (b.roofType === 'flat' && b.kind !== 'vij_capital' && b.kind !== 'school' && b.kind !== 'bank') {
    const tankY = b.wallHeight + 0.37;
    if (b.kind === 'vijtech') {
      buildWaterTank(b.w * 0.32, tankY, -b.d * 0.32, 1.15, metalCore, tankCore, darkCore, unitBox, cylGeo);
    } else if (b.kind === 'hospital') {
      buildWaterTank(-b.w * 0.32, tankY, -b.d * 0.28, 1.35, metalCore, tankCore, darkCore, unitBox, cylGeo);
      buildWaterTank(-b.w * 0.32 + 2.1, tankY, -b.d * 0.28, 1.15, metalSec, tankCore, darkSec, unitBox, cylGeo);
    } else if (b.kind === 'mart') {
      buildWaterTank(b.w * 0.28, tankY, -b.d * 0.25, 1.1, metalCore, tankCore, darkCore, unitBox, cylGeo);
    } else if (b.kind === 'electricity') {
      buildWaterTank(-b.w * 0.25, tankY, -b.d * 0.22, 1.0, metalCore, tankCore, darkCore, unitBox, cylGeo);
    } else if (rng.chance(0.78)) {
      const tx = rng.pick([-1, 1]) * (b.w * 0.24);
      const tz = -b.d * rng.range(0.14, 0.28);
      buildWaterTank(tx, tankY, tz, rng.range(0.85, 1.08), metalCore, tankCore, darkCore, unitBox, cylGeo);
    }
  } else if (b.category === 'industrial') {
    // Large ground-side corner water tank on industrial sawtooth lot
    buildWaterTank(b.w * 0.5 + 1.4, 0, -b.d * 0.3, 1.5, metalCore, tankCore, darkCore, unitBox, cylGeo);
  }

  unitBox.dispose();
  unitPlane.dispose();
  cylGeo.dispose();
  fanDiscGeo.dispose();

  const awningMat = (() => {
    if (!stripedAwning) return mats.solid(awningColor, 0.74, 0.08);
    const t = createAwningTex(awningColor, '#f4efe4');
    mats.textures.push(t);
    const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.78, metalness: 0.04 });
    mats.materials.push(m);
    return m;
  })();
  const tankMat = mats.solid(tankColor, 0.42, 0.14);
  const acMat = mats.solid('#cfd4d8', 0.55, 0.22);

  const push = (grp: THREE.Group, m: THREE.Mesh | null) => { if (m) grp.add(m); };
  push(coreGroup, buildMergedMesh(concreteCore, mats.concrete, true, true));
  push(coreGroup, buildMergedMesh(metalCore, mats.darkMetal, true, false));
  push(coreGroup, buildMergedMesh(darkCore, mats.darkMetal, false, false));
  push(coreGroup, buildMergedMesh(awningCore, awningMat, true, false));
  push(coreGroup, buildMergedMesh(tankCore, tankMat, true, false));
  push(coreGroup, buildMergedMesh(streakLightGeos, weathering.streakLight, false, false));
  push(coreGroup, buildMergedMesh(streakHeavyGeos, weathering.streakHeavy, false, false));
  push(coreGroup, buildMergedMesh(dampGeos, weathering.dampBase, false, false));
  push(coreGroup, buildMergedMesh(wearGeos, weathering.plasterWear, false, false));

  push(secondaryGroup, buildMergedMesh(railSec, mats.darkMetal, false, false));
  push(secondaryGroup, buildMergedMesh(acSec, acMat, true, false));
  push(secondaryGroup, buildMergedMesh(darkSec, mats.darkMetal, false, false));
  push(secondaryGroup, buildMergedMesh(metalSec, mats.galvMetal, false, false));
  push(secondaryGroup, buildMergedMesh(awningSec, awningMat, true, false));

  return { building: b, coreGroup, secondaryGroup };
}
