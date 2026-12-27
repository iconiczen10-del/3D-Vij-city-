// hudPanelStyle.ts — Reusable phone-safe scrollable panel classes and pointer/touch/wheel camera-isolation guards
import type React from 'react';

export const SAFE_PANEL_CLASS =
  'pointer-events-auto flex max-h-[calc(100dvh-76px-env(safe-area-inset-top)-env(safe-area-inset-bottom))] w-[min(272px,calc(100vw-24px-env(safe-area-inset-left)-env(safe-area-inset-right)))] flex-col overflow-hidden rounded-lg border border-white/15 bg-[#12181d]/94 text-xs text-[#f2eee4] shadow-xl';

export const SAFE_PANEL_BODY_CLASS =
  'min-h-0 flex-1 overflow-y-auto overscroll-contain touch-pan-y p-3 hud-scroll';

export const SAFE_PANEL_HEADER_CLASS =
  'flex shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-[#12181d] px-3 py-2';

export const SAFE_CLOSE_BTN_CLASS =
  'flex h-8 w-8 shrink-0 items-center justify-center rounded border border-white/15 bg-white/10 text-white hover:bg-white/20 active:bg-white/25';

export const blockCameraEvents = {
  onPointerDown: (e: React.PointerEvent) => e.stopPropagation(),
  onPointerMove: (e: React.PointerEvent) => e.stopPropagation(),
  onPointerUp: (e: React.PointerEvent) => e.stopPropagation(),
  onTouchStart: (e: React.TouchEvent) => e.stopPropagation(),
  onTouchMove: (e: React.TouchEvent) => e.stopPropagation(),
  onWheel: (e: React.WheelEvent) => e.stopPropagation(),
};
