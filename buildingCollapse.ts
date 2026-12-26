// buildingCollapse.ts — Building integrity tracking, damage shake, tilt/sink collapse, and rubble swap
import * as THREE from 'three';
import type { BreakableAudio } from './breakableAudio';
import type { DebrisPool } from './debrisPool';
import { buildRubbleMound } from './rubbleBuilder';
import type { BuildingData } from './types';

export interface BuildingDestructionEntry {
  building: BuildingData;
  rootGroup: THREE.Group;
  interiorGroup: THREE.Group | null;
  hp: number;
  maxHp: number;
  state: 'intact' | 'damaged' | 'collapsing' | 'collapsed';
  collapseT: number;
  shakeT: number;
  baseY: number;
  tiltAxis: 'x' | 'z';
  tiltSign: number;
  rubbleGroup: THREE.Group | null;
}

export interface CollapseManager {
  entries: Map<string, BuildingDestructionEntry>;
  readonly collapsedCount: number;
  readonly damagedCount: number;
  register(b: BuildingData, rootGroup: THREE.Group, interiorGroup: THREE.Group | null): void;
  damage(id: string, amount: number, hitX: number, hitY: number, hitZ: number): { hp: number; collapsedNow: boolean; label: string } | null;
  update(dt: number): void;
  dispose(): void;
}

export function createCollapseManager(
  worldGroup: THREE.Group,
  debris: DebrisPool,
  audio: BreakableAudio,
  onCollapsed: (b: BuildingData) => void,
  onDamaged?: (id: string) => void,
): CollapseManager {
  const entries = new Map<string, BuildingDestructionEntry>();
  const matStone = new THREE.MeshStandardMaterial({ color: '#8a867e', roughness: 0.94, metalness: 0.04 });
  const matBrick = new THREE.MeshStandardMaterial({ color: '#7b5848', roughness: 0.92, metalness: 0.02 });
  const rubbleGroups: THREE.Group[] = [];
  let collapsedCount = 0;

  const register = (b: BuildingData, rootGroup: THREE.Group, interiorGroup: THREE.Group | null) => {
    entries.set(b.id, {
      building: b, rootGroup, interiorGroup, hp: 100, maxHp: 100, state: 'intact',
      collapseT: 0, shakeT: 0, baseY: rootGroup.position.y,
      tiltAxis: (b.x + b.z) % 2 >= 1 ? 'x' : 'z', tiltSign: b.x >= 0 ? 1 : -1, rubbleGroup: null,
    });
  };

  const finishCollapse = (e: BuildingDestructionEntry) => {
    if (e.state === 'collapsed') return;
    e.state = 'collapsed';
    e.building.collapsed = true;
    e.rootGroup.userData.collapsed = true;
    e.rootGroup.visible = false;
    if (e.interiorGroup) e.interiorGroup.visible = false;
    if (!e.rubbleGroup) {
      const r = buildRubbleMound(e.building, matStone, matBrick);
      worldGroup.add(r); rubbleGroups.push(r); e.rubbleGroup = r;
    }
  };

  const damage = (id: string, amount: number, hitX: number, hitY: number, hitZ: number) => {
    const e = entries.get(id);
    if (!e) return null;
    if (e.state === 'collapsed' || e.state === 'collapsing') {
      return { hp: 0, collapsedNow: false, label: `${e.building.name} · Collapsed` };
    }
    onDamaged?.(id);
    e.hp = Math.max(0, e.hp - amount);
    e.shakeT = 0.28;
    debris.spawnBurst(hitX, hitY, hitZ, 'stone', 10, 0.9, 5.2, 0);
    debris.spawnBurst(hitX, hitY, hitZ, 'glass', 4, 0.7, 5.8, 0);
    debris.spawnDust(hitX, hitY, hitZ, 4, 1.1, 0.9);
    audio.playImpact('stone', Math.min(1, 0.45 + amount / 60));

    if (e.hp <= 0) {
      e.state = 'collapsing'; e.collapseT = 0; e.building.collapsed = true; collapsedCount++;
      if (e.interiorGroup) e.interiorGroup.visible = false;
      const b = e.building;
      debris.spawnBurst(b.x, Math.min(3.5, b.wallHeight * 0.6), b.z, 'stone', 38, Math.max(b.w, b.d) * 0.35, 8.5, 0);
      debris.spawnBurst(b.x, 2.2, b.z, 'glass', 14, b.w * 0.3, 9.0, 0);
      debris.spawnDust(b.x, 1.5, b.z, 18, Math.max(b.w, b.d) * 0.42, 2.2);
      audio.playCollapse(); onCollapsed(b);
      return { hp: 0, collapsedNow: true, label: `${b.name} · Collapsed` };
    }
    e.state = 'damaged';
    return { hp: Math.round(e.hp), collapsedNow: false, label: `${e.building.name} · ${Math.round(e.hp)}%` };
  };

  const update = (dt: number) => {
    const step = Math.min(0.05, Math.max(0, dt));
    for (const e of entries.values()) {
      if (e.state === 'damaged' && e.shakeT > 0) {
        e.shakeT = Math.max(0, e.shakeT - step);
        const s = e.shakeT > 0 ? Math.sin(e.shakeT * 55) * 0.14 * (e.shakeT / 0.28) : 0;
        e.rootGroup.position.set(s, e.baseY, s * 0.6);
      } else if (e.state === 'collapsing') {
        e.collapseT += step / 1.9;
        const p = Math.min(1, e.collapseT);
        const ease = p * p;
        const sink = ease * (e.building.wallHeight + 2.2);
        const tilt = ease * 0.28 * e.tiltSign;
        const vib = (1 - p) * Math.sin(p * 48) * 0.18;
        if (e.tiltAxis === 'x') {
          e.rootGroup.rotation.x = tilt;
          e.rootGroup.position.set(vib, e.baseY - sink + e.building.z * Math.sin(tilt), e.building.z * (1 - Math.cos(tilt)) - vib * 0.6);
        } else {
          e.rootGroup.rotation.z = tilt;
          e.rootGroup.position.set(e.building.x * (1 - Math.cos(tilt)) + vib, e.baseY - sink - e.building.x * Math.sin(tilt), -vib * 0.6);
        }
        if (Math.random() < 0.35) debris.spawnDust(e.building.x, 1.0, e.building.z, 2, e.building.w * 0.38, 1.8);
        if (p >= 1) finishCollapse(e);
      }
    }
  };

  const dispose = () => {
    for (const r of rubbleGroups) worldGroup.remove(r);
    rubbleGroups.length = 0; matStone.dispose(); matBrick.dispose();
    entries.clear(); collapsedCount = 0;
  };

  return {
    entries,
    get collapsedCount() { return collapsedCount; },
    get damagedCount() {
      let n = 0;
      for (const e of entries.values()) if (e.state === 'damaged') n++;
      return n;
    },
    register, damage, update, dispose,
  };
}
