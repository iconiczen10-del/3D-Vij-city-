// hudPrefs.ts — Persistent HUD visibility, transparency (0–80%), and continuous size slider (60–120%)
export type HudSize = 'small' | 'normal' | 'large';

export interface HudPrefs {
  visible: boolean;
  transparencyPct: number; // 0 = solid, 80 = very translucent
  size: HudSize;
  scalePct: number; // 60–120 continuous HUD scale (smaller default: 84%)
}

const STORAGE_KEY = 'vij_hud_prefs';

export const DEFAULT_HUD_PREFS: HudPrefs = {
  visible: true,
  transparencyPct: 0,
  size: 'small',
  scalePct: 84,
};

export function clampTransparency(pct: number): number {
  if (!Number.isFinite(pct)) return 0;
  return Math.max(0, Math.min(80, Math.round(pct)));
}

export function clampHudScalePct(pct: number): number {
  if (!Number.isFinite(pct)) return 84;
  return Math.max(60, Math.min(120, Math.round(pct)));
}

export function loadHudPrefs(): HudPrefs {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_HUD_PREFS };
    const parsed = JSON.parse(raw) as Partial<HudPrefs>;
    const size: HudSize = parsed.size === 'normal' || parsed.size === 'large' ? parsed.size : 'small';
    const fallbackPct = size === 'small' ? 84 : size === 'large' ? 108 : 96;
    return {
      visible: typeof parsed.visible === 'boolean' ? parsed.visible : true,
      transparencyPct: clampTransparency(Number(parsed.transparencyPct ?? 0)),
      size,
      scalePct: clampHudScalePct(Number(parsed.scalePct ?? fallbackPct)),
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

export function hudScaleFromSize(size: HudSize, scalePct?: number): number {
  if (typeof scalePct === 'number' && Number.isFinite(scalePct)) return clampHudScalePct(scalePct) / 100;
  if (size === 'small') return 0.84;
  if (size === 'large') return 1.08;
  return 0.96;
}
