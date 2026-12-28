// version.ts — Single source of truth for application name, version, and time constants
export const APP_NAME = 'Vij Town';
export const APP_VERSION = '0.10.0';
export const DAY_DURATION_SECONDS = 720;
export const START_TIME_SECONDS = (6 / 24) * DAY_DURATION_SECONDS;
export const SPEED_OPTIONS = [1, 5, 20, 50] as const;
export const DEFAULT_SEED = 202601;
