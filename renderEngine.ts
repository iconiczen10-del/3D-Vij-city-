// renderEngine.ts — Render Engine 3.0 controller: culling, LOD, instancing, zones, clutter budget, and 7-bucket profiler
import type * as THREE from 'three';
import type { BuildingCullEntry } from './buildInteriorMesh';
import { ClutterBudgetController } from './clutterBudget';
import { FrustumCullingManager } from './frustumCullingManager';
import { selectHighGlassBuildings } from './highGlassManager';
import { InstancedRenderingManager } from './instancedRenderingManager';
import { updateInteriorVisibility } from './interiorCull';
import { LodManager } from './lodManager';
import { OcclusionCullingManager } from './occlusionCullingManager';
import { RenderStats, type RenderStatsSnapshot } from './renderStats';
import type { BuildingData, QualityLevel } from './types';

export const RENDER_ENGINE_NAME = 'Render Engine 3.0';

export class RenderEngine {
  public readonly name = RENDER_ENGINE_NAME;
  public readonly frustum = new FrustumCullingManager();
  public readonly occlusion = new OcclusionCullingManager();
  public readonly instancing = new InstancedRenderingManager();
  public readonly lod = new LodManager();
  public readonly clutter = new ClutterBudgetController();
  public readonly stats = new RenderStats();
  public enableFrustum = true;
  public enableOcclusion = true;
  public quality: QualityLevel = 'medium';
  public glassBuildings = new Set<string>();
  private interiorEntries: BuildingCullEntry[] = [];
  private totalBuildingInteriors = 0;

  public setQuality(q: QualityLevel): void {
    this.quality = q; this.lod.setQuality(q); this.clutter.setQuality(q);
    if (q !== 'high') this.glassBuildings.clear();
    this.frustum.markDirty();
  }
  public setConfig(fpsCap: 30 | 60, shadowsEnabled: boolean): void { this.stats.setConfig(fpsCap, shadowsEnabled); }
  public invalidateOccluder(id: string): void { if (this.occlusion.setOccluderActive(id, false)) this.frustum.markDirty(); }
  public isSphereVisible(x: number, y: number, z: number, radius: number): boolean { return this.lod.isSphereVisible(x, y, z, radius); }
  public reportActors(vehVis: number, vehCull: number, npcVis: number, npcCull: number): void {
    this.stats.setActorCounts(vehVis, vehCull, npcVis, npcCull, this.lod.lod0Count, this.lod.lod1Count, this.lod.lod2Count);
  }
  public configureWorld(buildings: BuildingData[], interiorEntries: BuildingCullEntry[]): void {
    this.occlusion.registerBuildingOccluders(buildings);
    this.interiorEntries = interiorEntries; this.totalBuildingInteriors = interiorEntries.length;
    this.stats.setInstancingCounts(this.instancing.meshCount, this.instancing.totalInstances);
  }
  public resetScene(): void {
    this.frustum.clear(); this.occlusion.clear(); this.instancing.clear(); this.lod.reset();
    this.interiorEntries = []; this.totalBuildingInteriors = 0; this.stats.reset();
  }
  public beginFrame(camera: THREE.PerspectiveCamera): void { this.lod.beginFrame(camera); }

  public update(
    camera: THREE.PerspectiveCamera,
    activeBuilding: BuildingData | null,
    px: number,
    pz: number,
    yaw: number,
    zone: 'town' | 'stadium' | 'imperial' = 'town',
    shellHidden?: Set<string>,
  ): number {
    const t0 = this.stats.nowMs();
    const activeId = activeBuilding?.id ?? '';
    const entries = this.frustum.entries;
    let frustumCulled = 0; let occlusionCulled = 0; let changed = true;

    if (this.enableFrustum) {
      const fr = this.frustum.update(camera, activeId);
      changed = fr.changed; frustumCulled = fr.culledCount;
    } else {
      for (let i = 0; i < entries.length; i++) entries[i].inFrustum = true;
    }
    if (this.enableOcclusion) {
      occlusionCulled = this.occlusion.update(
        entries, camera.position.x, camera.position.y, camera.position.z,
        activeId, changed || !this.enableFrustum,
      );
    } else {
      for (let i = 0; i < entries.length; i++) {
        entries[i].occluded = false; entries[i].occludedFrames = 0;
      }
    }

    let visibleObjects = 0;
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      if (e.object.userData.collapsed) { e.object.visible = false; continue; }
      const keepAcrossZones = e.id === 'cricket_hq' && zone !== 'imperial';
      if (zone === 'imperial' && e.kind === 'building') { e.object.visible = false; continue; }
      if (zone === 'stadium' && e.kind === 'building' && !keepAcrossZones) { e.object.visible = false; continue; }
      if (zone !== 'town' && (e.id === 'square_fountain' || e.id === 'park_gazebo')) { e.object.visible = false; continue; }
      if (shellHidden && shellHidden.has(e.id) && !keepAcrossZones) { e.object.visible = false; continue; }
      const show = keepAcrossZones ? e.inFrustum : (e.inFrustum && !e.occluded);
      e.object.visible = show;
      if (show) visibleObjects++;
    }

    this.glassBuildings = selectHighGlassBuildings(this.interiorEntries, activeBuilding, px, pz, yaw, this.quality);
    updateInteriorVisibility(this.interiorEntries, activeBuilding, px, pz, yaw, this.glassBuildings);
    let visibleInteriors = 0;
    for (let i = 0; i < this.interiorEntries.length; i++) {
      const ie = this.interiorEntries[i];
      const host = ie.interiorGroup.parent?.parent;
      if (host && !host.visible) ie.interiorGroup.visible = false;
      if (ie.interiorGroup.visible) visibleInteriors++;
    }

    this.stats.setInstancingCounts(this.instancing.meshCount, this.instancing.totalInstances);
    this.stats.setCullingCounts(
      entries.length, visibleObjects, frustumCulled, occlusionCulled,
      Math.max(0, this.totalBuildingInteriors - visibleInteriors),
      this.stats.nowMs() - t0,
      this.frustum.gridCellsTotal, this.frustum.gridCellsQueried, this.occlusion.activeCount,
    );
    return visibleInteriors;
  }

  public recordRender(dtSec: number, renderer: THREE.WebGLRenderer): void { this.stats.recordFrame(dtSec, renderer); }
  public getStats(): RenderStatsSnapshot { return this.stats.cloneSnapshot(); }
}
