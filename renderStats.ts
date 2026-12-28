// renderStats.ts — Zero-allocation Render Engine 3.0 telemetry: frame time splits, draw calls, triangles, memory, and zones
import type * as THREE from 'three';
import { createEmptySplits, type FrameTimeSplit, type MemoryCounts, type RenderStatsSnapshot } from './renderStatsTypes';

export type { FrameTimeSplit, MemoryCounts, RenderStatsSnapshot };

function readJsHeapMb(): number | null {
  const perf = performance as unknown as { memory?: { usedJSHeapSize?: number } };
  const bytes = perf?.memory?.usedJSHeapSize;
  return typeof bytes === 'number' && bytes > 0 ? Math.round((bytes / (1024 * 1024)) * 10) / 10 : null;
}

export class RenderStats {
  public readonly snapshot: RenderStatsSnapshot = {
    engineName: 'Render Engine 3.0',
    totalObjects: 0, visibleObjects: 0, frustumCulled: 0, occlusionCulled: 0, interiorCulled: 0,
    drawCalls: 0, instancedMeshCount: 0, instanceCount: 0, instancedSeated: 0,
    mergedBlocks: 0, farShells: 0, triangles: 0,
    fps: 60, frameTimeMs: 16.7, cullCpuMs: 0,
    fpsCap: 60, shadowsEnabled: false, zone: 'town', clutterTier: 0,
    gridCellsTotal: 0, gridCellsQueried: 0, activeOccluders: 0,
    vehiclesVisible: 0, vehiclesCulled: 0, npcsVisible: 0, npcsCulled: 0,
    lod0Count: 0, lod1Count: 0, lod2Count: 0,
    splits: createEmptySplits(),
    memory: { geometries: 0, textures: 0, jsHeapMb: null },
  };

  private frameAccum = 0;
  private frames = 0;
  private memTick = 0;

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
    this.memTick++;
    if (this.memTick >= 15 || this.snapshot.memory.geometries === 0) {
      this.memTick = 0;
      this.snapshot.memory.geometries = renderer.info.memory.geometries;
      this.snapshot.memory.textures = renderer.info.memory.textures;
      this.snapshot.memory.jsHeapMb = readJsHeapMb();
    }
  }

  public recordSplits(
    drawing: number, citizens: number, traffic: number,
    weather: number, audio: number, cricket: number, ui = this.snapshot.splits.ui,
  ): void {
    const sp = this.snapshot.splits;
    sp.drawing = sp.drawing * 0.8 + drawing * 0.2;
    sp.citizens = sp.citizens * 0.8 + citizens * 0.2;
    sp.traffic = sp.traffic * 0.8 + traffic * 0.2;
    sp.weather = sp.weather * 0.8 + weather * 0.2;
    sp.audio = sp.audio * 0.8 + audio * 0.2;
    sp.cricket = sp.cricket * 0.8 + cricket * 0.2;
    sp.ui = sp.ui * 0.8 + ui * 0.2;
  }

  public recordUiMs(uiMs: number): void {
    this.snapshot.splits.ui = this.snapshot.splits.ui * 0.7 + uiMs * 0.3;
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

  public setEngineExtras(zone: 'town' | 'stadium' | 'imperial', clutterTier: 0 | 1 | 2 | 3 | 4, instancedSeated: number, mergedBlocks: number, farShells: number): void {
    const s = this.snapshot;
    s.zone = zone; s.clutterTier = clutterTier; s.instancedSeated = instancedSeated;
    s.mergedBlocks = mergedBlocks; s.farShells = farShells;
  }

  public setConfig(fpsCap: 30 | 60, shadowsEnabled: boolean): void { this.snapshot.fpsCap = fpsCap; this.snapshot.shadowsEnabled = shadowsEnabled; }
  public setInstancingCounts(instancedMeshCount: number, instanceCount: number): void { this.snapshot.instancedMeshCount = instancedMeshCount; this.snapshot.instanceCount = instanceCount; }
  public nowMs(): number { return typeof performance !== 'undefined' ? performance.now() : Date.now(); }

  public cloneSnapshot(): RenderStatsSnapshot {
    const s = this.snapshot;
    return { ...s, splits: { ...s.splits }, memory: { ...s.memory } };
  }

  public reset(): void {
    const s = this.snapshot;
    s.totalObjects = 0; s.visibleObjects = 0; s.frustumCulled = 0;
    s.occlusionCulled = 0; s.interiorCulled = 0; s.drawCalls = 0;
    s.instancedMeshCount = 0; s.instanceCount = 0; s.instancedSeated = 0;
    s.mergedBlocks = 0; s.farShells = 0; s.triangles = 0; s.cullCpuMs = 0;
    s.gridCellsTotal = 0; s.gridCellsQueried = 0; s.activeOccluders = 0;
    s.vehiclesVisible = 0; s.vehiclesCulled = 0; s.npcsVisible = 0; s.npcsCulled = 0;
    s.lod0Count = 0; s.lod1Count = 0; s.lod2Count = 0;
    s.splits = createEmptySplits();
  }
}
