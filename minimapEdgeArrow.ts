// minimapEdgeArrow.ts — Draws a crisp perimeter arrow pointing toward an off-screen city on the zoomed minimap
export function drawCityEdgeArrow(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  px: number,
  pz: number,
  targetX: number,
  targetZ: number,
  label: string,
  mx: (x: number) => number,
  mz: (z: number) => number,
): void {
  const tx = mx(targetX);
  const tz = mz(targetZ);
  if (tx >= 8 && tx <= w - 8 && tz >= 8 && tz <= h - 8) return;
  const cx = w / 2;
  const cy = h / 2;
  const dx = targetX - px;
  const dz = targetZ - pz;
  const distM = Math.round(Math.hypot(dx, dz));
  const ang = Math.atan2(dz, dx);
  const padX = cx - 12;
  const padY = cy - 12;
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  const t = Math.min(Math.abs(c) > 1e-4 ? padX / Math.abs(c) : 1e9, Math.abs(s) > 1e-4 ? padY / Math.abs(s) : 1e9);
  const ex = cx + c * t;
  const ey = cy + s * t;

  ctx.save();
  ctx.translate(ex, ey);
  ctx.rotate(ang);
  ctx.fillStyle = '#d97706';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(6.5, 0);
  ctx.lineTo(-4.5, -4.5);
  ctx.lineTo(-2.5, 0);
  ctx.lineTo(-4.5, 4.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  const lx = Math.max(24, Math.min(w - 24, ex - c * 22));
  const ly = Math.max(10, Math.min(h - 6, ey - s * 14));
  ctx.fillStyle = 'rgba(255,255,255,0.86)';
  ctx.fillRect(lx - 22, ly - 6.5, 44, 10.5);
  ctx.fillStyle = '#1f2937';
  ctx.font = '700 6.8px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${label} ${distM}m`, lx, ly + 1.5);
}
