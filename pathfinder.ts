// pathfinder.ts — Deterministic 2D grid BFS pathfinder for door reachability checks and walkTo()
import { isPointBlocked, PLAYER_RADIUS } from './collision';
import { CONNECTED_WORLD_BOUNDS } from './imperialConfig';
import type { TownPlan } from './types';

export interface NavGrid {
  step: number;
  minX: number;
  minZ: number;
  cols: number;
  rows: number;
  blocked: Uint8Array;
}

export function buildNavGrid(plan: TownPlan, step = 1.6): NavGrid {
  const b = CONNECTED_WORLD_BOUNDS;
  const minX = b.minX;
  const minZ = b.minZ;
  const cols = Math.ceil((b.maxX - minX) / step);
  const rows = Math.ceil((b.maxZ - minZ) / step);
  const blocked = new Uint8Array(cols * rows);
  for (let r = 0; r < rows; r++) {
    const wz = minZ + (r + 0.5) * step;
    for (let c = 0; c < cols; c++) {
      const wx = minX + (c + 0.5) * step;
      if (isPointBlocked(plan, wx, wz, PLAYER_RADIUS + 0.14)) {
        blocked[r * cols + c] = 1;
      }
    }
  }
  return { step, minX, minZ, cols, rows, blocked };
}

function toCell(grid: NavGrid, x: number, z: number): [number, number] {
  const c = Math.max(0, Math.min(grid.cols - 1, Math.floor((x - grid.minX) / grid.step)));
  const r = Math.max(0, Math.min(grid.rows - 1, Math.floor((z - grid.minZ) / grid.step)));
  return [c, r];
}

function nearestOpen(grid: NavGrid, c: number, r: number): number {
  const startIdx = r * grid.cols + c;
  if (!grid.blocked[startIdx]) return startIdx;
  for (let rad = 1; rad <= 4; rad++) {
    for (let dr = -rad; dr <= rad; dr++) {
      for (let dc = -rad; dc <= rad; dc++) {
        const nc = c + dc;
        const nr = r + dr;
        if (nc < 0 || nc >= grid.cols || nr < 0 || nr >= grid.rows) continue;
        const idx = nr * grid.cols + nc;
        if (!grid.blocked[idx]) return idx;
      }
    }
  }
  return -1;
}

export function findPath(
  grid: NavGrid,
  sx: number,
  sz: number,
  tx: number,
  tz: number,
): Array<{ x: number; z: number }> | null {
  const [sc, sr] = toCell(grid, sx, sz);
  const [tc, tr] = toCell(grid, tx, tz);
  const start = nearestOpen(grid, sc, sr);
  const goal = nearestOpen(grid, tc, tr);
  if (start < 0 || goal < 0) return null;
  if (start === goal) return [{ x: tx, z: tz }];

  const total = grid.cols * grid.rows;
  const parent = new Int32Array(total).fill(-1);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;
  queue[tail++] = start;
  parent[start] = start;

  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];
  let found = false;
  while (head < tail) {
    const cur = queue[head++];
    if (cur === goal) { found = true; break; }
    const cr = Math.floor(cur / grid.cols);
    const cc = cur - cr * grid.cols;
    for (const [dc, dr] of dirs) {
      const nc = cc + dc;
      const nr = cr + dr;
      if (nc < 0 || nc >= grid.cols || nr < 0 || nr >= grid.rows) continue;
      const next = nr * grid.cols + nc;
      if (parent[next] !== -1 || grid.blocked[next]) continue;
      if (dc !== 0 && dr !== 0) {
        if (grid.blocked[cr * grid.cols + nc] || grid.blocked[nr * grid.cols + cc]) continue;
      }
      parent[next] = cur;
      queue[tail++] = next;
    }
  }
  if (!found) return null;

  const pts: Array<{ x: number; z: number }> = [];
  let cur = goal;
  while (cur !== start) {
    const r = Math.floor(cur / grid.cols);
    const c = cur - r * grid.cols;
    pts.push({ x: grid.minX + (c + 0.5) * grid.step, z: grid.minZ + (r + 0.5) * grid.step });
    cur = parent[cur];
  }
  pts.reverse();
  pts[pts.length - 1] = { x: tx, z: tz };
  return pts;
}
