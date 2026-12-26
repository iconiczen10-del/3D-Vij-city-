// CricketPlayBar.tsx — Compact live match bar for jumping in to bat, bowl, or skip result at the stadium
import React, { useState } from 'react';
import type { BowlLength, BowlLine, LiveMatchHudState, ManualBallInput, PlayRoleMode, ShotDir } from './cricketEconomyTypes';

interface CricketPlayBarProps {
  state: LiveMatchHudState | null | undefined;
  onMode(mode: PlayRoleMode): void;
  onPlayBall(input: ManualBallInput): void;
  onSkipResult(): void;
}

const SHOT_DIRS: Array<{ id: ShotDir; label: string }> = [
  { id: 'straight', label: 'Straight' },
  { id: 'off', label: 'Off' },
  { id: 'leg', label: 'Leg' },
  { id: 'loft', label: 'Loft' },
];
const BOWL_LINES: Array<{ id: BowlLine; label: string }> = [
  { id: 'off', label: 'Off' },
  { id: 'stumps', label: 'Stumps' },
  { id: 'leg', label: 'Leg' },
];
const BOWL_LENGTHS: Array<{ id: BowlLength; label: string }> = [
  { id: 'yorker', label: 'Yorker' },
  { id: 'good', label: 'Good' },
  { id: 'short', label: 'Short' },
];

export const CricketPlayBar: React.FC<CricketPlayBarProps> = ({ state, onMode, onPlayBall, onSkipResult }) => {
  const [shotDir, setShotDir] = useState<ShotDir>('straight');
  const [line, setLine] = useState<BowlLine>('stumps');
  const [length, setLength] = useState<BowlLength>('good');

  if (!state || !state.active || (!state.nearStadium && state.mode === 'watch')) return null;

  const team = state.batting === 'falcons' ? 'FALCONS' : 'TITANS';
  const btnBase = 'min-h-[40px] rounded border border-white/20 px-2.5 text-xs font-medium text-[#f4f0e6] transition-colors';

  return (
    <div className="pointer-events-auto flex w-full max-w-[460px] flex-col gap-1.5 rounded-lg border border-white/15 bg-[#12181d]/95 p-2 text-[#f4f0e6] shadow-lg">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-1.5 tabular-nums">
          <span className="font-semibold text-[#e6c478]">{state.format}</span>
          <span className="text-white/40">·</span>
          <span className="font-semibold">{team} {state.runs}/{state.wickets} ({state.overs})</span>
          {state.target !== null && (
            <>
              <span className="text-white/40">·</span>
              <span className="text-white/80">Target {state.target}</span>
            </>
          )}
        </div>
        <div className="flex items-center gap-1">
          {(['watch', 'bat', 'bowl'] as PlayRoleMode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => onMode(m)}
              className={`min-h-[30px] rounded px-2 text-[11px] font-medium capitalize ${
                state.mode === m ? 'bg-[#1b6e42] text-white' : 'bg-white/10 text-white/80 hover:bg-white/15'
              }`}
            >
              {m}
            </button>
          ))}
          <button
            type="button"
            onClick={onSkipResult}
            className="min-h-[30px] rounded bg-white/10 px-2 text-[11px] font-medium text-[#e6c478] hover:bg-white/15"
          >
            Skip
          </button>
        </div>
      </div>

      <div className="truncate text-[11px] text-white/75">{state.lastText}</div>

      {state.mode === 'bat' && (
        <div className="flex flex-wrap items-center gap-1">
          {SHOT_DIRS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setShotDir(s.id)}
              className={`${btnBase} ${shotDir === s.id ? 'bg-[#1d5fa7] border-[#4f8dd1]' : 'bg-white/5 hover:bg-white/10'}`}
            >
              {s.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => onPlayBall({ mode: 'bat', timing: 0.42 + Math.random() * 0.16, shotDir })}
            className="ml-auto min-h-[40px] rounded bg-[#e6c478] px-3 text-xs font-semibold text-[#12181d] hover:bg-[#f0d38c]"
          >
            Play Shot
          </button>
        </div>
      )}

      {state.mode === 'bowl' && (
        <div className="flex flex-wrap items-center gap-1">
          {BOWL_LINES.map((l) => (
            <button
              key={l.id}
              type="button"
              onClick={() => setLine(l.id)}
              className={`${btnBase} ${line === l.id ? 'bg-[#b8422a] border-[#e06a52]' : 'bg-white/5 hover:bg-white/10'}`}
            >
              {l.label}
            </button>
          ))}
          {BOWL_LENGTHS.map((ln) => (
            <button
              key={ln.id}
              type="button"
              onClick={() => setLength(ln.id)}
              className={`${btnBase} ${length === ln.id ? 'bg-[#2a5c45] border-[#52a37d]' : 'bg-white/5 hover:bg-white/10'}`}
            >
              {ln.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => onPlayBall({ mode: 'bowl', line, length })}
            className="ml-auto min-h-[40px] rounded bg-[#e6c478] px-3 text-xs font-semibold text-[#12181d] hover:bg-[#f0d38c]"
          >
            Bowl Ball
          </button>
        </div>
      )}
    </div>
  );
};
