// mapLabelHelper.ts — Screen-space label collision guard and haloed text helper for crisp cartographic labels
export interface Rect2D {
  x: number;
  y: number;
  w: number;
  h: number;
}

export class LabelPlacer {
  private readonly boxes: Rect2D[] = [];

  public reset(): void {
    this.boxes.length = 0;
  }

  public tryPlace(
    ctx: CanvasRenderingContext2D,
    text: string,
    x: number,
    y: number,
    font: string,
    fill: string,
    halo: string,
    haloWidth = 3.2,
    pad = 3,
    angle = 0,
  ): boolean {
    ctx.save();
    ctx.font = font;
    const w = ctx.measureText(text).width + pad * 2;
    const sizeMatch = /(\d+(?:\.\d+)?)px/.exec(font);
    const h = (sizeMatch ? Number(sizeMatch[1]) : 11) + pad * 2;
    const rect: Rect2D = Math.abs(angle) > 0.7
      ? { x: x - h / 2, y: y - w / 2, w: h, h: w }
      : { x: x - w / 2, y: y - h / 2, w, h };

    for (let i = 0; i < this.boxes.length; i++) {
      const b = this.boxes[i];
      if (rect.x < b.x + b.w && rect.x + rect.w > b.x && rect.y < b.y + b.h && rect.y + rect.h > b.y) {
        ctx.restore();
        return false;
      }
    }
    this.boxes.push(rect);

    ctx.translate(x, y);
    if (angle !== 0) ctx.rotate(angle);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.miterLimit = 2;
    ctx.strokeStyle = halo;
    ctx.lineWidth = haloWidth;
    ctx.strokeText(text, 0, 0);
    ctx.fillStyle = fill;
    ctx.fillText(text, 0, 0);
    ctx.restore();
    return true;
  }
}
