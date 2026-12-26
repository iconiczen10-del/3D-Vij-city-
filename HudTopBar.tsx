// HudTopBar.tsx — Compact top-right date/time, weather pill, speed controls (Pause/1x/5x/20x/50x), Calendar, Weather/SimGod, and Settings popovers
import React, { useState } from 'react';
import { CalendarDays, Landmark, Package, Pause, Play, RotateCw, Settings2, Volume2, VolumeX } from 'lucide-react';
import { BenchmarkSection } from './BenchmarkSection';
import { CalendarPanel, WeatherGlyph, WeatherPanel } from './CalendarWeatherPanels';
import { hudOpacityFromPrefs, hudScaleFromSize, type HudPrefs } from './hudPrefs';
import { HudSettingsSection } from './HudSettingsSection';
import type { BenchmarkProgress, BenchmarkResult } from './renderBenchmark';
import { SupplyPanel } from './SupplyPanel';
import { VmcPanel } from './VmcPanel';
import type { AudioSettings } from './townAudio';
import type { HudSnapshot, QualityLevel } from './types';
import { APP_NAME, APP_VERSION, SPEED_OPTIONS } from './version';
import type { WeatherCondition } from './weatherSystem';

interface HudTopBarProps {
  hud: HudSnapshot; quality: QualityLevel; fpsCap: 30 | 60; shadowsEnabled: boolean;
  seed: number; renderDebug: boolean;
  hudPrefs: HudPrefs;
  onHudPrefsChange(partial: Partial<HudPrefs>): void;
  audioSettings: AudioSettings;
  onAudioChange(partial: Partial<AudioSettings>): void;
  onToggleDebug(): void; onSpeed(speed: number): void; onTogglePause(): void;
  onQuality(q: QualityLevel): void; onFpsCap(cap: 30 | 60): void; onShadows(enabled: boolean): void;
  onRegenerate(seed: number): void;
  onForceWeather(c: WeatherCondition | null): void;
  benchmarkProgress: BenchmarkProgress;
  benchmarkResult: BenchmarkResult | null;
  onRunBenchmark(): void;
  onCancelBenchmark(): void;
}
type PopoverMode = 'none' | 'calendar' | 'weather' | 'supply' | 'vmc' | 'audio' | 'settings';
const QUALITIES: QualityLevel[] = ['low', 'medium', 'high'];
const FPS_OPTIONS: Array<30 | 60> = [30, 60];

export const HudTopBar: React.FC<HudTopBarProps> = ({
  hud, quality, fpsCap, shadowsEnabled, seed, renderDebug, hudPrefs, onHudPrefsChange, audioSettings, onAudioChange,
  onToggleDebug, onSpeed, onTogglePause, onQuality, onFpsCap, onShadows, onRegenerate, onForceWeather,
  benchmarkProgress, benchmarkResult, onRunBenchmark, onCancelBenchmark,
}) => {
  const [popover, setPopover] = useState<PopoverMode>('none');
  const [seedInput, setSeedInput] = useState(String(seed));
  const hudOpacity = hudOpacityFromPrefs(hudPrefs);
  const hudScale = hudScaleFromSize(hudPrefs.size);
  const toggle = (m: PopoverMode) => {
    if (m === 'settings') setSeedInput(String(seed));
    setPopover((prev) => (prev === m ? 'none' : m));
  };
  const applySeed = () => {
    const parsed = Number.parseInt(seedInput.trim(), 10);
    if (Number.isFinite(parsed) && parsed > 0) onRegenerate(parsed);
    else { const next = Math.floor(Math.random() * 899999 + 100000); setSeedInput(String(next)); onRegenerate(next); }
  };

  const dateText = hud.date ? hud.date.dateTimeText : `Mon, 1 Spring, Year 1 · ${hud.timeText}`;
  const shortDateText = hud.date ? `${hud.date.weekday} ${hud.date.dayOfSeason} ${hud.date.season.slice(0, 3)} · ${hud.timeText}` : hud.timeText;

  return (
    <div className="pointer-events-auto relative flex flex-col items-end gap-1.5">
      <div className="flex items-start justify-end gap-1.5">
        {hudPrefs.visible && (
        <div
          style={{ opacity: hudOpacity, transform: `scale(${hudScale})` }}
          className="origin-top-right flex flex-wrap items-center justify-end gap-1 rounded-lg border border-white/15 bg-[#12181d]/86 px-2 py-1 text-xs text-[#f2eee4]"
        >
        <button
          type="button"
          onClick={() => toggle('calendar')}
          aria-label="Toggle calendar panel"
          className={`flex items-center gap-1 rounded px-1.5 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
            popover === 'calendar' ? 'bg-[#e6c478]/25 text-[#e6c478]' : 'hover:bg-white/10'
          }`}
        >
          <CalendarDays className="h-3.5 w-3.5 shrink-0 text-[#e6c478]" />
          <span className="hidden md:inline font-mono tabular-nums">{dateText}</span>
          <span className="md:hidden font-mono tabular-nums">{shortDateText}</span>
        </button>

        {hud.weather && (
          <>
            <span className="text-white/25" aria-hidden="true">|</span>
            <button
              type="button"
              onClick={() => toggle('weather')}
              aria-label="Toggle weather and forecast panel"
              className={`flex items-center gap-1 rounded px-1.5 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                popover === 'weather' ? 'bg-[#e6c478]/25 text-[#e6c478]' : 'hover:bg-white/10'
              }`}
            >
              <WeatherGlyph condition={hud.weather.condition} className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden lg:inline">{hud.weather.condition}</span>
              <span className="font-mono tabular-nums text-[#e6c478]">{Math.round(hud.weather.temperatureC)}°C</span>
            </button>
          </>
        )}

        <span className="text-white/25" aria-hidden="true">|</span>
        <button
          type="button"
          onClick={onTogglePause}
          aria-label={hud.paused ? 'Resume time' : 'Pause time'}
          className="flex h-6 w-6 items-center justify-center rounded border border-white/15 bg-white/10 hover:bg-white/20"
        >
          {hud.paused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
        </button>
        <div className="flex items-center gap-0.5 rounded bg-black/25 p-0.5">
          {SPEED_OPTIONS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => onSpeed(s)}
              className={`rounded px-1.5 py-0.5 text-[10px] font-medium tabular-nums whitespace-nowrap transition-colors ${
                !hud.paused && hud.speed === s
                  ? 'bg-[#e6c478] text-[#171b1f]'
                  : 'text-white/75 hover:text-white'
              }`}
            >
              {s}x
            </button>
          ))}
        </div>
        <span className="hidden sm:inline ml-0.5 font-mono text-[10px] text-white/75 tabular-nums whitespace-nowrap">
          {hud.fps} FPS
        </span>
        {hud.supply && (
          <button
            type="button"
            onClick={() => toggle('supply')}
            aria-label="Open supply chain panel"
            className={`relative flex h-6 items-center gap-1 rounded border px-1.5 text-[10px] font-medium transition-colors ${
              popover === 'supply'
                ? 'border-[#e6c478]/60 bg-[#e6c478]/25 text-[#e6c478]'
                : (hud.supply.chaosActive || hud.supply.collapsedHold)
                  ? 'border-[#f08b78]/60 bg-[#3a1d1a]/80 text-[#f9c6bc]'
                  : 'border-white/15 bg-white/10 hover:bg-white/20'
            }`}
          >
            <Package className="h-3 w-3 shrink-0" />
            <span className="font-mono tabular-nums">{hud.supply.martShelfStock}</span>
          </button>
        )}
        {hud.vmc && (
          <button
            type="button"
            onClick={() => toggle('vmc')}
            aria-label="Open VMC municipal panel"
            className={`relative flex h-6 items-center gap-1 rounded border px-1.5 text-[10px] font-medium transition-colors ${
              popover === 'vmc' ? 'border-[#e6c478]/60 bg-[#e6c478]/25 text-[#e6c478]' : 'border-white/15 bg-white/10 hover:bg-white/20'
            }`}
          >
            <Landmark className="h-3 w-3 shrink-0" />
            <span className="hidden sm:inline">VMC</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => toggle('audio')}
          aria-label="Open sound controls"
          className={`flex h-6 w-6 items-center justify-center rounded border transition-colors ${
            popover === 'audio' ? 'border-[#e6c478]/60 bg-[#e6c478]/25 text-[#e6c478]' : 'border-white/15 bg-white/10 hover:bg-white/20'
          }`}
        >
          {audioSettings.muted ? <VolumeX className="h-3 w-3 text-[#f08b78]" /> : <Volume2 className="h-3 w-3" />}
        </button>
        </div>
        )}
        <button
          type="button"
          onClick={() => toggle('settings')}
          aria-label="Open settings"
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border shadow-md transition-colors ${
            popover === 'settings'
              ? 'border-[#e6c478]/70 bg-[#252a2e] text-[#e6c478]'
              : 'border-white/20 bg-[#12181d]/92 text-[#f2eee4] hover:bg-[#1f2830]'
          }`}
        >
          <Settings2 className="h-4 w-4" />
        </button>
      </div>

      {hudPrefs.visible && popover === 'calendar' && hud.date && <CalendarPanel date={hud.date} />}
      {hudPrefs.visible && popover === 'weather' && hud.weather && (
        <WeatherPanel weather={hud.weather} onForceWeather={onForceWeather} />
      )}
      {hudPrefs.visible && popover === 'supply' && hud.supply && <SupplyPanel supply={hud.supply} />}
      {hudPrefs.visible && popover === 'vmc' && hud.vmc && <VmcPanel vmc={hud.vmc} />}
      {hudPrefs.visible && popover === 'audio' && (
        <div className="w-60 rounded-lg border border-white/15 bg-[#12181d]/94 p-3 text-xs text-[#f2eee4] shadow-xl">
          <div className="mb-2.5 flex items-center justify-between border-b border-white/10 pb-2">
            <span className="font-semibold">Sound</span>
            <button
              type="button"
              onClick={() => onAudioChange({ muted: !audioSettings.muted })}
              className={`flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-medium transition-colors ${
                audioSettings.muted
                  ? 'border-[#f08b78]/60 bg-[#f08b78]/20 text-[#f08b78]'
                  : 'border-white/15 bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              {audioSettings.muted ? <VolumeX className="h-3 w-3" /> : <Volume2 className="h-3 w-3" />}
              {audioSettings.muted ? 'Muted' : 'Mute'}
            </button>
          </div>
          {([
            ['master', 'Master'],
            ['ambience', 'Ambience'],
            ['weather', 'Weather'],
            ['sfx', 'Effects'],
          ] as const).map(([key, label]) => (
            <label key={key} className="mb-2 block last:mb-0">
              <div className="mb-0.5 flex items-center justify-between text-[11px] text-white/80">
                <span>{label}</span>
                <span className="font-mono tabular-nums text-[#e6c478]">{Math.round(audioSettings[key] * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(audioSettings[key] * 100)}
                onChange={(e) => onAudioChange({ [key]: Number(e.target.value) / 100 })}
                className="h-1.5 w-full cursor-pointer accent-[#e6c478]"
              />
            </label>
          ))}
        </div>
      )}
      {popover === 'settings' && (
        <div className="w-60 rounded-lg border border-white/15 bg-[#12181d]/94 p-3 text-xs text-[#f2eee4] shadow-xl">
          <div className="mb-2.5 flex items-center justify-between border-b border-white/10 pb-2">
            <span className="font-semibold">{APP_NAME}</span>
            <span className="font-mono text-[11px] text-white/60 tabular-nums">v{APP_VERSION}</span>
          </div>

          <HudSettingsSection hudPrefs={hudPrefs} onChange={onHudPrefsChange} />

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

          <div className="mb-3 grid grid-cols-2 gap-2">
            <div>
              <div className="mb-1 text-[11px] text-white/70">FPS target</div>
              <div className="grid grid-cols-2 gap-0.5 rounded bg-black/30 p-0.5">
                {FPS_OPTIONS.map((cap) => (
                  <button
                    key={cap}
                    type="button"
                    onClick={() => onFpsCap(cap)}
                    className={`rounded py-1 text-[11px] font-medium tabular-nums transition-colors ${
                      fpsCap === cap ? 'bg-[#e6c478] text-[#171b1f]' : 'text-white/75 hover:text-white'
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
                type="button"
                disabled={quality === 'low'}
                onClick={() => onShadows(!shadowsEnabled)}
                className={`flex h-[29px] w-full items-center justify-center rounded border text-[11px] font-medium transition-colors ${
                  quality === 'low'
                    ? 'cursor-not-allowed border-white/10 bg-black/20 text-white/35'
                    : shadowsEnabled
                      ? 'border-[#e6c478]/60 bg-[#e6c478]/20 text-[#e6c478]'
                      : 'border-white/15 bg-black/25 text-white/75 hover:text-white'
                }`}
              >
                {quality === 'low' ? 'Low tier' : shadowsEnabled ? 'ON' : 'OFF'}
              </button>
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

          <BenchmarkSection
            progress={benchmarkProgress}
            result={benchmarkResult}
            onRun={onRunBenchmark}
            onCancel={onCancelBenchmark}
          />
        </div>
      )}
    </div>
  );
};
