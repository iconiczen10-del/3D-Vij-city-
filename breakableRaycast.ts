// breakableRaycast.ts — Hammer targeted raycast and Wrecking Force blast point resolution
import * as THREE from 'three';
import { breakDoorItem, breakFurnitureItem, breakLightItem, damageOutdoorProp, type BreakActionsCtx } from './breakableActions';
import type { OutdoorPropRecord } from './breakableProps';
import type { BreakEvent, ToolMode } from './breakableTypes';
import type { CollapseManager } from './buildingCollapse';
import type { BuildingRigRecord } from './buildWorld';
import { findContainingBuilding } from './floorHeight';
import type { TownPlan } from './types';

export interface RaycastEnv {
  plan: TownPlan;
  ctx: BreakActionsCtx;
  buildingRigs: BuildingRigRecord[];
  props: OutdoorPropRecord[];
  collapse: CollapseManager;
  onBreakEvent(ev: BreakEvent): void;
}

const _ray = new THREE.Raycaster();
const _ndc = new THREE.Vector2();
const _tmp = new THREE.Vector3();

export function runBreakAttack(
  env: RaycastEnv,
  tool: ToolMode,
  ndcX: number,
  ndcY: number,
  camera: THREE.Camera,
  px: number,
  pz: number,
  floor: number,
  breakAt: (x: number, y: number, z: number, radius: number, dmg: number) => void,
): string | null {
  _ndc.set(ndcX, ndcY);
  _ray.setFromCamera(_ndc, camera);
  const maxDist = tool === 'force' ? 30 : 14;
  _ray.far = maxDist;
  const ro = _ray.ray.origin;
  const rd = _ray.ray.direction;
  const standing = env.buildingRigs.filter((r) => !r.building.collapsed).map((r) => r.rootGroup);

  if (tool === 'force') {
    const bestT = rd.y < -0.05 ? Math.min(maxDist, Math.max(1, -ro.y / rd.y)) : maxDist;
    const bh = _ray.intersectObjects(standing, true)[0];
    const pt = bh && bh.distance < bestT ? bh.point : ro.clone().addScaledVector(rd, Math.min(bestT, 16));
    breakAt(pt.x, Math.max(0.2, pt.y), pt.z, 8, 50);
    return env.collapse.collapsedCount > 0 ? `Wrecking Force · ${env.collapse.collapsedCount} collapsed` : 'Wrecking Force · Impact!';
  }

  const activeB = findContainingBuilding(env.plan, px, pz);
  if (activeB && !activeB.collapsed) {
    const fList = env.ctx.furnHits.filter((h) => h.buildingId === activeB.id && h.floor === floor).map((h) => h.mesh);
    const fh = fList.length ? _ray.intersectObjects(fList, false)[0] : undefined;
    if (fh?.object.userData?.itemId) {
      return breakFurnitureItem(env.ctx, activeB, fh.object.userData.itemId, fh.point.x, fh.point.y, fh.point.z);
    }
  }

  const dh = _ray.intersectObjects(env.ctx.interior.doors.filter((d) => !d.data.broken && d.hinge.visible).map((d) => d.hitMesh), false)[0];
  if (dh?.object.userData?.doorId) return breakDoorItem(env.ctx, dh.object.userData.doorId);

  const sh = _ray.intersectObjects(env.ctx.interior.switches.filter((s) => !s.data.broken && s.data.floor === floor).map((s) => s.hitMesh), false)[0];
  if (sh?.object.userData?.roomId) return breakLightItem(env.ctx, sh.object.userData.roomId);

  let bestProp: OutdoorPropRecord | null = null;
  let bestPt = maxDist;
  for (const p of env.props) {
    if (p.broken) continue;
    const to = _tmp.set(p.x - ro.x, p.y - ro.y, p.z - ro.z);
    const proj = to.dot(rd);
    if (proj >= 0.2 && proj <= bestPt && to.lengthSq() - proj * proj <= (p.radius + 0.35) ** 2) {
      bestPt = proj; bestProp = p;
    }
  }

  const bh = _ray.intersectObjects(standing, true)[0];
  if (bestProp && (!bh || bestPt < bh.distance)) return damageOutdoorProp(env.ctx, bestProp, 28);
  if (bh) {
    const rig = env.buildingRigs.find((r) => {
      let o: THREE.Object3D | null = bh.object;
      while (o) { if (o === r.rootGroup) return true; o = o.parent; }
      return false;
    });
    if (rig) {
      const res = env.collapse.damage(rig.building.id, 22, bh.point.x, bh.point.y, bh.point.z);
      env.ctx.addShake(0.14);
      env.onBreakEvent({ x: bh.point.x, z: bh.point.z, radius: 14, severity: 0.5, reason: `${rig.building.name} hit!` });
      return res?.label ?? null;
    }
  }
  return null;
}
