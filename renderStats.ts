// renderStats.ts — Zero-allocation performance and Render Engine v2.0 culling/LOD telemetry tracker
import type * as THREE from 'three';

export interface RenderStatsSnapshot {
  engineName: string;
  totalObjects: number;
  visibleObjects: number;
  frustumCulled: number;
  occlusionCulled: number;
  interiorCulled: number;
  drawCalls: number;
  instancedMeshCount: number;
  instanceCount: number;
  triangles: number;
  fps: number;
  frameTimeMs: number;
  cullCpuMs: number;
  fpsCap: 30 | 60;
  shadowsEnabled: boolean;
  gridCellsTotal: number;
  gridCellsQueried: number;
  activeOccluders: number;
  vehiclesVisible: number;
  vehiclesCulled: number;
  npcsVisible: number;
  npcsCulled: number;
  lod0Count: number;
  lod1Count: number;
  lod2Count: number;
}

export class RenderStats {
  public readonly snapshot: RenderStatsSnapshot = {
    engineName: 'Render Engine v2.0',
    totalObjects: 0, visibleObjects: 0, frustumCulled: 0, occlusionCulled: 0, interiorCulled: 0,
    drawCalls: 0, instancedMeshCount: 0, instanceCount: 0, triangles: 0,
    fps: 60, frameTimeMs: 16.7, cullCpuMs: 0,
    fpsCap: 60, shadowsEnabled: false,
    gridCellsTotal: 0, gridCellsQueried: 0, activeOccluders: 0,
    vehiclesVisible: 0, vehiclesCulled: 0, npcsVisible: 0, npcsCulled: 0,
    lod0Count: 0, lod1Count: 0, lod2Count: 0,
  };

  private frameAccum = 0;
  private frames = 0;

  public recordFrame(dtSec: number, renderer: THREE.WebGLRenderer): void {
    const ms = dtSec * 1000;
    this.snapshot.frameTimeMs = this.snapshot.frameTimeMs * 0.85 + ms * 0.15;
    this.frameAccum += dtSec;
    this.frames += 1;
    if (this.frameAccum >= 0.45) {
      this.snapshot.fps = Math.round(this.frames / this.frameAccum);
      this.frameAccum = 0;
      this.frames = 0;
    }
    this.snapshot.drawCalls = renderer.info.render.calls;
    this.snapshot.triangles = renderer.info.render.triangles;
  }

  public setCullingCounts(
    totalObjects: number, visibleObjects: number, frustumCulled: number,
    occlusionCulled: number, interiorCulled: number, cullCpuMs: number,
    gridCellsTotal: number, gridCellsQueried: number, activeOccluders: number,
  ): void {
    const s = this.snapshot;
    s.totalObjects = totalObjects; s.visibleObjects = visibleObjects;
    s.frustumCulled = frustumCulled; s.occlusionCulled = occlusionCulled;
    s.interiorCulled = interiorCulled; s.cullCpuMs = cullCpuMs;
    s.gridCellsTotal = gridCellsTotal; s.gridCellsQueried = gridCellsQueried;
    s.activeOccluders = activeOccluders;
  }

  public setActorCounts(
    vehiclesVis: number, vehiclesCulled: number, npcsVis: number, npcsCulled: number,
    lod0: number, lod1: number, lod2: number,
  ): void {
    const s = this.snapshot;
    s.vehiclesVisible = vehiclesVis; s.vehiclesCulled = vehiclesCulled;
    s.npcsVisible = npcsVis; s.npcsCulled = npcsCulled;
    s.lod0Count = lod0; s.lod1Count = lod1; s.lod2Count = lod2;
  }

  public setConfig(fpsCap: 30 | 60, shadowsEnabled: boolean): void {
    this.snapshot.fpsCap = fpsCap;
    this.snapshot.shadowsEnabled = shadowsEnabled;
  }

  public setInstancingCounts(instancedMeshCount: number, instanceCount: number): void {
    this.snapshot.instancedMeshCount = instancedMeshCount;
    this.snapshot.instanceCount = instanceCount;
  }

  public nowMs(): number {
    return typeof performance !== 'undefined' ? performance.now() : Date.now();
  }

  public reset(): void {
    const s = this.snapshot;
    s.totalObjects = 0; s.visibleObjects = 0; s.frustumCulled = 0;
    s.occlusionCulled = 0; s.interiorCulled = 0; s.drawCalls = 0;
    s.instancedMeshCount = 0; s.instanceCount = 0; s.triangles = 0;
    s.cullCpuMs = 0; s.gridCellsTotal = 0; s.gridCellsQueried = 0; s.activeOccluders = 0;
    s.vehiclesVisible = 0; s.vehiclesCulled = 0; s.npcsVisible = 0; s.npcsCulled = 0;
    s.lod0Count = 0; s.lod1Count = 0; s.lod2Count = 0;
  }
}
