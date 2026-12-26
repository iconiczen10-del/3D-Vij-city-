// weatherVisuals.ts — OPPO A54-friendly instanced clouds, player-local rain streaks, road puddles, and lightning/thunder
import * as THREE from 'three';
import type { QualityLevel, TownPlan } from './types';
import type { WeatherSnapshot } from './weatherSystem';

export interface WeatherVisuals {
  readonly lightningFlash: number;
  setQuality(q: QualityLevel): void;
  setLowShed(compactRainAndPuddles: boolean): void;
  rebuildPuddles(plan: TownPlan): void;
  update(
    dt: number,
    playerX: number,
    playerZ: number,
    insideBuilding: boolean,
    weather: WeatherSnapshot,
    nightFactor: number,
    onThunder: (intensity: number) => void,
  ): number;
  dispose(): void;
}

const MAX_CLOUDS = 26;
const MAX_RAIN = 360;
const RAIN_BOX_W = 28;
const RAIN_BOX_H = 16;

const _dummy = new THREE.Object3D();
const _cColor = new THREE.Color();
const _cLightDay = new THREE.Color('#eef3f8');
const _cDarkStorm = new THREE.Color('#424c58');
const _cNightCloud = new THREE.Color('#1a2433');
const _cSunsetCloud = new THREE.Color('#cfa392');

interface CloudItem {
  x: number; y: number; z: number;
  sx: number; sy: number; sz: number;
  ry: number; thresh: number; speedMul: number;
}

interface RainItem {
  ox: number; y: number; oz: number;
  speed: number; lenMul: number;
}

function makeRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function createWeatherVisuals(scene: THREE.Scene, initialQuality: QualityLevel): WeatherVisuals {
  const group = new THREE.Group();
  scene.add(group);
  const rand = makeRng(90210);

  // 1) Overhead clouds — ONE InstancedMesh (no shadows, low-poly flattened puffs)
  const cloudGeo = new THREE.IcosahedronGeometry(1, 1);
  const cloudMat = new THREE.MeshBasicMaterial({
    color: '#eef3f8',
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    fog: true,
  });
  const cloudsMesh = new THREE.InstancedMesh(cloudGeo, cloudMat, MAX_CLOUDS);
  cloudsMesh.frustumCulled = false;
  cloudsMesh.renderOrder = -1;
  group.add(cloudsMesh);

  const clouds: CloudItem[] = [];
  for (let i = 0; i < MAX_CLOUDS; i++) {
    clouds.push({
      x: (rand() - 0.5) * 320,
      y: 52 + rand() * 20,
      z: (rand() - 0.5) * 320,
      sx: 12 + rand() * 18,
      sy: 2.2 + rand() * 2.2,
      sz: 9 + rand() * 13,
      ry: rand() * Math.PI,
      thresh: (i / MAX_CLOUDS) * 0.85,
      speedMul: 0.7 + rand() * 0.65,
    });
  }

  // 2) Rain streaks — ONE InstancedMesh around the player only (hidden indoors!)
  const rainGeo = new THREE.PlaneGeometry(0.032, 1.1);
  const rainMat = new THREE.MeshBasicMaterial({
    color: '#cfe3f5',
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const rainMesh = new THREE.InstancedMesh(rainGeo, rainMat, MAX_RAIN);
  rainMesh.frustumCulled = false;
  rainMesh.visible = false;
  rainMesh.renderOrder = 4;
  group.add(rainMesh);

  const rainDrops: RainItem[] = [];
  for (let i = 0; i < MAX_RAIN; i++) {
    rainDrops.push({
      ox: (rand() - 0.5) * RAIN_BOX_W,
      y: rand() * RAIN_BOX_H,
      oz: (rand() - 0.5) * RAIN_BOX_W,
      speed: 14 + rand() * 6,
      lenMul: 0.75 + rand() * 0.55,
    });
  }

  // 3) Puddles — ONE InstancedMesh of glossy thin ovals along roads and square
  const puddleGeo = new THREE.CircleGeometry(1, 14);
  puddleGeo.rotateX(-Math.PI / 2);
  const puddleMat = new THREE.MeshStandardMaterial({
    color: '#2a3e50',
    roughness: 0.04,
    metalness: 0.92,
    envMapIntensity: 1.35,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  let puddleMesh: THREE.InstancedMesh | null = null;
  let lastWetApplied = -1;

  const rebuildPuddles = (plan: TownPlan) => {
    if (puddleMesh) {
      group.remove(puddleMesh);
      puddleMesh.dispose();
      puddleMesh = null;
    }
    const pr = makeRng((plan.seed ^ 0x4f1bbcdc) >>> 0);
    const items: Array<{ x: number; z: number; sx: number; sz: number; ry: number }> = [];
    for (const r of plan.roads) {
      const len = r.end - r.start;
      const steps = Math.max(2, Math.floor(len / 22));
      for (let i = 0; i < steps; i++) {
        const pos = r.start + 6 + pr() * Math.max(4, len - 12);
        const off = (pr() - 0.5) * (r.width * 0.55);
        const x = r.axis === 'h' ? pos : r.coord + off;
        const z = r.axis === 'h' ? r.coord + off : pos;
        items.push({ x, z, sx: 1.3 + pr() * 1.9, sz: 0.8 + pr() * 1.25, ry: pr() * Math.PI });
      }
    }
    // A couple of subtle puddles around the cobblestone square edges
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + pr() * 0.5;
      const dist = 7.8 + pr() * 4.2;
      items.push({ x: Math.cos(a) * dist, z: Math.sin(a) * dist, sx: 1.2 + pr() * 1.1, sz: 0.9 + pr() * 0.8, ry: pr() * Math.PI });
    }
    puddleMesh = new THREE.InstancedMesh(puddleGeo, puddleMat, items.length);
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      _dummy.position.set(it.x, 0.091, it.z);
      _dummy.rotation.set(0, it.ry, 0);
      _dummy.scale.set(it.sx, 1, it.sz);
      _dummy.updateMatrix();
      puddleMesh.setMatrixAt(i, _dummy.matrix);
    }
    puddleMesh.instanceMatrix.needsUpdate = true;
    puddleMesh.computeBoundingSphere();
    puddleMesh.visible = false;
    group.add(puddleMesh);
    lastWetApplied = -1;
  };

  let quality: QualityLevel = initialQuality;
  let lowShedRain = false;
  const maxCloudsForQ = () => (quality === 'low' ? 14 : quality === 'medium' ? 20 : MAX_CLOUDS);
  const maxRainForQ = () => (quality === 'low' ? (lowShedRain ? 72 : 140) : quality === 'medium' ? 240 : MAX_RAIN);

  // Lightning & delayed thunder state
  let lightningFlash = 0;
  let lightningCooldown = 5.0;
  let thunderQueue: Array<{ delay: number; intensity: number }> = [];

  const update = (
    dt: number,
    playerX: number,
    playerZ: number,
    insideBuilding: boolean,
    weather: WeatherSnapshot,
    nightFactor: number,
    onThunder: (intensity: number) => void,
  ): number => {
    const safeDt = Math.max(0, Math.min(0.12, dt));

    // 1) Update clouds (coverage builds before rain!)
    const cloudBudget = maxCloudsForQ();
    const activeCloudCount = Math.min(cloudBudget, Math.max(0, Math.ceil(weather.cloudCover * cloudBudget)));
    cloudsMesh.count = activeCloudCount;
    cloudsMesh.visible = activeCloudCount > 0;
    if (activeCloudCount > 0) {
      const drift = (1.6 + weather.windKmh * 0.24) * safeDt;
      const darkT = Math.min(1, weather.rainIntensity * 0.85 + weather.stormIntensity * 0.45 + Math.max(0, weather.cloudCover - 0.55) * 0.45);
      _cColor.copy(_cLightDay).lerp(_cDarkStorm, darkT);
      if (nightFactor > 0.05 && nightFactor < 0.75) {
        _cColor.lerp(_cSunsetCloud, (1 - Math.abs(nightFactor - 0.4) / 0.35) * 0.22);
      }
      _cColor.lerp(_cNightCloud, nightFactor * 0.86);
      cloudMat.color.copy(_cColor);
      cloudMat.opacity = 0.22 + weather.cloudCover * 0.62;

      for (let i = 0; i < activeCloudCount; i++) {
        const c = clouds[i];
        c.x += drift * c.speedMul;
        if (c.x > 165) c.x = -165;
        const grow = Math.min(1, Math.max(0.25, (weather.cloudCover - c.thresh * 0.65) * 2.2));
        _dummy.position.set(c.x, c.y, c.z);
        _dummy.rotation.set(0, c.ry, 0);
        _dummy.scale.set(c.sx * grow, c.sy * (0.8 + grow * 0.35), c.sz * grow);
        _dummy.updateMatrix();
        cloudsMesh.setMatrixAt(i, _dummy.matrix);
      }
      cloudsMesh.instanceMatrix.needsUpdate = true;
    }

    // 2) Update rain streaks ONLY when outdoors and raining
    const rainBudget = maxRainForQ();
    const activeRain = !insideBuilding && weather.rainIntensity > 0.06
      ? Math.max(12, Math.floor(weather.rainIntensity * rainBudget))
      : 0;
    rainMesh.count = activeRain;
    rainMesh.visible = activeRain > 0;
    if (activeRain > 0) {
      const windPush = (weather.windKmh / 35) * 6.5;
      const tilt = Math.atan2(windPush, 18);
      rainMat.opacity = 0.2 + weather.rainIntensity * 0.36;
      for (let i = 0; i < activeRain; i++) {
        const d = rainDrops[i];
        d.y -= d.speed * (0.85 + weather.rainIntensity * 0.45) * safeDt;
        d.ox += windPush * safeDt;
        if (d.y < 0.2) d.y += RAIN_BOX_H;
        if (d.ox > RAIN_BOX_W * 0.5) d.ox -= RAIN_BOX_W;
        if (d.ox < -RAIN_BOX_W * 0.5) d.ox += RAIN_BOX_W;
        _dummy.position.set(playerX + d.ox, d.y, playerZ + d.oz);
        _dummy.rotation.set(0, 0, -tilt);
        _dummy.scale.set(1, d.lenMul * (0.8 + weather.rainIntensity * 0.55), 1);
        _dummy.updateMatrix();
        rainMesh.setMatrixAt(i, _dummy.matrix);
      }
      rainMesh.instanceMatrix.needsUpdate = true;
    }

    // 3) Update puddle visibility & opacity from slow wetness
    if (puddleMesh && Math.abs(weather.wetness - lastWetApplied) >= 0.01) {
      lastWetApplied = weather.wetness;
      const showPuddles = !lowShedRain && weather.wetness > 0.08;
      puddleMesh.visible = showPuddles;
      if (showPuddles) {
        puddleMat.opacity = Math.min(0.68, (weather.wetness - 0.08) * 0.78);
      }
    } else if (puddleMesh && lowShedRain && puddleMesh.visible) {
      puddleMesh.visible = false;
    }

    // 4) Lightning flashes followed by delayed thunder rumble
    if (lightningFlash > 0) {
      lightningFlash = Math.max(0, lightningFlash - safeDt * 3.8);
    }
    if (weather.stormIntensity > 0.35) {
      lightningCooldown -= safeDt;
      if (lightningCooldown <= 0) {
        lightningFlash = 0.75 + Math.random() * 0.25;
        lightningCooldown = (3.8 + Math.random() * 6.5) / Math.max(0.45, weather.stormIntensity);
        thunderQueue.push({ delay: 0.45 + Math.random() * 2.1, intensity: 0.5 + weather.stormIntensity * 0.5 });
      }
    } else {
      lightningCooldown = 4.0;
    }
    for (let i = thunderQueue.length - 1; i >= 0; i--) {
      thunderQueue[i].delay -= safeDt;
      if (thunderQueue[i].delay <= 0) {
        onThunder(thunderQueue[i].intensity);
        thunderQueue.splice(i, 1);
      }
    }

    return lightningFlash;
  };

  return {
    get lightningFlash() { return lightningFlash; },
    setQuality: (q: QualityLevel) => { quality = q; },
    setLowShed: (compact) => {
      if (lowShedRain === compact) return;
      lowShedRain = compact;
      lastWetApplied = -1;
      if (compact && puddleMesh) puddleMesh.visible = false;
    },
    rebuildPuddles,
    update,
    dispose: () => {
      scene.remove(group);
      cloudGeo.dispose(); cloudMat.dispose();
      rainGeo.dispose(); rainMat.dispose();
      puddleGeo.dispose(); puddleMat.dispose();
      puddleMesh?.dispose();
    },
  };
}
