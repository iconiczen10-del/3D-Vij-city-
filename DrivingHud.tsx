// DrivingHud.tsx — Compact bottom-center driving strip with speed, fuel, and Horn / Lights / Exit controls
import React from 'react';
import { Lightbulb, LogOut, Volume2 } from 'lucide-react';
import { blockCameraEvents } from './hudPanelStyle';
import type { ActiveDriveHud } from './playerDriving';

interface DrivingHudProps {
  drive: ActiveDriveHud | null;
  onHorn(): void;
  onLights(): void;
  onExit(): void;
}

export const DrivingHud: React.FC<DrivingHudProps> = ({ drive, onHorn, onLights, onExit }) => {
  if (!drive) return null;
  return (
    <div
      {...blockCameraEvents}
      className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-[#12181d]/92 px-2.5 py-1.5 text-xs text-[#f2eee4] shadow-lg"
    >
      <div className="mr-1 flex items-center gap-1.5 text-[11px]">
        <span className="font-semibold text-[#e6c478]">{drive.label}</span>
        <span className="text-white/30">·</span>
        <span className="font-mono tabular-nums">{drive.speedKmh} km/h</span>
        <span className="text-white/30">·</span>
        <span className={`font-mono tabular-nums ${drive.fuelPct < 20 ? 'text-[#f87171]' : 'text-white/80'}`}>
          Fuel {drive.fuelPct}%
        </span>
      </div>
      <button
        type="button" onClick={onHorn} aria-label="Horn"
        className="flex min-h-[38px] items-center gap-1 rounded border border-white/20 bg-white/10 px-2.5 text-[11px] font-medium hover:bg-white/20 active:bg-white/30"
      >
        <Volume2 className="h-3.5 w-3.5 text-[#e6c478]" /> Horn
      </button>
      <button
        type="button" onClick={onLights} aria-label="Headlights"
        className={`flex min-h-[38px] items-center gap-1 rounded border px-2.5 text-[11px] font-medium transition-colors ${
          drive.headlightsOn
            ? 'border-[#e6c478]/60 bg-[#e6c478]/25 text-[#e6c478]'
            : 'border-white/20 bg-white/10 text-white/80 hover:bg-white/20'
        }`}
      >
        <Lightbulb className="h-3.5 w-3.5" /> Lights
      </button>
      <button
        type="button" onClick={onExit} aria-label="Exit vehicle"
        className="flex min-h-[38px] items-center gap-1 rounded border border-[#f87171]/50 bg-[#7f1d1d]/70 px-2.5 text-[11px] font-semibold text-[#fecaca] hover:bg-[#991b1b]"
      >
        <LogOut className="h-3.5 w-3.5" /> Exit
      </button>
    </div>
  );
};
