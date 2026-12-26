// stadiumElevation.ts — Samples walkable concrete riser elevation across all 4 cricket stadium stands
import { STAND_SPECS } from './cricketConfig';

export function sampleStadiumStandY(x: number, z: number): number {
  for (const st of STAND_SPECS) {
    const dx = x - st.cx;
    const dz = z - st.cz;
    const c = Math.cos(-st.yaw);
    const s = Math.sin(-st.yaw);
    const lx = dx * c + dz * s;
    const lz = -dx * s + dz * c;
    if (Math.abs(lx) > st.span / 2 + 0.1) continue;
    const frontZ = st.rowDepth / 2 + 0.15;
    const backZ = -(st.rows - 0.5) * st.rowDepth - 0.15;
    if (lz <= frontZ && lz >= backZ) {
      const rowFloat = (st.rowDepth / 2 - lz) / st.rowDepth;
      const r = Math.max(0, Math.min(st.rows - 1, Math.floor(rowFloat)));
      return (r + 1) * st.stepH;
    }
  }
  return 0;
}
