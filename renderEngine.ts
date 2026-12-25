// renderEngine.ts — Render Engine v1.0 controller integrating frustum, occlusion, instancing, interior culling, and stats
import type * as THREE from 'three';
import type { BuildingCullEntry } from './buildInteriorMesh';
import { FrustumCullingManager } from './frustumCullingManager';
import { InstancedRenderingManager } from './instancedRenderingManager';
import { updateInteriorVisibility } from './interiorCull';
import { OcclusionCullingManager } from './occlusionCullingManager';
import { RenderStats, type RenderStatsSnapshot } from './renderStats';
import type { BuildingData } from './types';

export const RENDER_ENGINE_NAME = 'Render Engine v1.0';

export class RenderEngine {
  public readonly name = RENDER_ENGINE_NAME;
  public readonly frustum = new FrustumCullingManager();
  public readonly occlusion = new OcclusionCullingManager();
  public readonly instancing = new InstancedRenderingManager();
  public readonly stats = new RenderStats();
  public enableFrustum = true;
  public enableOcclusion = true;
  private interiorEntries: BuildingCullEntry[] = [];
  private totalBuildingInteriors = 0;

  public configureWorld(buildings: BuildingData[], interiorEntries: BuildingCullEntry[]): void {
    this.occlusion.registerBuildingOccluders(buildings);
    this.interiorEntries = interiorEntries;
    this.totalBuildingInteriors = interiorEntries.length;
    this.stats.setInstancingCounts(this.instancing.meshCount, this.instancing.totalInstances);
  }

  public resetScene(): void {
    this.frustum.clear();
    this.occlusion.clear();
    this.instancing.clear();
    this.interiorEntries = [];
    this.totalBuildingInteriors = 0;
    this.stats.reset();
  }

  /** Executes Render Engine v1.0 culling pipeline and returns count of visible interiors. */
  public update(
    camera: THREE.PerspectiveCamera,
    activeBuilding: BuildingData | null,
    px: number,
    pz: number,
    yaw: number,
  ): number {
    const t0 = this.stats.nowMs();
    const activeId = activeBuilding?.id ?? '';

    const entries = this.frustum.entries;
    let frustumCulled = 0;
    let occlusionCulled = 0;
    let changed = true;

    if (this.enableFrustum) {
      const fr = this.frustum.update(camera, activeId);
      changed = fr.changed;
      frustumCulled = fr.culledCount;
    } else {
      for (let i = 0; i < entries.length; i++) entries[i].inFrustum = true;
    }

    if (this.enableOcclusion) {
      occlusionCulled = this.occlusion.update(
        entries,
        camera.position.x,
        camera.position.y,
        camera.position.z,
        activeId,
        changed || !this.enableFrustum,
      );
    } else {
      for (let i = 0; i < entries.length; i++) {
        entries[i].occluded = false;
        entries[i].occludedFrames = 0;
      }
    }

    // Apply combined frustum + occlusion visibility to every registered object
    let visibleObjects = 0;
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      if (e.object.userData.collapsed) {
        e.object.visible = false;
        continue;
      }
      const show = e.inFrustum && !e.occluded;
      e.object.visible = show;
      if (show) visibleObjects++;
    }

    // Coordinate interior culling cleanly alongside exterior frustum/occlusion culling
    updateInteriorVisibility(this.interiorEntries, activeBuilding, px, pz, yaw);
    let actualVisibleInteriors = 0;
    for (let i = 0; i < this.interiorEntries.length; i++) {
      const ie = this.interiorEntries[i];
      const host = ie.interiorGroup.parent?.parent;
      if (host && !host.visible) ie.interiorGroup.visible = false;
      if (ie.interiorGroup.visible) actualVisibleInteriors++;
    }
    const interiorCulled = Math.max(0, this.totalBuildingInteriors - actualVisibleInteriors);

    const cullCpuMs = this.stats.nowMs() - t0;
    this.stats.setInstancingCounts(this.instancing.meshCount, this.instancing.totalInstances);
    this.stats.setCullingCounts(
      entries.length,
      visibleObjects,
      frustumCulled,
      occlusionCulled,
      interiorCulled,
      cullCpuMs,
    );
    return actualVisibleInteriors;
  }

  public recordRender(dtSec: number, renderer: THREE.WebGLRenderer): void {
    this.stats.recordFrame(dtSec, renderer);
  }

  public getStats(): RenderStatsSnapshot {
    return this.stats.snapshot;
  }
}
