// lodManager.ts — Centralized distance LOD tier classifier (L0/L1/L2) and shared frustum helper
import * as THREE from 'three';
import type { QualityLevel } from './types';

export type LodTier = 0 | 1 | 2;

export interface LodThresholds {
  l0: number;
  l1: number;
  l0Sq: number;
  l1Sq: number;
}

const THRESHOLDS: Record<QualityLevel, LodThresholds> = {
  low: { l0: 26, l1: 56, l0Sq: 26 * 26, l1Sq: 56 * 56 },
  medium: { l0: 42, l1: 95, l0Sq: 42 * 42, l1Sq: 95 * 95 },
  high: { l0: 55, l1: 125, l0Sq: 55 * 55, l1Sq: 125 * 125 },
};

const DRAW_DIST: Record<QualityLevel, number> = {
  low: 175,
  medium: 260,
  high: 440,
};

const _sharedFrustum = new THREE.Frustum();
const _sharedProjScreen = new THREE.Matrix4();
const _sharedSphere = new THREE.Sphere();

export class LodManager {
  public quality: QualityLevel = 'medium';
  public thresholds: LodThresholds = THRESHOLDS.medium;
  public maxDrawDist = DRAW_DIST.medium;
  public lod0Count = 0;
  public lod1Count = 0;
  public lod2Count = 0;
  public camX = 0;
  public camY = 0;
  public camZ = 0;
  public farSq = 260 * 260;

  public setQuality(q: QualityLevel): void {
    this.quality = q;
    this.thresholds = THRESHOLDS[q];
    this.maxDrawDist = DRAW_DIST[q];
  }

  /** Begins a frame: resets LOD counters and updates shared camera frustum planes once. */
  public beginFrame(camera: THREE.PerspectiveCamera): void {
    this.lod0Count = 0;
    this.lod1Count = 0;
    this.lod2Count = 0;
    camera.updateMatrixWorld(false);
    this.camX = camera.position.x;
    this.camY = camera.position.y;
    this.camZ = camera.position.z;
    this.farSq = this.maxDrawDist * this.maxDrawDist;
    _sharedProjScreen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    _sharedFrustum.setFromProjectionMatrix(_sharedProjScreen);
  }

  /** Classifies squared horizontal/world distance into L0 (near), L1 (mid), or L2 (far). */
  public classify(distSq: number, record = true): LodTier {
    let tier: LodTier = 2;
    if (distSq <= this.thresholds.l0Sq) tier = 0;
    else if (distSq <= this.thresholds.l1Sq) tier = 1;
    if (record) {
      if (tier === 0) this.lod0Count++;
      else if (tier === 1) this.lod1Count++;
      else this.lod2Count++;
    }
    return tier;
  }

  /** Zero-GC sphere test against the shared camera frustum updated in beginFrame(). */
  public isSphereVisible(x: number, y: number, z: number, radius: number): boolean {
    const dx = x - this.camX;
    const dz = z - this.camZ;
    const maxR = this.maxDrawDist + radius;
    if (dx * dx + dz * dz > maxR * maxR) return false;
    _sharedSphere.center.set(x, y, z);
    _sharedSphere.radius = radius;
    return _sharedFrustum.intersectsSphere(_sharedSphere);
  }

  public reset(): void {
    this.lod0Count = 0;
    this.lod1Count = 0;
    this.lod2Count = 0;
  }
}
