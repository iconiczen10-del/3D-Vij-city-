// geoMerge.ts — Safe BufferGeometry merging and transform helpers for draw-call reduction
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _pos = new THREE.Vector3();
const _scale = new THREE.Vector3(1, 1, 1);

/** Returns a normalized non-indexed copy with position, normal, and uv attributes ready to merge. */
export function prepGeo(
  geo: THREE.BufferGeometry,
  px = 0,
  py = 0,
  pz = 0,
  rx = 0,
  ry = 0,
  rz = 0,
  sx = 1,
  sy = 1,
  sz = 1,
): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (!g.getAttribute('normal')) g.computeVertexNormals();
  if (!g.getAttribute('uv')) {
    const count = g.getAttribute('position').count;
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  }
  for (const key of Object.keys(g.attributes)) {
    if (key !== 'position' && key !== 'normal' && key !== 'uv') g.deleteAttribute(key);
  }
  _pos.set(px, py, pz);
  _euler.set(rx, ry, rz, 'XYZ');
  _quat.setFromEuler(_euler);
  _scale.set(sx, sy, sz);
  _mat4.compose(_pos, _quat, _scale);
  g.applyMatrix4(_mat4);
  return g;
}

/** Merges geometries safely, disposes source chunks, and returns null when empty. */
export function mergeAndDispose(geos: THREE.BufferGeometry[]): THREE.BufferGeometry | null {
  if (geos.length === 0) return null;
  if (geos.length === 1) return geos[0];
  const merged = mergeGeometries(geos, false);
  for (const g of geos) g.dispose();
  if (!merged) return null;
  merged.computeBoundingSphere();
  return merged;
}

/** Builds a single Mesh from collected geometries and clears the array, or returns null. */
export function buildMergedMesh(
  geos: THREE.BufferGeometry[],
  mat: THREE.Material,
  castShadow = false,
  receiveShadow = false,
): THREE.Mesh | null {
  const merged = mergeAndDispose(geos);
  if (!merged) return null;
  const mesh = new THREE.Mesh(merged, mat);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  return mesh;
}
