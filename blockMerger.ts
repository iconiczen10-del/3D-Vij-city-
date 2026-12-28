// blockMerger.ts — Break-safe street-block static mesh merger slashing exterior draw calls while preserving destruction
import * as THREE from 'three';
import { collectStaticExteriorGeos } from './blockMergePrep';
import type { BuildingRigRecord } from './buildWorld';
import { buildMergedMesh } from './geoMerge';
import type { QualityLevel } from './types';

interface BlockBucket {
  key: string;
  rigs: BuildingRigRecord[];
  group: THREE.Group;
  mergedMeshes: THREE.Mesh[];
  dirty: boolean;
  suppressedMap: Map<THREE.Mesh, boolean>;
}

export interface BlockMerger {
  readonly mergedMeshCount: number;
  readonly blockCount: number;
  excludeBuilding(buildingId: string): void;
  setActiveBuilding(buildingId: string | null): void;
  setEnabled(enabled: boolean): void;
  setBuildingShellHidden(buildingId: string, hidden: boolean): void;
  update(quality: QualityLevel, zone: 'town' | 'stadium' | 'imperial'): void;
  dispose(): void;
}

const BLOCK_SIZE = 48;

export function createBlockMerger(
  scene: THREE.Scene,
  rigs: BuildingRigRecord[],
  skipRootsByBuilding: Map<string, Set<THREE.Object3D>>,
): BlockMerger {
  const root = new THREE.Group();
  root.name = 'merged_street_blocks';
  scene.add(root);

  const buckets = new Map<string, BlockBucket>();
  const blockByBuilding = new Map<string, BlockBucket>();
  const excludedIds = new Set<string>();
  const shellHiddenIds = new Set<string>();
  let activeBuildingId: string | null = null;
  let enabled = true;
  let totalMergedMeshes = 0;

  for (const rig of rigs) {
    const b = rig.building;
    if (b.category === 'cricket') continue;
    const key = `${Math.floor(b.x / BLOCK_SIZE)}_${Math.floor(b.z / BLOCK_SIZE)}`;
    let bk = buckets.get(key);
    if (!bk) {
      const grp = new THREE.Group();
      root.add(grp);
      bk = { key, rigs: [], group: grp, mergedMeshes: [], dirty: true, suppressedMap: new Map() };
      buckets.set(key, bk);
    }
    bk.rigs.push(rig);
    blockByBuilding.set(b.id, bk);
  }

  const restoreBucketOriginals = (bk: BlockBucket) => {
    for (const [m, wasVis] of bk.suppressedMap) m.visible = wasVis;
    bk.suppressedMap.clear();
  };

  const clearBucketMerged = (bk: BlockBucket) => {
    for (const m of bk.mergedMeshes) { bk.group.remove(m); m.geometry.dispose(); }
    totalMergedMeshes = Math.max(0, totalMergedMeshes - bk.mergedMeshes.length);
    bk.mergedMeshes = [];
  };

  const rebuildBucket = (bk: BlockBucket) => {
    restoreBucketOriginals(bk);
    clearBucketMerged(bk);
    bk.dirty = false;
    if (!enabled) return;

    const byMat = new Map<string, { mat: THREE.Material; geos: THREE.BufferGeometry[] }>();
    for (const rig of bk.rigs) {
      const b = rig.building;
      if (b.collapsed || excludedIds.has(b.id) || shellHiddenIds.has(b.id) || b.id === activeBuildingId) continue;
      const blocked = new Set<THREE.Object3D>();
      if (rig.interiorGroup) blocked.add(rig.interiorGroup);
      if (rig.furnitureGroup) blocked.add(rig.furnitureGroup);
      const extra = skipRootsByBuilding.get(b.id);
      if (extra) extra.forEach((o) => blocked.add(o));
      collectStaticExteriorGeos(rig.rootGroup, blocked, byMat, bk.suppressedMap);
    }

    for (const rec of byMat.values()) {
      const m = buildMergedMesh(rec.geos, rec.mat, false, false);
      if (m) { m.frustumCulled = true; bk.group.add(m); bk.mergedMeshes.push(m); }
    }
    totalMergedMeshes += bk.mergedMeshes.length;
  };

  return {
    get mergedMeshCount() { return totalMergedMeshes; },
    get blockCount() { return buckets.size; },
    excludeBuilding: (id) => {
      if (excludedIds.has(id)) return;
      excludedIds.add(id);
      const bk = blockByBuilding.get(id);
      if (bk) bk.dirty = true;
    },
    setActiveBuilding: (id) => {
      if (id === activeBuildingId) return;
      const prev = activeBuildingId ? blockByBuilding.get(activeBuildingId) : null;
      const next = id ? blockByBuilding.get(id) : null;
      activeBuildingId = id;
      if (prev) prev.dirty = true;
      if (next) next.dirty = true;
    },
    setEnabled: (en) => {
      if (enabled === en) return;
      enabled = en;
      for (const bk of buckets.values()) bk.dirty = true;
    },
    setBuildingShellHidden: (id, hidden) => {
      if (hidden === shellHiddenIds.has(id)) return;
      if (hidden) shellHiddenIds.add(id);
      else shellHiddenIds.delete(id);
      const bk = blockByBuilding.get(id);
      if (bk) bk.dirty = true;
    },
    update: (quality, zone) => {
      const shouldMerge = quality !== 'high' && zone === 'town';
      if (shouldMerge !== enabled) {
        enabled = shouldMerge;
        for (const bk of buckets.values()) bk.dirty = true;
      }
      root.visible = shouldMerge;
      if (!shouldMerge) {
        for (const bk of buckets.values()) {
          if (bk.dirty) { restoreBucketOriginals(bk); clearBucketMerged(bk); bk.dirty = false; }
        }
        return;
      }
      for (const bk of buckets.values()) if (bk.dirty) rebuildBucket(bk);
    },
    dispose: () => {
      for (const bk of buckets.values()) { restoreBucketOriginals(bk); clearBucketMerged(bk); }
      buckets.clear(); blockByBuilding.clear(); scene.remove(root);
    },
  };
}
