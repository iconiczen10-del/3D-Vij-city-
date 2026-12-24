// HudTopBar.tsx — Compact top-right time speed controls, FPS readout, and Settings popover
import React, { useState } from 'react';
import { Pause, Play, Settings2, RotateCw } from 'lucide-react';
import type { HudSnapshot, QualityLevel } from './types';
import { APP_NAME, APP_VERSION } from './version';

interface HudTopBarProps {
  hud: HudSnapshot; quality: QualityLevel; seed: number; renderDebug: boolean;
  onToggleDebug(): void; onSpeed(speed: number): void; onTogglePause(): void;
  onQuality(q: QualityLevel): void; onRegenerate(seed: number): void;
}
const SPEEDS = [1, 5, 20, 60];
const QUALITIES: QualityLevel[] = ['low', 'medium', 'high'];

export const HudTopBar: React.FC<HudTopBarProps> = ({
  hud, quality, seed, renderDebug, onToggleDebug, onSpeed, onTogglePause, onQuality, onRegenerate,
}) => {
  const [open, setOpen] = useState(false);
  const [seedInput, setSeedInput] = useState(String(seed));
  const applySeed = () => {
    const parsed = Number.parseInt(seedInput.trim(), 10);
    if (Number.isFinite(parsed) && parsed > 0) onRegenerate(parsed);
    else { const next = Math.floor(Math.random() * 899999 + 100000); setSeedInput(String(next)); onRegenerate(next); }
  };

  return (
    <div className="pointer-events-auto relative flex flex-col items-end gap-2">
      <div className="flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#12181d]/80 px-2.5 py-1.5 text-xs text-[#f2eee4]">
        <span className="font-mono font-semibold tabular-nums whitespace-nowrap">{hud.timeText}</span>
        <span className="text-white/40" aria-hidden="true">·</span>
        <span className="hidden sm:inline text-white/75 whitespace-nowrap">{hud.phase}</span>
        <span className="hidden sm:inline text-white/40" aria-hidden="true">·</span>
        <button
          type="button"
          onClick={onTogglePause}
          aria-label={hud.paused ? 'Resume time' : 'Pause time'}
          className="flex h-7 w-7 items-center justify-center rounded border border-white/15 bg-white/10 hover:bg-white/20"
        >
          {hud.paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
        </button>
        <div className="flex items-center gap-0.5 rounded bg-black/25 p-0.5">
          {SPEEDS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => onSpeed(s)}
              className={`rounded px-2 py-1 text-[11px] font-medium tabular-nums whitespace-nowrap transition-colors ${
                !hud.paused && hud.speed === s
                  ? 'bg-[#e6c478] text-[#171b1f]'
                  : 'text-white/75 hover:text-white'
              }`}
            >
              {s}x
            </button>
          ))}
        </div>
        <span className="ml-1 font-mono text-[11px] text-white/75 tabular-nums whitespace-nowrap">
          {hud.fps} FPS
        </span>
        <button
          type="button"
          onClick={() => { setSeedInput(String(seed)); setOpen((v) => !v); }}
          aria-label="Open settings"
          className="ml-0.5 flex h-7 w-7 items-center justify-center rounded border border-white/15 bg-white/10 hover:bg-white/20"
        >
          <Settings2 className="h-3.5 w-3.5" />
        </button>
      </div>

      {open && (
        <div className="w-60 rounded-lg border border-white/15 bg-[#12181d]/92 p-3 text-xs text-[#f2eee4] shadow-lg">
          <div className="mb-2.5 flex items-center justify-between border-b border-white/10 pb-2">
            <span className="font-semibold">{APP_NAME}</span>
            <span className="font-mono text-[11px] text-white/60 tabular-nums">v{APP_VERSION}</span>
          </div>

          <div className="mb-3">
            <div className="mb-1.5 text-[11px] text-white/70">Graphics quality</div>
            <div className="grid grid-cols-3 gap-1 rounded bg-black/30 p-0.5">
              {QUALITIES.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => onQuality(q)}
                  className={`rounded py-1.5 text-[11px] font-medium capitalize transition-colors ${
                    quality === q ? 'bg-[#e6c478] text-[#171b1f]' : 'text-white/75 hover:text-white'
                  }`}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-1.5 text-[11px] text-white/70">Town seed</div>
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                inputMode="numeric"
                value={seedInput}
                onChange={(e) => setSeedInput(e.target.value)}
                aria-label="Town seed"
                className="w-full rounded border border-white/15 bg-black/35 px-2 py-1.5 font-mono text-xs text-white outline-none focus:border-[#e6c478]"
              />
              <button
                type="button"
                onClick={applySeed}
                className="flex h-7 shrink-0 items-center gap-1 rounded bg-[#e6c478] px-2.5 text-[11px] font-semibold text-[#171b1f] hover:bg-[#f0d08a]"
              >
                <RotateCw className="h-3 w-3" />
                Load
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleDebug}
            className={`mt-3 flex w-full items-center justify-between rounded border px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
              renderDebug
                ? 'border-[#e6c478]/60 bg-[#e6c478]/20 text-[#e6c478]'
                : 'border-white/15 bg-black/25 text-white/75 hover:text-white'
            }`}
          >
            <span>Render stats (F3)</span>
            <span className="font-mono">{renderDebug ? 'ON' : 'OFF'}</span>
          </button>
        </div>
      )}
    </div>
  );
};
