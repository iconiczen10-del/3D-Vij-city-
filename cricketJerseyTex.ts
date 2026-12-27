// cricketJerseyTex.ts — Procedural CanvasTextures for Falcons (blue + gold vertical stripes) and Titans (red + wide white chest band)
import * as THREE from 'three';

export function makeTeamJerseyTexture(team: 'falcons' | 'titans'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d')!;
  if (team === 'falcons') {
    ctx.fillStyle = '#1654a8';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#f2c14e';
    for (let x = 10; x < 128; x += 24) ctx.fillRect(x, 0, 8, 128);
    ctx.fillStyle = '#0e356e';
    ctx.fillRect(0, 0, 128, 12);
    ctx.fillRect(0, 114, 128, 14);
  } else {
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 38, 128, 36);
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(0, 0, 128, 12);
    ctx.fillRect(0, 74, 128, 4);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
