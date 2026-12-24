// furnitureHome.ts — Wall-aligned seeded furniture blueprints for residential living, kitchen, bedroom, and bathroom rooms
import type { FurnitureKind } from './furnitureTypes';
import type { RoomData } from './interiorTypes';
import type { Rng } from './rng';

export type PlaceFn = (
  rm: RoomData,
  kind: FurnitureKind,
  x: number,
  z: number,
  w: number,
  d: number,
  rotY: number,
  solid: boolean,
  label?: string,
  tint?: string,
  anchor?: { role: 'sleep' | 'work' | 'eat' | 'shop' | 'leisure'; dx: number; dz: number; yaw: number },
) => boolean;

const RUG_COLORS = ['#6d7d74', '#8b6859', '#677487', '#7f725b', '#7a6977', '#5c756e'];
const SOFA_COLORS = ['#4f6272', '#6f5c4e', '#586b59', '#7d5a54', '#5c606a', '#6e6a5e'];
const BED_COLORS = ['#567085', '#7f5e56', '#5e7663', '#8b795a', '#6d627d', '#5d7378'];

export function furnishHomeRoom(rm: RoomData, rng: Rng, place: PlaceFn): void {
  const rw = rm.maxX - rm.minX;
  const rd = rm.maxZ - rm.minZ;
  const cx = (rm.minX + rm.maxX) / 2;
  const cz = (rm.minZ + rm.maxZ) / 2;
  const rug = rng.pick(RUG_COLORS);
  const sofa = rng.pick(SOFA_COLORS);
  const bed = rng.pick(BED_COLORS);

  if (rm.kind === 'living') {
    place(rm, 'rug', cx, cz + 0.1, Math.min(2.8, rw * 0.56), Math.min(1.9, rd * 0.5), 0, false, undefined, rug);
    place(rm, 'sofa', rm.minX + 0.72, cz + 0.05, 2.0, 0.86, Math.PI / 2, true, 'Sofa', sofa, { role: 'leisure', dx: 1.05, dz: 0, yaw: Math.PI / 2 });
    place(rm, 'coffeeTable', rm.minX + 1.68, cz + 0.05, 0.65, 1.05, 0, true, 'Coffee Table');
    place(rm, 'tvConsole', rm.maxX - 0.55, cz + 0.05, 1.5, 0.42, -Math.PI / 2, true, 'TV Console');
    place(rm, 'floorLamp', rm.minX + 0.55, rm.maxZ - 0.55, 0.36, 0.36, 0, false, 'Floor Lamp');
    place(rm, 'plant', rm.maxX - 0.55, rm.minZ + 0.55, 0.42, 0.42, 0, false, 'Potted Plant');
    return;
  }

  if (rm.kind === 'kitchen') {
    const backZ = rm.minZ + 0.48;
    place(rm, 'kitchenCounter', rm.minX + 1.05, backZ, 1.4, 0.62, 0, true, 'Kitchen Sink & Counter', undefined, { role: 'eat', dx: 0, dz: 0.78, yaw: Math.PI });
    place(rm, 'stove', rm.minX + 2.15, backZ, 0.72, 0.62, 0, true, 'Gas Stove & Oven');
    place(rm, 'fridge', rm.maxX - 0.55, backZ + 0.06, 0.78, 0.74, 0, true, 'Refrigerator');
    if (rw > 3.6 && rd > 2.8) {
      place(rm, 'diningTable', cx + 0.15, rm.maxZ - 1.15, 1.28, 0.82, 0, true, 'Dining Table', undefined, { role: 'eat', dx: 0, dz: -0.78, yaw: 0 });
      place(rm, 'chair', cx + 0.15, rm.maxZ - 1.72, 0.44, 0.44, 0, false);
      place(rm, 'chair', cx + 0.15, rm.maxZ - 0.58, 0.44, 0.44, Math.PI, false);
    }
    return;
  }

  if (rm.kind === 'bedroom') {
    const single = rw < 3.4;
    const bw = single ? 1.15 : 1.68;
    place(rm, 'bed', cx - 0.1, rm.minZ + 1.15, bw, 2.02, 0, true, 'Bed', bed, { role: 'sleep', dx: bw * 0.5 + 0.42, dz: 0, yaw: -Math.PI / 2 });
    place(rm, 'rug', cx - 0.1, rm.minZ + 1.35, Math.min(2.4, rw * 0.7), 1.65, 0, false, undefined, rug);
    place(rm, 'nightstand', cx - 0.1 - bw / 2 - 0.34, rm.minZ + 0.45, 0.48, 0.44, 0, true, 'Nightstand');
    place(rm, 'wardrobe', rm.maxX - 0.48, rm.maxZ - 1.1, 1.2, 0.56, -Math.PI / 2, true, 'Wardrobe');
    if (rw >= 3.8 && rd >= 3.2) {
      place(rm, 'officeDesk', rm.minX + 0.62, rm.maxZ - 0.95, 1.15, 0.56, Math.PI / 2, true, 'Study Desk');
      place(rm, 'chair', rm.minX + 1.18, rm.maxZ - 0.95, 0.44, 0.44, -Math.PI / 2, false);
    }
    return;
  }

  // Bathroom
  place(rm, 'toilet', rm.minX + 0.52, rm.minZ + 0.58, 0.48, 0.68, 0, true, 'Toilet');
  place(rm, 'vanity', rm.maxX - 0.62, rm.minZ + 0.44, 0.86, 0.52, 0, true, 'Sink & Mirror');
  place(rm, 'shower', rm.maxX - 0.62, rm.maxZ - 0.62, 0.92, 0.92, 0, true, 'Shower Stall');
}
