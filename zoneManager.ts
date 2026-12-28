// zoneManager.ts — Automatic Town / Cricket Stadium / Imperial distance zone swap with hysteresis and skyline backdrops
import * as THREE from 'three';
import { STADIUM_CENTER } from './cricketConfig';
import { buildMergedMesh, prepGeo } from './geoMerge';
import { IMPERIAL_BOUNDS, IMPERIAL_WALL_HEIGHT, ZONE_ENTER_IMPERIAL_Z, ZONE_EXIT_IMPERIAL_Z } from './imperialConfig';
import type { BuildingData, TownPlan } from './types';

export type WorldZone = 'town' | 'stadium' | 'imperial';

export interface ZoneManager {
  readonly zone: WorldZone;
  readonly townBackdrop: THREE.Group;
  readonly stadiumBackdrop: THREE.Group;
  readonly imperialBackdrop: THREE.Group;
  update(camX: number, camZ: number): WorldZone;
  reset(): void;
  dispose(): void;
}

const ENTER_STADIUM_Z = 102;
const EXIT_STADIUM_Z = 88;

export function nextWorldZone(current: WorldZone, camZ: number): WorldZone {
  if (current === 'town') {
    if (camZ > ENTER_STADIUM_Z) return 'stadium';
    if (camZ < ZONE_ENTER_IMPERIAL_Z) return 'imperial';
  } else if (current === 'stadium' && camZ < EXIT_STADIUM_Z) {
    return 'town';
  } else if (current === 'imperial' && camZ > ZONE_EXIT_IMPERIAL_Z) {
    return 'town';
  }
  return current;
}

function isStadiumBuilding(b: BuildingData): boolean {
  return b.category === 'cricket' || b.z > 106;
}

function createStadiumBackdrop(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'stadium_backdrop';
  const cx = STADIUM_CENTER.x;
  const cz = STADIUM_CENTER.z;
  const bowl = new THREE.Mesh(
    new THREE.CylinderGeometry(36, 33, 8.2, 20, 1, true),
    new THREE.MeshStandardMaterial({ color: '#c8d1d8', roughness: 0.88, side: THREE.DoubleSide }),
  );
  bowl.position.set(cx, 4.1, cz);
  const roofGeo = new THREE.TorusGeometry(35, 1.35, 4, 24);
  roofGeo.rotateX(Math.PI / 2);
  const roof = new THREE.Mesh(roofGeo, new THREE.MeshStandardMaterial({ color: '#39556e', roughness: 0.72 }));
  roof.position.set(cx, 8.4, cz);
  const poleGeos: THREE.BufferGeometry[] = [];
  const unitPole = new THREE.BoxGeometry(0.9, 24, 0.9);
  const unitHead = new THREE.BoxGeometry(4.2, 2.2, 1.2);
  for (const [ox, oz] of [[-32, -30], [32, -30], [-32, 30], [32, 30]]) {
    poleGeos.push(prepGeo(unitPole, cx + ox, 12, cz + oz));
    poleGeos.push(prepGeo(unitHead, cx + ox, 24.5, cz + oz, 0, Math.atan2(-ox, -oz)));
  }
  unitPole.dispose(); unitHead.dispose();
  const poles = buildMergedMesh(poleGeos, new THREE.MeshStandardMaterial({ color: '#586470', roughness: 0.6 }));
  g.add(bowl, roof);
  if (poles) g.add(poles);
  g.visible = false;
  return g;
}

function createImperialBackdrop(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'imperial_backdrop';
  const ib = IMPERIAL_BOUNDS;
  const h = IMPERIAL_WALL_HEIGHT;
  const wallGeo = new THREE.BoxGeometry(ib.maxX - ib.minX, h, 2.2);
  const wallMat = new THREE.MeshStandardMaterial({ color: '#a69b88', roughness: 0.92 });
  const front = new THREE.Mesh(wallGeo, wallMat);
  front.position.set(0, h / 2, ib.maxZ);
  const gate = new THREE.Mesh(new THREE.BoxGeometry(14, h + 2.6, 3.2), new THREE.MeshStandardMaterial({ color: '#756d60', roughness: 0.86 }));
  gate.position.set(0, (h + 2.6) / 2, ib.maxZ);
  g.add(front, gate);
  g.visible = false;
  return g;
}

function createTownBackdrop(plan: TownPlan): THREE.Group {
  const g = new THREE.Group();
  g.name = 'town_backdrop';
  const townBuildings = plan.buildings.filter((b) => !isStadiumBuilding(b));
  if (townBuildings.length === 0) return g;
  const bodies = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9 }), townBuildings.length);
  const roofs = new THREE.InstancedMesh(new THREE.BoxGeometry(1.06, 0.35, 1.06), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85 }), townBuildings.length);
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  townBuildings.forEach((b, i) => {
    dummy.position.set(b.x, b.wallHeight * 0.5, b.z); dummy.rotation.set(0, b.rotY, 0); dummy.scale.set(b.w, b.wallHeight, b.d); dummy.updateMatrix();
    bodies.setMatrixAt(i, dummy.matrix); col.set(b.palette.wall); bodies.setColorAt(i, col);
    dummy.position.set(b.x, b.wallHeight + 0.18, b.z); dummy.scale.set(b.w, b.roofType === 'flat' ? 0.9 : 2.2, b.d); dummy.updateMatrix();
    roofs.setMatrixAt(i, dummy.matrix); col.set(b.palette.roof); roofs.setColorAt(i, col);
  });
  bodies.instanceMatrix.needsUpdate = true; roofs.instanceMatrix.needsUpdate = true;
  if (bodies.instanceColor) bodies.instanceColor.needsUpdate = true;
  if (roofs.instanceColor) roofs.instanceColor.needsUpdate = true;
  bodies.computeBoundingSphere(); roofs.computeBoundingSphere();
  g.add(bodies, roofs);
  g.visible = false;
  return g;
}

export function createZoneManager(scene: THREE.Scene, plan: TownPlan): ZoneManager {
  let zone: WorldZone = 'town';
  const stadiumBackdrop = createStadiumBackdrop();
  const townBackdrop = createTownBackdrop(plan);
  const imperialBackdrop = createImperialBackdrop();
  scene.add(stadiumBackdrop, townBackdrop, imperialBackdrop);

  const applyVis = () => {
    stadiumBackdrop.visible = zone === 'town';
    imperialBackdrop.visible = zone === 'town';
    townBackdrop.visible = zone === 'stadium' || zone === 'imperial';
  };
  applyVis();

  const disposeGroup = (g: THREE.Group) => {
    scene.remove(g);
    g.traverse((o) => {
      if (o instanceof THREE.Mesh || o instanceof THREE.InstancedMesh) {
        o.geometry.dispose();
        if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose());
        else o.material.dispose();
      }
    });
  };

  return {
    get zone() { return zone; },
    townBackdrop,
    stadiumBackdrop,
    imperialBackdrop,
    update: (_camX, camZ) => {
      const next = nextWorldZone(zone, camZ);
      if (next !== zone) { zone = next; applyVis(); }
      return zone;
    },
    reset: () => { zone = 'town'; applyVis(); },
    dispose: () => { disposeGroup(stadiumBackdrop); disposeGroup(townBackdrop); disposeGroup(imperialBackdrop); },
  };
}
