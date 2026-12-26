// hudPrefs.ts — Persistent HUD visibility, transparency (0–80%), and size preferences stored in localStorage
export type HudSize = 'small' | 'normal' | 'large';

export interface HudPrefs {
  visible: boolean;
  transparencyPct: number; // 0 = solid, 80 = very translucent
  size: HudSize;
}

const STORAGE_KEY = 'vij_hud_prefs';

export const DEFAULT_HUD_PREFS: HudPrefs = {
  visible: true,
  transparencyPct: 0,
  size: 'normal',
};

export function clampTransparency(pct: number): number {
  if (!Number.isFinite(pct)) return 0;
  return Math.max(0, Math.min(80, Math.round(pct)));
}

export function loadHudPrefs(): HudPrefs {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_HUD_PREFS };
    const parsed = JSON.parse(raw) as Partial<HudPrefs>;
    const size: HudSize = parsed.size === 'small' || parsed.size === 'large' ? parsed.size : 'normal';
    return {
      visible: typeof parsed.visible === 'boolean' ? parsed.visible : true,
      transparencyPct: clampTransparency(Number(parsed.transparencyPct ?? 0)),
      size,
    };
  } catch {
    return { ...DEFAULT_HUD_PREFS };
  }
}

export function saveHudPrefs(prefs: HudPrefs): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota or private-mode failures gracefully
  }
}

export function hudOpacityFromPrefs(prefs: HudPrefs): number {
  return Math.max(0.2, 1 - clampTransparency(prefs.transparencyPct) / 100);
}

export function hudScaleFromSize(size: HudSize): number {
  if (size === 'small') return 0.84;
  if (size === 'large') return 1.14;
  return 1.0;
}
