// ToolBar.tsx — Compact 3-button God-mode switcher (Hand · Hammer · Force) with zero blur and no repair button
import React from 'react';
import { Hammer, Hand, Zap } from 'lucide-react';
import type { ToolMode } from './breakableTypes';

interface ToolBarProps {
  tool: ToolMode;
  onSelect(tool: ToolMode): void;
}

const TOOLS: Array<{ id: ToolMode; label: string; Icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'hand', label: 'Hand', Icon: Hand },
  { id: 'hammer', label: 'Hammer', Icon: Hammer },
  { id: 'force', label: 'Force', Icon: Zap },
];

export const ToolBar: React.FC<ToolBarProps> = ({ tool, onSelect }) => (
  <div
    role="group"
    aria-label="Tools"
    className="pointer-events-auto flex items-center gap-0.5 rounded-lg border border-white/15 bg-[#12181d]/88 p-0.5 shadow-md"
  >
    {TOOLS.map(({ id, label, Icon }) => {
      const active = tool === id;
      return (
        <button
          key={id}
          type="button"
          onClick={() => onSelect(id)}
          aria-pressed={active}
          className={`flex min-h-[34px] items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
            active
              ? 'bg-[#e6c478] text-[#14191e]'
              : 'text-[#e8e3d8]/85 hover:bg-white/10'
          }`}
        >
          <Icon className="h-3.5 w-3.5 shrink-0" />
          <span>{label}</span>
        </button>
      );
    })}
  </div>
);
