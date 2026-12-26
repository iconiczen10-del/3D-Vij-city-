// MapInfoSections.tsx — Live hydrated body sections for Building and Citizen map info cards
import React from 'react';
import { CATEGORY_STYLES, getBuildingDistrict } from './mapCatalog';
import { fmtMapActivity, fmtMapDist } from './MapInfoExtra';
import type { NpcAgent, NpcInspectorSnapshot } from './npcTypes';
import type { BuildingData } from './types';

export { LandmarkCardBody, VehicleCardBody } from './MapInfoExtra';

export const BuildingCardBody: React.FC<{
  building: BuildingData;
  occupants: NpcAgent[];
  powerOnline: boolean;
  playerX: number;
  playerZ: number;
  onSelectNpc(id: string): void;
}> = ({ building: b, occupants, powerOnline, playerX, playerZ, onSelectNpc }) => {
  const style = CATEGORY_STYLES[b.category];
  const rooms = b.interiorData?.rooms ?? [];
  const status = b.collapsed ? 'Collapsed' : !powerOnline ? 'Power blackout' : 'Intact';
  return (
    <div className="space-y-2.5 text-[12px] text-[#3c4043]">
      <div className="text-[11px] text-[#5f6368]">
        {style.label} · {getBuildingDistrict(b)} · {b.floors} {b.floors === 1 ? 'floor' : 'floors'} · {fmtMapDist(b.x, b.z, playerX, playerZ)}
      </div>
      <div className="flex justify-between border-y border-[#e8eaed] py-1.5 text-[11px]">
        <span>Status</span>
        <span className={`font-medium ${b.collapsed ? 'text-[#c53929]' : !powerOnline ? 'text-[#b07d1b]' : 'text-[#0b8043]'}`}>{status}</span>
      </div>
      <div className="flex justify-between text-[11px]">
        <span className="text-[#5f6368]">Capacity</span>
        <span className="font-mono tabular-nums text-[#202124]">{occupants.length} inside / {b.residentCapacity} max</span>
      </div>
      {rooms.length > 0 && (
        <div>
          <div className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-[#5f6368]">Rooms</div>
          <div className="max-h-24 overflow-y-auto text-[11px] text-[#3c4043]">
            {rooms.slice(0, 8).map((r) => (
              <div key={r.id} className="flex justify-between py-0.5">
                <span className="truncate">{r.name}</span>
                <span className="ml-2 shrink-0 text-[#80868b] tabular-nums">F{r.floor + 1}</span>
              </div>
            ))}
            {rooms.length > 8 && <div className="text-[10px] text-[#80868b]">+{rooms.length - 8} more rooms</div>}
          </div>
        </div>
      )}
      {occupants.length > 0 && (
        <div className="border-t border-[#e8eaed] pt-2">
          <div className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-[#5f6368]">Citizens inside</div>
          <div className="max-h-28 space-y-1 overflow-y-auto">
            {occupants.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => onSelectNpc(n.id)}
                className="flex w-full items-center justify-between rounded-md border border-[#e8eaed] px-2 py-1 text-left text-[11px] transition-colors hover:bg-[#f1f3f4]"
              >
                <span className="truncate font-medium text-[#1a73e8]">{n.name}</span>
                <span className="ml-2 shrink-0 text-[10px] text-[#5f6368]">{fmtMapActivity(n.activity)}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

const NEED_BARS: Array<{ key: keyof NpcInspectorSnapshot['needs']; label: string; invert?: boolean; color: string }> = [
  { key: 'hunger', label: 'Fullness', invert: true, color: '#d98a1c' },
  { key: 'energy', label: 'Energy', color: '#1a73e8' },
  { key: 'happiness', label: 'Mood', color: '#0b8043' },
  { key: 'social', label: 'Social', color: '#7e57c2' },
];

export const CitizenCardBody: React.FC<{ npc: NpcInspectorSnapshot }> = ({ npc }) => (
  <div className="space-y-2 text-[11px] text-[#3c4043]">
    <div className="text-[#5f6368]">
      Age {npc.age} · {npc.occupation} · <span className="capitalize">{npc.personality}</span>
    </div>
    <div className="space-y-1 border-y border-[#e8eaed] py-2">
      <div className="flex justify-between gap-2"><span className="text-[#5f6368]">Activity</span><span className="font-medium text-[#202124]">{fmtMapActivity(npc.activity)}</span></div>
      <div className="flex justify-between gap-2"><span className="text-[#5f6368]">Location</span><span className="truncate text-[#202124]">{npc.locationLabel}</span></div>
      <div className="flex justify-between gap-2"><span className="text-[#5f6368]">Wallet</span><span className="font-mono tabular-nums text-[#202124]">${npc.money}</span></div>
      {npc.taskLabel && (
        <div className="flex justify-between gap-2"><span className="text-[#5f6368]">Task</span><span className="truncate font-medium text-[#0b8043]">{npc.taskLabel}{npc.taskStep ? ` · ${npc.taskStep}` : ''}</span></div>
      )}
    </div>
    <div className="space-y-1.5">
      {NEED_BARS.map((row) => {
        const val = Math.round(row.invert ? 100 - npc.needs[row.key] : npc.needs[row.key]);
        return (
          <div key={row.key} className="flex items-center gap-2 text-[10px]">
            <span className="w-12 text-[#5f6368]">{row.label}</span>
            <div className="h-1.5 flex-1 overflow-hidden rounded bg-[#e8eaed]">
              <div className="h-full rounded" style={{ width: `${val}%`, backgroundColor: row.color }} />
            </div>
            <span className="w-6 text-right font-mono tabular-nums text-[#3c4043]">{val}</span>
          </div>
        );
      })}
    </div>
    {npc.lastEvent && (
      <div className="border-t border-[#e8eaed] pt-1.5 text-[10.5px] text-[#5f6368]">Recent: <span className="text-[#3c4043]">{npc.lastEvent}</span></div>
    )}
    {npc.topRelations.length > 0 && (
      <div className="border-t border-[#e8eaed] pt-1.5 text-[10.5px]">
        <div className="mb-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#5f6368]">Relationships</div>
        {npc.topRelations.slice(0, 3).map((r) => (
          <div key={r.targetId} className="flex justify-between py-0.5">
            <span className="truncate text-[#202124]">{r.targetName}</span>
            <span className="capitalize text-[#5f6368] tabular-nums">{r.kind.replace('_', ' ')} ({r.strength})</span>
          </div>
        ))}
      </div>
    )}
  </div>
);
