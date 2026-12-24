import { isTree } from '../props/dressing';
import type { Built } from '../world/build';
import { areaPoly, type V2 } from '../core/layout';

const SCALE = 2.4, SIZE = 190;

/** North-up map with a separate drawing for each level. */
export class Minimap {
  private c: CanvasRenderingContext2D; private level: Record<'top' | 'below', HTMLCanvasElement>;
  private ox: number; private oz: number;
  constructor(readonly canvas: HTMLCanvasElement, built: Built) {
    canvas.width = canvas.height = SIZE * 2; this.c = canvas.getContext('2d')!;
    const [x0, z0, x1, z1] = built.layout.bounds; this.ox = x0 - 10; this.oz = z0 - 10;
    const draw = (paint: (fill: (p: V2[], c: string) => void) => void) => {
      const k = document.createElement('canvas'); k.width = (x1 - x0 + 20) * SCALE * 2; k.height = (z1 - z0 + 20) * SCALE * 2;
      const g = k.getContext('2d')!;
      paint((p, colour) => { g.beginPath(); p.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo']((x - this.ox) * SCALE * 2, (z - this.oz) * SCALE * 2)); g.closePath(); g.fillStyle = colour; g.fill(); });
      return k;
    };
    const l = built.layout;
    this.level = {
      top: draw((fill) => {
        for (const f of built.floors) if (!f.down && f.y > -1) fill(f.poly, f.walk ? '#efe3c8' : '#8b8d92');
        for (const b of l.blocks) fill(areaPoly(b), '#c98a63');
        for (const t of built.dressing.greens) { if (!isTree(t.kind)) continue; const [x, , z] = t.at, r = 2 * (t.scale ?? 1); fill(Array.from({ length: 12 }, (_, i) => [x + r * Math.cos((i * Math.PI) / 6), z + r * Math.sin((i * Math.PI) / 6)] as V2), '#86a45a'); }
        for (const s of built.openings) fill(s.poly, '#2d5f73');
      }),
      below: draw((fill) => {
        for (const f of built.floors) if (!f.down && f.y > -1) fill(f.poly, f.walk ? '#4b5358' : '#3b4247');
        for (const f of built.floors) if (!f.down && f.y < -1) fill(f.poly, '#cfe9f0');
        for (const s of built.openings) fill(s.poly, '#8fc3d4');
      }),
    };
  }
  draw(x: number, y: number, z: number, yaw: number) {
    const { c } = this, half = SIZE, img = y < -1.5 ? this.level.below : this.level.top;
    c.fillStyle = y < -1.5 ? '#2a3034' : '#b9c39a'; c.fillRect(0, 0, SIZE * 2, SIZE * 2);
    c.drawImage(img, half - (x - this.ox) * SCALE * 2, half - (z - this.oz) * SCALE * 2);
    c.save(); c.translate(half, half); c.rotate(-yaw); c.beginPath(); c.moveTo(0, -17); c.lineTo(11, 13); c.lineTo(0, 7); c.lineTo(-11, 13); c.closePath();
    c.fillStyle = '#c5301c'; c.strokeStyle = '#fff'; c.lineWidth = 4; c.stroke(); c.fill(); c.restore();
    c.fillStyle = y < -1.5 ? '#fff' : '#33302c'; c.font = '600 22px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText('N', half, 28);
  }
}
