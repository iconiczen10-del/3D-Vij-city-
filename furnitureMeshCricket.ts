// furnitureMeshCricket.ts — Composite 3D geometry emitters for cricket trophies, nets, gym, and Supercomputer racks
import type { EmitFn } from './furnitureMeshHome';
import type { FurnitureItemData } from './furnitureTypes';

export function emitCricketFurniture(it: FurnitureItemData, emit: EmitFn): boolean {
  const { kind, w, d } = it;
  switch (kind) {
    case 'trophyCabinet':
      emit('darkWood', 'box', 0, 0.36, 0, w, 0.72, d);
      emit('glass', 'box', 0, 1.28, 0, w - 0.08, 1.12, d - 0.08);
      emit('darkWood', 'box', 0, 1.88, 0, w + 0.04, 0.08, d + 0.04);
      emit('metal', 'box', 0, 0.95, 0, w - 0.14, 0.03, d - 0.16);
      emit('metal', 'box', 0, 1.42, 0, w - 0.14, 0.03, d - 0.16);
      return true;
    case 'jerseyDisplay':
      emit('darkWood', 'box', 0, 1.12, 0, w, 2.1, 0.12);
      emit('glass', 'box', 0, 1.24, 0.14, w - 0.08, 1.72, 0.04);
      emit('fabric', 'box', -w * 0.24, 1.28, 0.07, w * 0.34, 0.78, 0.06);
      emit('accent', 'box', w * 0.24, 1.28, 0.07, w * 0.34, 0.78, 0.06);
      return true;
    case 'milestoneBatRack':
      emit('wood', 'box', 0, 0.16, 0, w, 0.28, d);
      emit('darkWood', 'box', 0, 1.0, -d * 0.35, w, 1.7, 0.08);
      for (const lx of [-w * 0.32, 0, w * 0.32]) {
        emit('metal', 'box', lx, 0.92, 0, 0.06, 0.06, 0.22);
      }
      return true;
    case 'displayPlinth':
      emit('ceramic', 'box', 0, 0.45, 0, w * 0.72, 0.9, d * 0.72);
      emit('glass', 'box', 0, 1.16, 0, w * 0.68, 0.54, d * 0.68);
      emit('gold', 'box', 0, 0.92, 0, w * 0.64, 0.04, d * 0.64);
      return true;
    case 'bigScreen':
      emit('darkMetal', 'box', 0, 1.65, 0, w, 1.48, 0.12);
      emit('screen', 'box', 0, 1.65, 0.07, w - 0.14, 1.32, 0.02);
      return true;
    case 'bowlingMachine':
      emit('darkMetal', 'box', 0, 0.55, 0, 0.52, 0.85, 0.52);
      emit('metal', 'cyl', 0, 1.12, 0.08, 0.44, 0.32, 0.44, Math.PI / 2, 0, 0);
      emit('glow', 'box', 0, 0.86, 0.28, 0.14, 0.08, 0.03);
      return true;
    case 'indoorNetCage':
      emit('darkMetal', 'box', -w / 2, 1.35, -d / 2, 0.07, 2.7, 0.07);
      emit('darkMetal', 'box', w / 2, 1.35, -d / 2, 0.07, 2.7, 0.07);
      emit('darkMetal', 'box', -w / 2, 1.35, d / 2, 0.07, 2.7, 0.07);
      emit('darkMetal', 'box', w / 2, 1.35, d / 2, 0.07, 2.7, 0.07);
      emit('foliage', 'box', 0, 0.02, 0, w - 0.12, 0.04, d - 0.12); // turf mat
      emit('glass', 'box', 0, 1.35, -d / 2, w, 2.4, 0.03); // mesh back net
      return true;
    case 'helmetRack':
      emit('metal', 'box', 0, 0.9, 0, w, 1.78, d);
      for (const y of [0.55, 1.05, 1.5]) {
        emit('white', 'cyl', -w * 0.25, y + 0.12, 0, 0.28, 0.22, 0.28);
        emit('accent', 'cyl', w * 0.25, y + 0.12, 0, 0.28, 0.22, 0.28);
      }
      return true;
    case 'gymRack':
      emit('darkMetal', 'box', -w * 0.42, 0.95, 0, 0.09, 1.9, d * 0.8);
      emit('darkMetal', 'box', w * 0.42, 0.95, 0, 0.09, 1.9, d * 0.8);
      emit('metal', 'cyl', 0, 1.25, 0, 0.06, w + 0.18, 0.06, 0, 0, Math.PI / 2);
      emit('darkMetal', 'cyl', -w * 0.45, 1.25, 0, 0.42, 0.08, 0.42, 0, 0, Math.PI / 2);
      emit('darkMetal', 'cyl', w * 0.45, 1.25, 0, 0.42, 0.08, 0.42, 0, 0, Math.PI / 2);
      return true;
    case 'serverRack':
      emit('darkMetal', 'box', 0, 1.08, 0, w, 2.16, d);
      for (const y of [0.45, 0.85, 1.25, 1.65, 1.92]) {
        emit('metal', 'box', 0, y, d / 2 + 0.015, w - 0.12, 0.22, 0.025);
        emit('screen', 'box', w * 0.26, y, d / 2 + 0.032, 0.12, 0.05, 0.015);
      }
      return true;
    case 'coolingUnit':
      emit('ceramic', 'box', 0, 1.0, 0, w, 2.0, d);
      emit('darkMetal', 'box', 0, 1.32, d / 2 + 0.02, w - 0.16, 0.72, 0.03);
      emit('metal', 'box', 0, 0.55, d / 2 + 0.02, w - 0.2, 0.45, 0.03);
      return true;
    default:
      return false;
  }
}
