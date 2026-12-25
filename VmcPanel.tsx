// VmcPanel.tsx — Compact top-bar popover for Vij Municipal Corporation treasury, permits, infrastructure & ledger
import React from 'react';
import type { VmcSnapshot } from './vmcTypes';

interface VmcPanelProps {
  vmc: VmcSnapshot;
}

export const VmcPanel: React.FC<VmcPanelProps> = ({ vmc }) => (
  <div className="w-72 rounded-lg border border-white/15 bg-[#12181d]/95 p-3 text-xs text-[#f2eee4] shadow-xl">
    <div className="mb-2 flex items-center justify-between border-b border-white/10 pb-2">
      <div>
        <div className="font-semibold text-[#e6c478]">Vij Municipal Corp.</div>
        <div className="font-mono text-[10px] text-white/55">{vmc.accountId} · via {vmc.bankBuildingId}</div>
      </div>
      <span className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${vmc.balanceOk ? 'bg-emerald-500/20 text-emerald-300' : 'bg-red-500/25 text-red-300'}`}>
        {vmc.balanceOk ? 'LEDGER OK' : 'CHECK'}
      </span>
    </div>

    <div className="mb-2.5 grid grid-cols-2 gap-1.5 text-[11px]">
      <div className="rounded bg-black/30 px-2 py-1.5">
        <div className="text-[10px] text-white/55">Treasury</div>
        <div className="font-mono text-sm font-semibold tabular-nums text-[#e6c478]">${Math.round(vmc.balance).toLocaleString()}</div>
      </div>
      <div className="rounded bg-black/30 px-2 py-1.5">
        <div className="text-[10px] text-white/55">Staff / Visits</div>
        <div className="font-mono text-sm font-semibold tabular-nums">{vmc.staffCount} / {vmc.serviceVisits}</div>
      </div>
      <div className="rounded bg-black/30 px-2 py-1.5">
        <div className="text-[10px] text-white/55">Roads / Waste</div>
        <div className="font-mono tabular-nums">{vmc.roadsAvgCondition}% / {vmc.wasteAvgFill}%</div>
      </div>
      <div className="rounded bg-black/30 px-2 py-1.5">
        <div className="text-[10px] text-white/55">Permits / Cases</div>
        <div className="font-mono tabular-nums">{vmc.permitsApproved} ok · {vmc.openComplaints} open</div>
      </div>
    </div>

    <div className="mb-2 flex items-center justify-between text-[10px] text-white/70">
      <span>In: <span className="font-mono text-emerald-300">${Math.round(vmc.totalIncome).toLocaleString()}</span></span>
      <span>Out: <span className="font-mono text-rose-300">${Math.round(vmc.totalExpenses).toLocaleString()}</span></span>
      <span>Grid: <span className={vmc.powerCoordinated ? 'text-emerald-300' : 'text-amber-300'}>{vmc.powerCoordinated ? 'ON' : 'OFF'}</span></span>
    </div>

    <div className="border-t border-white/10 pt-2">
      <div className="mb-1 text-[10px] uppercase tracking-wider text-white/50">Recent Treasury Activity</div>
      <div className="space-y-1">
        {vmc.recentTx.slice(0, 4).map((tx) => (
          <div key={tx.id} className="flex items-center justify-between gap-2 text-[10px]">
            <span className="truncate text-white/75">{tx.note}</span>
            <span className={`shrink-0 font-mono tabular-nums ${tx.amount >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
              {tx.amount >= 0 ? '+' : ''}${Math.round(tx.amount)}
            </span>
          </div>
        ))}
      </div>
    </div>
  </div>
);
