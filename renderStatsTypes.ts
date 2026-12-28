// renderStatsTypes.ts — Telemetry interfaces for Render Engine 3.0 profiler splits, memory, zones, and clutter tier
export interface FrameTimeSplit {
  drawing: number;
  citizens: number;
  traffic: number;
  weather: number;
  audio: number;
  cricket: number;
  ui: number;
}

export interface MemoryCounts {
  geometries: number;
  textures: number;
  jsHeapMb: number | null;
}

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
  instancedSeated: number;
  mergedBlocks: number;
  farShells: number;
  triangles: number;
  fps: number;
  frameTimeMs: number;
  cullCpuMs: number;
  fpsCap: 30 | 60;
  shadowsEnabled: boolean;
  zone: 'town' | 'stadium' | 'imperial';
  clutterTier: 0 | 1 | 2 | 3 | 4;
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
  splits: FrameTimeSplit;
  memory: MemoryCounts;
}

export function createEmptySplits(): FrameTimeSplit {
  return { drawing: 0, citizens: 0, traffic: 0, weather: 0, audio: 0, cricket: 0, ui: 0 };
}
