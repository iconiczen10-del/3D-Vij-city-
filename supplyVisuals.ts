// supplyVisuals.ts — 3D crates at Industries gate/workbench, Mart dock, carrier hands, and dynamic Mart shelf stock
import * as THREE from 'three';
import type { NpcAgent } from './npcTypes';
import type { SupplyAnchors } from './supplyAnchors';
import type { SupplyChain } from './supplyChain';
import { SUPPLY_CONSTANTS } from './supplyTypes';

export interface SupplyVisuals {
  update(
    activeBuildingId: string | null, npcs: NpcAgent[], supply: SupplyChain,
    camX?: number, camZ?: number, isSphereVisible?: (x: number, y: number, z: number, r: number) => boolean,
  ): void;
  dispose(): void;
}

export function createSupplyVisuals(scene: THREE.Scene, anchors: SupplyAnchors): SupplyVisuals {
  const root = new THREE.Group();
  root.name = 'supply_visuals';
  scene.add(root);

  const ownGeos: THREE.BufferGeometry[] = [];
  const ownMats: THREE.Material[] = [];
  const trackG = <T extends THREE.BufferGeometry>(g: T): T => (ownGeos.push(g), g);
  const trackM = <T extends THREE.Material>(m: T): T => (ownMats.push(m), m);

  const crateGeo = trackG(new THREE.BoxGeometry(0.46, 0.34, 0.42));
  const smallCrateGeo = trackG(new THREE.BoxGeometry(0.38, 0.28, 0.34));
  const packGeo = trackG(new THREE.BoxGeometry(0.22, 0.20, 0.16));

  const rawMat = trackM(new THREE.MeshStandardMaterial({ color: '#9c7a4c', roughness: 0.85 }));
  const packMat = trackM(new THREE.MeshStandardMaterial({ color: '#d48c3c', roughness: 0.65 }));
  const finishedMat = trackM(new THREE.MeshStandardMaterial({ color: '#4c8f68', roughness: 0.68 }));

  // 1) Raw material crates stacked outside Vij Industries gate (always outdoors)
  const gateGroup = new THREE.Group();
  const gateCrates: THREE.Mesh[] = [];
  for (let i = 0; i < 8; i++) {
    const m = new THREE.Mesh(crateGeo, rawMat);
    const col = i % 2;
    const row = Math.floor((i % 4) / 2);
    const tier = Math.floor(i / 4);
    m.position.set(anchors.gatePos.x + col * 0.52, anchors.gatePos.y + 0.17 + tier * 0.35, anchors.gatePos.z + row * 0.48 - 0.24);
    gateGroup.add(m);
    gateCrates.push(m);
  }
  root.add(gateGroup);

  // 2) Finished pack crates at Vij Industries workbench (strictly visible ONLY inside vij_industries)
  const benchGroup = new THREE.Group();
  benchGroup.visible = false;
  const benchCrates: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(smallCrateGeo, finishedMat);
    m.position.set(anchors.workbenchPos.x + (i % 3) * 0.42 - 0.42, anchors.workbenchPos.y + 0.14 + Math.floor(i / 3) * 0.29, anchors.workbenchPos.z + 0.68);
    benchGroup.add(m);
    benchCrates.push(m);
  }
  root.add(benchGroup);

  // 3) Receiving crates at Vij Mart dock (strictly visible ONLY inside vij_mart)
  const dockGroup = new THREE.Group();
  dockGroup.visible = false;
  const dockCrates: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(smallCrateGeo, finishedMat);
    m.position.set(anchors.martDockPos.x + (i % 3) * 0.42 - 0.42, anchors.martDockPos.y + 0.14 + Math.floor(i / 3) * 0.29, anchors.martDockPos.z);
    dockGroup.add(m);
    dockCrates.push(m);
  }
  root.add(dockGroup);

  // 4) Dynamic food pack blocks filling Vij Mart shelves (strictly visible ONLY inside vij_mart)
  const shelfGroup = new THREE.Group();
  shelfGroup.visible = false;
  const shelfPacks: THREE.Mesh[] = [];
  const MAX_SHELF_VIS = SUPPLY_CONSTANTS.MART_SHELF_MAX;
  if (anchors.shelves.length > 0) {
    for (let i = 0; i < MAX_SHELF_VIS; i++) {
      const sh = anchors.shelves[i % anchors.shelves.length];
      const slot = Math.floor(i / anchors.shelves.length);
      const tier = slot % 2;
      const along = (Math.floor(slot / 2) - 1.5) * 0.36;
      const c = Math.cos(sh.rotY);
      const s = Math.sin(sh.rotY);
      const m = new THREE.Mesh(packGeo, packMat);
      m.position.set(sh.x + along * c, sh.y + (tier === 0 ? 0.68 : 1.08), sh.z - along * s);
      m.rotation.y = sh.rotY;
      shelfGroup.add(m);
      shelfPacks.push(m);
    }
  }
  root.add(shelfGroup);

  // 5) Reusable carried crates attached near any worker carrying food packs
  const carryMeshes: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(smallCrateGeo, finishedMat);
    m.visible = false;
    root.add(m);
    carryMeshes.push(m);
  }

  return {
    update: (activeBuildingId, npcs, supply, camX, camZ, isSphereVisible) => {
      const gateInView = !isSphereVisible || isSphereVisible(anchors.gatePos.x, anchors.gatePos.y + 0.5, anchors.gatePos.z, 2.2);
      const gateNear = camX === undefined || camZ === undefined
        || (anchors.gatePos.x - camX) ** 2 + (anchors.gatePos.z - camZ) ** 2 <= 125 * 125;
      gateGroup.visible = gateInView && gateNear;
      if (gateGroup.visible) {
        const rawShown = Math.min(gateCrates.length, Math.ceil(supply.getRawStock() / 8));
        for (let i = 0; i < gateCrates.length; i++) gateCrates[i].visible = i < rawShown;
      }

      const inInd = activeBuildingId === anchors.industriesId;
      benchGroup.visible = inInd;
      if (inInd) {
        const finShown = Math.min(benchCrates.length, Math.ceil(supply.getFinishedStock() / 3));
        for (let i = 0; i < benchCrates.length; i++) benchCrates[i].visible = i < finShown;
      }

      const inMart = activeBuildingId === anchors.martId;
      dockGroup.visible = inMart;
      shelfGroup.visible = inMart;
      if (inMart) {
        const dockShown = Math.min(dockCrates.length, Math.ceil(supply.getDockStock() / 3));
        for (let i = 0; i < dockCrates.length; i++) dockCrates[i].visible = i < dockShown;
        const shelfStock = supply.getShelfStock();
        for (let i = 0; i < shelfPacks.length; i++) shelfPacks[i].visible = i < shelfStock;
      }

      // Sync carried crates in workers' hands while honoring strict inside-only culling
      let used = 0;
      for (let i = 0; i < npcs.length && used < carryMeshes.length; i++) {
        const n = npcs[i];
        if (!n.task || n.task.carriedQty <= 0) continue;
        if (n.locationKind === 'interior' && n.buildingId !== activeBuildingId) continue;
        const cm = carryMeshes[used++];
        cm.visible = true;
        cm.position.set(n.x + Math.sin(n.yaw) * 0.42, n.y + 0.96, n.z + Math.cos(n.yaw) * 0.42);
        cm.rotation.y = n.yaw;
      }
      for (let i = used; i < carryMeshes.length; i++) carryMeshes[i].visible = false;
    },
    dispose: () => {
      scene.remove(root);
      ownGeos.forEach((g) => g.dispose());
      ownMats.forEach((m) => m.dispose());
    },
  };
}
