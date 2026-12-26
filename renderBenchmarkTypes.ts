// renderBenchmarkTypes.ts — Types, deterministic camera path, and pass accumulator helpers for camera benchmarks
import type { FrameTimeSplit, MemoryCounts, RenderStatsSnapshot } from './renderStatsTypes';
import type { QualityLevel } from './types';
import type { WeatherCondition } from './weatherSystem';

export interface BenchmarkPassReport {
  weather: 'clear' | 'rain';
  frames: number;
  avgFps: number;
  lowFps: number;
  avgFrameMs: number;
  avgDrawCalls: number;
  maxDrawCalls: number;
  avgTriangles: number;
  avgSplits: FrameTimeSplit;
}

export interface BenchmarkResult {
  quality: QualityLevel;
  resolution: string;
  durationMs: number;
  clear: BenchmarkPassReport;
  rain: BenchmarkPassReport;
  memory: MemoryCounts;
  passedTarget: boolean;
  cancelled?: boolean;
}

export interface BenchmarkProgress {
  running: boolean;
  phase: 'idle' | 'clear' | 'rain';
  pct: number;
}

export interface BenchmarkHost {
  getState(): {
    x: number; y: number; z: number; yaw: number; pitch: number; floor: number;
    paused: boolean; quality: QualityLevel; weather: WeatherCondition | null; width: number; height: number;
  };
  setCamera(x: number, z: number, yaw: number, pitch: number): void;
  setWeather(c: WeatherCondition | null): void;
  setPaused(p: boolean): void;
  restoreState(s: {
    x: number; y: number; z: number; yaw: number; pitch: number; floor: number;
    paused: boolean; weather: WeatherCondition | null;
  }): void;
  getStats(): RenderStatsSnapshot;
}

export interface BenchmarkKeyframe { x: number; z: number; yaw: number; pitch: number; }

// Deterministic Town Square -> Market -> South Ring -> Approach -> Stadium Bowl sweep
export const BENCHMARK_PATH: BenchmarkKeyframe[] = [
  { x: 0, z: 12.5, yaw: 0, pitch: -0.05 },
  { x: 24, z: 18, yaw: -0.75, pitch: -0.06 },
  { x: 0, z: 54, yaw: Math.PI, pitch: -0.05 },
  { x: 0, z: 88, yaw: Math.PI, pitch: -0.04 },
  { x: 0, z: 118, yaw: Math.PI, pitch: -0.08 },
  { x: 0, z: 140, yaw: Math.PI, pitch: -0.14 },
];
export const BENCHMARK_PASS_FRAMES = 48;

export interface PassAccum {
  frames: number;
  frameMsSum: number;
  frameMsMax: number;
  callsSum: number;
  callsMax: number;
  trisSum: number;
  splits: FrameTimeSplit;
}

export const newPassAccum = (): PassAccum => ({
  frames: 0, frameMsSum: 0, frameMsMax: 0, callsSum: 0, callsMax: 0, trisSum: 0,
  splits: { drawing: 0, citizens: 0, traffic: 0, weather: 0, audio: 0, cricket: 0, ui: 0 },
});

export function finalizeBenchmarkPass(weather: 'clear' | 'rain', a: PassAccum): BenchmarkPassReport {
  const n = Math.max(1, a.frames);
  const avgMs = a.frameMsSum / n;
  const maxMs = Math.max(1, a.frameMsMax);
  const r2 = (v: number) => Math.round((v / n) * 100) / 100;
  return {
    weather, frames: a.frames,
    avgFps: Math.round((1000 / Math.max(1, avgMs)) * 10) / 10,
    lowFps: Math.round((1000 / maxMs) * 10) / 10,
    avgFrameMs: Math.round(avgMs * 10) / 10,
    avgDrawCalls: Math.round(a.callsSum / n),
    maxDrawCalls: a.callsMax,
    avgTriangles: Math.round(a.trisSum / n),
    avgSplits: {
      drawing: r2(a.splits.drawing), citizens: r2(a.splits.citizens),
      traffic: r2(a.splits.traffic), weather: r2(a.splits.weather),
      audio: r2(a.splits.audio), cricket: r2(a.splits.cricket), ui: r2(a.splits.ui),
    },
  };
}
