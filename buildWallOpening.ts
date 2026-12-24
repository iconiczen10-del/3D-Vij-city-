// buildWallOpening.ts — Punched-wall and slab-cutout ExtrudeGeometry builders for real doors, windows, and stairs
import * as THREE from 'three';
import type { OpeningSpec, SlabCutout } from './interiorTypes';

export function makePunchedWallGeo(
  length: number,
  height: number,
  thickness: number,
  openings: OpeningSpec[],
): THREE.ExtrudeGeometry {
  const half = length / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-half, 0);
  shape.lineTo(half, 0);
  shape.lineTo(half, height);
  shape.lineTo(-half, height);
  shape.closePath();

  for (const op of openings) {
    const x0 = Math.max(-half + 0.08, op.offset - op.width / 2);
    const x1 = Math.min(half - 0.08, op.offset + op.width / 2);
    const y0 = Math.max(0.0, op.bottom);
    const y1 = Math.min(height - 0.08, op.bottom + op.height);
    if (x1 - x0 < 0.15 || y1 - y0 < 0.15) continue;
    const hole = new THREE.Path();
    hole.moveTo(x0, y0);
    hole.lineTo(x1, y0);
    hole.lineTo(x1, y1);
    hole.lineTo(x0, y1);
    hole.closePath();
    shape.holes.push(hole);
  }

  const geo = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false });
  geo.translate(0, 0, -thickness / 2);
  // Normalize UVs to real-world meters (1 tile ~= 3.5m) so textures match across walls
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) / 3.8, uv.getY(i) / 3.8);
  }
  uv.needsUpdate = true;
  return geo;
}

export function makeSlabWithCutouts(
  w: number,
  d: number,
  thickness: number,
  cutouts: SlabCutout[],
): THREE.ExtrudeGeometry {
  const hw = w / 2;
  const hd = d / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, -hd);
  shape.lineTo(hw, -hd);
  shape.lineTo(hw, hd);
  shape.lineTo(-hw, hd);
  shape.closePath();

  for (const c of cutouts) {
    const x0 = Math.max(-hw + 0.12, c.minX);
    const x1 = Math.min(hw - 0.12, c.maxX);
    // Shape Y maps to -Z after rotateX(-PI/2)
    const y0 = Math.max(-hd + 0.12, -c.maxZ);
    const y1 = Math.min(hd - 0.12, -c.minZ);
    if (x1 - x0 < 0.2 || y1 - y0 < 0.2) continue;
    const hole = new THREE.Path();
    hole.moveTo(x0, y0);
    hole.lineTo(x1, y0);
    hole.lineTo(x1, y1);
    hole.lineTo(x0, y1);
    hole.closePath();
    shape.holes.push(hole);
  }

  const geo = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2);
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) / 3.0, uv.getY(i) / 3.0);
  }
  uv.needsUpdate = true;
  return geo;
}
