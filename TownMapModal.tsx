// TownMapModal.tsx — Full-screen interactive light town map with pan/zoom/pinch, live tracking, and clickable info cards
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Compass, LocateFixed, Maximize2, Minus, Plus, X } from 'lucide-react';
import type { TownEngine } from './engine';
import { clampMapCamera, fitTownCamera, minZoomForTown, zoomAtScreenPoint, type MapCamera, type MapSelection } from './mapCamera';
import { buildMapLandmarks } from './mapCatalog';
import { MapInfoCard } from './MapInfoCard';
import { drawFullTownMap } from './mapRenderer';
import { useMapInteractions } from './useMapInteractions';

interface TownMapModalProps {
  open: boolean;
  engine: TownEngine | null;
  onClose(): void;
}

export const TownMapModal: React.FC<TownMapModalProps> = ({ open, engine, onClose }) => {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const camRef = useRef<MapCamera>({ centerX: 0, centerZ: 0, zoom: 3.8 });
  const sizeRef = useRef({ w: 800, h: 600, dpr: 1 });
  const [selection, setSelection] = useState<MapSelection>(null);
  const [tick, setTick] = useState(0);

  const landmarks = useMemo(
    () => (engine ? buildMapLandmarks(engine.plan, engine.getBusStops()) : []),
    [engine, engine?.plan],
  );

  const paint = () => {
    const canvas = canvasRef.current;
    if (!canvas || !engine) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { w, h, dpr } = sizeRef.current;
    drawFullTownMap({
      ctx, cam: camRef.current, width: w, height: h, dpr,
      plan: engine.plan, landmarks, npcs: engine.npcSim.npcs, vehicles: engine.getVehicles(),
      playerX: engine.player.x, playerZ: engine.player.z, playerYaw: engine.player.yaw, selection,
    });
  };

  const ix = useMapInteractions(canvasRef, camRef, sizeRef, engine, landmarks, setSelection, paint);

  useEffect(() => {
    if (!open || !engine) return;
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const resize = () => {
      const r = wrap.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      sizeRef.current = { w: Math.max(1, r.width), h: Math.max(1, r.height), dpr };
      canvas.width = Math.round(sizeRef.current.w * dpr);
      canvas.height = Math.round(sizeRef.current.h * dpr);
      camRef.current = clampMapCamera(camRef.current, engine.plan, sizeRef.current.w, sizeRef.current.h);
      paint();
    };
    resize();
    const minZ = minZoomForTown(engine.plan, sizeRef.current.w, sizeRef.current.h);
    camRef.current = clampMapCamera(
      { centerX: engine.player.x, centerZ: engine.player.z, zoom: Math.max(minZ * 1.4, 3.6) },
      engine.plan, sizeRef.current.w, sizeRef.current.h,
    );
    paint();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    const id = window.setInterval(() => { paint(); setTick((t) => t + 1); }, 100);
    return () => { ro.disconnect(); window.clearInterval(id); };
  }, [open, engine, landmarks]);

  useEffect(() => { if (open) paint(); }, [open, selection, tick]);
  if (!open || !engine) return null;

  const zoomBtn = (f: number) => {
    camRef.current = zoomAtScreenPoint(camRef.current, engine.plan, sizeRef.current.w, sizeRef.current.h, sizeRef.current.w / 2, sizeRef.current.h / 2, f);
    paint();
  };
  const centerPlayer = () => {
    camRef.current = clampMapCamera({ centerX: engine.player.x, centerZ: engine.player.z, zoom: Math.max(camRef.current.zoom, 4.2) }, engine.plan, sizeRef.current.w, sizeRef.current.h);
    paint();
  };
  const fitTown = () => { camRef.current = fitTownCamera(engine.plan, sizeRef.current.w, sizeRef.current.h); paint(); };
  const btnCls = 'flex h-10 w-10 items-center justify-center rounded-lg border border-[#dadce0] bg-white text-[#3c4043] shadow-sm transition-colors hover:bg-[#f1f3f4]';

  return (
    <div ref={wrapRef} className="fixed inset-0 z-40 bg-[#f1f3f4] select-none touch-none" role="dialog" aria-modal="true" aria-label="Vij Town Map">
      <canvas
        ref={canvasRef} className="h-full w-full" style={{ cursor: ix.cursor }}
        onPointerDown={ix.onPointerDown} onPointerMove={ix.onPointerMove}
        onPointerUp={ix.onPointerUp} onPointerCancel={ix.onPointerUp} onWheel={ix.onWheel}
      />
      <div className="pointer-events-none absolute left-3 top-3 rounded-lg border border-[#dadce0] bg-white px-3 py-1.5 shadow-sm">
        <div className="text-[13px] font-semibold text-[#202124]">Vij Town Map</div>
        <div className="text-[11px] text-[#5f6368] tabular-nums">{engine.plan.buildings.length} buildings · {engine.npcSim.npcs.length} citizens · live traffic</div>
      </div>
      <div className="absolute right-3 top-3 flex items-center gap-2">
        <div className="pointer-events-none flex h-10 items-center gap-1 rounded-lg border border-[#dadce0] bg-white px-2.5 text-[11px] font-semibold text-[#3c4043] shadow-sm">
          <Compass className="h-4 w-4 text-[#c53929]" /> N
        </div>
        <button type="button" onClick={onClose} aria-label="Close town map" className={btnCls}><X className="h-5 w-5" /></button>
      </div>
      <div className="absolute bottom-7 right-3 flex flex-col gap-1.5">
        <button type="button" onClick={() => zoomBtn(1.28)} aria-label="Zoom in" className={btnCls}><Plus className="h-4.5 w-4.5" /></button>
        <button type="button" onClick={() => zoomBtn(1 / 1.28)} aria-label="Zoom out" className={btnCls}><Minus className="h-4.5 w-4.5" /></button>
        <button type="button" onClick={centerPlayer} aria-label="Center on my location" className={btnCls}><LocateFixed className="h-4.5 w-4.5 text-[#1a73e8]" /></button>
        <button type="button" onClick={fitTown} aria-label="Fit entire town" className={btnCls}><Maximize2 className="h-4 w-4" /></button>
      </div>
      <div className="pointer-events-none absolute bottom-3 left-3 hidden items-center gap-3 rounded-lg border border-[#dadce0] bg-white px-2.5 py-1 text-[10.5px] text-[#5f6368] shadow-sm md:flex">
        <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-[#1a73e8]" />You</span>
        <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-[#0f766e]" />Bus / Stop</span>
        <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-[#c53929]" />Shops</span>
        <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-[#8d6e63]" />Homes</span>
        <span>Tap any pin or road object to inspect · M / Esc to close</span>
      </div>
      <MapInfoCard engine={engine} selection={selection} landmarks={landmarks} playerX={engine.player.x} playerZ={engine.player.z} onSelectNpc={(id) => setSelection({ kind: 'npc', id })} onClose={() => setSelection(null)} />
    </div>
  );
};
