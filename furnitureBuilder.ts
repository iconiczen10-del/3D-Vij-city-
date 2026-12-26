// furnitureBuilder.ts — Material-merged interior furniture meshes and lightweight tap-inspection hitboxes
import * as THREE from 'three';
import { floorTopY } from './buildingMetrics';
import { emitCivicFurniture } from './furnitureMeshCivic';
import { emitCricketFurniture } from './furnitureMeshCricket';
import { emitHomeFurniture, type EmitFn } from './furnitureMeshHome';
import { buildMergedMesh, prepGeo } from './geoMerge';
import type { BuildingInteriorData } from './interiorTypes';
import type { MaterialLib } from './materialLib';
import type { BuildingData } from './types';

export interface FurnitureHitBinding {
  buildingId: string;
  floor: number;
  label: string;
  roomName: string;
  worldX: number;
  worldZ: number;
  mesh: THREE.Mesh;
}

const BUCKET_SPECS: Record<string, { color: string; rough: number; metal: number; emissive?: string; opacity?: number }> = {
  wood: { color: '#9c734b', rough: 0.62, metal: 0.04 },
  darkWood: { color: '#5c422c', rough: 0.68, metal: 0.04 },
  white: { color: '#ece8df', rough: 0.88, metal: 0.0 },
  ceramic: { color: '#dde3e4', rough: 0.26, metal: 0.04 },
  metal: { color: '#9fa8ad', rough: 0.34, metal: 0.78 },
  darkMetal: { color: '#394147', rough: 0.38, metal: 0.72 },
  fabric: { color: '#5a6e7a', rough: 0.92, metal: 0.0 },
  accent: { color: '#786c5c', rough: 0.9, metal: 0.0 },
  box: { color: '#b59268', rough: 0.85, metal: 0.0 },
  foliage: { color: '#456b48', rough: 0.86, metal: 0.0 },
  glass: { color: '#b9d1d9', rough: 0.14, metal: 0.1, opacity: 0.34 },
  screen: { color: '#2b404c', rough: 0.22, metal: 0.1, emissive: '#3e6d80' },
  glow: { color: '#e6d7a8', rough: 0.5, metal: 0.0, emissive: '#d8ad56' },
  gold: { color: '#c49b3b', rough: 0.28, metal: 0.88 },
};

const _matCache = new Map<string, THREE.Material>();
function getBucketMat(key: string): THREE.Material {
  let m = _matCache.get(key);
  if (m) return m;
  const s = BUCKET_SPECS[key] ?? BUCKET_SPECS.wood;
  m = new THREE.MeshStandardMaterial({
    color: s.color,
    roughness: s.rough,
    metalness: s.metal,
    transparent: s.opacity !== undefined,
    opacity: s.opacity ?? 1,
    emissive: s.emissive ?? '#000000',
    emissiveIntensity: s.emissive ? 0.45 : 0,
    depthWrite: s.opacity === undefined,
  });
  _matCache.set(key, m);
  return m;
}

const _unitBox = new THREE.BoxGeometry(1, 1, 1);
const _unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 8);
const _hitMat = new THREE.MeshBasicMaterial({ visible: false });

export function buildBuildingFurnitureMeshes(
  b: BuildingData,
  data: BuildingInteriorData,
  _mats: MaterialLib,
  interiorGroup: THREE.Group,
  brokenIds?: Set<string>,
): FurnitureHitBinding[] {
  const items = data.furniture ?? [];
  if (items.length === 0) return [];
  const roomNames = new Map(data.rooms.map((r) => [r.id, r.name]));
  const buckets = new Map<string, THREE.BufferGeometry[]>();
  const hits: FurnitureHitBinding[] = [];

  for (const it of items) {
    if (brokenIds?.has(it.id)) continue;
    const baseY = floorTopY(it.floor, b.floorHeight);
    const cos = Math.cos(it.rotY);
    const sin = Math.sin(it.rotY);
    const emit: EmitFn = (bucket, shape, lx, ly, lz, sx, sy, sz, rx = 0, ry = 0, rz = 0) => {
      const px = it.x + lx * cos + lz * sin;
      const pz = it.z - lx * sin + lz * cos;
      const g = prepGeo(shape === 'cyl' ? _unitCyl : _unitBox, px, baseY + ly, pz, rx, it.rotY + ry, rz, sx, sy, sz);
      let list = buckets.get(bucket);
      if (!list) { list = []; buckets.set(bucket, list); }
      list.push(g);
    };
    if (!emitHomeFurniture(it, emit) && !emitCricketFurniture(it, emit)) emitCivicFurniture(it, emit);

    if (it.label && it.solid) {
      const hitMesh = new THREE.Mesh(_unitBox, _hitMat);
      hitMesh.scale.set(it.w, 1.05, it.d);
      hitMesh.position.set(it.x, baseY + 0.56, it.z);
      hitMesh.rotation.y = it.rotY;
      hitMesh.userData = { interactType: 'furniture', itemId: it.id, label: it.label, roomName: roomNames.get(it.roomId) ?? '' };
      interiorGroup.add(hitMesh);
      const rc = Math.cos(b.rotY); const rs = Math.sin(b.rotY);
      hits.push({
        buildingId: b.id, floor: it.floor, label: it.label,
        roomName: roomNames.get(it.roomId) ?? '',
        worldX: b.x + it.x * rc + it.z * rs, worldZ: b.z - it.x * rs + it.z * rc,
        mesh: hitMesh,
      });
    }
  }

  for (const [key, geos] of buckets) {
    const mesh = buildMergedMesh(geos, getBucketMat(key), false, key !== 'glow' && key !== 'screen');
    if (mesh) interiorGroup.add(mesh);
  }
  return hits;
}

const _ray = new THREE.Raycaster();
const _ndc = new THREE.Vector2();
const _targets: THREE.Object3D[] = [];

export function raycastFurniture(
  hits: FurnitureHitBinding[],
  ndcX: number,
  ndcY: number,
  camera: THREE.Camera,
  buildingId: string | null,
  px: number,
  pz: number,
  floor: number,
): string | null {
  if (!buildingId || hits.length === 0) return null;
  _targets.length = 0;
  for (const h of hits) {
    if (h.buildingId === buildingId && h.floor === floor && Math.hypot(px - h.worldX, pz - h.worldZ) <= 5.5) {
      _targets.push(h.mesh);
    }
  }
  if (_targets.length === 0) return null;
  _ndc.set(ndcX, ndcY);
  _ray.setFromCamera(_ndc, camera);
  _ray.far = 5.5;
  const hit = _ray.intersectObjects(_targets, false)[0];
  if (!hit) return null;
  const ud = hit.object.userData as { label?: string; roomName?: string };
  if (!ud.label) return null;
  return ud.roomName ? `${ud.label} · ${ud.roomName}` : ud.label;
}
