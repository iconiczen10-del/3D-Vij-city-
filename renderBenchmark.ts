// renderBenchmark.ts — Deterministic clear + rain camera-path benchmark runner
import {
  BENCHMARK_PASS_FRAMES, BENCHMARK_PATH, finalizeBenchmarkPass, newPassAccum,
  type BenchmarkHost, type BenchmarkPassReport, type BenchmarkProgress, type BenchmarkResult,
} from './renderBenchmarkTypes';

export type { BenchmarkHost, BenchmarkPassReport, BenchmarkProgress, BenchmarkResult };

export class RenderBenchmarkRunner {
  private active = false;
  private phase: 'idle' | 'clear' | 'rain' = 'idle';
  private frameIdx = 0;
  private startTs = 0;
  private clearAcc = newPassAccum();
  private rainAcc = newPassAccum();
  private saved: ReturnType<BenchmarkHost['getState']> | null = null;
  private resolveFn: ((r: BenchmarkResult) => void) | null = null;
  private onProgress: ((p: BenchmarkProgress) => void) | null = null;
  private lastTickTs = 0;

  public get running(): boolean { return this.active; }
  public get progress(): BenchmarkProgress {
    const total = BENCHMARK_PASS_FRAMES * 2;
    const done = this.phase === 'clear' ? this.frameIdx : this.phase === 'rain' ? BENCHMARK_PASS_FRAMES + this.frameIdx : 0;
    return { running: this.active, phase: this.phase, pct: this.active ? Math.min(99, Math.round((done / total) * 100)) : 0 };
  }

  public start(host: BenchmarkHost, onProgress?: (p: BenchmarkProgress) => void): Promise<BenchmarkResult> {
    if (this.active && this.resolveFn) this.cancel(host);
    this.saved = host.getState();
    this.active = true;
    this.phase = 'clear';
    this.frameIdx = 0;
    this.startTs = performance.now();
    this.lastTickTs = this.startTs;
    this.clearAcc = newPassAccum();
    this.rainAcc = newPassAccum();
    this.onProgress = onProgress ?? null;
    host.setPaused(true);
    host.setWeather('Clear');
    this.applyPose(host, 0);
    this.onProgress?.(this.progress);
    return new Promise((resolve) => { this.resolveFn = resolve; });
  }

  private applyPose(host: BenchmarkHost, idx: number): void {
    const t = Math.min(1, idx / Math.max(1, BENCHMARK_PASS_FRAMES - 1));
    const segF = t * (BENCHMARK_PATH.length - 1);
    const i0 = Math.min(BENCHMARK_PATH.length - 2, Math.floor(segF));
    const f = segF - i0;
    const a = BENCHMARK_PATH[i0];
    const b = BENCHMARK_PATH[i0 + 1];
    host.setCamera(a.x + (b.x - a.x) * f, a.z + (b.z - a.z) * f, a.yaw + (b.yaw - a.yaw) * f, a.pitch + (b.pitch - a.pitch) * f);
  }

  public step(host: BenchmarkHost, nowMs: number): void {
    if (!this.active) return;
    const rawDt = Math.max(1, Math.min(500, nowMs - this.lastTickTs));
    this.lastTickTs = nowMs;
    const stats = host.getStats();
    if (this.frameIdx > 0) {
      const acc = this.phase === 'clear' ? this.clearAcc : this.rainAcc;
      acc.frames++;
      acc.frameMsSum += rawDt;
      if (rawDt > acc.frameMsMax) acc.frameMsMax = rawDt;
      acc.callsSum += stats.drawCalls;
      if (stats.drawCalls > acc.callsMax) acc.callsMax = stats.drawCalls;
      acc.trisSum += stats.triangles;
      acc.splits.drawing += stats.splits.drawing;
      acc.splits.citizens += stats.splits.citizens;
      acc.splits.traffic += stats.splits.traffic;
      acc.splits.weather += stats.splits.weather;
      acc.splits.audio += stats.splits.audio;
      acc.splits.cricket += stats.splits.cricket;
      acc.splits.ui += stats.splits.ui;
    }
    this.frameIdx++;
    if (this.frameIdx >= BENCHMARK_PASS_FRAMES) {
      if (this.phase === 'clear') {
        this.phase = 'rain';
        this.frameIdx = 0;
        host.setWeather('Heavy Rain');
        this.applyPose(host, 0);
      } else {
        this.finish(host, false);
        return;
      }
    } else {
      this.applyPose(host, this.frameIdx);
    }
    this.onProgress?.(this.progress);
  }

  public cancel(host: BenchmarkHost): void {
    if (!this.active) return;
    this.finish(host, true);
  }

  private finish(host: BenchmarkHost, cancelled: boolean): void {
    const clear = finalizeBenchmarkPass('clear', this.clearAcc);
    const rain = finalizeBenchmarkPass('rain', this.rainAcc);
    const saved = this.saved;
    const stats = host.getStats();
    this.active = false;
    this.phase = 'idle';
    if (saved) host.restoreState(saved);
    this.onProgress?.({ running: false, phase: 'idle', pct: 100 });
    const res: BenchmarkResult = {
      quality: saved?.quality ?? 'medium',
      resolution: `${saved?.width ?? 0}x${saved?.height ?? 0}`,
      durationMs: Math.round(performance.now() - this.startTs),
      clear, rain,
      memory: { ...stats.memory },
      passedTarget: clear.avgFps >= 26 && rain.avgFps >= 26,
      cancelled,
    };
    const fn = this.resolveFn;
    this.resolveFn = null;
    this.saved = null;
    fn?.(res);
  }
}
