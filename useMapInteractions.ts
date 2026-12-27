// useMapInteractions.ts — Pointer drag pan, wheel zoom, pinch zoom, hover cursor, tap-to-inspect, and tap-to-route
import { useRef, useState, type MutableRefObject, type PointerEvent, type RefObject, type WheelEvent } from 'react';
import type { TownEngine } from './engine';
import { clampMapCamera, hitTestMap, screenToWorld, zoomAtScreenPoint, type MapCamera, type MapSelection } from './mapCamera';
import type { MapLandmarkInfo } from './mapCatalog';

export function useMapInteractions(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  camRef: MutableRefObject<MapCamera>,
  sizeRef: MutableRefObject<{ w: number; h: number; dpr: number }>,
  engine: TownEngine | null,
  landmarks: MapLandmarkInfo[],
  onSelect: (sel: MapSelection) => void,
  onRouteTap: (wx: number, wz: number, label?: string) => void,
  onRedraw: () => void,
) {
  const ptrs = useRef<Map<number, { x: number; y: number }>>(new Map());
  const dragRef = useRef<{ moved: number; pinchDist: number } | null>(null);
  const [cursor, setCursor] = useState<'grab' | 'grabbing' | 'pointer'>('grab');

  const localPt = (e: PointerEvent | WheelEvent) => {
    const r = canvasRef.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const onPointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!engine) return;
    const pt = localPt(e);
    ptrs.current.set(e.pointerId, pt);
    e.currentTarget.setPointerCapture(e.pointerId);
    if (ptrs.current.size === 1) { dragRef.current = { moved: 0, pinchDist: 0 }; setCursor('grabbing'); }
    else if (ptrs.current.size === 2) {
      const [a, b] = Array.from(ptrs.current.values());
      dragRef.current = { moved: 99, pinchDist: Math.hypot(b.x - a.x, b.y - a.y) };
    }
  };

  const onPointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!engine) return;
    const pt = localPt(e);
    if (!ptrs.current.has(e.pointerId)) {
      const hit = hitTestMap(pt.x, pt.y, camRef.current, sizeRef.current.w, sizeRef.current.h, engine.plan, landmarks, engine.npcSim.npcs, engine.getVehicles());
      setCursor(hit ? 'pointer' : 'grab');
      return;
    }
    const prev = ptrs.current.get(e.pointerId)!;
    ptrs.current.set(e.pointerId, pt);
    if (ptrs.current.size === 1 && dragRef.current) {
      const dx = pt.x - prev.x; const dy = pt.y - prev.y;
      dragRef.current.moved += Math.hypot(dx, dy);
      camRef.current = clampMapCamera(
        { centerX: camRef.current.centerX - dx / camRef.current.zoom, centerZ: camRef.current.centerZ - dy / camRef.current.zoom, zoom: camRef.current.zoom },
        engine.plan, sizeRef.current.w, sizeRef.current.h,
      );
      onRedraw();
    } else if (ptrs.current.size === 2 && dragRef.current) {
      const [a, b] = Array.from(ptrs.current.values());
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      if (dragRef.current.pinchDist > 4 && dist > 4) {
        camRef.current = zoomAtScreenPoint(camRef.current, engine.plan, sizeRef.current.w, sizeRef.current.h, (a.x + b.x) / 2, (a.y + b.y) / 2, dist / dragRef.current.pinchDist);
        onRedraw();
      }
      dragRef.current.pinchDist = dist;
    }
  };

  const onPointerUp = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!engine) return;
    const pt = localPt(e);
    const wasSingle = ptrs.current.size === 1;
    ptrs.current.delete(e.pointerId);
    if (wasSingle && dragRef.current && dragRef.current.moved < 7) {
      const hit = hitTestMap(pt.x, pt.y, camRef.current, sizeRef.current.w, sizeRef.current.h, engine.plan, landmarks, engine.npcSim.npcs, engine.getVehicles());
      if (hit) {
        onSelect(hit);
        if (hit.kind === 'building') {
          const b = engine.plan.buildings.find((x) => x.id === hit.id);
          if (b) onRouteTap(b.door.approachX, b.door.approachZ, b.name);
        } else if (hit.kind === 'landmark') {
          const lm = landmarks.find((x) => x.id === hit.id);
          if (lm) onRouteTap(lm.x, lm.z, lm.name);
        }
      } else {
        onSelect(null);
        const [wx, wz] = screenToWorld(camRef.current, sizeRef.current.w, sizeRef.current.h, pt.x, pt.y);
        onRouteTap(wx, wz);
      }
    }
    if (ptrs.current.size === 0) { dragRef.current = null; setCursor('grab'); }
  };

  const onWheel = (e: WheelEvent<HTMLCanvasElement>) => {
    if (!engine) return;
    e.preventDefault();
    const pt = localPt(e);
    camRef.current = zoomAtScreenPoint(camRef.current, engine.plan, sizeRef.current.w, sizeRef.current.h, pt.x, pt.y, e.deltaY < 0 ? 1.18 : 1 / 1.18);
    onRedraw();
  };

  return { cursor, onPointerDown, onPointerMove, onPointerUp, onWheel };
}
