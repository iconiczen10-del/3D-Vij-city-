// RenderDebugOverlay.tsx — Render Engine 3.0 F3 profiler panel with 7-bucket frame splits, memory, zones, and clutter tier
import React from 'react';
import type { RenderStatsSnapshot } from './renderStats';

interface RenderDebugOverlayProps {
  visible: boolean;
  stats?: RenderStatsSnapshot;
}

const barColor = (ms: number): string =>
  ms < 4 ? 'bg-[#5ec285]' : ms < 10 ? 'bg-[#e6c478]' : 'bg-[#f08b78]';

const callColor = (calls: number): string =>
  calls <= 105 ? 'text-[#5ec285]' : calls <= 145 ? 'text-[#e6c478]' : 'text-[#f08b78]';

export const RenderDebugOverlay: React.FC<RenderDebugOverlayProps> = ({ visible, stats }) => {
  if (!visible || !stats) return null;
  const sp = stats.splits;
  const splitRows: Array<[string, number]> = [
    ['Drawing', sp.drawing],
    ['Citizens', sp.citizens],
    ['Traffic', sp.traffic],
    ['Weather', sp.weather],
    ['Audio', sp.audio],
    ['Cricket', sp.cricket],
    ['UI', sp.ui],
  ];
  const maxSplit = Math.max(4, ...splitRows.map((r) => r[1]));
  const memLabel = stats.memory.jsHeapMb !== null
    ? `${stats.memory.geometries}g / ${stats.memory.textures}t / ${stats.memory.jsHeapMb}M`
    : `${stats.memory.geometries}g / ${stats.memory.textures}t`;

  const rows: Array<[string, string, string?]> = [
    ['FPS / Cap', `${stats.fps} / ${stats.fpsCap}`],
    ['Frame ms', `${stats.frameTimeMs.toFixed(1)} ms`],
    ['Draw calls', String(stats.drawCalls), callColor(stats.drawCalls)],
    ['Triangles', stats.triangles.toLocaleString()],
    ['Memory', memLabel],
    ['Zone / Shed', `${stats.zone.toUpperCase()} · T${stats.clutterTier}`],
    ['Merged / Shell', `${stats.mergedBlocks} / ${stats.farShells}`],
    ['Seated inst', String(stats.instancedSeated)],
    ['NPC / Veh', `${stats.npcsVisible}v/${stats.npcsCulled}c · ${stats.vehiclesVisible}v`],
    ['LOD 0/1/2', `${stats.lod0Count}/${stats.lod1Count}/${stats.lod2Count}`],
    ['Objects', `${stats.visibleObjects}/${stats.totalObjects} (${stats.occlusionCulled}o)`],
    ['Shadows', stats.shadowsEnabled ? 'ON' : 'OFF'],
  ];

  return (
    <div
      role="status"
      aria-label="Render Engine 3.0 debug profiler"
      className="pointer-events-none mt-1 w-56 rounded-lg border border-[#e6c478]/35 bg-[#12181d]/90 px-2.5 py-2 font-mono text-[10px] leading-snug text-[#f2eee4] shadow-md"
    >
      <div className="mb-1 flex items-center justify-between border-b border-white/15 pb-1 text-[10px] font-semibold tracking-wide text-[#e6c478]">
        <span>{stats.engineName}</span>
        <span className="text-[9px] text-white/60">{stats.instancedMeshCount} batches</span>
      </div>

      <div className="mb-1.5 border-b border-white/10 pb-1">
        {splitRows.map(([label, ms]) => (
          <div key={label} className="flex items-center gap-1.5 tabular-nums">
            <span className="w-12 text-white/65">{label}</span>
            <div className="h-1.5 flex-1 overflow-hidden rounded bg-white/10">
              <div className={`h-full ${barColor(ms)}`} style={{ width: `${Math.min(100, (ms / maxSplit) * 100)}%` }} />
            </div>
            <span className="w-9 text-right text-white">{ms.toFixed(1)}</span>
          </div>
        ))}
      </div>

      {rows.map(([label, value, cls]) => (
        <div key={label} className="flex items-center justify-between gap-2 tabular-nums">
          <span className="text-white/65">{label}</span>
          <span className={`font-medium ${cls ?? 'text-white'}`}>{value}</span>
        </div>
      ))}
    </div>
  );
};
