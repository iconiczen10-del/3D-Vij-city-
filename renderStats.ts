// renderStats.ts — Zero-allocation performance and Render Engine v1.0 culling telemetry tracker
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
}

export class RenderStats {
  public readonly snapshot: RenderStatsSnapshot = {
    engineName: 'Render Engine v1.0',
    totalObjects: 0,
    visibleObjects: 0,
    frustumCulled: 0,
    occlusionCulled: 0,
    interiorCulled: 0,
    drawCalls: 0,
    instancedMeshCount: 0,
    instanceCount: 0,
    triangles: 0,
    fps: 30,
    frameTimeMs: 33.3,
    cullCpuMs: 0,
  };

  private frameAccum = 0;
  private frames = 0;
  private lastSampleMs = 0;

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
    totalObjects: number,
    visibleObjects: number,
    frustumCulled: number,
    occlusionCulled: number,
    interiorCulled: number,
    cullCpuMs: number,
  ): void {
    const s = this.snapshot;
    s.totalObjects = totalObjects;
    s.visibleObjects = visibleObjects;
    s.frustumCulled = frustumCulled;
    s.occlusionCulled = occlusionCulled;
    s.interiorCulled = interiorCulled;
    s.cullCpuMs = cullCpuMs;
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
    s.cullCpuMs = 0; this.lastSampleMs = 0;
    void this.lastSampleMs;
  }
}
