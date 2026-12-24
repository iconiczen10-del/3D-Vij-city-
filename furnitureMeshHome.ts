// furnitureMeshHome.ts — Composite multi-part geometry emitters for residential furniture
import type { FurnitureItemData } from './furnitureTypes';

export type EmitFn = (
  bucket: string,
  shape: 'box' | 'cyl',
  lx: number, ly: number, lz: number,
  sx: number, sy: number, sz: number,
  rx?: number, ry?: number, rz?: number,
) => void;

export function emitHomeFurniture(it: FurnitureItemData, emit: EmitFn): boolean {
  const { kind, w, d } = it;
  switch (kind) {
    case 'bed':
      emit('darkWood', 'box', 0, 0.14, 0, w, 0.24, d); // frame base
      emit('darkWood', 'box', 0, 0.56, -d / 2 + 0.06, w, 0.92, 0.1); // headboard
      emit('white', 'box', 0, 0.36, 0.04, w - 0.08, 0.22, d - 0.12); // mattress
      emit('fabric', 'box', 0, 0.44, 0.28, w - 0.06, 0.12, d * 0.62); // blanket
      emit('white', 'box', -w * 0.24, 0.52, -d / 2 + 0.32, w * 0.36, 0.11, 0.38); // pillow L
      emit('white', 'box', w * 0.24, 0.52, -d / 2 + 0.32, w * 0.36, 0.11, 0.38); // pillow R
      return true;
    case 'nightstand':
      emit('wood', 'box', 0, 0.26, 0, w, 0.5, d);
      emit('darkWood', 'box', 0, 0.34, d / 2 + 0.01, w - 0.08, 0.18, 0.02);
      emit('metal', 'box', 0, 0.34, d / 2 + 0.03, 0.12, 0.03, 0.03);
      emit('white', 'cyl', 0, 0.66, 0, 0.18, 0.24, 0.18); // bedside lamp shade
      emit('metal', 'cyl', 0, 0.54, 0, 0.05, 0.12, 0.05);
      return true;
    case 'wardrobe':
      emit('wood', 'box', 0, 0.98, 0, w, 1.92, d);
      emit('darkWood', 'box', -w * 0.24, 0.98, d / 2 + 0.015, w * 0.46, 1.76, 0.02);
      emit('darkWood', 'box', w * 0.24, 0.98, d / 2 + 0.015, w * 0.46, 1.76, 0.02);
      emit('metal', 'box', -0.06, 0.98, d / 2 + 0.04, 0.03, 0.18, 0.03);
      emit('metal', 'box', 0.06, 0.98, d / 2 + 0.04, 0.03, 0.18, 0.03);
      return true;
    case 'sofa':
      emit('fabric', 'box', 0, 0.24, 0.02, w, 0.34, d - 0.08);
      emit('fabric', 'box', 0, 0.54, -d / 2 + 0.14, w, 0.62, 0.22); // backrest
      emit('fabric', 'box', -w / 2 + 0.12, 0.42, 0.02, 0.2, 0.44, d); // arm L
      emit('fabric', 'box', w / 2 - 0.12, 0.42, 0.02, 0.2, 0.44, d); // arm R
      emit('accent', 'box', -w * 0.26, 0.46, -0.06, 0.34, 0.24, 0.12, 0.2, 0, 0);
      emit('darkWood', 'box', 0, 0.04, 0, w - 0.14, 0.08, d - 0.14);
      return true;
    case 'coffeeTable':
      emit('wood', 'box', 0, 0.42, 0, w, 0.06, d);
      emit('darkWood', 'box', -w / 2 + 0.07, 0.2, -d / 2 + 0.07, 0.06, 0.4, 0.06);
      emit('darkWood', 'box', w / 2 - 0.07, 0.2, -d / 2 + 0.07, 0.06, 0.4, 0.06);
      emit('darkWood', 'box', -w / 2 + 0.07, 0.2, d / 2 - 0.07, 0.06, 0.4, 0.06);
      emit('darkWood', 'box', w / 2 - 0.07, 0.2, d / 2 - 0.07, 0.06, 0.4, 0.06);
      return true;
    case 'tvConsole':
      emit('darkWood', 'box', 0, 0.28, 0, w, 0.54, d);
      emit('darkMetal', 'box', 0, 0.96, -0.04, Math.min(1.24, w * 0.85), 0.72, 0.05); // TV bezel
      emit('screen', 'box', 0, 0.96, -0.01, Math.min(1.16, w * 0.8), 0.64, 0.01);
      emit('darkMetal', 'box', 0, 0.58, -0.04, 0.26, 0.08, 0.18);
      return true;
    case 'rug':
      emit('accent', 'box', 0, 0.015, 0, w, 0.025, d);
      return true;
    case 'floorLamp':
      emit('darkMetal', 'cyl', 0, 0.03, 0, 0.3, 0.06, 0.3);
      emit('metal', 'cyl', 0, 0.78, 0, 0.04, 1.48, 0.04);
      emit('glow', 'cyl', 0, 1.56, 0, 0.34, 0.32, 0.34);
      return true;
    case 'plant':
      emit('ceramic', 'cyl', 0, 0.22, 0, 0.3, 0.42, 0.3);
      emit('darkWood', 'cyl', 0, 0.42, 0, 0.25, 0.06, 0.25);
      emit('foliage', 'cyl', 0, 0.7, 0, 0.36, 0.5, 0.36);
      emit('foliage', 'cyl', 0.08, 0.88, -0.06, 0.22, 0.36, 0.22);
      return true;
    case 'kitchenCounter':
      emit('wood', 'box', 0, 0.44, 0, w, 0.86, d);
      emit('ceramic', 'box', 0, 0.9, 0, w + 0.04, 0.06, d + 0.04);
      emit('ceramic', 'box', 0, 1.12, -d / 2 + 0.03, w, 0.4, 0.04); // backsplash
      emit('metal', 'box', -w * 0.18, 0.94, 0.02, 0.5, 0.04, 0.38); // sink basin
      emit('metal', 'cyl', -w * 0.18, 1.07, -0.18, 0.04, 0.24, 0.04); // faucet
      return true;
    case 'stove':
      emit('ceramic', 'box', 0, 0.45, 0, w, 0.88, d);
      emit('darkMetal', 'box', 0, 0.91, 0, w - 0.04, 0.04, d - 0.04);
      emit('darkMetal', 'box', 0, 0.44, d / 2 + 0.015, w - 0.14, 0.5, 0.03); // oven glass door
      emit('metal', 'box', 0, 0.72, d / 2 + 0.04, w - 0.2, 0.03, 0.03);
      emit('darkMetal', 'cyl', -0.16, 0.94, -0.12, 0.16, 0.03, 0.16);
      emit('darkMetal', 'cyl', 0.16, 0.94, 0.12, 0.16, 0.03, 0.16);
      return true;
    case 'fridge':
      emit('ceramic', 'box', 0, 0.94, 0, w, 1.86, d);
      emit('metal', 'box', -w * 0.34, 1.38, d / 2 + 0.03, 0.04, 0.36, 0.04); // freezer handle
      emit('metal', 'box', -w * 0.34, 0.72, d / 2 + 0.03, 0.04, 0.52, 0.04); // fridge handle
      emit('darkMetal', 'box', 0, 1.15, d / 2 + 0.008, w - 0.02, 0.02, 0.02);
      return true;
    case 'diningTable':
      emit('wood', 'box', 0, 0.74, 0, w, 0.06, d);
      emit('darkWood', 'box', -w / 2 + 0.08, 0.36, -d / 2 + 0.08, 0.07, 0.72, 0.07);
      emit('darkWood', 'box', w / 2 - 0.08, 0.36, -d / 2 + 0.08, 0.07, 0.72, 0.07);
      emit('darkWood', 'box', -w / 2 + 0.08, 0.36, d / 2 - 0.08, 0.07, 0.72, 0.07);
      emit('darkWood', 'box', w / 2 - 0.08, 0.36, d / 2 - 0.08, 0.07, 0.72, 0.07);
      return true;
    case 'chair':
      emit('wood', 'box', 0, 0.44, 0, w, 0.05, d);
      emit('darkWood', 'box', 0, 0.7, -d / 2 + 0.04, w, 0.52, 0.05);
      emit('darkWood', 'box', -w / 2 + 0.04, 0.22, -d / 2 + 0.04, 0.045, 0.44, 0.045);
      emit('darkWood', 'box', w / 2 - 0.04, 0.22, -d / 2 + 0.04, 0.045, 0.44, 0.045);
      emit('darkWood', 'box', -w / 2 + 0.04, 0.22, d / 2 - 0.04, 0.045, 0.44, 0.045);
      emit('darkWood', 'box', w / 2 - 0.04, 0.22, d / 2 - 0.04, 0.045, 0.44, 0.045);
      return true;
    case 'toilet':
      emit('ceramic', 'box', 0, 0.22, 0.08, 0.38, 0.4, 0.5);
      emit('ceramic', 'box', 0, 0.58, -0.2, 0.4, 0.48, 0.22); // cistern
      emit('white', 'box', 0, 0.44, 0.1, 0.4, 0.04, 0.46); // lid
      return true;
    case 'vanity':
      emit('wood', 'box', 0, 0.42, 0, w, 0.82, d);
      emit('ceramic', 'box', 0, 0.86, 0, w + 0.04, 0.06, d + 0.04);
      emit('metal', 'cyl', 0, 0.96, -0.14, 0.04, 0.18, 0.04);
      emit('glass', 'box', 0, 1.42, -d / 2 + 0.03, w - 0.08, 0.72, 0.03); // mirror
      return true;
    case 'shower':
      emit('ceramic', 'box', 0, 0.06, 0, w, 0.1, d);
      emit('glass', 'box', -w / 2 + 0.02, 1.05, 0, 0.04, 1.9, d);
      emit('glass', 'box', 0, 1.05, -d / 2 + 0.02, w, 1.9, 0.04);
      emit('metal', 'cyl', w / 2 - 0.08, 1.85, d / 2 - 0.12, 0.14, 0.06, 0.14);
      return true;
    default:
      return false;
  }
}
