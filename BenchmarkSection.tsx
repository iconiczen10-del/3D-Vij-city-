// BenchmarkSection.tsx — Settings panel control to run/cancel the camera benchmark and view clear/rain results
import React from 'react';
import { Gauge, X } from 'lucide-react';
import type { BenchmarkProgress, BenchmarkResult } from './renderBenchmark';

interface BenchmarkSectionProps {
  progress: BenchmarkProgress;
  result: BenchmarkResult | null;
  onRun(): void;
  onCancel(): void;
}

function topSplit(splits: BenchmarkResult['clear']['avgSplits']): string {
  const entries = Object.entries(splits) as Array<[string, number]>;
  entries.sort((a, b) => b[1] - a[1]);
  return `${entries[0][0]} ${entries[0][1].toFixed(1)}ms`;
}

export const BenchmarkSection: React.FC<BenchmarkSectionProps> = ({ progress, result, onRun, onCancel }) => (
  <div className="mt-2.5 border-t border-white/10 pt-2.5">
    {!progress.running ? (
      <button
        type="button"
        onClick={onRun}
        className="flex w-full items-center justify-between rounded border border-white/15 bg-black/25 px-2.5 py-1.5 text-[11px] font-medium text-white/85 transition-colors hover:border-[#e6c478]/50 hover:text-white"
      >
        <span className="flex items-center gap-1.5">
          <Gauge className="h-3.5 w-3.5 text-[#e6c478]" />
          Run Benchmark
        </span>
        <span className="font-mono text-[10px] text-white/55">Clear + Rain</span>
      </button>
    ) : (
      <div className="rounded border border-[#e6c478]/40 bg-black/35 p-2">
        <div className="mb-1 flex items-center justify-between text-[10px] text-[#e6c478]">
          <span className="font-medium capitalize">{progress.phase} pass…</span>
          <div className="flex items-center gap-1.5">
            <span className="font-mono tabular-nums">{progress.pct}%</span>
            <button
              type="button"
              onClick={onCancel}
              aria-label="Cancel benchmark"
              className="rounded p-0.5 text-white/60 hover:bg-white/10 hover:text-white"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded bg-white/10">
          <div className="h-full bg-[#e6c478] transition-all" style={{ width: `${progress.pct}%` }} />
        </div>
      </div>
    )}

    {result && !progress.running && (
      <div className="mt-2 rounded border border-white/10 bg-black/30 p-2 font-mono text-[10px] tabular-nums">
        <div className="mb-1 flex items-center justify-between text-white/60">
          <span className="capitalize">{result.quality} · {result.resolution}</span>
          <span className={result.passedTarget ? 'text-[#5ec285]' : 'text-[#e6c478]'}>
            {result.cancelled ? 'Cancelled' : result.passedTarget ? 'PASS' : 'BELOW 30'}
          </span>
        </div>
        {([['Clear', result.clear], ['Rain', result.rain]] as const).map(([label, pass]) => (
          <div key={label} className="mt-0.5 flex items-center justify-between gap-1 text-white">
            <span className="w-9 text-white/65">{label}</span>
            <span>{pass.avgFps} avg / {pass.lowFps} low</span>
            <span className="text-white/65">{pass.avgDrawCalls} dc</span>
          </div>
        ))}
        <div className="mt-1 border-t border-white/10 pt-1 text-[9px] text-white/55">
          Top: {topSplit(result.rain.avgSplits)} · {result.memory.geometries}g/{result.memory.textures}t
        </div>
      </div>
    )}
  </div>
);
