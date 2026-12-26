// townLife.ts — Budgeted ambient life: birds on wires, stray dogs & cats, chimney smoke, and wind-blown falling leaves
import * as THREE from 'three';
import type { SeasonName } from './calendarSystem';
import type { WirePerch } from './livedInWorld';
import type { MaterialLib } from './materialLib';
import type { QualityLevel } from './types';
import type { WeatherSnapshot } from './weatherSystem';

export interface TownLife {
  setQuality(q: QualityLevel): void;
  setLowShed(hideSmokeAndBirds: boolean): void;
  rebuild(wirePerches: WirePerch[], chimneyTops: Array<{ x: number; y: number; z: number }>): void;
  update(
    dt: number,
    elapsedSec: number,
    px: number,
    pz: number,
    insideBuilding: boolean,
    weather: WeatherSnapshot,
    season: SeasonName,
    nightFactor: number,
    camX: number,
    camY: number,
    camZ: number,
  ): void;
  dispose(): void;
}

interface BirdAgent {
  group: THREE.Group;
  wingL: THREE.Mesh;
  wingR: THREE.Mesh;
  perch: WirePerch;
  state: 'perched' | 'flying';
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  flyTimer: number;
  flapPhase: number;
  peckTimer: number;
}

interface PetAgent {
  group: THREE.Group;
  legs: THREE.Mesh[];
  tail: THREE.Mesh;
  kind: 'dog' | 'cat';
  x: number;
  z: number;
  homeX: number;
  homeZ: number;
  tx: number;
  tz: number;
  yaw: number;
  waitTimer: number;
  walkPhase: number;
  speed: number;
  shelterBias: number;
}

interface SmokeParticle {
  x: number;
  y: number;
  z: number;
  age: number;
  life: number;
  chimneyIdx: number;
  size: number;
}

interface LeafParticle {
  x: number;
  y: number;
  z: number;
  phase: number;
  fallSpeed: number;
  rotY: number;
  rotX: number;
  colorIdx: number;
}

function qualityCounts(q: QualityLevel) {
  if (q === 'low') return { birds: 6, pets: 3, smoke: 18, leaves: 20 };
  if (q === 'high') return { birds: 16, pets: 7, smoke: 40, leaves: 56 };
  return { birds: 10, pets: 5, smoke: 28, leaves: 36 };
}

function makeRng(seed: number) {
  let s = (seed ^ 0x5f3759df) >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function createTownLife(
  scene: THREE.Scene,
  initialQuality: QualityLevel,
  initialPerches: WirePerch[],
  initialChimneys: Array<{ x: number; y: number; z: number }>,
  mats: MaterialLib,
): TownLife {
  const root = new THREE.Group();
  root.name = 'town_life';
  scene.add(root);

  const ownGeos: THREE.BufferGeometry[] = [];
  const ownMats: THREE.Material[] = [];
  const trackG = <T extends THREE.BufferGeometry>(g: T): T => (ownGeos.push(g), g);
  const trackM = <T extends THREE.Material>(m: T): T => (ownMats.push(m), m);

  // Shared geometries & materials for birds & pets
  const birdBodyGeo = trackG(new THREE.BoxGeometry(0.14, 0.11, 0.24));
  const birdHeadGeo = trackG(new THREE.BoxGeometry(0.1, 0.1, 0.11));
  const birdWingGeo = trackG(new THREE.BoxGeometry(0.26, 0.025, 0.14));
  birdWingGeo.translate(0.13, 0, 0);
  const birdMats = [
    trackM(new THREE.MeshStandardMaterial({ color: '#3b424c', roughness: 0.85, metalness: 0.0 })),
    trackM(new THREE.MeshStandardMaterial({ color: '#5c4b3c', roughness: 0.85, metalness: 0.0 })),
    trackM(new THREE.MeshStandardMaterial({ color: '#2b323b', roughness: 0.82, metalness: 0.0 })),
  ];

  const petBodyGeo = trackG(new THREE.BoxGeometry(0.28, 0.22, 0.56));
  const petHeadGeo = trackG(new THREE.BoxGeometry(0.2, 0.18, 0.22));
  const petEarGeo = trackG(new THREE.BoxGeometry(0.06, 0.09, 0.06));
  const petLegGeo = trackG(new THREE.BoxGeometry(0.07, 0.22, 0.07));
  petLegGeo.translate(0, -0.11, 0);
  const petTailGeo = trackG(new THREE.BoxGeometry(0.055, 0.055, 0.26));
  petTailGeo.translate(0, 0, -0.13);
  const petShadowGeo = trackG(new THREE.PlaneGeometry(0.75, 0.9));
  petShadowGeo.rotateX(-Math.PI / 2);

  const dogMats = [
    trackM(new THREE.MeshStandardMaterial({ color: '#9e6b43', roughness: 0.9 })),
    trackM(new THREE.MeshStandardMaterial({ color: '#c29b6b', roughness: 0.9 })),
    trackM(new THREE.MeshStandardMaterial({ color: '#4d3b2f', roughness: 0.9 })),
  ];
  const catMats = [
    trackM(new THREE.MeshStandardMaterial({ color: '#6e7378', roughness: 0.88 })),
    trackM(new THREE.MeshStandardMaterial({ color: '#c87e42', roughness: 0.88 })),
    trackM(new THREE.MeshStandardMaterial({ color: '#2c2f33', roughness: 0.88 })),
  ];

  // Instanced chimney smoke (1 draw call)
  const MAX_SMOKE = 40;
  const smokeGeo = trackG(new THREE.PlaneGeometry(1, 1));
  const smokeMesh = new THREE.InstancedMesh(smokeGeo, mats.smokePuff, MAX_SMOKE);
  smokeMesh.frustumCulled = false;
  smokeMesh.count = 0;
  root.add(smokeMesh);

  // Instanced falling leaves (1 draw call)
  const MAX_LEAVES = 56;
  const leafGeo = trackG(new THREE.PlaneGeometry(0.24, 0.14));
  const leafMat = trackM(new THREE.MeshStandardMaterial({
    color: '#ffffff', roughness: 0.9, metalness: 0.0, side: THREE.DoubleSide,
  }));
  const leafMesh = new THREE.InstancedMesh(leafGeo, leafMat, MAX_LEAVES);
  leafMesh.frustumCulled = false;
  leafMesh.count = 0;
  root.add(leafMesh);

  const leafPalettes: Record<SeasonName, string[]> = {
    Spring: ['#e6b6c2', '#8db364', '#f2d9e0'],
    Summer: ['#9b8348', '#b89a56', '#7b6c3b'],
    Rainy: ['#4f7d3a', '#639448', '#3c632d'],
    Winter: ['#8c5b32', '#a8743e', '#6f4c2e'],
  };

  let quality = initialQuality;
  let lowShedSmokeBirds = false;
  let petFrameTick = 0;
  let perches = initialPerches;
  let chimneys = initialChimneys;
  let birds: BirdAgent[] = [];
  let pets: PetAgent[] = [];
  const smokePool: SmokeParticle[] = [];
  const leafPool: LeafParticle[] = [];

  const birdsGroup = new THREE.Group();
  const petsGroup = new THREE.Group();
  root.add(birdsGroup, petsGroup);

  const _dummy = new THREE.Object3D();
  const _col = new THREE.Color();
  const rng = makeRng(4207);

  const petAnchors: Array<[number, number]> = [
    [-6, 12], [7, -9], [-12, -14], [14, 15], [38, -42], [-28, 12], [29, -15],
  ];

  const clearActors = () => {
    while (birdsGroup.children.length > 0) birdsGroup.remove(birdsGroup.children[0]);
    while (petsGroup.children.length > 0) petsGroup.remove(petsGroup.children[0]);
    birds = [];
    pets = [];
  };

  const buildActors = () => {
    clearActors();
    const counts = qualityCounts(quality);

    // Build birds perched along utility wires
    if (perches.length > 0) {
      const step = Math.max(1, Math.floor(perches.length / counts.birds));
      for (let i = 0; i < counts.birds; i++) {
        const p = perches[(i * step) % perches.length];
        const bMat = birdMats[i % birdMats.length];
        const g = new THREE.Group();
        const body = new THREE.Mesh(birdBodyGeo, bMat);
        const head = new THREE.Mesh(birdHeadGeo, bMat);
        head.position.set(0, 0.07, 0.12);
        const wingL = new THREE.Mesh(birdWingGeo, bMat);
        wingL.position.set(0.06, 0.03, 0);
        const wingR = new THREE.Mesh(birdWingGeo, bMat);
        wingR.scale.x = -1;
        wingR.position.set(-0.06, 0.03, 0);
        g.add(body, head, wingL, wingR);
        g.position.set(p.x, p.y + 0.06, p.z);
        g.rotation.y = p.ry + (rng() - 0.5) * 1.4;
        birdsGroup.add(g);
        birds.push({
          group: g, wingL, wingR, perch: p, state: 'perched',
          x: p.x, y: p.y + 0.06, z: p.z, vx: 0, vy: 0, vz: 0,
          flyTimer: 0, flapPhase: rng() * Math.PI * 2, peckTimer: 1 + rng() * 3,
        });
      }
    }

    // Build stray dogs & cats around square, sidewalks, and park
    for (let i = 0; i < counts.pets; i++) {
      const kind: 'dog' | 'cat' = i % 2 === 0 ? 'dog' : 'cat';
      const mat = kind === 'dog' ? dogMats[i % dogMats.length] : catMats[i % catMats.length];
      const scale = kind === 'dog' ? 0.92 + rng() * 0.22 : 0.62 + rng() * 0.12;
      const g = new THREE.Group();
      const body = new THREE.Mesh(petBodyGeo, mat);
      body.position.y = 0.28;
      const head = new THREE.Mesh(petHeadGeo, mat);
      head.position.set(0, 0.36, 0.3);
      const earL = new THREE.Mesh(petEarGeo, mat);
      earL.position.set(-0.065, 0.46, 0.31);
      const earR = new THREE.Mesh(petEarGeo, mat);
      earR.position.set(0.065, 0.46, 0.31);
      const tail = new THREE.Mesh(petTailGeo, mat);
      tail.position.set(0, 0.34, -0.26);
      tail.rotation.x = kind === 'cat' ? 0.65 : 0.3;
      const legs: THREE.Mesh[] = [];
      const legOffsets: Array<[number, number]> = [[-0.09, 0.18], [0.09, 0.18], [-0.09, -0.18], [0.09, -0.18]];
      for (const [lx, lz] of legOffsets) {
        const leg = new THREE.Mesh(petLegGeo, mat);
        leg.position.set(lx, 0.22, lz);
        legs.push(leg);
        g.add(leg);
      }
      const shadow = new THREE.Mesh(petShadowGeo, mats.contactShadow);
      shadow.position.y = 0.032;
      g.add(shadow, body, head, earL, earR, tail);
      g.scale.setScalar(scale);

      const [ax, az] = petAnchors[i % petAnchors.length];
      g.position.set(ax, 0, az);
      petsGroup.add(g);
      pets.push({
        group: g, legs, tail, kind,
        x: ax, z: az, homeX: ax, homeZ: az,
        tx: ax + (rng() - 0.5) * 9, tz: az + (rng() - 0.5) * 9,
        yaw: rng() * Math.PI * 2, waitTimer: rng() * 2,
        walkPhase: rng() * Math.PI * 2,
        speed: kind === 'dog' ? 1.45 + rng() * 0.45 : 1.05 + rng() * 0.35,
        shelterBias: rng(),
      });
    }

    // Re-seed smoke pool
    smokePool.length = 0;
    if (chimneys.length > 0) {
      for (let i = 0; i < MAX_SMOKE; i++) {
        const cIdx = i % chimneys.length;
        const c = chimneys[cIdx];
        smokePool.push({
          x: c.x, y: c.y, z: c.z,
          age: rng() * 5.0, life: 4.2 + rng() * 2.4,
          chimneyIdx: cIdx, size: 0.55 + rng() * 0.45,
        });
      }
    }

    // Re-seed leaf pool
    leafPool.length = 0;
    for (let i = 0; i < MAX_LEAVES; i++) {
      leafPool.push({
        x: (rng() - 0.5) * 32,
        y: rng() * 9.5,
        z: (rng() - 0.5) * 32,
        phase: rng() * Math.PI * 2,
        fallSpeed: 0.55 + rng() * 0.55,
        rotY: rng() * Math.PI * 2,
        rotX: rng() * Math.PI,
        colorIdx: i % 3,
      });
    }
  };
  buildActors();

  let lastLeafSeason: SeasonName | '' = '';
  const updateLeafColors = (season: SeasonName) => {
    if (season === lastLeafSeason) return;
    lastLeafSeason = season;
    const pal = leafPalettes[season];
    for (let i = 0; i < MAX_LEAVES; i++) {
      _col.set(pal[leafPool[i].colorIdx % pal.length]);
      leafMesh.setColorAt(i, _col);
    }
    if (leafMesh.instanceColor) leafMesh.instanceColor.needsUpdate = true;
  };

  return {
    setQuality: (q) => {
      if (q === quality) return;
      quality = q;
      buildActors();
    },
    setLowShed: (hide) => {
      lowShedSmokeBirds = hide;
      if (hide) {
        birdsGroup.visible = false;
        smokeMesh.count = 0;
        leafMesh.count = 0;
      }
    },
    rebuild: (nextPerches, nextChimneys) => {
      perches = nextPerches;
      chimneys = nextChimneys;
      buildActors();
    },
    update: (dt, elapsedSec, px, pz, insideBuilding, weather, season, nightFactor, camX, camY, camZ) => {
      const counts = qualityCounts(quality);
      const rainHidden = weather.rainIntensity > 0.45;
      const nightReduced = nightFactor > 0.72;
      const windFactor = Math.max(0.15, weather.windKmh / 16);
      petFrameTick = (petFrameTick + 1) & 0xffff;

      // 1) Birds on wires: take off when player comes within 8m
      const showBirds = !insideBuilding && !lowShedSmokeBirds;
      birdsGroup.visible = showBirds;
      if (showBirds) {
        for (let i = 0; i < birds.length; i++) {
          const b = birds[i];
          const shouldHide = rainHidden || (nightReduced && i % 2 === 1);
          if (shouldHide && b.state === 'perched') {
            b.group.visible = false;
            continue;
          }
          const dSq = (b.x - px) * (b.x - px) + (b.z - pz) * (b.z - pz);
          if (b.state === 'perched') {
            b.group.visible = dSq < 92 * 92;
            if (!b.group.visible) continue;
            b.wingL.rotation.z = -0.15;
            b.wingR.rotation.z = 0.15;
            b.peckTimer -= dt;
            if (b.peckTimer <= 0) {
              b.peckTimer = 1.6 + rng() * 3.5;
              b.group.rotation.y = b.perch.ry + (rng() - 0.5) * 1.8;
            }
            if (dSq < 64) {
              // Take off away from player
              b.state = 'flying';
              b.flyTimer = 5.5 + rng() * 3.5;
              const dx = b.x - px;
              const dz = b.z - pz;
              const len = Math.max(0.1, Math.hypot(dx, dz));
              b.vx = (dx / len) * (4.2 + rng() * 2.0) + (rng() - 0.5) * 1.5;
              b.vz = (dz / len) * (4.2 + rng() * 2.0) + (rng() - 0.5) * 1.5;
              b.vy = 2.6 + rng() * 1.6;
            }
          } else {
            b.group.visible = true;
            b.flyTimer -= dt;
            b.flapPhase += dt * 19;
            const flap = Math.sin(b.flapPhase) * 0.95;
            b.wingL.rotation.z = flap;
            b.wingR.rotation.z = -flap;
            if (b.flyTimer > 1.8) {
              b.x += b.vx * dt;
              b.z += b.vz * dt;
              b.y = Math.min(18, b.y + b.vy * dt);
              b.vy *= Math.max(0, 1 - dt * 0.6);
              // Gentle curve
              const turn = dt * 0.55;
              const nvx = b.vx * Math.cos(turn) - b.vz * Math.sin(turn);
              const nvz = b.vx * Math.sin(turn) + b.vz * Math.cos(turn);
              b.vx = nvx; b.vz = nvz;
              b.group.rotation.y = Math.atan2(b.vx, b.vz);
            } else {
              // Return to wire perch once player leaves
              const tx = b.perch.x; const ty = b.perch.y + 0.06; const tz = b.perch.z;
              const dPerch = Math.hypot(tx - b.x, ty - b.y, tz - b.z);
              const pdSq = (tx - px) * (tx - px) + (tz - pz) * (tz - pz);
              if (dPerch < 0.35 && pdSq > 100) {
                b.state = 'perched';
                b.x = tx; b.y = ty; b.z = tz;
                b.vx = 0; b.vy = 0; b.vz = 0;
              } else if (pdSq <= 100) {
                b.flyTimer = 2.2;
                b.x += Math.sin(elapsedSec + i) * dt * 2.5;
                b.z += Math.cos(elapsedSec + i) * dt * 2.5;
              } else {
                const spd = 4.6;
                b.vx = ((tx - b.x) / dPerch) * spd;
                b.vy = ((ty - b.y) / dPerch) * spd;
                b.vz = ((tz - b.z) / dPerch) * spd;
                b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
                b.group.rotation.y = Math.atan2(b.vx, b.vz);
              }
            }
            b.group.position.set(b.x, b.y, b.z);
          }
        }
      }

      // 2) Stray dogs & cats (hidden indoors, reduced in rain/night, culled > 65m)
      petsGroup.visible = !insideBuilding;
      if (!insideBuilding) {
        for (let i = 0; i < pets.length; i++) {
          const p = pets[i];
          const sheltered = (rainHidden && p.shelterBias < 0.8) || (nightReduced && p.shelterBias < 0.6);
          const distSq = (p.x - px) * (p.x - px) + (p.z - pz) * (p.z - pz);
          p.group.visible = !sheltered && distSq < 65 * 65;
          if (!p.group.visible) continue;
          if (distSq > 28 * 28 && (petFrameTick + i) % 3 !== 0) continue;

          if (p.waitTimer > 0) {
            p.waitTimer -= dt;
            for (const l of p.legs) l.rotation.x *= 0.82;
            p.tail.rotation.y = Math.sin(elapsedSec * (p.kind === 'dog' ? 6.5 : 2.2) + i) * 0.45;
            continue;
          }

          let dx = p.tx - p.x;
          let dz = p.tz - p.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.45) {
            p.waitTimer = 1.4 + rng() * 3.8;
            const ang = rng() * Math.PI * 2;
            const rad = 2.5 + rng() * 8.5;
            p.tx = p.homeX + Math.cos(ang) * rad;
            p.tz = p.homeZ + Math.sin(ang) * rad;
            continue;
          }

          // Gently sidestep player if very close
          const pdx = p.x - px;
          const pdz = p.z - pz;
          const pDist = Math.hypot(pdx, pdz);
          if (pDist < 2.2 && pDist > 0.05) {
            dx += (pdx / pDist) * 2.5;
            dz += (pdz / pDist) * 2.5;
          }
          const nLen = Math.max(0.01, Math.hypot(dx, dz));
          const vx = (dx / nLen) * p.speed;
          const vz = (dz / nLen) * p.speed;
          p.x += vx * dt;
          p.z += vz * dt;
          p.yaw = Math.atan2(vx, vz);
          p.group.position.set(p.x, 0, p.z);
          p.group.rotation.y = p.yaw;

          p.walkPhase += dt * p.speed * 7.5;
          const sw = Math.sin(p.walkPhase) * 0.48;
          p.legs[0].rotation.x = sw;
          p.legs[1].rotation.x = -sw;
          p.legs[2].rotation.x = -sw;
          p.legs[3].rotation.x = sw;
          p.tail.rotation.y = Math.sin(elapsedSec * (p.kind === 'dog' ? 7.5 : 3.2) + i) * 0.35;
        }
      }

      // 3) Chimney smoke (1 instanced draw call; stronger in Winter, suppressed in heavy rain)
      const smokeActive = !insideBuilding && !lowShedSmokeBirds && chimneys.length > 0 && weather.rainIntensity < 0.65;
      if (!smokeActive) {
        smokeMesh.count = 0;
      } else {
        const sCount = Math.min(counts.smoke, season === 'Winter' ? counts.smoke : Math.floor(counts.smoke * 0.7));
        smokeMesh.count = sCount;
        const driftX = 0.25 + windFactor * 1.15;
        const driftZ = 0.12 + windFactor * 0.35;
        for (let i = 0; i < sCount; i++) {
          const sp = smokePool[i];
          sp.age += dt;
          if (sp.age >= sp.life) {
            const c = chimneys[sp.chimneyIdx];
            sp.x = c.x; sp.y = c.y; sp.z = c.z; sp.age = 0;
          } else {
            sp.x += driftX * dt;
            sp.z += driftZ * dt;
            sp.y += (0.85 + Math.sin(sp.age * 1.5 + i) * 0.15) * dt;
          }
          const t = sp.age / sp.life;
          const env = t < 0.2 ? t / 0.2 : Math.max(0, 1 - (t - 0.2) / 0.8);
          const sc = sp.size * (0.55 + t * 2.4) * env;
          _dummy.position.set(sp.x, sp.y, sp.z);
          _dummy.lookAt(camX, camY, camZ);
          _dummy.scale.set(sc, sc, sc);
          _dummy.updateMatrix();
          smokeMesh.setMatrixAt(i, _dummy.matrix);
        }
        smokeMesh.instanceMatrix.needsUpdate = true;
      }

      // 4) Falling leaves around player (never indoors!)
      updateLeafColors(season);
      if (insideBuilding || lowShedSmokeBirds) {
        leafMesh.count = 0;
      } else {
        const seasonMult = season === 'Winter' ? 1.0 : season === 'Summer' ? 0.75 : season === 'Spring' ? 0.55 : 0.25;
        const lCount = Math.min(counts.leaves, Math.floor(counts.leaves * Math.min(1, seasonMult + windFactor * 0.25)));
        leafMesh.count = lCount;
        const windDrift = 0.4 + weather.windKmh * 0.08;
        for (let i = 0; i < lCount; i++) {
          const lp = leafPool[i];
          lp.y -= lp.fallSpeed * (weather.isRaining ? 1.45 : 1.0) * dt;
          lp.x += (windDrift + Math.sin(elapsedSec * 1.8 + lp.phase) * 0.8) * dt;
          lp.z += Math.cos(elapsedSec * 1.4 + lp.phase) * 0.45 * dt;
          lp.rotY += dt * 1.8;
          lp.rotX += dt * 2.2;
          if (lp.y < 0.15 || Math.abs(lp.x - px) > 19 || Math.abs(lp.z - pz) > 19) {
            lp.x = px + (rng() - 0.5) * 30;
            lp.z = pz + (rng() - 0.5) * 30;
            lp.y = 5.5 + rng() * 5.0;
          }
          _dummy.position.set(lp.x, lp.y, lp.z);
          _dummy.rotation.set(lp.rotX, lp.rotY, Math.sin(elapsedSec + lp.phase) * 0.5);
          _dummy.scale.setScalar(1);
          _dummy.updateMatrix();
          leafMesh.setMatrixAt(i, _dummy.matrix);
        }
        leafMesh.instanceMatrix.needsUpdate = true;
      }
    },
    dispose: () => {
      scene.remove(root);
      ownGeos.forEach((g) => g.dispose());
      ownMats.forEach((m) => m.dispose());
    },
  };
}
