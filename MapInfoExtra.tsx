// MapInfoExtra.tsx — Landmark and live vehicle body renderers for interactive map info cards
import React from 'react';
import type { MapLandmarkInfo } from './mapCatalog';
import type { VehicleMapSnapshot } from './trafficSystem';

export function fmtMapDist(x: number, z: number, px: number, pz: number): string {
  return `${Math.round(Math.hypot(x - px, z - pz))} m away`;
}

export function fmtMapActivity(act: string): string {
  if (act === 'sit_bench') return 'Sitting on bench';
  if (act === 'park_walk') return 'Park walk';
  if (act === 'jog') return 'Jogging';
  if (act === 'stumble') return 'Stumbled';
  return act.charAt(0).toUpperCase() + act.slice(1);
}

export const LandmarkCardBody: React.FC<{ landmark: MapLandmarkInfo; playerX: number; playerZ: number }> = ({
  landmark: lm, playerX, playerZ,
}) => (
  <div className="space-y-2 text-[12px] text-[#3c4043]">
    <div className="text-[11px] text-[#5f6368]">
      {lm.kind === 'bus_stop' ? 'Transit Stop' : 'Town Landmark'} · {fmtMapDist(lm.x, lm.z, playerX, playerZ)}
    </div>
    <p className="leading-relaxed text-[#3c4043]">{lm.description}</p>
    {lm.details.length > 0 && (
      <ul className="space-y-0.5 border-t border-[#e8eaed] pt-2 text-[11px] text-[#5f6368]">
        {lm.details.map((d) => <li key={d}>· {d}</li>)}
      </ul>
    )}
  </div>
);

export const VehicleCardBody: React.FC<{ vehicle: VehicleMapSnapshot; playerX: number; playerZ: number }> = ({
  vehicle: v, playerX, playerZ,
}) => {
  const status = v.parked ? 'Parked' : v.atBusStop ? 'Stopped at bus stop' : v.speed < 0.3 ? 'Yielding' : 'Moving';
  const kmh = Math.round(v.speed * 3.6);
  return (
    <div className="space-y-2 text-[11px] text-[#3c4043]">
      <div className="text-[#5f6368]">
        {v.kind === 'bus' ? 'Public Transit' : 'Town Vehicle'} · {fmtMapDist(v.x, v.z, playerX, playerZ)}
      </div>
      <div className="space-y-1 border-y border-[#e8eaed] py-2">
        <div className="flex justify-between"><span className="text-[#5f6368]">Status</span><span className="font-medium text-[#202124]">{status}</span></div>
        <div className="flex justify-between"><span className="text-[#5f6368]">Speed</span><span className="font-mono tabular-nums text-[#202124]">{kmh} km/h ({v.speed.toFixed(1)} m/s)</span></div>
      </div>
    </div>
  );
};
