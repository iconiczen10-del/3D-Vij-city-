// farFacadeTexture.ts — Cached procedural painted-window CanvasTextures matching real building colors
import * as THREE from 'three';
import type { BuildingData } from './types';

export function getFarFacadeMaterial(
  b: BuildingData,
  texCache: Map<string, THREE.CanvasTexture>,
  matCache: Map<string, THREE.MeshStandardMaterial>,
): THREE.MeshStandardMaterial {
  const cols = Math.max(2, Math.min(6, Math.round(b.w / 3.4)));
  const rows = Math.max(1, Math.min(4, b.floors));
  const key = `${b.palette.wall}|${b.palette.trim}|${b.palette.accent}|${b.palette.door}|${cols}x${rows}`;
  const existing = matCache.get(key);
  if (existing) return existing;

  let tex = texCache.get(key);
  if (!tex) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const gx = c.getContext('2d')!;
    gx.fillStyle = b.palette.wall;
    gx.fillRect(0, 0, 128, 128);
    gx.fillStyle = b.palette.trim;
    gx.fillRect(0, 114, 128, 14);
    gx.fillRect(0, 0, 128, 8);
    gx.globalAlpha = 0.28;
    for (let r = 1; r < rows; r++) gx.fillRect(0, Math.round((r / rows) * 112), 128, 3);
    gx.globalAlpha = 1;

    const cellW = 112 / cols;
    const cellH = 104 / rows;
    const winW = Math.max(10, Math.round(cellW * 0.56));
    const winH = Math.max(12, Math.round(cellH * 0.52));
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        const cx = 8 + col * cellW + cellW * 0.5;
        const cy = 12 + r * cellH + cellH * 0.48;
        const wx = Math.round(cx - winW * 0.5);
        const wy = Math.round(cy - winH * 0.5);
        gx.fillStyle = b.palette.trim;
        gx.fillRect(wx - 2, wy - 2, winW + 4, winH + 4);
        gx.fillStyle = '#365269';
        gx.fillRect(wx, wy, winW, winH);
        gx.fillStyle = '#6f96b3';
        gx.fillRect(wx + 2, wy + 2, Math.max(2, winW * 0.35), Math.max(3, winH * 0.42));
        gx.fillStyle = b.palette.trim;
        gx.fillRect(Math.round(cx - 0.8), wy, 2, winH);
        gx.fillRect(wx, Math.round(cy - 0.8), winW, 2);
      }
    }
    tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    texCache.set(key, tex);
  }
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.86, metalness: 0.02 });
  matCache.set(key, mat);
  return mat;
}
