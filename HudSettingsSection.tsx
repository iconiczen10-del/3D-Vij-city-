// HudSettingsSection.tsx — HUD transparency (0–80%), size (Small/Normal/Large), and visibility toggle controls
import React from 'react';
import type { HudPrefs, HudSize } from './hudPrefs';

interface HudSettingsSectionProps {
  hudPrefs: HudPrefs;
  onChange(partial: Partial<HudPrefs>): void;
}

const HUD_SIZES: Array<{ value: HudSize; label: string }> = [
  { value: 'small', label: 'Small' },
  { value: 'normal', label: 'Normal' },
  { value: 'large', label: 'Large' },
];

export const HudSettingsSection: React.FC<HudSettingsSectionProps> = ({ hudPrefs, onChange }) => (
  <div className="mb-3 border-y border-white/10 py-2.5">
    <div className="mb-2 text-[11px] font-medium text-white/85">HUD display</div>

    <label className="mb-2.5 block">
      <div className="mb-1 flex items-center justify-between text-[11px] text-white/70">
        <span>HUD transparency</span>
        <span className="font-mono tabular-nums text-[#e6c478]">{hudPrefs.transparencyPct}%</span>
      </div>
      <input
        type="range"
        min={0}
        max={80}
        step={5}
        value={hudPrefs.transparencyPct}
        aria-label="HUD transparency"
        onChange={(e) => onChange({ transparencyPct: Number(e.target.value) })}
        className="h-1.5 w-full cursor-pointer accent-[#e6c478]"
      />
    </label>

    <div className="mb-2.5">
      <div className="mb-1 text-[11px] text-white/70">HUD size</div>
      <div className="grid grid-cols-3 gap-1 rounded bg-black/30 p-0.5">
        {HUD_SIZES.map((s) => (
          <button
            key={s.value}
            type="button"
            onClick={() => onChange({ size: s.value })}
            className={`rounded py-1 text-[11px] font-medium transition-colors ${
              hudPrefs.size === s.value ? 'bg-[#e6c478] text-[#171b1f]' : 'text-white/75 hover:text-white'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>
    </div>

    <button
      type="button"
      onClick={() => onChange({ visible: !hudPrefs.visible })}
      aria-pressed={!hudPrefs.visible}
      className={`flex w-full items-center justify-between rounded border px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
        !hudPrefs.visible
          ? 'border-[#e6c478]/60 bg-[#e6c478]/20 text-[#e6c478]'
          : 'border-white/15 bg-black/25 text-white/80 hover:text-white'
      }`}
    >
      <span>{hudPrefs.visible ? 'Turn off HUD' : 'Turn on HUD'}</span>
      <span className="font-mono text-[10px]">{hudPrefs.visible ? 'Visible' : 'Gear only'}</span>
    </button>
  </div>
);
