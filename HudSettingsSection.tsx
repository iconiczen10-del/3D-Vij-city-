// HudSettingsSection.tsx — HUD transparency (0–80%), continuous size slider (60–120%), and visibility toggle
import React from 'react';
import { clampHudScalePct, type HudPrefs } from './hudPrefs';

interface HudSettingsSectionProps {
  hudPrefs: HudPrefs;
  onChange(partial: Partial<HudPrefs>): void;
}

export const HudSettingsSection: React.FC<HudSettingsSectionProps> = ({ hudPrefs, onChange }) => {
  const scalePct = clampHudScalePct(hudPrefs.scalePct);
  return (
    <div className="mb-3 border-y border-white/10 py-2.5">
      <div className="mb-2 text-[11px] font-medium text-white/85">HUD display</div>

      <label className="mb-2.5 block">
        <div className="mb-1 flex items-center justify-between text-[11px] text-white/70">
          <span>HUD size</span>
          <span className="font-mono tabular-nums text-[#e6c478]">{scalePct}%</span>
        </div>
        <input
          type="range"
          min={60}
          max={120}
          step={2}
          value={scalePct}
          aria-label="HUD size slider"
          onChange={(e) => {
            const pct = Number(e.target.value);
            onChange({ scalePct: pct, size: pct <= 88 ? 'small' : pct >= 104 ? 'large' : 'normal' });
          }}
          className="h-2 w-full cursor-pointer accent-[#e6c478]"
        />
      </label>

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
          className="h-2 w-full cursor-pointer accent-[#e6c478]"
        />
      </label>

      <button
        type="button"
        onClick={() => onChange({ visible: !hudPrefs.visible })}
        aria-pressed={!hudPrefs.visible}
        className={`flex min-h-[38px] w-full items-center justify-between rounded border px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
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
};
