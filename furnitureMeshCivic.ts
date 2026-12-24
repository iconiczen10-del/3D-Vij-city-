// furnitureMeshCivic.ts — Composite multi-part geometry emitters for civic, commercial, office, and utility furniture
import type { EmitFn } from './furnitureMeshHome';
import type { FurnitureItemData } from './furnitureTypes';

export function emitCivicFurniture(it: FurnitureItemData, emit: EmitFn): void {
  const { kind, w, d } = it;
  switch (kind) {
    case 'shopShelf':
    case 'storageRack':
      emit('darkMetal', 'box', -w / 2 + 0.04, 0.95, 0, 0.06, 1.9, d - 0.04);
      emit('darkMetal', 'box', w / 2 - 0.04, 0.95, 0, 0.06, 1.9, d - 0.04);
      for (const y of [0.3, 0.78, 1.26, 1.72]) {
        emit('metal', 'box', 0, y, 0, w, 0.05, d);
        if (y < 1.6) {
          emit('box', 'box', -w * 0.25, y + 0.18, 0, w * 0.32, 0.3, d * 0.72);
          emit('accent', 'box', w * 0.24, y + 0.16, 0, w * 0.28, 0.26, d * 0.68);
        }
      }
      return;
    case 'crateStack':
      emit('wood', 'box', -0.24, 0.28, -0.1, 0.56, 0.54, 0.54);
      emit('wood', 'box', 0.28, 0.24, 0.12, 0.48, 0.46, 0.48);
      emit('box', 'box', -0.16, 0.72, -0.06, 0.44, 0.36, 0.44);
      return;
    case 'checkoutCounter':
    case 'receptionDesk':
      emit('wood', 'box', 0, 0.5, 0, w, 0.98, d);
      emit('ceramic', 'box', 0, 1.02, 0, w + 0.06, 0.06, d + 0.06);
      emit('darkMetal', 'box', w * 0.22, 1.24, 0, 0.44, 0.34, 0.05); // register monitor
      emit('screen', 'box', w * 0.22, 1.24, 0.03, 0.38, 0.26, 0.01);
      return;
    case 'bankCounter':
      emit('darkWood', 'box', 0, 0.52, 0, w, 1.04, d);
      emit('ceramic', 'box', 0, 1.08, 0, w + 0.08, 0.07, d + 0.08);
      emit('glass', 'box', 0, 1.48, d / 2 - 0.12, w - 0.12, 0.76, 0.04); // teller partition
      emit('gold', 'box', 0, 1.88, d / 2 - 0.12, w - 0.08, 0.05, 0.06);
      return;
    case 'vaultRack':
      emit('darkMetal', 'box', 0, 0.95, 0, w, 1.9, d);
      for (const y of [0.35, 0.75, 1.15, 1.55]) {
        emit('metal', 'box', 0, y, d / 2 + 0.015, w - 0.12, 0.28, 0.02);
      }
      return;
    case 'goldPallet':
      emit('wood', 'box', 0, 0.09, 0, w, 0.16, d);
      emit('gold', 'box', -0.26, 0.28, 0, 0.42, 0.22, 0.26);
      emit('gold', 'box', 0.24, 0.28, 0, 0.42, 0.22, 0.26);
      emit('gold', 'box', 0, 0.48, 0, 0.44, 0.2, 0.26);
      return;
    case 'filingCabinet':
      emit('metal', 'box', 0, 0.68, 0, w, 1.34, d);
      for (const y of [0.28, 0.62, 0.96, 1.2]) {
        emit('darkMetal', 'box', 0, y, d / 2 + 0.02, 0.18, 0.03, 0.03);
      }
      return;
    case 'bookcase':
      emit('darkWood', 'box', 0, 0.95, -d / 2 + 0.04, w, 1.9, 0.06);
      emit('darkWood', 'box', -w / 2 + 0.04, 0.95, 0, 0.06, 1.9, d);
      emit('darkWood', 'box', w / 2 - 0.04, 0.95, 0, 0.06, 1.9, d);
      for (const y of [0.35, 0.85, 1.35, 1.82]) {
        emit('wood', 'box', 0, y, 0, w, 0.04, d);
        if (y < 1.7) emit('accent', 'box', -w * 0.18, y + 0.16, 0, w * 0.42, 0.26, d * 0.65);
      }
      return;
    case 'chalkboard':
      emit('darkWood', 'box', 0, 1.55, 0, w, 1.18, 0.08);
      emit('foliage', 'box', 0, 1.55, 0.035, w - 0.14, 1.04, 0.02);
      return;
    case 'studentDesk':
      emit('wood', 'box', 0, 0.72, -0.06, w, 0.05, d * 0.72);
      emit('darkMetal', 'box', -w / 2 + 0.07, 0.36, -0.06, 0.05, 0.72, 0.38);
      emit('darkMetal', 'box', w / 2 - 0.07, 0.36, -0.06, 0.05, 0.72, 0.38);
      emit('fabric', 'box', 0, 0.43, d * 0.32, 0.42, 0.06, 0.38);
      return;
    case 'hospitalBed':
      emit('metal', 'box', 0, 0.3, 0, w - 0.08, 0.1, d - 0.08);
      emit('white', 'box', 0, 0.46, 0, w - 0.04, 0.24, d - 0.06);
      emit('fabric', 'box', 0, 0.56, 0.24, w - 0.04, 0.1, d * 0.58);
      emit('metal', 'box', 0, 0.68, -d / 2 + 0.04, w, 0.62, 0.06); // headboard rail
      emit('metal', 'box', 0, 0.56, d / 2 - 0.04, w, 0.38, 0.05); // foot rail
      return;
    case 'ivStand':
      emit('metal', 'cyl', 0, 0.04, 0, 0.32, 0.06, 0.32);
      emit('metal', 'cyl', 0, 0.9, 0, 0.04, 1.72, 0.04);
      emit('darkMetal', 'box', 0, 1.25, 0, 0.28, 0.22, 0.12);
      emit('screen', 'box', 0, 1.25, 0.065, 0.22, 0.16, 0.01);
      return;
    case 'privacyScreen':
      emit('metal', 'box', -w / 2 + 0.03, 0.85, 0, 0.05, 1.7, 0.05);
      emit('metal', 'box', w / 2 - 0.03, 0.85, 0, 0.05, 1.7, 0.05);
      emit('white', 'box', 0, 0.95, 0, w - 0.08, 1.38, 0.03);
      return;
    case 'officeDesk':
    case 'execDesk':
      emit('wood', 'box', 0, 0.74, 0, w, 0.07, d);
      emit('darkWood', 'box', -w / 2 + 0.12, 0.37, 0, 0.16, 0.72, d - 0.08);
      emit('darkWood', 'box', w / 2 - 0.12, 0.37, 0, 0.16, 0.72, d - 0.08);
      emit('darkMetal', 'box', -0.18, 1.02, -d * 0.2, 0.56, 0.36, 0.04);
      emit('screen', 'box', -0.18, 1.02, -d * 0.2 + 0.025, 0.5, 0.3, 0.01);
      emit('darkMetal', 'box', 0.24, 0.78, d * 0.12, 0.36, 0.02, 0.14); // keyboard
      return;
    case 'conferenceTable':
      emit('darkWood', 'box', 0, 0.75, 0, w, 0.08, d);
      emit('darkMetal', 'box', -w * 0.34, 0.36, 0, 0.12, 0.72, d * 0.65);
      emit('darkMetal', 'box', w * 0.34, 0.36, 0, 0.12, 0.72, d * 0.65);
      return;
    case 'workbench':
      emit('darkMetal', 'box', -w / 2 + 0.08, 0.44, 0, 0.08, 0.88, d - 0.08);
      emit('darkMetal', 'box', w / 2 - 0.08, 0.44, 0, 0.08, 0.88, d - 0.08);
      emit('wood', 'box', 0, 0.9, 0, w, 0.08, d);
      emit('metal', 'box', w * 0.3, 1.04, 0, 0.24, 0.2, 0.22); // bench vise
      return;
    case 'controlConsole':
      emit('darkMetal', 'box', 0, 0.5, 0, w, 0.98, d);
      emit('metal', 'box', 0, 1.24, -0.18, w - 0.1, 0.56, 0.18, -0.35, 0, 0);
      emit('screen', 'box', -w * 0.26, 1.24, -0.06, w * 0.26, 0.36, 0.02, -0.35, 0, 0);
      emit('screen', 'box', 0, 1.24, -0.06, w * 0.26, 0.36, 0.02, -0.35, 0, 0);
      emit('glow', 'box', w * 0.28, 1.24, -0.06, w * 0.18, 0.2, 0.02, -0.35, 0, 0);
      return;
    case 'breakerRack':
      emit('metal', 'box', 0, 1.05, 0, w, 2.08, d);
      emit('darkMetal', 'box', 0, 1.15, d / 2 + 0.02, w - 0.14, 1.6, 0.03);
      emit('glow', 'box', -w * 0.24, 1.68, d / 2 + 0.045, 0.14, 0.08, 0.02);
      emit('screen', 'box', w * 0.2, 1.68, d / 2 + 0.045, 0.22, 0.12, 0.02);
      return;
    case 'waitingBench':
      emit('fabric', 'box', 0, 0.42, 0, w, 0.12, d);
      emit('fabric', 'box', 0, 0.72, -d / 2 + 0.08, w, 0.46, 0.1);
      emit('darkMetal', 'box', -w / 2 + 0.12, 0.2, 0, 0.08, 0.4, d - 0.12);
      emit('darkMetal', 'box', w / 2 - 0.12, 0.2, 0, 0.08, 0.4, d - 0.12);
      return;
    default:
      emit('wood', 'box', 0, 0.4, 0, w, 0.8, d);
  }
}
