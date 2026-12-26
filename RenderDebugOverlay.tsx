// RenderDebugOverlay.tsx — Optional Render Engine v2.0 debug statistics panel (disabled by default)
import React from 'react';
import type { RenderStatsSnapshot } from './renderStats';

interface RenderDebugOverlayProps {
  visible: boolean;
  stats?: RenderStatsSnapshot;
}

export const RenderDebugOverlay: React.FC<RenderDebugOverlayProps> = ({ visible, stats }) => {
  if (!visible || !stats) return null;
  const rows: Array<[string, string]> = [
    ['Objects', `${stats.visibleObjects} / ${stats.totalObjects}`],
    ['Grid cells', `${stats.gridCellsQueried} / ${stats.gridCellsTotal}`],
    ['Frustum culled', String(stats.frustumCulled)],
    ['Occluded', `${stats.occlusionCulled} (${stats.activeOccluders} occ)`],
    ['Interiors culled', String(stats.interiorCulled)],
    ['Vehicles', `${stats.vehiclesVisible} vis / ${stats.vehiclesCulled} cull`],
    ['Citizens', `${stats.npcsVisible} vis / ${stats.npcsCulled} cull`],
    ['LOD (0/1/2)', `${stats.lod0Count} / ${stats.lod1Count} / ${stats.lod2Count}`],
    ['Draw calls', String(stats.drawCalls)],
    ['Instanced', `${stats.instancedMeshCount} (${stats.instanceCount})`],
    ['Triangles', stats.triangles.toLocaleString()],
    ['FPS / Target', `${stats.fps} / ${stats.fpsCap}`],
    ['Sun shadows', stats.shadowsEnabled ? 'ON' : 'OFF'],
    ['Frame time', `${stats.frameTimeMs.toFixed(1)} ms`],
    ['Cull CPU', `${stats.cullCpuMs.toFixed(2)} ms`],
  ];

  return (
    <div
      role="status"
      aria-label="Render Engine v2.0 debug statistics"
      className="pointer-events-none mt-1 w-52 rounded-lg border border-[#e6c478]/35 bg-[#12181d]/88 px-2.5 py-2 font-mono text-[10px] leading-snug text-[#f2eee4] shadow-md"
    >
      <div className="mb-1 border-b border-white/15 pb-1 text-[10px] font-semibold tracking-wide text-[#e6c478]">
        {stats.engineName}
      </div>
      {rows.map(([label, value]) => (
        <div key={label} className="flex items-center justify-between gap-2 tabular-nums">
          <span className="text-white/65">{label}</span>
          <span className="font-medium text-white">{value}</span>
        </div>
      ))}
    </div>
  );
};
