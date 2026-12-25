// SupplyPanel.tsx — Compact top-bar Supply Chain popover showing stock, accounts, orders, raw shipment ETA, and chaos alerts
import React from 'react';
import { AlertTriangle, Factory, Package, Store, Truck } from 'lucide-react';
import type { SupplySnapshot } from './supplyTypes';

interface SupplyPanelProps {
  supply: SupplySnapshot;
}

export const SupplyPanel: React.FC<SupplyPanelProps> = ({ supply }) => {
  const fillPct = Math.round((supply.martShelfStock / Math.max(1, supply.martShelfMax)) * 100);
  const job = supply.activeJob;

  return (
    <div className="w-[290px] max-h-[68vh] overflow-y-auto rounded-lg border border-white/15 bg-[#12181d]/94 p-3 text-xs text-[#f2eee4] shadow-xl">
      <div className="mb-2 flex items-center justify-between border-b border-white/10 pb-2">
        <div className="flex items-center gap-1.5 font-semibold text-[#e6c478]">
          <Package className="h-4 w-4" />
          <span>Food Pack Supply</span>
        </div>
        <span className="font-mono text-[10px] text-white/60 tabular-nums">
          {supply.metrics.completedOrders} done
        </span>
      </div>

      {(supply.chaosActive || supply.collapsedHold) && (
        <div className="mb-2 flex items-start gap-1.5 rounded border border-[#f08b78]/60 bg-[#3a1d1a]/80 px-2 py-1.5 text-[11px] text-[#f9c6bc]">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#f08b78]" />
          <span>
            {supply.collapsedHold ? 'Supply held: building collapsed.' : supply.chaosReason ?? 'Cash shortage chaos active!'}
          </span>
        </div>
      )}

      <div className="mb-2.5 space-y-1.5">
        <div className="flex items-center justify-between text-[11px]">
          <span className="flex items-center gap-1 text-white/80"><Store className="h-3.5 w-3.5 text-[#e6c478]" /> Mart shelf</span>
          <span className="font-mono tabular-nums text-[#e6c478]">{supply.martShelfStock} / {supply.martShelfMax}</span>
        </div>
        <div className="h-1.5 overflow-hidden rounded bg-white/10">
          <div
            className="h-full rounded transition-all"
            style={{ width: `${fillPct}%`, backgroundColor: supply.martShelfStock < 8 ? '#f08b78' : '#6cb070' }}
          />
        </div>
        <div className="grid grid-cols-3 gap-1 text-[10px] text-white/75">
          <div className="rounded bg-black/25 px-1.5 py-1 text-center">
            <div className="text-white/50">Raw</div>
            <div className="font-mono text-xs tabular-nums">{supply.industriesRaw}</div>
          </div>
          <div className="rounded bg-black/25 px-1.5 py-1 text-center">
            <div className="text-white/50">Factory</div>
            <div className="font-mono text-xs tabular-nums">{supply.industriesFinished}</div>
          </div>
          <div className="rounded bg-black/25 px-1.5 py-1 text-center">
            <div className="text-white/50">Dock/Carry</div>
            <div className="font-mono text-xs tabular-nums">{supply.martDockStock + supply.inTransitPacks}</div>
          </div>
        </div>
      </div>

      <div className="mb-2.5 grid grid-cols-2 gap-1.5 text-[11px]">
        <div className="rounded border border-white/10 bg-black/25 px-2 py-1.5">
          <div className="text-[10px] text-white/55">Vij Mart</div>
          <div className="font-mono text-xs font-semibold tabular-nums text-[#e6c478]">${supply.martMoney}</div>
          {supply.martDebtToIndustries > 0 && (
            <div className="text-[10px] text-[#f08b78] tabular-nums">Owes ${supply.martDebtToIndustries}</div>
          )}
        </div>
        <div className="rounded border border-white/10 bg-black/25 px-2 py-1.5">
          <div className="flex items-center gap-1 text-[10px] text-white/55"><Factory className="h-3 w-3" /> Industries</div>
          <div className="font-mono text-xs font-semibold tabular-nums text-[#95d0a1]">${supply.industriesMoney}</div>
        </div>
      </div>

      {supply.supplierOrder && (
        <div className="mb-2 flex items-center justify-between rounded border border-white/10 bg-black/25 px-2 py-1 text-[10px] text-white/80">
          <span className="flex items-center gap-1"><Truck className="h-3 w-3 text-[#8cc4f0]" /> +{supply.supplierOrder.quantity} raw</span>
          <span className="font-mono tabular-nums">ETA {supply.supplierOrder.etaGameHours.toFixed(1)}h</span>
        </div>
      )}

      <div className="rounded border border-white/10 bg-black/25 p-2 text-[11px]">
        <div className="mb-1 text-[10px] font-medium uppercase tracking-wider text-white/55">Open order</div>
        {job ? (
          <div className="space-y-0.5">
            <div className="flex items-center justify-between">
              <span className="font-medium capitalize">{job.quantity} Food Packs</span>
              <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] capitalize text-[#e6c478]">{job.status.replace('_', ' ')}</span>
            </div>
            <div className="flex items-center justify-between text-[10px] text-white/65 tabular-nums">
              <span>Made {job.produced} · Deliv {job.delivered} · Shelf {job.stocked}</span>
              <span className="capitalize">{job.urgency}</span>
            </div>
            {supply.activeJobAssigneeName && (
              <div className="text-[10px] text-white/60">Assigned: {supply.activeJobAssigneeName}</div>
            )}
          </div>
        ) : (
          <div className="text-[11px] text-white/55">No open order (triggers below 8)</div>
        )}
      </div>

      <div className="mt-2 flex items-center justify-between text-[10px] text-white/55 tabular-nums">
        <span>Sold {supply.metrics.totalSold}</span>
        <span>Missed {supply.metrics.failedSales}</span>
        <span>{supply.conservation.packBalanceOk ? 'Stock OK' : 'Drift'}</span>
      </div>
    </div>
  );
};
