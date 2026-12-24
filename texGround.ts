// texGround.ts — Procedural CanvasTextures for asphalt, sidewalk pavers, cobblestone plaza, and grass
import * as THREE from 'three';

function hash(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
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

function makeCanvas(size = 256): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  return [c, c.getContext('2d')!];
}

export function createAsphaltTex(aniso = 4): THREE.CanvasTexture {
  const [c, g] = makeCanvas(256);
  g.fillStyle = '#383c42';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5500; i++) {
    const x = hash(i * 1.37) * 256;
    const y = hash(i * 2.71) * 256;
    const v = 42 + Math.floor(hash(i * 4.1) * 38);
    g.fillStyle = `rgba(${v},${v + 2},${v + 5},0.55)`;
    g.fillRect(x, y, 1.8, 1.8);
  }
  return finalize(c, 1, 1, aniso);
}

export function createSidewalkTex(aniso = 4): THREE.CanvasTexture {
  const [c, g] = makeCanvas(256);
  g.fillStyle = '#b6b3ab';
  g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      const v = 194 + Math.floor((hash(x * 13 + y * 29) - 0.5) * 18);
      g.fillStyle = `rgb(${v},${v - 2},${v - 5})`;
      g.fillRect(x * 64 + 2, y * 64 + 2, 60, 60);
    }
  }
  return finalize(c, 1, 1, aniso);
}

export function createCobbleTex(aniso = 4): THREE.CanvasTexture {
  const [c, g] = makeCanvas(256);
  g.fillStyle = '#908b82';
  g.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 12; r++) {
    const off = (r % 2) * 16;
    for (let col = -1; col < 9; col++) {
      const v = 165 + Math.floor((hash(r * 23 + col * 17) - 0.5) * 34);
      g.fillStyle = `rgb(${v + 4},${v},${v - 6})`;
      g.fillRect(col * 32 + off + 2, r * 21.3 + 2, 28, 17.5);
    }
  }
  return finalize(c, 6, 6, aniso);
}

export function createGrassTex(aniso = 4): THREE.CanvasTexture {
  const [c, g] = makeCanvas(256);
  g.fillStyle = '#567542';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4200; i++) {
    const x = hash(i * 1.93) * 256;
    const y = hash(i * 3.17) * 256;
    const gCol = 98 + Math.floor(hash(i * 5.1) * 48);
    g.fillStyle = `rgba(${gCol - 22},${gCol},${gCol - 38},0.42)`;
    g.fillRect(x, y, 2.2, 4.5);
  }
  return finalize(c, 28, 28, aniso);
}
