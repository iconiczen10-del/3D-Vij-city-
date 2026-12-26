// livedInWorld.ts — Soft painted contact shadows, merged/instanced street clutter, wear decals, utility wires, bus stops, home wealth details, and road-edge greenery
import * as THREE from 'three';
import { buildMergedMesh, prepGeo } from './geoMerge';
import type { MaterialLib } from './materialLib';
import type { NpcAgent } from './npcTypes';
import type { SeasonName } from './calendarSystem';
import type { TownPlan } from './types';

export interface WirePerch {
  x: number;
  y: number;
  z: number;
  ry: number;
}

export interface BusStop {
  id: string;
  x: number;
  z: number;
  roadAxis: 'h' | 'v';
  roadCoord: number;
  dir: 1 | -1;
}

export interface LivedInWorld {
  readonly group: THREE.Group;
  readonly wirePerches: WirePerch[];
  readonly chimneyTops: Array<{ x: number; y: number; z: number }>;
  readonly busStops: BusStop[];
  setSeason(season: SeasonName): void;
  setClutterVisible(vis: boolean): void;
  setWiresVisible(vis: boolean): void;
  dispose(): void;
}

function makeRng(seed: number) {
  let s = (seed ^ 0x9e3779b9) >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function localToWorld(bx: number, bz: number, rotY: number, lx: number, lz: number): [number, number] {
  const s = Math.sin(rotY);
  const c = Math.cos(rotY);
  return [bx + lx * c + lz * s, bz - lx * s + lz * c];
}

export function buildLivedInWorld(
  plan: TownPlan,
  mats: MaterialLib,
  parent: THREE.Object3D,
  npcs: NpcAgent[],
): LivedInWorld {
  const group = new THREE.Group();
  const rng = makeRng(plan.seed + 777);
  const wirePerches: WirePerch[] = [];
  const chimneyTops: Array<{ x: number; y: number; z: number }> = [];
  const ownGeos: THREE.BufferGeometry[] = [];
  const ownMats: THREE.Material[] = [];

  const trackG = <T extends THREE.BufferGeometry>(g: T): T => (ownGeos.push(g), g);
  const trackM = <T extends THREE.Material>(m: T): T => (ownMats.push(m), m);

  // Compute home owner wealth tiers from residents' money
  const homeMoney = new Map<string, { sum: number; count: number }>();
  for (const n of npcs) {
    const cur = homeMoney.get(n.homeId) ?? { sum: 0, count: 0 };
    cur.sum += n.money;
    cur.count++;
    homeMoney.set(n.homeId, cur);
  }

  // Buckets for merged static clutter (each bucket = 1 draw call!)
  const woodGeos: THREE.BufferGeometry[] = [];
  const darkMetalGeos: THREE.BufferGeometry[] = [];
  const metalGeos: THREE.BufferGeometry[] = [];
  const concreteGeos: THREE.BufferGeometry[] = [];
  const terracottaGeos: THREE.BufferGeometry[] = [];
  const binGeos: THREE.BufferGeometry[] = [];
  const signGeos: THREE.BufferGeometry[] = [];
  const clothGeos: THREE.BufferGeometry[] = [];
  const patchGeos: THREE.BufferGeometry[] = [];
  const hedgeGeos: THREE.BufferGeometry[] = [];
  const bikeBodyGeos: THREE.BufferGeometry[] = [];
  const stoneGeos: THREE.BufferGeometry[] = [];
  const bushGeos: THREE.BufferGeometry[] = [];

  const shadowTransforms: Array<{ x: number; y: number; z: number; sx: number; sz: number; ry: number }> = [];
  const crackTransforms: Array<{ x: number; z: number; sx: number; sz: number; ry: number }> = [];
  const stainTransforms: Array<{ x: number; z: number; sx: number; sz: number; ry: number }> = [];
  const leafTransforms: Array<{ x: number; z: number; sx: number; sz: number; ry: number; color: string }> = [];
  const grassTransforms: Array<{ x: number; z: number; sx: number; sy: number; sz: number; ry: number }> = [];

  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 7);
  const unitRock = new THREE.DodecahedronGeometry(0.5, 0);

  // 1) Soft painted contact shadows beneath buildings, trees, lamps, benches, fountain, gazebo
  for (const b of plan.buildings) {
    shadowTransforms.push({ x: b.x, y: 0.035, z: b.z, sx: b.w * 1.48, sz: b.d * 1.48, ry: b.rotY });
    if (b.category === 'home' && (b.roofType === 'gable' || b.roofType === 'hip')) {
      const [cx, cz] = localToWorld(b.x, b.z, b.rotY, b.w * 0.28, -b.d * 0.18);
      chimneyTops.push({ x: cx, y: b.wallHeight + 2.6, z: cz });
    }
  }
  for (const t of plan.trees) {
    shadowTransforms.push({ x: t.x, y: 0.038, z: t.z, sx: 4.9 * t.scale, sz: 4.9 * t.scale, ry: 0 });
    // Fallen leaves scattered around broadleaf trees
    if (t.species === 'broadleaf') {
      const cnt = 2 + Math.floor(rng() * 3);
      for (let i = 0; i < cnt; i++) {
        const a = rng() * Math.PI * 2;
        const r = 1.2 + rng() * 2.4 * t.scale;
        leafTransforms.push({
          x: t.x + Math.cos(a) * r, z: t.z + Math.sin(a) * r,
          sx: 0.65 + rng() * 0.5, sz: 0.55 + rng() * 0.5, ry: rng() * Math.PI,
          color: rng() < 0.5 ? '#8f6b3e' : '#a88448',
        });
      }
    }
  }
  for (const bn of plan.benches) {
    shadowTransforms.push({ x: bn.x, y: 0.04, z: bn.z, sx: 2.35, sz: 1.05, ry: bn.rotY });
  }
  for (const l of plan.lamps) {
    shadowTransforms.push({ x: l.x, y: 0.04, z: l.z, sx: 0.72, sz: 0.72, ry: 0 });
  }
  shadowTransforms.push({ x: 0, y: 0.042, z: 0, sx: plan.square.fountainR * 2.55, sz: plan.square.fountainR * 2.55, ry: 0 });
  shadowTransforms.push({ x: plan.park.gazeboX, y: 0.042, z: plan.park.gazeboZ, sx: 8.6, sz: 8.6, ry: 0 });

  // 2) Home owner wealth differentiation: fences, gardens, paint condition patches, mailboxes, pots, washing lines
  const pushBox = (arr: THREE.BufferGeometry[], x: number, y: number, z: number, ry: number, sx: number, sy: number, sz: number, rx = 0) => {
    arr.push(prepGeo(unitBox, x, y, z, rx, ry, 0, sx, sy, sz));
  };
  const pushCyl = (arr: THREE.BufferGeometry[], x: number, y: number, z: number, sx: number, sy: number, sz: number) => {
    arr.push(prepGeo(unitCyl, x, y, z, 0, 0, 0, sx, sy, sz));
  };

  for (const b of plan.buildings) {
    const isHome = b.category === 'home';
    const isShop = b.category === 'shop' || b.category === 'bank' || b.category === 'office';
    const avgMoney = isHome ? (() => {
      const rec = homeMoney.get(b.id);
      return rec && rec.count > 0 ? rec.sum / rec.count : 300 + (b.windowSeed % 700);
    })() : 500;
    const tier: 'poor' | 'mid' | 'rich' = avgMoney < 380 ? 'poor' : avgMoney < 680 ? 'mid' : 'rich';

    // Plant pots beside doors (almost all homes & shops)
    const potOffsets = tier === 'rich' ? [-1.55, 1.55, -2.6, 2.6] : [-1.45, 1.45];
    for (const lx of potOffsets) {
      if (!isHome && Math.abs(lx) > 2) continue;
      if (isHome && tier === 'poor' && lx > 0 && rng() < 0.5) continue;
      const [px, pz] = localToWorld(b.x, b.z, b.rotY, lx, b.d / 2 + 0.58);
      pushCyl(terracottaGeos, px, 0.21, pz, 0.34, 0.42, 0.34);
      bushGeos.push(prepGeo(unitRock, px, 0.52, pz, 0, rng() * 3, 0, 0.42, 0.38, 0.42));
      shadowTransforms.push({ x: px, y: 0.045, z: pz, sx: 0.65, sz: 0.65, ry: 0 });
    }

    // Shop/civic A-frame signboards on sidewalk
    if (isShop || b.category === 'school' || b.category === 'hospital') {
      const [sx, sz] = localToWorld(b.x, b.z, b.rotY, b.w * 0.3 + 0.3, b.d / 2 + 2.25);
      pushBox(woodGeos, sx, 0.46, sz, b.rotY + 0.25, 0.52, 0.9, 0.08, 0.14);
      pushBox(signGeos, sx, 0.5, sz, b.rotY + 0.25, 0.44, 0.66, 0.1, 0.14);
      shadowTransforms.push({ x: sx, y: 0.045, z: sz, sx: 0.78, sz: 0.62, ry: b.rotY });
    }

    if (!isHome) {
      // Trash bin outside civic/commercial buildings
      const [tx, tz] = localToWorld(b.x, b.z, b.rotY, -b.w * 0.34, b.d / 2 + 1.9);
      pushCyl(binGeos, tx, 0.42, tz, 0.42, 0.84, 0.42);
      pushBox(darkMetalGeos, tx, 0.85, tz, b.rotY, 0.46, 0.06, 0.46);
      shadowTransforms.push({ x: tx, y: 0.045, z: tz, sx: 0.7, sz: 0.7, ry: 0 });

      // Patched exterior wall wear on older/industrial buildings
      if (b.category === 'industrial' || b.category === 'utility' || rng() < 0.45) {
        const [wx, wz] = localToWorld(b.x, b.z, b.rotY, (rng() - 0.5) * b.w * 0.5, -b.d / 2 - 0.06);
        pushBox(patchGeos, wx, 1.3 + rng() * 1.4, wz, b.rotY, 1.35 + rng() * 0.8, 0.9 + rng() * 0.6, 0.04);
      }
      continue;
    }

    // Mailbox near front walkway
    const [mx, mz] = localToWorld(b.x, b.z, b.rotY, 1.85, b.d / 2 + 1.85);
    pushCyl(darkMetalGeos, mx, 0.48, mz, 0.08, 0.96, 0.08);
    pushBox(metalGeos, mx, 0.98, mz, b.rotY, 0.24, 0.22, 0.44);

    // Home fences & gardens tailored to owner wealth
    const fenceZ = b.d / 2 + 1.75;
    const fenceArr = tier === 'rich' ? darkMetalGeos : woodGeos;
    const halfW = b.w / 2 + 0.35;
    for (const side of [-1, 1]) {
      const startX = side * 1.55;
      const endX = side * halfW;
      const len = Math.abs(endX - startX);
      if (len < 0.7) continue;
      const midX = (startX + endX) * 0.5;
      if (tier === 'poor') {
        // Simple weathered posts & single sagging rail
        const [px, pz] = localToWorld(b.x, b.z, b.rotY, endX, fenceZ);
        pushBox(fenceArr, px, 0.36, pz, b.rotY, 0.12, 0.72, 0.12, 0.08);
        const [rx, rz] = localToWorld(b.x, b.z, b.rotY, midX, fenceZ);
        pushBox(fenceArr, rx, 0.44, rz, b.rotY, len, 0.08, 0.08, rng() < 0.5 ? 0.05 : -0.04);
      } else if (tier === 'mid') {
        // Neat picket fence rail + posts
        const [rx, rz] = localToWorld(b.x, b.z, b.rotY, midX, fenceZ);
        pushBox(concreteGeos, rx, 0.52, rz, b.rotY, len, 0.09, 0.09);
        pushBox(concreteGeos, rx, 0.26, rz, b.rotY, len, 0.08, 0.08);
        const posts = Math.max(2, Math.floor(len / 0.85));
        for (let p = 0; p <= posts; p++) {
          const lx = startX + ((endX - startX) * p) / posts;
          const [px, pz] = localToWorld(b.x, b.z, b.rotY, lx, fenceZ);
          pushBox(concreteGeos, px, 0.38, pz, b.rotY, 0.1, 0.76, 0.1);
        }
      } else {
        // Wealthy stone plinth + wrought iron fence + manicured front hedge
        const [rx, rz] = localToWorld(b.x, b.z, b.rotY, midX, fenceZ);
        pushBox(concreteGeos, rx, 0.22, rz, b.rotY, len, 0.44, 0.24);
        pushBox(darkMetalGeos, rx, 0.72, rz, b.rotY, len, 0.08, 0.08);
        pushBox(hedgeGeos, rx, 0.48, rz - 0.55, b.rotY, len * 0.88, 0.55, 0.52);
        const posts = Math.max(2, Math.floor(len / 1.1));
        for (let p = 0; p <= posts; p++) {
          const lx = startX + ((endX - startX) * p) / posts;
          const [px, pz] = localToWorld(b.x, b.z, b.rotY, lx, fenceZ);
          pushBox(concreteGeos, px, 0.48, pz, b.rotY, 0.26, 0.96, 0.26);
        }
      }
    }

    // Wall wear patches on modest homes
    if (tier === 'poor') {
      const [wx, wz] = localToWorld(b.x, b.z, b.rotY, (rng() - 0.5) * b.w * 0.55, b.d / 2 + 0.04);
      pushBox(patchGeos, wx, 1.05 + rng() * 0.9, wz, b.rotY, 1.1 + rng() * 0.5, 0.7 + rng() * 0.5, 0.04);
    }

    // Washing lines with swaying clothes on modest & middle-income homes (side/back yard)
    if (tier !== 'rich') {
      const side = b.windowSeed % 2 === 0 ? 1 : -1;
      const lineX = side * (b.w / 2 + 1.05);
      const [p1x, p1z] = localToWorld(b.x, b.z, b.rotY, lineX, -1.6);
      const [p2x, p2z] = localToWorld(b.x, b.z, b.rotY, lineX, 1.6);
      pushCyl(darkMetalGeos, p1x, 1.05, p1z, 0.06, 2.1, 0.06);
      pushCyl(darkMetalGeos, p2x, 1.05, p2z, 0.06, 2.1, 0.06);
      for (let ci = 0; ci < 3; ci++) {
        const lz = -1.0 + ci * 1.0;
        const [cx, cz] = localToWorld(b.x, b.z, b.rotY, lineX, lz);
        pushBox(clothGeos, cx, 1.65, cz, b.rotY + Math.PI / 2, 0.54, 0.62 + (ci % 2) * 0.14, 0.05);
      }
    }
  }

  // 3) Parked bicycles & scooters near sidewalks (merged simple silhouettes)
  const addParkedVehicle = (x: number, z: number, ry: number, isScooter: boolean) => {
    const s = Math.sin(ry); const c = Math.cos(ry);
    const wOff = isScooter ? 0.52 : 0.48;
    for (const dir of [-1, 1]) {
      pushCyl(darkMetalGeos, x + c * dir * wOff, 0.28, z - s * dir * wOff, 0.52, 0.12, 0.52);
    }
    if (isScooter) {
      pushBox(bikeBodyGeos, x, 0.52, z, ry, 1.25, 0.36, 0.44);
      pushBox(darkMetalGeos, x + c * 0.42, 0.85, z - s * 0.42, ry, 0.1, 0.62, 0.46);
    } else {
      pushBox(metalGeos, x, 0.62, z, ry, 0.96, 0.12, 0.08);
      pushBox(darkMetalGeos, x + c * 0.35, 0.86, z - s * 0.35, ry, 0.08, 0.32, 0.38);
    }
    shadowTransforms.push({ x, y: 0.042, z, sx: 1.55, sz: 0.85, ry });
  };
  const bikeSpots: Array<[number, number, number, boolean]> = [
    [-12, 18.8, 0.1, true], [-10.2, 18.9, 0.18, false], [11.5, 18.8, -0.1, true],
    [13.4, 18.7, 0.05, false], [-29.8, -11, Math.PI / 2, true], [-29.8, -9.2, Math.PI / 2 + 0.1, false],
    [29.8, 12.2, Math.PI / 2, true], [14, -29.8, 0.0, false], [-14.5, -29.8, 0.12, true],
    [39, -29.6, -0.05, false], [-52, 18.6, 0.08, true], [52, 18.6, 0.14, false],
  ];
  for (const [bx, bz, ry, sc] of bikeSpots) addParkedVehicle(bx, bz, ry, sc);

  // 4) Utility poles with sagging overhead wires + bird perches!
  const wireVerts: number[] = [];
  const addWireSpan = (ax: number, az: number, bx: number, bz: number, y: number, sag: number, ry: number) => {
    const segs = 6;
    let px = ax; let py = y; let pz = az;
    for (let i = 1; i <= segs; i++) {
      const t = i / segs;
      const nx = ax + (bx - ax) * t;
      const nz = az + (bz - az) * t;
      const ny = y - Math.sin(t * Math.PI) * sag;
      wireVerts.push(px, py, pz, nx, ny, nz);
      if (i === 2 || i === 3 || i === 4) {
        wirePerches.push({ x: nx, y: ny + 0.03, z: nz, ry });
      }
      px = nx; py = ny; pz = nz;
    }
  };
  const poleRuns: Array<{ axis: 'h' | 'v'; coord: number; start: number; end: number }> = [
    { axis: 'h', coord: -18.8, start: -70, end: 70 },
    { axis: 'h', coord: 18.8, start: -70, end: 70 },
    { axis: 'v', coord: -18.8, start: -62, end: 62 },
    { axis: 'v', coord: 18.8, start: -62, end: 62 },
  ];
  for (const run of poleRuns) {
    let prevX: number | null = null;
    let prevZ: number | null = null;
    for (let pos = run.start; pos <= run.end; pos += 28) {
      // Keep central square clear of extra mid-plaza poles
      if (Math.abs(pos) < 12) continue;
      const x = run.axis === 'h' ? pos : run.coord;
      const z = run.axis === 'h' ? run.coord : pos;
      pushCyl(woodGeos, x, 3.85, z, 0.24, 7.7, 0.24);
      const ry = run.axis === 'h' ? 0 : Math.PI / 2;
      pushBox(darkMetalGeos, x, 7.25, z, ry, 0.14, 0.14, 1.55);
      shadowTransforms.push({ x, y: 0.04, z, sx: 0.85, sz: 0.85, ry: 0 });
      if (prevX !== null && prevZ !== null && Math.hypot(x - prevX, z - prevZ) <= 36) {
        addWireSpan(prevX, prevZ, x, z, 7.32, 0.65, ry);
      }
      prevX = x; prevZ = z;
    }
  }

  // 5) Marked Town Bus Stops on the inner ring road (±24) + South Cricket Stadium Stop
  const busStops: BusStop[] = [
    { id: 'stop_square_s', x: 0, z: 29.2, roadAxis: 'h', roadCoord: 24, dir: 1 },
    { id: 'stop_square_n', x: 0, z: -29.2, roadAxis: 'h', roadCoord: -24, dir: -1 },
    { id: 'stop_west', x: -29.2, z: 0, roadAxis: 'v', roadCoord: -24, dir: 1 },
    { id: 'stop_east', x: 29.2, z: 0, roadAxis: 'v', roadCoord: 24, dir: -1 },
    { id: 'stop_stadium', x: 8, z: 106.4, roadAxis: 'h', roadCoord: 100, dir: 1 },
  ];
  for (const st of busStops) {
    const ry = st.roadAxis === 'h' ? 0 : Math.PI / 2;
    pushCyl(darkMetalGeos, st.x, 1.4, st.z, 0.09, 2.8, 0.09);
    pushBox(signGeos, st.x, 2.75, st.z, ry, 0.62, 0.56, 0.08);
    const [shx, shz] = localToWorld(st.x, st.z, ry, 1.35, 0.35);
    pushBox(metalGeos, shx, 2.35, shz, ry, 2.4, 0.09, 1.15);
    pushBox(darkMetalGeos, shx - Math.cos(ry) * 1.1, 1.18, shz + Math.sin(ry) * 1.1, ry, 0.09, 2.35, 0.09);
    pushBox(darkMetalGeos, shx + Math.cos(ry) * 1.1, 1.18, shz - Math.sin(ry) * 1.1, ry, 0.09, 2.35, 0.09);
    pushBox(woodGeos, shx, 0.45, shz, ry, 1.9, 0.08, 0.44);
    shadowTransforms.push({ x: shx, y: 0.04, z: shz, sx: 2.9, sz: 1.5, ry });
  }

  // 6) Road wear: cracks & stains along roads
  for (const r of plan.roads) {
    const len = r.end - r.start;
    const count = Math.max(3, Math.floor(len / 28));
    for (let i = 0; i < count; i++) {
      const pos = r.start + 6 + rng() * (len - 12);
      const off = (rng() - 0.5) * (r.width * 0.62);
      const x = r.axis === 'h' ? pos : r.coord + off;
      const z = r.axis === 'h' ? r.coord + off : pos;
      if (rng() < 0.62) {
        crackTransforms.push({ x, z, sx: 1.8 + rng() * 1.8, sz: 1.4 + rng() * 1.6, ry: rng() * Math.PI });
      } else {
        stainTransforms.push({ x, z, sx: 1.6 + rng() * 2.2, sz: 1.2 + rng() * 1.5, ry: rng() * Math.PI });
      }
    }
  }

  // 7) Empty lots & road edges: wind-swaying grass tufts, stones, bushes
  for (let i = 0; i < 88; i++) {
    const angle = rng() * Math.PI * 2;
    const rad = 18 + rng() * 68;
    const x = Math.cos(angle) * rad;
    const z = Math.sin(angle) * rad;
    // Skip roads & building footprints
    const hitRoad = plan.roads.some((r) =>
      r.axis === 'h'
        ? Math.abs(z - r.coord) < r.width * 0.5 + r.sidewalk + 0.6 && x > r.start && x < r.end
        : Math.abs(x - r.coord) < r.width * 0.5 + r.sidewalk + 0.6 && z > r.start && z < r.end,
    );
    if (hitRoad) continue;
    const hitB = plan.buildings.some((b) => x > b.minX - 1.2 && x < b.maxX + 1.2 && z > b.minZ - 1.2 && z < b.maxZ + 1.2);
    if (hitB) continue;
    if (x > plan.square.minX - 1 && x < plan.square.maxX + 1 && z > plan.square.minZ - 1 && z < plan.square.maxZ + 1) continue;
    if (Math.hypot(x - plan.park.pondX, z - plan.park.pondZ) < plan.park.pondR + 1.4) continue;

    const kind = rng();
    if (kind < 0.62) {
      grassTransforms.push({ x, z, sx: 0.7 + rng() * 0.7, sy: 0.45 + rng() * 0.5, sz: 0.7 + rng() * 0.7, ry: rng() * Math.PI });
    } else if (kind < 0.84) {
      const s = 0.35 + rng() * 0.45;
      stoneGeos.push(prepGeo(unitRock, x, s * 0.32, z, rng(), rng() * 3, rng(), s * 1.4, s * 0.75, s));
    } else {
      const s = 0.75 + rng() * 0.55;
      bushGeos.push(prepGeo(unitRock, x, s * 0.45, z, 0, rng() * 3, 0, s * 1.3, s * 0.85, s * 1.1));
      shadowTransforms.push({ x, y: 0.036, z, sx: s * 1.6, sz: s * 1.4, ry: 0 });
    }
  }

  unitBox.dispose();
  unitCyl.dispose();
  unitRock.dispose();

  // Create merged meshes
  const addMerged = (geos: THREE.BufferGeometry[], mat: THREE.Material) => {
    const m = buildMergedMesh(geos, mat, false, false);
    if (m) group.add(m);
  };
  const bushMat = trackM(new THREE.MeshStandardMaterial({ color: '#4d6f3c', roughness: 0.9, metalness: 0.0 }));
  const grassTuftMat = trackM(new THREE.MeshStandardMaterial({ color: '#6b8f4d', roughness: 0.92, metalness: 0.0, side: THREE.DoubleSide }));
  const clothMat = trackM(new THREE.MeshStandardMaterial({ color: '#e3dcd0', roughness: 0.86, metalness: 0.0, side: THREE.DoubleSide }));
  mats.attachWindSway(grassTuftMat, 0.95);
  mats.attachWindSway(clothMat, 0.45);
  mats.attachWindSway(bushMat, 0.16);

  addMerged(woodGeos, mats.wood);
  addMerged(darkMetalGeos, mats.darkMetal);
  addMerged(metalGeos, mats.galvMetal);
  addMerged(concreteGeos, mats.concrete);
  addMerged(terracottaGeos, mats.solid('#a65c42', 0.85, 0.02));
  addMerged(binGeos, mats.solid('#3f5848', 0.65, 0.25));
  addMerged(signGeos, mats.solid('#d49a3a', 0.55, 0.1));
  addMerged(clothGeos, clothMat);
  addMerged(patchGeos, mats.solid('#998f82', 0.95, 0.0));
  addMerged(hedgeGeos, bushMat);
  addMerged(bikeBodyGeos, mats.solid('#b54d3c', 0.35, 0.35));
  addMerged(stoneGeos, mats.solid('#7c7d7a', 0.92, 0.02));
  addMerged(bushGeos, bushMat);

  // Overhead utility wires (1 draw call!)
  let wireLines: THREE.LineSegments | null = null;
  if (wireVerts.length > 0) {
    const wGeo = trackG(new THREE.BufferGeometry());
    wGeo.setAttribute('position', new THREE.Float32BufferAttribute(wireVerts, 3));
    const wMat = trackM(new THREE.LineBasicMaterial({ color: '#1b2026', transparent: true, opacity: 0.78 }));
    wireLines = new THREE.LineSegments(wGeo, wMat);
    group.add(wireLines);
  }

  // Instanced soft contact shadows (1 draw call!)
  const dummy = new THREE.Object3D();
  if (shadowTransforms.length > 0) {
    const sGeo = trackG(new THREE.PlaneGeometry(1, 1));
    sGeo.rotateX(-Math.PI / 2);
    const sMesh = new THREE.InstancedMesh(sGeo, mats.contactShadow, shadowTransforms.length);
    shadowTransforms.forEach((st, i) => {
      dummy.position.set(st.x, st.y, st.z);
      dummy.rotation.set(0, st.ry, 0);
      dummy.scale.set(st.sx, 1, st.sz);
      dummy.updateMatrix();
      sMesh.setMatrixAt(i, dummy.matrix);
    });
    sMesh.instanceMatrix.needsUpdate = true;
    sMesh.computeBoundingSphere();
    group.add(sMesh);
  }

  // Instanced cracks & stains (2 draw calls total!)
  if (crackTransforms.length > 0) {
    const cGeo = trackG(new THREE.PlaneGeometry(1, 1));
    cGeo.rotateX(-Math.PI / 2);
    const cMesh = new THREE.InstancedMesh(cGeo, mats.crackDecal, crackTransforms.length);
    crackTransforms.forEach((st, i) => {
      dummy.position.set(st.x, 0.094, st.z);
      dummy.rotation.set(0, st.ry, 0);
      dummy.scale.set(st.sx, 1, st.sz);
      dummy.updateMatrix();
      cMesh.setMatrixAt(i, dummy.matrix);
    });
    cMesh.instanceMatrix.needsUpdate = true;
    cMesh.computeBoundingSphere();
    group.add(cMesh);
  }
  if (stainTransforms.length > 0) {
    const stGeo = trackG(new THREE.PlaneGeometry(1, 1));
    stGeo.rotateX(-Math.PI / 2);
    const stMesh = new THREE.InstancedMesh(stGeo, mats.stainDecal, stainTransforms.length);
    stainTransforms.forEach((st, i) => {
      dummy.position.set(st.x, 0.093, st.z);
      dummy.rotation.set(0, st.ry, 0);
      dummy.scale.set(st.sx, 1, st.sz);
      dummy.updateMatrix();
      stMesh.setMatrixAt(i, dummy.matrix);
    });
    stMesh.instanceMatrix.needsUpdate = true;
    stMesh.computeBoundingSphere();
    group.add(stMesh);
  }

  // Instanced fallen leaves (1 draw call!)
  let leafMesh: THREE.InstancedMesh | null = null;
  if (leafTransforms.length > 0) {
    const lGeo = trackG(new THREE.PlaneGeometry(0.42, 0.28));
    lGeo.rotateX(-Math.PI / 2);
    const lMat = trackM(new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0.0 }));
    leafMesh = new THREE.InstancedMesh(lGeo, lMat, leafTransforms.length);
    const col = new THREE.Color();
    leafTransforms.forEach((st, i) => {
      dummy.position.set(st.x, 0.048, st.z);
      dummy.rotation.set(0, st.ry, 0);
      dummy.scale.set(st.sx, 1, st.sz);
      dummy.updateMatrix();
      leafMesh!.setMatrixAt(i, dummy.matrix);
      col.set(st.color);
      leafMesh!.setColorAt(i, col);
    });
    leafMesh.instanceMatrix.needsUpdate = true;
    if (leafMesh.instanceColor) leafMesh.instanceColor.needsUpdate = true;
    leafMesh.computeBoundingSphere();
    group.add(leafMesh);
  }

  // Instanced wind-swaying grass tufts (1 draw call!)
  if (grassTransforms.length > 0) {
    const gGeo = trackG(new THREE.PlaneGeometry(0.68, 0.56));
    gGeo.translate(0, 0.28, 0);
    const gMesh = new THREE.InstancedMesh(gGeo, grassTuftMat, grassTransforms.length);
    grassTransforms.forEach((st, i) => {
      dummy.position.set(st.x, 0.02, st.z);
      dummy.rotation.set(0, st.ry, 0);
      dummy.scale.set(st.sx, st.sy, st.sz);
      dummy.updateMatrix();
      gMesh.setMatrixAt(i, dummy.matrix);
    });
    gMesh.instanceMatrix.needsUpdate = true;
    gMesh.computeBoundingSphere();
    group.add(gMesh);
  }

  parent.add(group);

  let curSeason = '';
  const setSeason = (season: SeasonName) => {
    if (season === curSeason) return;
    curSeason = season;
    if (season === 'Spring') {
      bushMat.color.set('#4e753e');
      grassTuftMat.color.set('#6f994f');
      if (leafMesh) leafMesh.visible = false;
    } else if (season === 'Summer') {
      bushMat.color.set('#6c7544');
      grassTuftMat.color.set('#9c9054');
      if (leafMesh) leafMesh.visible = true;
    } else if (season === 'Rainy') {
      bushMat.color.set('#386632');
      grassTuftMat.color.set('#4f8242');
      if (leafMesh) leafMesh.visible = false;
    } else {
      bushMat.color.set('#5c5947');
      grassTuftMat.color.set('#7a7354');
      if (leafMesh) leafMesh.visible = true;
    }
  };
  setSeason('Spring');

  return {
    group,
    wirePerches,
    chimneyTops,
    busStops,
    setSeason,
    setClutterVisible: (vis) => {
      for (const ch of group.children) {
        if (ch !== wireLines) ch.visible = vis;
      }
    },
    setWiresVisible: (vis) => { if (wireLines) wireLines.visible = vis; },
    dispose: () => {
      parent.remove(group);
      ownGeos.forEach((g) => g.dispose());
      ownMats.forEach((m) => m.dispose());
    },
  };
}
