// texSurfaces.ts — Procedural CanvasTextures for brick, plaster, stone, roof shingles, metal panels, and wood
import * as THREE from 'three';

function makeCanvas(size = 256): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  return [c, c.getContext('2d')!];
}

function finalize(c: HTMLCanvasElement, rx = 1, ry = 1, aniso = 4): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = aniso;
  return t;
}

function hash(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

export function createBrickTex(aniso = 4): THREE.CanvasTexture {
  const [c, g] = makeCanvas(256);
  g.fillStyle = '#c8c2b8';
  g.fillRect(0, 0, 256, 256);
  const rows = 16; const cols = 6; const bh = 256 / rows; const bw = 256 / cols;
  for (let r = 0; r < rows; r++) {
    const off = r % 2 === 0 ? 0 : bw / 2;
    for (let col = -1; col <= cols; col++) {
      const t = Math.max(150, Math.min(250, 205 + Math.floor((hash(r * 31 + col * 17) - 0.5) * 44)));
      g.fillStyle = `rgb(${t},${t - 6},${t - 10})`;
      g.fillRect(col * bw + off + 1.5, r * bh + 1.5, bw - 3, bh - 3);
    }
  }
  return finalize(c, 2, 2, aniso);
}

export function createPlasterTex(aniso = 4): THREE.CanvasTexture {
  const [c, g] = makeCanvas(256);
  g.fillStyle = '#edece8';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    const x = hash(i * 1.7) * 256; const y = hash(i * 2.3) * 256;
    const a = hash(i * 3.1) > 0.5 ? 255 : 190;
    g.fillStyle = `rgba(${a},${a - 3},${a - 6},0.07)`;
    g.fillRect(x, y, 2 + hash(i * 4.3) * 5, 2 + hash(i * 5.9) * 3);
  }
  return finalize(c, 2, 2, aniso);
}

export function createStoneTex(aniso = 4): THREE.CanvasTexture {
  const [c, g] = makeCanvas(256);
  g.fillStyle = '#b9b5ad';
  g.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 8; r++) {
    const off = r % 2 === 0 ? 0 : 32;
    for (let col = -1; col < 5; col++) {
      const v = 212 + Math.floor((hash(r * 19 + col * 11) - 0.5) * 30);
      g.fillStyle = `rgb(${v},${v - 2},${v - 6})`;
      g.fillRect(col * 64 + off + 2, r * 32 + 2, 60, 28);
    }
  }
  return finalize(c, 2, 2, aniso);
}

export function createRoofTex(aniso = 4): THREE.CanvasTexture {
  const [c, g] = makeCanvas(256);
  g.fillStyle = '#5a5a5a';
  g.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 14; r++) {
    const y = r * (256 / 14);
    const off = (r % 2) * 16;
    for (let col = -1; col < 9; col++) {
      const v = 190 + Math.floor((hash(r * 41 + col * 13) - 0.5) * 44);
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect(col * 32 + off + 1, y + 1, 30, 256 / 14 - 2);
    }
    g.fillStyle = 'rgba(0,0,0,0.22)';
    g.fillRect(0, y + 256 / 14 - 3, 256, 3);
  }
  return finalize(c, 2, 2, aniso);
}

export function createMetalTex(aniso = 4): THREE.CanvasTexture {
  const [c, g] = makeCanvas(256);
  for (let x = 0; x < 256; x += 8) {
    const shade = x % 16 === 0 ? 228 : 196;
    g.fillStyle = `rgb(${shade},${shade + 2},${shade + 4})`;
    g.fillRect(x, 0, 8, 256);
  }
  return finalize(c, 2, 1, aniso);
}

export function createWoodTex(aniso = 4): THREE.CanvasTexture {
  const [c, g] = makeCanvas(128);
  g.fillStyle = '#8b613f';
  g.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 3) {
    const v = 100 + Math.floor(hash(y * 7) * 30);
    g.fillStyle = `rgba(${v + 28},${v - 8},${v - 38},0.35)`;
    g.fillRect(0, y, 128, 2);
  }
  return finalize(c, 1, 1, aniso);
}
