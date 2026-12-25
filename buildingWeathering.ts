// buildingWeathering.ts — Procedural facade wear textures and time-progressive shared weathering materials
import * as THREE from 'three';
import type { SeasonName } from './calendarSystem';

export interface WeatheringMaterials {
  textures: THREE.CanvasTexture[];
  materials: THREE.Material[];
  streakLight: THREE.MeshBasicMaterial;
  streakHeavy: THREE.MeshBasicMaterial;
  dampBase: THREE.MeshBasicMaterial;
  plasterWear: THREE.MeshBasicMaterial;
  update(elapsedDays: number, wetness: number, season: SeasonName): void;
  dispose(): void;
}

function makeStreakTex(heavy: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d')!;
  g.clearRect(0, 0, 128, 128);
  const count = heavy ? 12 : 8;
  for (let i = 0; i < count; i++) {
    const x = 6 + ((i * 37) % 116);
    const w = heavy ? 4 + (i % 6) : 3 + (i % 4);
    const h = heavy ? 70 + ((i * 23) % 56) : 45 + ((i * 19) % 62);
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, heavy ? 'rgba(34,30,24,0.58)' : 'rgba(42,36,28,0.42)');
    grad.addColorStop(0.55, heavy ? 'rgba(48,42,32,0.28)' : 'rgba(54,48,38,0.18)');
    grad.addColorStop(1, 'rgba(48,42,32,0.0)');
    g.fillStyle = grad;
    g.fillRect(x, 0, w, h);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

function makeDampBaseTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d')!;
  const grad = g.createLinearGradient(0, 128, 0, 0);
  grad.addColorStop(0, 'rgba(28,32,24,0.62)');
  grad.addColorStop(0.38, 'rgba(40,44,30,0.34)');
  grad.addColorStop(0.76, 'rgba(52,50,38,0.11)');
  grad.addColorStop(1, 'rgba(52,50,38,0.0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  // Subtle splash/grime blotches near the ground line
  for (let i = 0; i < 18; i++) {
    const x = (i * 29 + 11) % 128;
    const y = 74 + ((i * 17) % 50);
    const r = 6 + (i % 9);
    const rg = g.createRadialGradient(x, y, 1, x, y, r);
    rg.addColorStop(0, i % 3 === 0 ? 'rgba(34,46,28,0.26)' : 'rgba(36,32,26,0.24)');
    rg.addColorStop(1, 'rgba(36,32,26,0.0)');
    g.fillStyle = rg;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

function makePlasterWearTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d')!;
  g.clearRect(0, 0, 128, 128);
  // Subtle peel/scuff patches
  for (let i = 0; i < 7; i++) {
    const x = 18 + ((i * 43) % 92);
    const y = 18 + ((i * 31) % 92);
    const r = 10 + (i % 10);
    const rg = g.createRadialGradient(x, y, 2, x, y, r);
    rg.addColorStop(0, i % 2 === 0 ? 'rgba(130,118,100,0.34)' : 'rgba(64,58,50,0.28)');
    rg.addColorStop(1, 'rgba(64,58,50,0.0)');
    g.fillStyle = rg;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  // Fine hairline plaster cracks
  g.strokeStyle = 'rgba(42,38,34,0.42)';
  g.lineWidth = 1.6;
  g.beginPath();
  g.moveTo(24, 16); g.lineTo(36, 42); g.lineTo(32, 66); g.lineTo(48, 88);
  g.moveTo(86, 28); g.lineTo(76, 54); g.lineTo(94, 78);
  g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createWeatheringMaterials(): WeatheringMaterials {
  const streakLightT = makeStreakTex(false);
  const streakHeavyT = makeStreakTex(true);
  const dampBaseT = makeDampBaseTex();
  const plasterWearT = makePlasterWearTex();
  const textures = [streakLightT, streakHeavyT, dampBaseT, plasterWearT];

  const makeMat = (map: THREE.CanvasTexture, baseOpacity: number) =>
    new THREE.MeshBasicMaterial({
      map,
      transparent: true,
      opacity: baseOpacity,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });

  const streakLight = makeMat(streakLightT, 0.24);
  const streakHeavy = makeMat(streakHeavyT, 0.34);
  const dampBase = makeMat(dampBaseT, 0.28);
  const plasterWear = makeMat(plasterWearT, 0.22);
  const materials = [streakLight, streakHeavy, dampBase, plasterWear];

  let lastKey = -1;
  let peakRainAccum = 0;

  const update = (elapsedDays: number, wetness: number, season: SeasonName) => {
    const seasonRainBoost = season === 'Rainy' ? 0.16 : season === 'Winter' ? 0.05 : 0.0;
    const targetAccum = Math.min(0.28, (season === 'Rainy' ? 0.18 : 0.0) + wetness * 0.18);
    if (targetAccum > peakRainAccum) peakRainAccum = targetAccum;
    else peakRainAccum = Math.max(seasonRainBoost * 0.5, peakRainAccum - 0.0005);

    // Progressive age ramps gently over ~120 game days (3 full in-game years), capped so paint stays readable
    const age = Math.min(1, Math.max(0, elapsedDays / 120));
    const key = Math.round(age * 100) * 100 + Math.round(wetness * 20) + Math.round(seasonRainBoost * 100);
    if (key === lastKey) return;
    lastKey = key;

    streakLight.opacity = Math.min(0.68, 0.22 + age * 0.26 + peakRainAccum * 0.45);
    streakHeavy.opacity = Math.min(0.78, 0.32 + age * 0.28 + peakRainAccum * 0.48);
    dampBase.opacity = Math.min(0.74, 0.24 + age * 0.22 + wetness * 0.26 + seasonRainBoost * 0.5);
    plasterWear.opacity = Math.min(0.58, 0.18 + age * 0.32);

    // Slightly cooler mossier tint on damp plinths during Rainy season
    if (season === 'Rainy') dampBase.color.set('#d2e2c8');
    else if (season === 'Summer') dampBase.color.set('#f0e6d2');
    else dampBase.color.set('#ffffff');
  };

  return {
    textures,
    materials,
    streakLight,
    streakHeavy,
    dampBase,
    plasterWear,
    update,
    dispose: () => {
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
