// HudOverlays.tsx — Door proximity nameplate, landscape prompt, and WebGL context lost notice
import React from 'react';
import type { HudSnapshot } from './types';

interface DoorCaptionProps {
  nearBuilding: HudSnapshot['nearBuilding'];
}

export const DoorCaption: React.FC<DoorCaptionProps> = ({ nearBuilding }) => {
  if (!nearBuilding) return null;
  return (
    <div className="rounded-md border border-white/15 bg-[#12181d]/82 px-3 py-1.5 text-center text-xs text-[#f3efe5]">
      <span className="font-semibold">{nearBuilding.name}</span>
      <span className="mx-1.5 text-white/40">·</span>
      <span className="capitalize text-white/75">{nearBuilding.category}</span>
      {nearBuilding.capacity > 0 && (
        <>
          <span className="mx-1.5 text-white/40">·</span>
          <span className="text-white/75 tabular-nums">{nearBuilding.capacity} residents</span>
        </>
      )}
    </div>
  );
};

export const PortraitBanner: React.FC<{ visible: boolean; onDismiss(): void }> = ({ visible, onDismiss }) => {
  if (!visible) return null;
  return (
    <div className="fixed inset-x-4 bottom-20 z-30 flex items-center justify-between rounded-lg border border-white/20 bg-[#12181d]/92 px-3.5 py-2.5 text-xs text-[#f3efe5]">
      <span>Rotate to landscape for the best walking view.</span>
      <button type="button" onClick={onDismiss} className="ml-3 rounded bg-white/15 px-2 py-1 text-[11px]">
        Dismiss
      </button>
    </div>
  );
};

export const ContextLostNotice: React.FC<{ visible: boolean }> = ({ visible }) => {
  if (!visible) return null;
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#12181d]/90 p-6 text-center text-sm text-[#f3efe5]">
      Graphics context paused. Reload the page if the scene does not resume.
    </div>
  );
};
