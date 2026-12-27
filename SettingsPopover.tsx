// SettingsPopover.tsx — Scrollable phone-safe Settings drawer with sticky header, always-visible Close button, and camera guard
import React from 'react';
import { RotateCw, X } from 'lucide-react';
import { BenchmarkSection } from './BenchmarkSection';
import { blockCameraEvents, SAFE_CLOSE_BTN_CLASS, SAFE_PANEL_BODY_CLASS, SAFE_PANEL_CLASS, SAFE_PANEL_HEADER_CLASS } from './hudPanelStyle';
import type { HudPrefs } from './hudPrefs';
import { HudSettingsSection } from './HudSettingsSection';
import type { BenchmarkProgress, BenchmarkResult } from './renderBenchmark';
import type { QualityLevel } from './types';
import { APP_NAME, APP_VERSION } from './version';

interface SettingsPopoverProps {
  quality: QualityLevel; fpsCap: 30 | 60; shadowsEnabled: boolean; renderDebug: boolean;
  hudPrefs: HudPrefs; seedInput: string;
  benchmarkProgress: BenchmarkProgress; benchmarkResult: BenchmarkResult | null;
  onHudPrefsChange(partial: Partial<HudPrefs>): void;
  onQuality(q: QualityLevel): void; onFpsCap(cap: 30 | 60): void; onShadows(en: boolean): void;
  onSeedInput(v: string): void; onApplySeed(): void; onToggleDebug(): void;
  onRunBenchmark(): void; onCancelBenchmark(): void; onClose(): void;
}

const QUALITIES: QualityLevel[] = ['low', 'medium', 'high'];
const FPS_OPTIONS: Array<30 | 60> = [30, 60];

export const SettingsPopover: React.FC<SettingsPopoverProps> = (p) => (
  <div {...blockCameraEvents} role="dialog" aria-label="Settings" className={SAFE_PANEL_CLASS}>
    <div className={SAFE_PANEL_HEADER_CLASS}>
      <div className="min-w-0">
        <div className="truncate font-semibold leading-tight">{APP_NAME}</div>
        <div className="font-mono text-[10px] text-white/60 tabular-nums">v{APP_VERSION}</div>
      </div>
      <button type="button" onClick={p.onClose} aria-label="Close settings" className={SAFE_CLOSE_BTN_CLASS}>
        <X className="h-4 w-4" />
      </button>
    </div>

    <div className={SAFE_PANEL_BODY_CLASS}>
      <HudSettingsSection hudPrefs={p.hudPrefs} onChange={p.onHudPrefsChange} />

      <div className="mb-3">
        <div className="mb-1.5 text-[11px] text-white/70">Graphics quality</div>
        <div className="grid grid-cols-3 gap-1 rounded bg-black/30 p-0.5">
          {QUALITIES.map((q) => (
            <button
              key={q} type="button" onClick={() => p.onQuality(q)}
              className={`min-h-[34px] rounded py-1 text-[11px] font-medium capitalize transition-colors ${
                p.quality === q ? 'bg-[#e6c478] text-[#171b1f]' : 'text-white/75 hover:text-white'
              }`}
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      <div className="mb-3 grid grid-cols-2 gap-2">
        <div>
          <div className="mb-1 text-[11px] text-white/70">FPS target</div>
          <div className="grid grid-cols-2 gap-0.5 rounded bg-black/30 p-0.5">
            {FPS_OPTIONS.map((cap) => (
              <button
                key={cap} type="button" onClick={() => p.onFpsCap(cap)}
                className={`min-h-[34px] rounded py-1 text-[11px] font-medium tabular-nums transition-colors ${
                  p.fpsCap === cap ? 'bg-[#e6c478] text-[#171b1f]' : 'text-white/75 hover:text-white'
                }`}
              >
                {cap}
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className="mb-1 text-[11px] text-white/70">Sun shadows</div>
          <button
            type="button" disabled={p.quality === 'low'} onClick={() => p.onShadows(!p.shadowsEnabled)}
            className={`flex min-h-[34px] w-full items-center justify-center rounded border text-[11px] font-medium transition-colors ${
              p.quality === 'low'
                ? 'cursor-not-allowed border-white/10 bg-black/20 text-white/35'
                : p.shadowsEnabled
                  ? 'border-[#e6c478]/60 bg-[#e6c478]/20 text-[#e6c478]'
                  : 'border-white/15 bg-black/25 text-white/75 hover:text-white'
            }`}
          >
            {p.quality === 'low' ? 'Low tier' : p.shadowsEnabled ? 'ON' : 'OFF'}
          </button>
        </div>
      </div>

      <div>
        <div className="mb-1.5 text-[11px] text-white/70">Town seed</div>
        <div className="flex items-center gap-1.5">
          <input
            type="text" inputMode="numeric" value={p.seedInput} onChange={(e) => p.onSeedInput(e.target.value)}
            aria-label="Town seed"
            className="w-full rounded border border-white/15 bg-black/35 px-2 py-1.5 font-mono text-xs text-white outline-none focus:border-[#e6c478]"
          />
          <button
            type="button" onClick={p.onApplySeed}
            className="flex min-h-[34px] shrink-0 items-center gap-1 rounded bg-[#e6c478] px-2.5 text-[11px] font-semibold text-[#171b1f] hover:bg-[#f0d08a]"
          >
            <RotateCw className="h-3 w-3" /> Load
          </button>
        </div>
      </div>

      <button
        type="button" onClick={p.onToggleDebug}
        className={`mt-3 flex min-h-[36px] w-full items-center justify-between rounded border px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
          p.renderDebug
            ? 'border-[#e6c478]/60 bg-[#e6c478]/20 text-[#e6c478]'
            : 'border-white/15 bg-black/25 text-white/75 hover:text-white'
        }`}
      >
        <span>Render stats (F3)</span>
        <span className="font-mono">{p.renderDebug ? 'ON' : 'OFF'}</span>
      </button>

      <BenchmarkSection
        progress={p.benchmarkProgress}
        result={p.benchmarkResult}
        onRun={p.onRunBenchmark}
        onCancel={p.onCancelBenchmark}
      />
    </div>
  </div>
);
