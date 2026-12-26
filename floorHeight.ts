// floorHeight.ts — Multi-floor coordinate transforms, stair & stadium stand elevation sampling, and 3D room/wall collision
import { floorTopY } from './buildingMetrics';
import { sampleStadiumStandY } from './stadiumElevation';
import type { BuildingInteriorData, RoomData, WallSegData } from './interiorTypes';
import type { BuildingData, TownPlan } from './types';

export function worldToLocal(b: BuildingData, wx: number, wz: number): [number, number] {
  const dx = wx - b.x;
  const dz = wz - b.z;
  const c = Math.cos(-b.rotY);
  const s = Math.sin(-b.rotY);
  return [dx * c + dz * s, -dx * s + dz * c];
}

export function findContainingBuilding(plan: TownPlan, x: number, z: number): BuildingData | null {
  for (const b of plan.buildings) {
    if (b.collapsed) continue;
    if (x >= b.minX - 0.08 && x <= b.maxX + 0.08 && z >= b.minZ - 0.08 && z <= b.maxZ + 0.08) return b;
  }
  return null;
}

export function sampleFloorY(plan: TownPlan, x: number, z: number, currentY: number): { y: number; floor: number; building: BuildingData | null } {
  const b = findContainingBuilding(plan, x, z);
  if (!b || !b.interiorData) return { y: sampleStadiumStandY(x, z), floor: 0, building: null };
  const [lx, lz] = worldToLocal(b, x, z);
  const idata = b.interiorData;

  for (const st of idata.stairs) {
    if (lx >= st.minX - 0.12 && lx <= st.maxX + 0.12 && lz >= st.minZ - 0.12 && lz <= st.maxZ + 0.12) {
      const t = Math.max(0, Math.min(1, (lz - st.lowZ) / (st.highZ - st.lowZ)));
      const sy = st.yBottom + t * (st.yTop - st.yBottom);
      if (Math.abs(currentY - sy) < 1.55) {
        return { y: sy, floor: Math.min(b.floors - 1, Math.floor((sy + 0.45) / b.floorHeight)), building: b };
      }
    }
  }

  const estFloor = Math.max(0, Math.min(b.floors - 1, Math.round(currentY / b.floorHeight)));
  return { y: floorTopY(estFloor, b.floorHeight), floor: estFloor, building: b };
}

export function getActiveRoom(b: BuildingData | null, x: number, z: number, floor: number): RoomData | null {
  if (!b?.interiorData) return null;
  const [lx, lz] = worldToLocal(b, x, z);
  for (const rm of b.interiorData.rooms) {
    if (rm.floor === floor && lx >= rm.minX && lx <= rm.maxX && lz >= rm.minZ && lz <= rm.maxZ) return rm;
  }
  return null;
}

function pushFromWall(
  lx: number,
  lz: number,
  w: WallSegData,
  r: number,
  floor: number,
  idata: BuildingInteriorData,
): [number, number, boolean] {
  const dx = w.x2 - w.x1;
  const dz = w.z2 - w.z1;
  const len = Math.hypot(dx, dz);
  if (len < 0.01) return [lx, lz, false];
  const ux = dx / len;
  const uz = dz / len;
  const cx = (w.x1 + w.x2) / 2;
  const cz = (w.z1 + w.z2) / 2;
  const relX = lx - cx;
  const relZ = lz - cz;
  const along = relX * ux + relZ * uz;
  const perp = -relX * uz + relZ * ux;
  const minDist = w.thickness / 2 + r;
  if (Math.abs(along) > len / 2 + r * 0.4 || Math.abs(perp) >= minDist) return [lx, lz, false];

  // Allow passage through open doorways on the current floor
  for (const op of w.openings) {
    if (op.kind !== 'door') continue;
    const isThisFloor = w.floor === -1 ? floor === 0 : w.floor === floor;
    if (!isThisFloor) continue;
    if (Math.abs(along - op.offset) <= op.width / 2 - r * 0.5) {
      const door = idata.doors.find(
        (d) => (d.isExterior ? w.isExterior : d.floor === floor) && Math.hypot(d.localX - (cx + ux * op.offset), d.localZ - (cz + uz * op.offset)) < 0.4,
      );
      if (!door || door.broken || door.isOpen || door.openProgress > 0.65) return [lx, lz, false];
    }
  }

  const sign = perp >= 0 ? 1 : -1;
  const push = minDist - Math.abs(perp);
  return [lx - uz * sign * push, lz + ux * sign * push, true];
}

export function resolveBuildingInteriorCollision(
  b: BuildingData,
  wx: number,
  wz: number,
  floor: number,
  radius: number,
): { x: number; z: number; collided: boolean } {
  const idata = b.interiorData;
  if (!idata || b.collapsed) return { x: wx, z: wz, collided: false };
  let [lx, lz] = worldToLocal(b, wx, wz);
  let collided = false;
  const fCols = idata.furnitureColliders;
  for (let pass = 0; pass < 3; pass++) {
    for (const w of idata.walls) {
      if (w.floor !== -1 && w.floor !== floor) continue;
      const [nx, nz, hit] = pushFromWall(lx, lz, w, radius, floor, idata);
      if (hit) { lx = nx; lz = nz; collided = true; }
    }
    if (fCols) {
      for (const box of fCols) {
        if (box.floor !== floor) continue;
        const cx = Math.max(box.minX, Math.min(lx, box.maxX));
        const cz = Math.max(box.minZ, Math.min(lz, box.maxZ));
        const dx = lx - cx; const dz = lz - cz;
        const dSq = dx * dx + dz * dz;
        if (dSq < radius * radius) {
          collided = true;
          if (dSq > 1e-8) {
            const d = Math.sqrt(dSq); const push = radius - d;
            lx += (dx / d) * push; lz += (dz / d) * push;
          } else {
            const m = Math.min(lx - box.minX, box.maxX - lx, lz - box.minZ, box.maxZ - lz);
            if (m === lx - box.minX) lx = box.minX - radius;
            else if (m === box.maxX - lx) lx = box.maxX + radius;
            else if (m === lz - box.minZ) lz = box.minZ - radius;
            else lz = box.maxZ + radius;
          }
        }
      }
    }
  }
  const c = Math.cos(b.rotY);
  const s = Math.sin(b.rotY);
  return { x: b.x + lx * c + lz * s, z: b.z - lx * s + lz * c, collided };
}
