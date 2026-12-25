// NpcInspector.tsx — Compact citizen info card shown when tapping a citizen in 3D view
import React from 'react';
import { X } from 'lucide-react';
import type { NpcInspectorSnapshot } from './npcTypes';

interface NpcInspectorProps {
  npc: NpcInspectorSnapshot | null;
  onClose(): void;
}

const NEED_ROWS: Array<{ key: keyof NpcInspectorSnapshot['needs']; label: string; invert?: boolean; color: string }> = [
  { key: 'hunger', label: 'Fullness', invert: true, color: '#d89b48' },
  { key: 'energy', label: 'Energy', color: '#5fa4c9' },
  { key: 'happiness', label: 'Mood', color: '#6cb070' },
  { key: 'social', label: 'Social', color: '#b487cc' },
];

export const NpcInspector: React.FC<NpcInspectorProps> = ({ npc, onClose }) => {
  if (!npc) return null;
  return (
    <div
      role="dialog"
      aria-label={`Citizen profile: ${npc.name}`}
      className="pointer-events-auto mt-1 w-60 rounded-lg border border-white/15 bg-[#12181d]/92 p-3 text-xs text-[#f2eee4] shadow-lg"
    >
      <div className="mb-1.5 flex items-start justify-between gap-2 border-b border-white/10 pb-1.5">
        <div>
          <div className="font-semibold leading-tight">{npc.name}</div>
          <div className="text-[11px] text-white/70">
            {npc.occupation} · Age {npc.age} · <span className="capitalize">{npc.personality}</span>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close citizen profile"
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded border border-white/15 bg-white/10 hover:bg-white/20"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="mb-2 space-y-0.5 text-[11px]">
        <div className="flex justify-between gap-2">
          <span className="text-white/60">Doing</span>
          <span className="capitalize text-[#e6c478]">{npc.activity === 'sit_bench' ? 'Sitting on bench' : npc.activity === 'park_walk' ? 'Park walk' : npc.activity === 'jog' ? 'Jogging' : npc.activity === 'stumble' ? 'Stumbled' : npc.activity}</span>
        </div>
        {npc.taskLabel && (
          <div className="flex justify-between gap-2">
            <span className="text-white/60">Task</span>
            <span className="truncate text-[#95d0a1]">{npc.taskLabel}</span>
          </div>
        )}
        {npc.taskStep && (
          <div className="flex justify-between gap-2">
            <span className="text-white/60">Step</span>
            <span className="truncate text-white/90">{npc.taskStep}{npc.taskCarried ? ` (${npc.taskCarried})` : ''}</span>
          </div>
        )}
        <div className="flex justify-between gap-2">
          <span className="text-white/60">Location</span>
          <span className="truncate">{npc.locationLabel}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-white/60">Home / Work</span>
          <span className="truncate">{npc.homeName} · {npc.workName}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-white/60">Funds</span>
          <span className="font-mono tabular-nums">${npc.money}</span>
        </div>
      </div>

      <div className="mb-2 space-y-1">
        {NEED_ROWS.map((row) => {
          const val = row.invert ? 100 - npc.needs[row.key] : npc.needs[row.key];
          return (
            <div key={row.key} className="flex items-center gap-2 text-[10px]">
              <span className="w-12 text-white/65">{row.label}</span>
              <div className="h-1.5 flex-1 overflow-hidden rounded bg-white/10">
                <div className="h-full rounded" style={{ width: `${val}%`, backgroundColor: row.color }} />
              </div>
              <span className="w-6 text-right font-mono tabular-nums text-white/75">{val}</span>
            </div>
          );
        })}
      </div>

      {npc.topRelations.length > 0 && (
        <div className="border-t border-white/10 pt-1.5 text-[10px] text-white/70">
          <div className="mb-0.5 text-white/50">Relationships</div>
          {npc.topRelations.slice(0, 2).map((r) => (
            <div key={r.targetId} className="flex justify-between gap-2">
              <span className="truncate">{r.targetName}</span>
              <span className="capitalize text-white/60 tabular-nums">{r.kind.replace('_', ' ')} ({r.strength})</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
