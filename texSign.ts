// texSign.ts — Procedural CanvasTexture generator for crisp building fascia name signs
import * as THREE from 'three';

export function createSignTex(
  text: string,
  bgColor: string,
  fgColor: string,
  borderColor = 'rgba(255,255,255,0.28)',
  aniso = 4,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = bgColor;
  g.fillRect(0, 0, 512, 128);
  g.strokeStyle = borderColor;
  g.lineWidth = 6;
  g.strokeRect(8, 8, 496, 112);

  g.fillStyle = fgColor;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  let fontSize = 54;
  g.font = `700 ${fontSize}px system-ui, -apple-system, sans-serif`;
  while (g.measureText(text).width > 452 && fontSize > 26) {
    fontSize -= 2;
    g.font = `700 ${fontSize}px system-ui, -apple-system, sans-serif`;
  }
  g.fillText(text, 256, 66);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  return t;
}
