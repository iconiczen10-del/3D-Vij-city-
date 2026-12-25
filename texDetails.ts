// texDetails.ts — Procedural CanvasTextures for windows, striped awnings, cross emblem, hazard stripes, glow pool
import * as THREE from 'three';

export function createWindowTex(lit: boolean, cool = false, aniso = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d')!;
  const grad = g.createLinearGradient(0, 0, 0, 128);
  if (lit) {
    grad.addColorStop(0, cool ? '#d8efff' : '#ffe3ad');
    grad.addColorStop(0.65, cool ? '#9acbe8' : '#f4c16a');
    grad.addColorStop(1, cool ? '#729bb5' : '#ca9144');
  } else {
    grad.addColorStop(0, cool ? '#4c6578' : '#3d5163');
    grad.addColorStop(0.55, cool ? '#2c3d4c' : '#263442');
    grad.addColorStop(1, '#1d2730');
  }
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  if (lit) {
    g.fillStyle = 'rgba(40,28,15,0.22)';
    g.fillRect(0, 88, 128, 40);
    g.fillRect(0, 0, 128, 22);
  } else {
    g.fillStyle = 'rgba(180,210,235,0.14)';
    g.beginPath();
    g.moveTo(10, 0); g.lineTo(54, 0); g.lineTo(24, 128); g.lineTo(0, 128);
    g.closePath();
    g.fill();
  }
  g.fillStyle = lit ? 'rgba(60,48,38,0.65)' : '#1e262c';
  g.fillRect(61, 0, 6, 128);
  g.fillRect(0, 61, 128, 6);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  return t;
}

export function createAwningTex(colorA: string, colorB = '#f2ede2'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 64;
  const g = c.getContext('2d')!;
  for (let i = 0; i < 8; i++) {
    g.fillStyle = i % 2 === 0 ? colorA : colorB;
    g.fillRect(i * 16, 0, 16, 64);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.repeat.set(3, 1);
  return t;
}

export function createCrossTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = '#f2f5f7'; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = '#c0392b'; g.lineWidth = 8; g.strokeRect(6, 6, 116, 116);
  g.fillStyle = '#c0392b';
  g.fillRect(48, 22, 32, 84); g.fillRect(22, 48, 84, 32);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createHazardTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = '#d8a627'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#24272b';
  for (let i = -128; i < 256; i += 32) {
    g.beginPath();
    g.moveTo(i, 0); g.lineTo(i + 16, 0); g.lineTo(i - 48, 128); g.lineTo(i - 64, 128);
    g.closePath();
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping;
  return t;
}

export function createGlowPoolTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, 'rgba(255,214,138,0.85)');
  grad.addColorStop(0.45, 'rgba(255,190,98,0.32)');
  grad.addColorStop(1, 'rgba(255,175,80,0.0)');
  g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createContactShadowTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(64, 64, 8, 64, 64, 62);
  grad.addColorStop(0, 'rgba(12,16,20,0.62)');
  grad.addColorStop(0.55, 'rgba(14,18,22,0.34)');
  grad.addColorStop(1, 'rgba(14,18,22,0.0)');
  g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createCrackTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const g = c.getContext('2d')!;
  g.strokeStyle = 'rgba(20,22,26,0.72)';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(18, 22); g.lineTo(44, 48); g.lineTo(38, 72); g.lineTo(74, 96); g.lineTo(106, 110);
  g.moveTo(44, 48); g.lineTo(78, 34); g.lineTo(104, 40);
  g.moveTo(38, 72); g.lineTo(22, 98);
  g.stroke();
  g.strokeStyle = 'rgba(65,68,72,0.35)';
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(74, 96); g.lineTo(68, 120);
  g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createStainTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(64, 64, 6, 64, 64, 58);
  grad.addColorStop(0, 'rgba(30,28,24,0.44)');
  grad.addColorStop(0.5, 'rgba(42,38,32,0.22)');
  grad.addColorStop(1, 'rgba(42,38,32,0.0)');
  g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createSmokeTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(220,224,228,0.62)');
  grad.addColorStop(0.55, 'rgba(195,200,206,0.26)');
  grad.addColorStop(1, 'rgba(195,200,206,0.0)');
  g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
