// cityPerimeter.ts — Locked Vij boundaries, district metadata, East empty plots, visible fences, border trees, and closed road ends
import * as THREE from 'three';
import type { MaterialLib } from './materialLib';
import type { TownPlan } from './types';

type WorldBounds = TownPlan['bounds'];

export const LOCKED_CITY_BOUNDS: WorldBounds = {
  minX: -104,
  maxX: 186,
  minZ: -84,
  maxZ: 230,
};

export interface DistrictZone {
  id: 'town' | 'east' | 'stadium';
  name: string;
  bounds: WorldBounds;
  tint: string;
}

export const DISTRICT_ZONES: DistrictZone[] = [
  { id: 'town', name: 'Town', bounds: { minX: -102, maxX: 102, minZ: -82, maxZ: 78 }, tint: 'rgba(59, 109, 150, 0.08)' },
  { id: 'east', name: 'East', bounds: { minX: 102, maxX: 184, minZ: -82, maxZ: 78 }, tint: 'rgba(15, 118, 110, 0.09)' },
  { id: 'stadium', name: 'Stadium', bounds: { minX: -102, maxX: 184, minZ: 78, maxZ: 228 }, tint: 'rgba(27, 110, 66, 0.09)' },
];

// Empty plots reserved inside East District (strictly inside LOCKED_CITY_BOUNDS)
export const EAST_FUEL_PLOT = { x: 173.5, z: -27, w: 14, d: 13.5, facing: 'W' as const };
export const EAST_MOTORS_POS = { x: 92, z: 44, w: 14, d: 11, facing: 'E' as const };

export interface MapPoiMarker {
  id: 'vij_motors' | 'fuel_station';
  label: string;
  glyph: string;
  x: number;
  z: number;
  color: string;
}

export const TRANSPORT_POI_MARKERS: MapPoiMarker[] = [
  { id: 'fuel_station', label: 'Vij Fuel Station', glyph: 'F', x: EAST_FUEL_PLOT.x, z: EAST_FUEL_PLOT.z, color: '#d97706' },
  { id: 'vij_motors', label: 'Vij Motors', glyph: 'M', x: 92, z: 44, color: '#2563eb' },
];

export function isInsideCityBounds(x: number, z: number, margin = 0): boolean {
  const b = LOCKED_CITY_BOUNDS;
  return x >= b.minX + margin && x <= b.maxX - margin && z >= b.minZ + margin && z <= b.maxZ - margin;
}

export function clampToCityBounds(x: number, z: number, margin = 0.6): { x: number; z: number; clamped: boolean } {
  const b = LOCKED_CITY_BOUNDS;
  const cx = Math.max(b.minX + margin, Math.min(b.maxX - margin, x));
  const cz = Math.max(b.minZ + margin, Math.min(b.maxZ - margin, z));
  return { x: cx, z: cz, clamped: cx !== x || cz !== z };
}

/** Builds instanced boundary fences, outer perimeter tree line, and closed road-end barricades (low draw calls). */
export function buildCityPerimeter(plan: TownPlan, mats: MaterialLib, parent: THREE.Object3D): THREE.Group {
  const g = new THREE.Group();
  g.name = 'city_perimeter';
  const b = plan.bounds;
  const inset = 0.6;
  const minX = b.minX + inset; const maxX = b.maxX - inset;
  const minZ = b.minZ + inset; const maxZ = b.maxZ - inset;

  const posts: Array<[number, number]> = [];
  const rails: Array<{ x: number; z: number; sx: number; sz: number }> = [];
  const step = 6;
  for (let x = minX; x < maxX; x += step) {
    const seg = Math.min(step, maxX - x);
    posts.push([x, minZ], [x, maxZ]);
    rails.push({ x: x + seg / 2, z: minZ, sx: seg, sz: 0.12 });
    rails.push({ x: x + seg / 2, z: maxZ, sx: seg, sz: 0.12 });
  }
  posts.push([maxX, minZ], [maxX, maxZ]);
  for (let z = minZ; z < maxZ; z += step) {
    const seg = Math.min(step, maxZ - z);
    posts.push([minX, z], [maxX, z]);
    rails.push({ x: minX, z: z + seg / 2, sx: 0.12, sz: seg });
    rails.push({ x: maxX, z: z + seg / 2, sx: 0.12, sz: seg });
  }

  const dummy = new THREE.Object3D();
  const postMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.24, 1.85, 0.24), mats.solid('#565c61', 0.85, 0.08), posts.length);
  posts.forEach(([x, z], i) => {
    dummy.position.set(x, 0.925, z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
    postMesh.setMatrixAt(i, dummy.matrix);
  });
  postMesh.computeBoundingSphere();

  const railMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.16, 1), mats.solid('#7c7060', 0.8, 0.06), rails.length * 2);
  let ri = 0;
  for (const r of rails) {
    for (const y of [0.62, 1.38]) {
      dummy.position.set(r.x, y, r.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(r.sx, 1, r.sz); dummy.updateMatrix();
      railMesh.setMatrixAt(ri++, dummy.matrix);
    }
  }
  railMesh.computeBoundingSphere();

  // Outer perimeter tree line (just outside fence so nobody walks past)
  const treePts: Array<[number, number, number]> = [];
  for (let x = minX - 2; x <= maxX + 2; x += 14) {
    treePts.push([x, minZ - 4.2, 0.9 + ((Math.abs(x) * 7) % 5) * 0.08]);
    treePts.push([x, maxZ + 4.2, 0.95 + ((Math.abs(x) * 13) % 5) * 0.08]);
  }
  for (let z = minZ; z <= maxZ; z += 14) {
    treePts.push([minX - 4.2, z, 0.92 + ((Math.abs(z) * 11) % 5) * 0.08]);
    treePts.push([maxX + 4.2, z, 0.9 + ((Math.abs(z) * 5) % 5) * 0.08]);
  }
  const trunkMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.28, 0.36, 3.2, 6), mats.solid('#5c4636', 0.92, 0), treePts.length);
  const crownMesh = new THREE.InstancedMesh(new THREE.ConeGeometry(2.6, 5.4, 7), mats.solid('#3f6138', 0.9, 0), treePts.length);
  treePts.forEach(([x, z, sc], i) => {
    dummy.position.set(x, 1.6 * sc, z); dummy.scale.set(sc, sc, sc); dummy.updateMatrix(); trunkMesh.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x, 4.9 * sc, z); dummy.scale.set(sc, sc, sc); dummy.updateMatrix(); crownMesh.setMatrixAt(i, dummy.matrix);
  });
  trunkMesh.computeBoundingSphere(); crownMesh.computeBoundingSphere();

  // Closed road-end barricades where outer roads approach locked border
  const ends: Array<{ x: number; z: number; ry: number; w: number }> = [];
  for (const r of plan.roads) {
    if (r.axis === 'h') {
      if (r.start <= minX + 30) ends.push({ x: r.start - 0.5, z: r.coord, ry: Math.PI / 2, w: r.width });
      if (r.end >= maxX - 24) ends.push({ x: r.end + 0.5, z: r.coord, ry: Math.PI / 2, w: r.width });
    } else {
      if (r.start <= minZ + 22) ends.push({ x: r.coord, z: r.start - 0.5, ry: 0, w: r.width });
      if (r.end >= maxZ - 126 && r.coord === 0 && r.end > 110) {
        // Stadium approach terminates inside plaza, skip barricade
      } else if (r.end >= maxZ - 24) ends.push({ x: r.coord, z: r.end + 0.5, ry: 0, w: r.width });
    }
  }
  const barMat = mats.solid('#d97706', 0.55, 0.15);
  const barPostMat = mats.solid('#262b30', 0.65, 0.25);
  for (const e of ends) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(e.w + 0.6, 0.28, 0.22), barMat);
    beam.position.set(e.x, 1.02, e.z); beam.rotation.y = e.ry;
    g.add(beam);
    for (const off of [-e.w / 2, e.w / 2]) {
      const px = e.x + Math.cos(e.ry) * off;
      const pz = e.z - Math.sin(e.ry) * off;
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.35, 0.22), barPostMat);
      p.position.set(px, 0.675, pz);
      g.add(p);
    }
  }

  g.add(postMesh, railMesh, trunkMesh, crownMesh);
  parent.add(g);
  return g;
}
