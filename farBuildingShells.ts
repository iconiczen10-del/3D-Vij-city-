// farBuildingShells.ts — Low/Medium far building shells using cached color-matched painted-window facades
import * as THREE from 'three';
import { getFarFacadeMaterial } from './farFacadeTexture';
import type { BuildingData, QualityLevel } from './types';

export interface FarShellEntry {
  building: BuildingData;
  shellGroup: THREE.Group;
  rootGroup: THREE.Group;
  isFar: boolean;
}

export interface FarBuildingShells {
  readonly entries: FarShellEntry[];
  readonly activeShellCount: number;
  update(camX: number, camZ: number, quality: QualityLevel, activeBuildingId: string | null, zone: 'town' | 'stadium' | 'imperial'): boolean;
  setCollapsed(buildingId: string): void;
  dispose(): void;
}

export function createFarBuildingShells(
  scene: THREE.Scene,
  rigs: Array<{ building: BuildingData; rootGroup: THREE.Group }>,
): FarBuildingShells {
  const group = new THREE.Group();
  group.name = 'far_building_shells';
  scene.add(group);

  const texCache = new Map<string, THREE.CanvasTexture>();
  const wallMatCache = new Map<string, THREE.MeshStandardMaterial>();
  const roofMatCache = new Map<string, THREE.MeshStandardMaterial>();
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const entries: FarShellEntry[] = [];
  const collapsedIds = new Set<string>();
  let activeShellCount = 0;

  for (const r of rigs) {
    const b = r.building;
    if (b.category === 'cricket') continue;
    const shell = new THREE.Group();
    shell.position.set(b.x, 0, b.z);
    shell.rotation.y = b.rotY;

    const wallMat = getFarFacadeMaterial(b, texCache, wallMatCache);
    const body = new THREE.Mesh(boxGeo, wallMat);
    body.scale.set(b.w, b.wallHeight, b.d);
    body.position.y = b.wallHeight * 0.5;
    shell.add(body);

    let roofMat = roofMatCache.get(b.palette.roof);
    if (!roofMat) {
      roofMat = new THREE.MeshStandardMaterial({ color: b.palette.roof, roughness: 0.84, metalness: 0.04 });
      roofMatCache.set(b.palette.roof, roofMat);
    }
    const roofH = b.roofType === 'flat' ? 0.55 : 1.55;
    const roof = new THREE.Mesh(boxGeo, roofMat);
    roof.scale.set(b.w + 0.55, roofH, b.d + 0.55);
    roof.position.y = b.wallHeight + roofH * 0.48;
    shell.add(roof);

    shell.visible = false;
    group.add(shell);
    entries.push({ building: b, shellGroup: shell, rootGroup: r.rootGroup, isFar: false });
  }

  return {
    entries,
    get activeShellCount() { return activeShellCount; },
    update: (camX, camZ, quality, activeBuildingId, zone) => {
      let changed = false;
      let count = 0;
      const useShells = quality !== 'high' && zone === 'town';
      const distSqLimit = quality === 'low' ? 34 * 34 : 62 * 62;

      for (let i = 0; i < entries.length; i++) {
        const e = entries[i];
        const b = e.building;
        let nextFar = false;
        if (useShells && !b.collapsed && !collapsedIds.has(b.id) && b.id !== activeBuildingId) {
          const dx = b.x - camX;
          const dz = b.z - camZ;
          nextFar = dx * dx + dz * dz > distSqLimit;
        }
        if (nextFar !== e.isFar) { e.isFar = nextFar; changed = true; }
        e.shellGroup.visible = e.isFar;
        if (e.isFar) count++;
      }
      activeShellCount = count;
      return changed;
    },
    setCollapsed: (buildingId) => {
      collapsedIds.add(buildingId);
      const hit = entries.find((e) => e.building.id === buildingId);
      if (hit) { hit.isFar = false; hit.shellGroup.visible = false; }
    },
    dispose: () => {
      scene.remove(group);
      boxGeo.dispose();
      texCache.forEach((t) => t.dispose());
      wallMatCache.forEach((m) => m.dispose());
      roofMatCache.forEach((m) => m.dispose());
    },
  };
}
