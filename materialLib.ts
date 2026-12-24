// materialLib.ts — Shared PBR material library with night-time emissive window and lamp updates
import * as THREE from 'three';
import { createAsphaltTex, createCobbleTex, createGrassTex, createSidewalkTex } from './texGround';
import { createBrickTex, createMetalTex, createPlasterTex, createRoofTex, createStoneTex, createWoodTex } from './texSurfaces';
import { createGlowPoolTex, createHazardTex, createWindowTex } from './texDetails';
import { createSignTex } from './texSign';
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
  glassPane: THREE.MeshStandardMaterial;
  bulbOn: THREE.MeshStandardMaterial;
  bulbOff: THREE.MeshStandardMaterial;
  switchPlate: THREE.MeshStandardMaterial;
  switchLeverOn: THREE.MeshStandardMaterial;
  switchLeverOff: THREE.MeshStandardMaterial;
  wall(style: WallStyle, color: string): THREE.MeshStandardMaterial;
  roof(color: string): THREE.MeshStandardMaterial;
  solid(color: string, roughness?: number, metalness?: number): THREE.MeshStandardMaterial;
  sign(text: string, bg: string, fg?: string): THREE.MeshStandardMaterial;
  updateNight(nightFactor: number, elapsedSec: number): void;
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
  const glassPane = std({ color: '#9ec0d8', roughness: 0.14, metalness: 0.45, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false });
  const bulbOn = std({ color: '#fff8e8', emissive: '#ffdf9e', emissiveIntensity: 1.85, roughness: 0.26 });
  const bulbOff = std({ color: '#e6e2d8', emissive: '#000000', emissiveIntensity: 0.0, roughness: 0.38 });
  const switchPlate = std({ color: '#f0eee8', roughness: 0.45, metalness: 0.05 });
  const switchLeverOn = std({ color: '#e6c478', roughness: 0.4, metalness: 0.2 });
  const switchLeverOff = std({ color: '#3a4248', roughness: 0.4, metalness: 0.2 });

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
  const updateNight = (nightFactor: number, elapsedSec: number) => {
    const nf = Math.max(0, Math.min(1, nightFactor));
    const nfChanged = Math.abs(nf - lastNf) > 0.002;
    if (nfChanged) {
      lastNf = nf;
      lampBulb.emissiveIntensity = nf * 2.2;
      glowPool.opacity = nf * 0.42;
      winWarm.emissiveIntensity = nf * 1.15;
      winCool.emissiveIntensity = nf * 0.85;
      for (const m of signMats) m.emissiveIntensity = nf * 0.48;
    }
    const blink = Math.sin(elapsedSec * 2.8) > 0.35 ? 1.0 : 0.12;
    if (blink !== lastBlink || nfChanged) {
      lastBlink = blink;
      beacon.emissiveIntensity = (0.35 + nf * 1.8) * blink;
    }
  };

  return {
    textures, materials, asphalt, sidewalk, cobble, grass, wood,
    darkMetal, galvMetal, concrete, hazard, lampPole, lampBulb, glowPool, beacon,
    winDay, winWarm, winCool, glassPane, bulbOn, bulbOff, switchPlate, switchLeverOn, switchLeverOff,
    wall, roof, solid, sign, updateNight,
    dispose: () => { materials.forEach((m) => m.dispose()); textures.forEach((t) => t.dispose()); },
  };
}
