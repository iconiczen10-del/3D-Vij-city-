// zoneManager.ts — Automatic Town/Cricket Stadium distance zone swap with hysteresis and lightweight skyline backdrops
import * as THREE from 'three';
import { STADIUM_CENTER } from './cricketConfig';
import { buildMergedMesh, prepGeo } from './geoMerge';
import type { BuildingData, TownPlan } from './types';

export type WorldZone = 'town' | 'stadium';

export interface ZoneManager {
  readonly zone: WorldZone;
  readonly townBackdrop: THREE.Group;
  readonly stadiumBackdrop: THREE.Group;
  update(camX: number, camZ: number): WorldZone;
  reset(): void;
  dispose(): void;
}

const ENTER_STADIUM_Z = 102;
const EXIT_STADIUM_Z = 88;

function isStadiumBuilding(b: BuildingData): boolean {
  return b.category === 'cricket' || b.z > 106;
}

/** Builds a lightweight multi-mesh silhouette of Vij Cricket Stadium & HQ (2–3 draw calls). */
function createStadiumBackdrop(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'stadium_backdrop';
  const cx = STADIUM_CENTER.x;
  const cz = STADIUM_CENTER.z;

  const bowlGeo = new THREE.CylinderGeometry(36, 33, 8.2, 20, 1, true);
  const bowlMat = new THREE.MeshStandardMaterial({ color: '#c8d1d8', roughness: 0.88, side: THREE.DoubleSide });
  const bowl = new THREE.Mesh(bowlGeo, bowlMat);
  bowl.position.set(cx, 4.1, cz);
  g.add(bowl);

  const roofGeo = new THREE.TorusGeometry(35, 1.35, 4, 24);
  roofGeo.rotateX(Math.PI / 2);
  const roofMat = new THREE.MeshStandardMaterial({ color: '#39556e', roughness: 0.72 });
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.position.set(cx, 8.4, cz);
  g.add(roof);

  const poleGeos: THREE.BufferGeometry[] = [];
  const unitPole = new THREE.BoxGeometry(0.9, 24, 0.9);
  const unitHead = new THREE.BoxGeometry(4.2, 2.2, 1.2);
  for (const [ox, oz] of [[-32, -30], [32, -30], [-32, 30], [32, 30]]) {
    poleGeos.push(prepGeo(unitPole, cx + ox, 12, cz + oz));
    poleGeos.push(prepGeo(unitHead, cx + ox, 24.5, cz + oz, 0, Math.atan2(-ox, -oz)));
  }
  unitPole.dispose();
  unitHead.dispose();
  const poles = buildMergedMesh(poleGeos, new THREE.MeshStandardMaterial({ color: '#586470', roughness: 0.6 }));
  if (poles) g.add(poles);

  g.visible = false;
  return g;
}

/** Builds an instanced color-matched town skyline backdrop shown when standing at the stadium (2 draw calls). */
function createTownBackdrop(plan: TownPlan): THREE.Group {
  const g = new THREE.Group();
  g.name = 'town_backdrop';
  const townBuildings = plan.buildings.filter((b) => !isStadiumBuilding(b));
  if (townBuildings.length === 0) return g;

  const bodyGeo = new THREE.BoxGeometry(1, 1, 1);
  const bodyMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, metalness: 0.0 });
  const roofGeo = new THREE.BoxGeometry(1.06, 0.35, 1.06);
  const roofMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85, metalness: 0.0 });

  const bodies = new THREE.InstancedMesh(bodyGeo, bodyMat, townBuildings.length);
  const roofs = new THREE.InstancedMesh(roofGeo, roofMat, townBuildings.length);
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();

  townBuildings.forEach((b, i) => {
    dummy.position.set(b.x, b.wallHeight * 0.5, b.z);
    dummy.rotation.set(0, b.rotY, 0);
    dummy.scale.set(b.w, b.wallHeight, b.d);
    dummy.updateMatrix();
    bodies.setMatrixAt(i, dummy.matrix);
    col.set(b.palette.wall);
    bodies.setColorAt(i, col);

    dummy.position.set(b.x, b.wallHeight + 0.18, b.z);
    dummy.scale.set(b.w, b.roofType === 'flat' ? 0.9 : 2.2, b.d);
    dummy.updateMatrix();
    roofs.setMatrixAt(i, dummy.matrix);
    col.set(b.palette.roof);
    roofs.setColorAt(i, col);
  });
  bodies.instanceMatrix.needsUpdate = true;
  roofs.instanceMatrix.needsUpdate = true;
  if (bodies.instanceColor) bodies.instanceColor.needsUpdate = true;
  if (roofs.instanceColor) roofs.instanceColor.needsUpdate = true;
  bodies.computeBoundingSphere();
  roofs.computeBoundingSphere();
  g.add(bodies, roofs);
  g.visible = false;
  return g;
}

export function createZoneManager(scene: THREE.Scene, plan: TownPlan): ZoneManager {
  let zone: WorldZone = 'town';
  const stadiumBackdrop = createStadiumBackdrop();
  const townBackdrop = createTownBackdrop(plan);
  scene.add(stadiumBackdrop, townBackdrop);

  const applyVis = () => {
    stadiumBackdrop.visible = zone === 'town';
    townBackdrop.visible = zone === 'stadium';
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
    update: (_camX, camZ) => {
      if (zone === 'town' && camZ > ENTER_STADIUM_Z) {
        zone = 'stadium';
        applyVis();
      } else if (zone === 'stadium' && camZ < EXIT_STADIUM_Z) {
        zone = 'town';
        applyVis();
      }
      return zone;
    },
    reset: () => { zone = 'town'; applyVis(); },
    dispose: () => {
      disposeGroup(stadiumBackdrop);
      disposeGroup(townBackdrop);
    },
  };
}
