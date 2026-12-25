// minimap.ts — Fast 2D canvas minimap renderer for roads, parks, market, yards, 33 buildings, doors, and citizens
import { EAST_PARK_BOUNDS, MARKET_BOUNDS, PWD_YARD_BOUNDS, VMC_PARKING_BOUNDS } from './townExpansionConfig';
import type { BuildingCategory, TownPlan } from './types';

function catColor(cat: BuildingCategory): string {
  if (cat === 'home') return '#c98863';
  if (cat === 'shop') return '#d45b4a';
  if (cat === 'bank') return '#c7a455';
  if (cat === 'school') return '#7391ab';
  if (cat === 'hospital') return '#5ba8b8';
  if (cat === 'office') return '#59748c';
  if (cat === 'industrial') return '#9c8365';
  if (cat === 'municipal') return '#2d7a8a';
  return '#d6ad3c';
}

export function drawMinimap(
  canvas: HTMLCanvasElement,
  plan: TownPlan,
  px: number,
  pz: number,
  yaw: number,
  npcs?: Array<{ x: number; z: number; locationKind: 'exterior' | 'interior' }>,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Subtle dark slate backing
  ctx.fillStyle = '#243025';
  ctx.fillRect(0, 0, w, h);

  const b = plan.bounds;
  const spanX = b.maxX - b.minX;
  const spanZ = b.maxZ - b.minZ;
  const scale = Math.min((w - 8) / spanX, (h - 8) / spanZ);
  const offX = (w - spanX * scale) / 2;
  const offZ = (h - spanZ * scale) / 2;
  const mx = (x: number) => offX + (x - b.minX) * scale;
  const mz = (z: number) => offZ + (z - b.minZ) * scale;

  // Town Park
  ctx.fillStyle = '#365836';
  ctx.fillRect(mx(plan.park.minX), mz(plan.park.minZ), (plan.park.maxX - plan.park.minX) * scale, (plan.park.maxZ - plan.park.minZ) * scale);
  ctx.fillStyle = '#3f7c91';
  ctx.beginPath();
  ctx.arc(mx(plan.park.pondX), mz(plan.park.pondZ), plan.park.pondR * scale, 0, Math.PI * 2);
  ctx.fill();

  // Central Square
  ctx.fillStyle = '#737067';
  ctx.fillRect(mx(plan.square.minX), mz(plan.square.minZ), (plan.square.maxX - plan.square.minX) * scale, (plan.square.maxZ - plan.square.minZ) * scale);
  ctx.fillStyle = '#4e9cb0';
  ctx.beginPath();
  ctx.arc(mx(0), mz(0), plan.square.fountainR * scale, 0, Math.PI * 2);
  ctx.fill();

  // Gas Plant Yard
  ctx.fillStyle = '#494e52';
  ctx.fillRect(mx(plan.yard.minX), mz(plan.yard.minZ), (plan.yard.maxX - plan.yard.minX) * scale, (plan.yard.maxZ - plan.yard.minZ) * scale);
  ctx.strokeStyle = '#d4a336';
  ctx.lineWidth = 1;
  ctx.strokeRect(mx(plan.yard.minX), mz(plan.yard.minZ), (plan.yard.maxX - plan.yard.minX) * scale, (plan.yard.maxZ - plan.yard.minZ) * scale);

  // Expansion zones: East Park, Market Plaza, PWD Yard, VMC Parking
  const drawZone = (z: { minX: number; maxX: number; minZ: number; maxZ: number }, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(mx(z.minX), mz(z.minZ), (z.maxX - z.minX) * scale, (z.maxZ - z.minZ) * scale);
  };
  drawZone(EAST_PARK_BOUNDS, '#365836');
  drawZone(MARKET_BOUNDS, '#7c7263');
  drawZone(PWD_YARD_BOUNDS, '#555a5e');
  drawZone(VMC_PARKING_BOUNDS, '#444a50');

  // Roads
  ctx.fillStyle = '#3a4046';
  for (const r of plan.roads) {
    if (r.axis === 'h') {
      ctx.fillRect(mx(r.start), mz(r.coord - r.width / 2), (r.end - r.start) * scale, r.width * scale);
    } else {
      ctx.fillRect(mx(r.coord - r.width / 2), mz(r.start), r.width * scale, (r.end - r.start) * scale);
    }
  }

  // Buildings & door ticks
  for (const bl of plan.buildings) {
    ctx.fillStyle = catColor(bl.category);
    ctx.fillRect(mx(bl.minX), mz(bl.minZ), (bl.maxX - bl.minX) * scale, (bl.maxZ - bl.minZ) * scale);
    ctx.fillStyle = '#f8f5ec';
    ctx.fillRect(mx(bl.door.x) - 1.2, mz(bl.door.z) - 1.2, 2.4, 2.4);
  }

  // Outdoor citizens
  if (npcs) {
    ctx.fillStyle = '#7ad4c8';
    for (let i = 0; i < npcs.length; i++) {
      const n = npcs[i];
      if (n.locationKind !== 'exterior') continue;
      ctx.fillRect(mx(n.x) - 1.2, mz(n.z) - 1.2, 2.4, 2.4);
    }
  }

  // Player heading wedge + marker
  const sx = mx(px);
  const sz = mz(pz);
  const fx = -Math.sin(yaw);
  const fz = -Math.cos(yaw);
  const angle = Math.atan2(fz, fx);
  ctx.fillStyle = 'rgba(255, 224, 130, 0.28)';
  ctx.beginPath();
  ctx.moveTo(sx, sz);
  ctx.arc(sx, sz, 11, angle - 0.55, angle + 0.55);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ffe082';
  ctx.strokeStyle = '#181c20';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(sx, sz, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}
