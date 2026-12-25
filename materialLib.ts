// materialLib.ts — Shared PBR material library with night-time emissive window and lamp updates
import * as THREE from 'three';
import { createAsphaltTex, createCobbleTex, createGrassTex, createSidewalkTex } from './texGround';
import { createBrickTex, createMetalTex, createPlasterTex, createRoofTex, createStoneTex, createWoodTex } from './texSurfaces';
import { createContactShadowTex, createCrackTex, createGlowPoolTex, createHazardTex, createSmokeTex, createStainTex, createWindowTex } from './texDetails';
import { createSignTex } from './texSign';
import type { SeasonName } from './calendarSystem';
import type { WallStyle } from './types';

export interface MaterialLib {
  textures: THREE.Texture[];
  materials: THREE.Material[];
  asphalt: THREE.MeshStandardMaterial;
  sidewalk: THREE.MeshStandardMaterial;
  cobble: THREE.MeshStandardMaterial;
  grass: THREE.MeshStandardMaterial;
  wood: THREE.MeshStandardMaterial;
  darkMetal: THREE.MeshStandardMaterial;
  galvMetal: THREE.MeshStandardMaterial;
  concrete: THREE.MeshStandardMaterial;
  hazard: THREE.MeshStandardMaterial;
  lampPole: THREE.MeshStandardMaterial;
  lampBulb: THREE.MeshStandardMaterial;
  glowPool: THREE.MeshBasicMaterial;
  beacon: THREE.MeshStandardMaterial;
  winDay: THREE.MeshStandardMaterial;
  winWarm: THREE.MeshStandardMaterial;
  winCool: THREE.MeshStandardMaterial;
  extWindowWarm: THREE.MeshStandardMaterial;
  extWindowCool: THREE.MeshStandardMaterial;
  glassPane: THREE.MeshStandardMaterial;
  bulbOn: THREE.MeshStandardMaterial;
  bulbOff: THREE.MeshStandardMaterial;
  switchPlate: THREE.MeshStandardMaterial;
  switchLeverOn: THREE.MeshStandardMaterial;
  switchLeverOff: THREE.MeshStandardMaterial;
  contactShadow: THREE.MeshBasicMaterial;
  crackDecal: THREE.MeshBasicMaterial;
  stainDecal: THREE.MeshBasicMaterial;
  smokePuff: THREE.MeshBasicMaterial;
  windTime: { value: number };
  windAmp: { value: number };
  attachWindSway(mat: THREE.MeshStandardMaterial | THREE.MeshBasicMaterial, heightScale?: number): void;
  wall(style: WallStyle, color: string): THREE.MeshStandardMaterial;
  roof(color: string): THREE.MeshStandardMaterial;
  solid(color: string, roughness?: number, metalness?: number): THREE.MeshStandardMaterial;
  sign(text: string, bg: string, fg?: string): THREE.MeshStandardMaterial;
  updateNight(nightFactor: number, elapsedSec: number): void;
  updateWetness(wetness: number): void;
  updateWind(elapsedSec: number, windKmh: number): void;
  updateSeason(season: import('./calendarSystem').SeasonName): void;
  dispose(): void;
}

export function createMaterialLib(aniso = 4): MaterialLib {
  const textures: THREE.Texture[] = [];
  const materials: THREE.Material[] = [];
  const cache = new Map<string, THREE.MeshStandardMaterial>();
  const signMats: THREE.MeshStandardMaterial[] = [];
  const regT = <T extends THREE.Texture>(t: T): T => (textures.push(t), t);
  const regM = <T extends THREE.Material>(m: T): T => (materials.push(m), m);

  const brickT = regT(createBrickTex(aniso));
  const plasterT = regT(createPlasterTex(aniso));
  const stoneT = regT(createStoneTex(aniso));
  const metalT = regT(createMetalTex(aniso));
  const roofT = regT(createRoofTex(aniso));
  const asphaltT = regT(createAsphaltTex(aniso));
  const sidewalkT = regT(createSidewalkTex(aniso));
  const cobbleT = regT(createCobbleTex(aniso));
  const grassT = regT(createGrassTex(aniso));
  const woodT = regT(createWoodTex(aniso));
  const hazardT = regT(createHazardTex());
  const glowT = regT(createGlowPoolTex());
  const shadowT = regT(createContactShadowTex());
  const crackT = regT(createCrackTex());
  const stainT = regT(createStainTex());
  const smokeT = regT(createSmokeTex());
  const winDayT = regT(createWindowTex(false, false, aniso));
  const winWarmT = regT(createWindowTex(true, false, aniso));
  const winCoolT = regT(createWindowTex(true, true, aniso));

  const std = (p: THREE.MeshStandardMaterialParameters) => regM(new THREE.MeshStandardMaterial(p));
  const asphalt = std({ map: asphaltT, roughness: 0.9, metalness: 0.03 });
  const sidewalk = std({ map: sidewalkT, roughness: 0.88, metalness: 0.02 });
  const cobble = std({ map: cobbleT, roughness: 0.84, metalness: 0.03 });
  const grass = std({ map: grassT, roughness: 0.95, metalness: 0.0 });
  const wood = std({ map: woodT, roughness: 0.82, metalness: 0.02 });
  const darkMetal = std({ color: '#31373d', roughness: 0.36, metalness: 0.78 });
  const galvMetal = std({ color: '#adb6be', roughness: 0.32, metalness: 0.82 });
  const concrete = std({ color: '#9ea3a7', roughness: 0.88, metalness: 0.04 });
  const hazard = std({ map: hazardT, roughness: 0.6, metalness: 0.1 });
  const lampPole = std({ color: '#2b3136', roughness: 0.42, metalness: 0.72 });
  const lampBulb = std({ color: '#f5efe2', emissive: '#ffcf7d', emissiveIntensity: 0.0, roughness: 0.25, metalness: 0.0 });
  const glowPool = regM(new THREE.MeshBasicMaterial({ map: glowT, transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending }));
  const beacon = std({ color: '#6b1919', emissive: '#ff2b2b', emissiveIntensity: 0.2, roughness: 0.3, metalness: 0.1 });
  const winDay = std({ map: winDayT, roughness: 0.18, metalness: 0.55 });
  const winWarm = std({ map: winWarmT, emissiveMap: winWarmT, emissive: '#ffbe63', emissiveIntensity: 0.0, roughness: 0.22, metalness: 0.35 });
  const winCool = std({ map: winCoolT, emissiveMap: winCoolT, emissive: '#9ed5ff', emissiveIntensity: 0.0, roughness: 0.2, metalness: 0.4 });
  const extWindowWarm = std({ color: '#3b5163', emissive: '#ffbe63', emissiveIntensity: 0.0, roughness: 0.16, metalness: 0.65, side: THREE.DoubleSide });
  const extWindowCool = std({ color: '#344c61', emissive: '#a8daff', emissiveIntensity: 0.0, roughness: 0.14, metalness: 0.72, side: THREE.DoubleSide });
  const glassPane = std({ color: '#9ec0d8', roughness: 0.14, metalness: 0.45, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false });
  const bulbOn = std({ color: '#fff8e8', emissive: '#ffdf9e', emissiveIntensity: 1.85, roughness: 0.26 });
  const bulbOff = std({ color: '#e6e2d8', emissive: '#000000', emissiveIntensity: 0.0, roughness: 0.38 });
  const switchPlate = std({ color: '#f0eee8', roughness: 0.45, metalness: 0.05 });
  const switchLeverOn = std({ color: '#e6c478', roughness: 0.4, metalness: 0.2 });
  const switchLeverOff = std({ color: '#3a4248', roughness: 0.4, metalness: 0.2 });
  const contactShadow = regM(new THREE.MeshBasicMaterial({
    map: shadowT, transparent: true, opacity: 0.72, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  }));
  const crackDecal = regM(new THREE.MeshBasicMaterial({
    map: crackT, transparent: true, opacity: 0.58, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  }));
  const stainDecal = regM(new THREE.MeshBasicMaterial({
    map: stainT, transparent: true, opacity: 0.52, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  }));
  const smokePuff = regM(new THREE.MeshBasicMaterial({
    map: smokeT, transparent: true, opacity: 0.48, depthWrite: false, side: THREE.DoubleSide,
  }));

  const windTime = { value: 0 };
  const windAmp = { value: 0.12 };
  const attachWindSway = (mat: THREE.MeshStandardMaterial | THREE.MeshBasicMaterial, heightScale = 0.22) => {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uWindTime = windTime;
      shader.uniforms.uWindAmp = windAmp;
      shader.vertexShader = 'uniform float uWindTime;\nuniform float uWindAmp;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        float wMask = clamp(position.y * ${heightScale.toFixed(3)}, 0.0, 1.2);
        #ifdef USE_INSTANCING
          float wPhase = instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.41;
        #else
          float wPhase = 0.0;
        #endif
        transformed.x += sin(uWindTime * 1.65 + wPhase + position.y * 0.4) * uWindAmp * wMask;
        transformed.z += cos(uWindTime * 1.32 + wPhase * 0.7) * uWindAmp * 0.45 * wMask;
        `,
      );
    };
    mat.customProgramCacheKey = () => `wind_sway_${heightScale.toFixed(2)}`;
  };

  const wall = (style: WallStyle, color: string) => {
    const k = `w:${style}:${color}`;
    if (cache.has(k)) return cache.get(k)!;
    const map = style === 'brick' ? brickT : style === 'stone' ? stoneT : style === 'panel' ? metalT : plasterT;
    const m = std({ color, map, roughness: style === 'panel' ? 0.42 : 0.84, metalness: style === 'panel' ? 0.45 : 0.03 });
    cache.set(k, m);
    return m;
  };
  const roof = (color: string) => {
    const k = `r:${color}`;
    if (cache.has(k)) return cache.get(k)!;
    const m = std({ color, map: roofT, roughness: 0.78, metalness: 0.08 });
    cache.set(k, m);
    return m;
  };
  const solid = (color: string, roughness = 0.75, metalness = 0.05) => {
    const k = `s:${color}:${roughness}:${metalness}`;
    if (cache.has(k)) return cache.get(k)!;
    const m = std({ color, roughness, metalness });
    cache.set(k, m);
    return m;
  };
  const sign = (text: string, bg: string, fg = '#f5f2ea') => {
    const k = `sg:${text}:${bg}:${fg}`;
    if (cache.has(k)) return cache.get(k)!;
    const t = regT(createSignTex(text, bg, fg, 'rgba(255,255,255,0.28)', aniso));
    const m = std({ map: t, roughness: 0.46, metalness: 0.08, emissiveMap: t, emissive: '#ffffff', emissiveIntensity: 0.0 });
    cache.set(k, m);
    signMats.push(m);
    return m;
  };

  let lastNf = -1;
  let lastBlink = -1;
  let lastWet = -1;
  const updateNight = (nightFactor: number, elapsedSec: number) => {
    const nf = Math.max(0, Math.min(1, nightFactor));
    const nfChanged = Math.abs(nf - lastNf) > 0.002;
    if (nfChanged) {
      lastNf = nf;
      lampBulb.emissiveIntensity = nf * 2.5;
      glowPool.opacity = nf * 0.62;
      winWarm.emissiveIntensity = nf * 1.35;
      winCool.emissiveIntensity = nf * 0.92;
      extWindowWarm.emissiveIntensity = nf * 1.15;
      extWindowCool.emissiveIntensity = nf * 0.85;
      for (const m of signMats) m.emissiveIntensity = nf * 0.72;
    }
    const blink = Math.sin(elapsedSec * 2.8) > 0.35 ? 1.0 : 0.12;
    if (blink !== lastBlink || nfChanged) {
      lastBlink = blink;
      beacon.emissiveIntensity = (0.35 + nf * 1.8) * blink;
    }
  };
  let lastSeason = '';
  const updateSeason = (season: SeasonName) => {
    if (season === lastSeason) return;
    lastSeason = season;
    if (season === 'Spring') grass.color.set('#a8c488');
    else if (season === 'Summer') grass.color.set('#c4b47e');
    else if (season === 'Rainy') grass.color.set('#7fa86a');
    else grass.color.set('#96947a');
  };
  const updateWind = (elapsedSec: number, windKmh: number) => {
    windTime.value = elapsedSec;
    windAmp.value = Math.min(0.45, 0.05 + windKmh * 0.009);
  };
  const updateWetness = (wetness: number) => {
    const w = Math.max(0, Math.min(1, wetness));
    if (Math.abs(w - lastWet) < 0.01) return;
    lastWet = w;
    // Wet roads darken and turn glossy using scene.environment PMREM reflections
    asphalt.roughness = 0.9 - w * 0.72;
    asphalt.metalness = 0.03 + w * 0.38;
    const shadeA = 1 - w * 0.34;
    asphalt.color.setRGB(shadeA, shadeA, shadeA * (1 + w * 0.04));
    sidewalk.roughness = 0.88 - w * 0.56;
    sidewalk.metalness = 0.02 + w * 0.18;
    const shadeS = 1 - w * 0.22;
    sidewalk.color.setRGB(shadeS, shadeS, shadeS);
    cobble.roughness = 0.84 - w * 0.58;
    cobble.metalness = 0.03 + w * 0.24;
    const shadeC = 1 - w * 0.26;
    cobble.color.setRGB(shadeC, shadeC, shadeC);
  };

  return {
    textures, materials, asphalt, sidewalk, cobble, grass, wood,
    darkMetal, galvMetal, concrete, hazard, lampPole, lampBulb, glowPool, beacon,
    winDay, winWarm, winCool, extWindowWarm, extWindowCool, glassPane, bulbOn, bulbOff, switchPlate, switchLeverOn, switchLeverOff,
    contactShadow, crackDecal, stainDecal, smokePuff, windTime, windAmp, attachWindSway,
    wall, roof, solid, sign, updateNight, updateWetness, updateWind, updateSeason,
    dispose: () => { materials.forEach((m) => m.dispose()); textures.forEach((t) => t.dispose()); },
  };
}
