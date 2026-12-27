// HudTopBar.tsx — Compact phone-safe top bar delegating scrollable popovers with sticky close buttons and camera guards
import React, { useState } from 'react';
import { CalendarDays, Landmark, Package, Pause, Play, Settings2, Volume2, VolumeX, X } from 'lucide-react';
import { CalendarPanel, WeatherGlyph, WeatherPanel } from './CalendarWeatherPanels';
import { blockCameraEvents, SAFE_CLOSE_BTN_CLASS, SAFE_PANEL_BODY_CLASS, SAFE_PANEL_CLASS, SAFE_PANEL_HEADER_CLASS } from './hudPanelStyle';
import { hudOpacityFromPrefs, hudScaleFromSize, type HudPrefs } from './hudPrefs';
import type { BenchmarkProgress, BenchmarkResult } from './renderBenchmark';
import { SettingsPopover } from './SettingsPopover';
import { SupplyPanel } from './SupplyPanel';
import type { AudioSettings } from './townAudio';
import type { HudSnapshot, QualityLevel } from './types';
import { SPEED_OPTIONS } from './version';
import { VmcPanel } from './VmcPanel';
import type { WeatherCondition } from './weatherSystem';

interface HudTopBarProps {
  hud: HudSnapshot; quality: QualityLevel; fpsCap: 30 | 60; shadowsEnabled: boolean;
  seed: number; renderDebug: boolean; hudPrefs: HudPrefs;
  onHudPrefsChange(partial: Partial<HudPrefs>): void;
  audioSettings: AudioSettings; onAudioChange(partial: Partial<AudioSettings>): void;
  onToggleDebug(): void; onSpeed(speed: number): void; onTogglePause(): void;
  onQuality(q: QualityLevel): void; onFpsCap(cap: 30 | 60): void; onShadows(en: boolean): void;
  onRegenerate(seed: number): void; onForceWeather(c: WeatherCondition | null): void;
  benchmarkProgress: BenchmarkProgress; benchmarkResult: BenchmarkResult | null;
  onRunBenchmark(): void; onCancelBenchmark(): void;
}
type PopoverMode = 'none' | 'calendar' | 'weather' | 'supply' | 'vmc' | 'audio' | 'settings';

export const HudTopBar: React.FC<HudTopBarProps> = (p) => {
  const [popover, setPopover] = useState<PopoverMode>('none');
  const [seedInput, setSeedInput] = useState(String(p.seed));
  const hudOpacity = hudOpacityFromPrefs(p.hudPrefs);
  const hudScale = hudScaleFromSize(p.hudPrefs.size, p.hudPrefs.scalePct);
  const toggle = (m: PopoverMode) => { if (m === 'settings') setSeedInput(String(p.seed)); setPopover((prev) => (prev === m ? 'none' : m)); };
  const close = () => setPopover('none');
  const applySeed = () => {
    const parsed = Number.parseInt(seedInput.trim(), 10);
    if (Number.isFinite(parsed) && parsed > 0) p.onRegenerate(parsed);
    else { const next = Math.floor(Math.random() * 899999 + 100000); setSeedInput(String(next)); p.onRegenerate(next); }
  };

  const dateText = p.hud.date ? p.hud.date.dateTimeText : `Mon, 1 Spring, Year 1 · ${p.hud.timeText}`;
  const shortDate = p.hud.date ? `${p.hud.date.weekday} ${p.hud.date.dayOfSeason} · ${p.hud.timeText}` : p.hud.timeText;

  const wrapPanel = (title: string, body: React.ReactNode) => (
    <div {...blockCameraEvents} role="dialog" aria-label={title} className={SAFE_PANEL_CLASS}>
      <div className={SAFE_PANEL_HEADER_CLASS}>
        <span className="truncate font-semibold">{title}</span>
        <button type="button" onClick={close} aria-label={`Close ${title}`} className={SAFE_CLOSE_BTN_CLASS}><X className="h-4 w-4" /></button>
      </div>
      <div className={SAFE_PANEL_BODY_CLASS}>{body}</div>
    </div>
  );

  return (
    <div {...blockCameraEvents} className="pointer-events-auto relative flex flex-col items-end gap-1.5">
      <div className="flex max-w-[calc(100vw-132px-env(safe-area-inset-left)-env(safe-area-inset-right))] items-start justify-end gap-1">
        {p.hudPrefs.visible && (
          <div
            style={{ opacity: hudOpacity, transform: `scale(${hudScale})` }}
            className="origin-top-right flex flex-wrap items-center justify-end gap-1 rounded-lg border border-white/15 bg-[#12181d]/88 px-1.5 py-1 text-xs text-[#f2eee4]"
          >
            <button type="button" onClick={() => toggle('calendar')} aria-label="Calendar" className={`flex items-center gap-1 rounded px-1.5 py-1 text-[11px] font-medium whitespace-nowrap ${popover === 'calendar' ? 'bg-[#e6c478]/25 text-[#e6c478]' : 'hover:bg-white/10'}`}>
              <CalendarDays className="h-3.5 w-3.5 shrink-0 text-[#e6c478]" />
              <span className="hidden md:inline font-mono tabular-nums">{dateText}</span>
              <span className="md:hidden font-mono tabular-nums">{shortDate}</span>
            </button>
            {p.hud.weather && (
              <button type="button" onClick={() => toggle('weather')} aria-label="Weather" className={`flex items-center gap-1 rounded px-1.5 py-1 text-[11px] font-medium whitespace-nowrap ${popover === 'weather' ? 'bg-[#e6c478]/25 text-[#e6c478]' : 'hover:bg-white/10'}`}>
                <WeatherGlyph condition={p.hud.weather.condition} className="h-3.5 w-3.5 shrink-0" />
                <span className="font-mono tabular-nums text-[#e6c478]">{Math.round(p.hud.weather.temperatureC)}°C</span>
              </button>
            )}
            <button type="button" onClick={p.onTogglePause} aria-label={p.hud.paused ? 'Resume' : 'Pause'} className="flex h-6 w-6 items-center justify-center rounded border border-white/15 bg-white/10 hover:bg-white/20">
              {p.hud.paused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
            </button>
            <div className="flex items-center gap-0.5 rounded bg-black/25 p-0.5">
              {SPEED_OPTIONS.map((s) => (
                <button key={s} type="button" onClick={() => p.onSpeed(s)} className={`rounded px-1.5 py-0.5 text-[10px] font-medium tabular-nums ${!p.hud.paused && p.hud.speed === s ? 'bg-[#e6c478] text-[#171b1f]' : 'text-white/75 hover:text-white'}`}>{s}x</button>
              ))}
            </div>
            <span className="hidden sm:inline font-mono text-[10px] text-white/75 tabular-nums">{p.hud.fps} FPS</span>
            {p.hud.supply && (
              <button type="button" onClick={() => toggle('supply')} aria-label="Supply panel" className={`flex h-6 items-center gap-1 rounded border px-1.5 text-[10px] ${popover === 'supply' ? 'border-[#e6c478]/60 bg-[#e6c478]/25 text-[#e6c478]' : 'border-white/15 bg-white/10 hover:bg-white/20'}`}>
                <Package className="h-3 w-3" /><span className="font-mono tabular-nums">{p.hud.supply.martShelfStock}</span>
              </button>
            )}
            {p.hud.vmc && (
              <button type="button" onClick={() => toggle('vmc')} aria-label="VMC panel" className={`flex h-6 items-center gap-1 rounded border px-1.5 text-[10px] ${popover === 'vmc' ? 'border-[#e6c478]/60 bg-[#e6c478]/25 text-[#e6c478]' : 'border-white/15 bg-white/10 hover:bg-white/20'}`}>
                <Landmark className="h-3 w-3" /><span className="hidden sm:inline">VMC</span>
              </button>
            )}
            <button type="button" onClick={() => toggle('audio')} aria-label="Sound controls" className={`flex h-6 w-6 items-center justify-center rounded border ${popover === 'audio' ? 'border-[#e6c478]/60 bg-[#e6c478]/25 text-[#e6c478]' : 'border-white/15 bg-white/10 hover:bg-white/20'}`}>
              {p.audioSettings.muted ? <VolumeX className="h-3 w-3 text-[#f08b78]" /> : <Volume2 className="h-3 w-3" />}
            </button>
          </div>
        )}
        <button type="button" onClick={() => toggle('settings')} aria-label="Open settings" className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border shadow-md ${popover === 'settings' ? 'border-[#e6c478]/70 bg-[#252a2e] text-[#e6c478]' : 'border-white/20 bg-[#12181d]/92 text-[#f2eee4] hover:bg-[#1f2830]'}`}>
          <Settings2 className="h-4 w-4" />
        </button>
      </div>

      {p.hudPrefs.visible && popover === 'calendar' && p.hud.date && wrapPanel('Calendar', <CalendarPanel date={p.hud.date} />)}
      {p.hudPrefs.visible && popover === 'weather' && p.hud.weather && wrapPanel('Weather', <WeatherPanel weather={p.hud.weather} onForceWeather={p.onForceWeather} />)}
      {p.hudPrefs.visible && popover === 'supply' && p.hud.supply && wrapPanel('Supply Chain', <SupplyPanel supply={p.hud.supply} />)}
      {p.hudPrefs.visible && popover === 'vmc' && p.hud.vmc && wrapPanel('VMC Municipal', <VmcPanel vmc={p.hud.vmc} />)}
      {p.hudPrefs.visible && popover === 'audio' && wrapPanel('Sound', (
        <div className="space-y-2.5">
          <button type="button" onClick={() => p.onAudioChange({ muted: !p.audioSettings.muted })} className="flex min-h-[34px] w-full items-center justify-center gap-1.5 rounded border border-white/15 bg-white/10 text-[11px] font-medium hover:bg-white/20">
            {p.audioSettings.muted ? <VolumeX className="h-3.5 w-3.5 text-[#f08b78]" /> : <Volume2 className="h-3.5 w-3.5" />}
            {p.audioSettings.muted ? 'Muted · Tap to unmute' : 'Mute all sound'}
          </button>
          {([['master', 'Master'], ['ambience', 'Ambience'], ['weather', 'Weather'], ['sfx', 'Effects']] as const).map(([key, label]) => (
            <label key={key} className="block">
              <div className="mb-0.5 flex justify-between text-[11px] text-white/80"><span>{label}</span><span className="font-mono tabular-nums text-[#e6c478]">{Math.round(p.audioSettings[key] * 100)}%</span></div>
              <input type="range" min={0} max={100} value={Math.round(p.audioSettings[key] * 100)} onChange={(e) => p.onAudioChange({ [key]: Number(e.target.value) / 100 })} className="h-2 w-full cursor-pointer accent-[#e6c478]" />
            </label>
          ))}
        </div>
      ))}
      {popover === 'settings' && (
        <SettingsPopover
          quality={p.quality} fpsCap={p.fpsCap} shadowsEnabled={p.shadowsEnabled} renderDebug={p.renderDebug}
          hudPrefs={p.hudPrefs} seedInput={seedInput} benchmarkProgress={p.benchmarkProgress} benchmarkResult={p.benchmarkResult}
          onHudPrefsChange={p.onHudPrefsChange} onQuality={p.onQuality} onFpsCap={p.onFpsCap} onShadows={p.onShadows}
          onSeedInput={setSeedInput} onApplySeed={applySeed} onToggleDebug={p.onToggleDebug}
          onRunBenchmark={p.onRunBenchmark} onCancelBenchmark={p.onCancelBenchmark} onClose={close}
        />
      )}
    </div>
  );
};
