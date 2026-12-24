// StartOverlay.tsx — Tap-to-play start screen, fullscreen/landscape lock helpers, rotate-phone pause overlay
import React from 'react';
import { Maximize2, Smartphone } from 'lucide-react';
import { APP_NAME, APP_VERSION } from './version';

export async function requestFullscreenLandscape(): Promise<boolean> {
  let enteredFs = false;
  try {
    const docEl = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    };
    if (!document.fullscreenElement) {
      if (docEl.requestFullscreen) {
        await docEl.requestFullscreen();
        enteredFs = Boolean(document.fullscreenElement);
      } else if (docEl.webkitRequestFullscreen) {
        await docEl.webkitRequestFullscreen();
        enteredFs = true;
      }
    } else {
      enteredFs = true;
    }
  } catch {
    // Fullscreen blocked or unsupported — game still runs
  }
  try {
    const orient = screen.orientation as ScreenOrientation & { lock?: (mode: string) => Promise<void> };
    if (orient && typeof orient.lock === 'function') {
      await orient.lock('landscape');
    }
  } catch {
    // Orientation lock unsupported — game still runs
  }
  return enteredFs;
}

export const StartOverlay: React.FC<{ visible: boolean; onStart(): void }> = ({ visible, onStart }) => {
  if (!visible) return null;
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0f161b]/72 p-6 text-center text-[#f4f0e6]">
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">{APP_NAME}</h1>
      <p className="mt-2 text-sm text-white/75">
        v{APP_VERSION} · 22 enterable buildings · landscape mode
      </p>
      <button
        type="button"
        onClick={onStart}
        className="mt-7 rounded-lg bg-[#e6c478] px-8 py-3.5 text-base font-semibold text-[#151a1f] shadow-lg transition-colors hover:bg-[#f0d08a] active:bg-[#d6b365]"
      >
        Tap to play
      </button>
    </div>
  );
};

export const RotateOverlay: React.FC<{ visible: boolean }> = ({ visible }) => {
  if (!visible) return null;
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0f161b]/95 p-6 text-center text-[#f4f0e6]">
      <Smartphone className="mb-3 h-10 w-10 rotate-90 text-[#e6c478]" />
      <h2 className="text-xl font-semibold">Rotate your phone</h2>
      <p className="mt-1.5 text-xs text-white/70">Game paused until turned to landscape.</p>
    </div>
  );
};

export const FullscreenRestoreButton: React.FC<{ visible: boolean; onRestore(): void }> = ({ visible, onRestore }) => {
  if (!visible) return null;
  return (
    <button
      type="button"
      onClick={onRestore}
      className="pointer-events-auto flex items-center gap-1.5 rounded-md border border-white/25 bg-[#12181d]/85 px-2.5 py-1.5 text-[11px] font-medium text-[#e6c478] hover:bg-[#1a232a]"
    >
      <Maximize2 className="h-3.5 w-3.5" />
      Tap for fullscreen
    </button>
  );
};
