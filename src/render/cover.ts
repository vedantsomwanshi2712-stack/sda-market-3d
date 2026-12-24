/**
 * Works out what can't be seen: things wholly behind one building, and things on the other side of the ground from you (the underpass while
 * you are up top, the market while you are down there). Always errs towards "can be seen".
 */
import { Box3, Vector3 } from 'three';
import { inPoly, signedArea } from '../core/geom';
import type { V2 } from '../core/layout';

/** How far you may walk before it has to be worked out again. Buildings count as this much smaller, so nothing can pop up late. */
export const STRIDE = 0.25;
interface Wall { nx: number; nz: number; d: number }

const convex = (p: V2[]) => { const s = Math.sign(signedArea(p)); return p.every((a, i) => { const b = p[(i + 1) % p.length], c = p[(i + 2) % p.length]; return ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])) * s > -0.05; }); };
/** The largest outline without inward corners that fits inside this one, using its own corners. */
export function core(p: V2[]): V2[] {
  if (convex(p)) return p; let best: V2[] = [], most = 0;
  for (let mask = 1; mask < 1 << p.length; mask++) {
    const q = p.filter((_, i) => mask & (1 << i)); if (q.length < 3 || !convex(q)) continue; const area = Math.abs(signedArea(q)); if (area <= most) continue;
    // Points along each side, pulled a little inwards, must all be inside the real outline.
    const cx = q.reduce((n, v) => n + v[0], 0) / q.length, cz = q.reduce((n, v) => n + v[1], 0) / q.length;
    if (q.every((a, i) => { const b = q[(i + 1) % q.length]; return Array.from({ length: 41 }, (_, k) => k / 40).every((t) => { const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, l = Math.hypot(cx - x, cz - z); return inPoly(x + ((cx - x) / l) * 0.08, z + ((cz - z) / l) * 0.08, p); }); })) { best = q; most = area; }
  }
  return best;
}
/** The tightest outline round all the points without inward corners. */
function hull(p: V2[]): V2[] {
  const s = [...p].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (q: V2[]) => { const h: V2[] = []; for (const c of q) { while (h.length > 1 && (h[h.length - 1][0] - h[h.length - 2][0]) * (c[1] - h[h.length - 2][1]) - (h[h.length - 1][1] - h[h.length - 2][1]) * (c[0] - h[h.length - 2][0]) <= 0) h.pop(); h.push(c); } h.pop(); return h; };
  return [...half(s), ...half([...s].reverse())];
}
const walls = (p: V2[], inset: number): Wall[] => { const s = signedArea(p) > 0 ? 1 : -1; return p.map((a, i) => { const b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (s * (b[1] - a[1])) / l, nz = (-s * (b[0] - a[0])) / l; return { nx, nz, d: nx * a[0] + nz * a[1] - inset }; }); };

export class Cover {
  private eye = new Vector3(0, 1e6, 0); private solid: { walls: Wall[]; top: number }[]; private holes: V2[][];
  /** Set while pictures are taken from somewhere other than your eyes. */ off = false;
  /** Set while you are inside a room: answers whether something out there shows through its door or windows. */ glimpse: ((eye: Vector3, b: Box3) => boolean) | null = null;

  constructor(blocks: { poly: V2[]; height: number }[], openings: V2[][]) {
    // Two that stand flush in a row hide more together than one by one.
    const rows = blocks.flatMap((a, i) => blocks.slice(i + 1).flatMap((b) => { const both = hull([...a.poly, ...b.poly]); return Math.abs(signedArea(both)) < (Math.abs(signedArea(a.poly)) + Math.abs(signedArea(b.poly))) * 1.004 ? [{ poly: both, height: Math.min(a.height, b.height) }] : []; }));
    this.solid = [...blocks, ...rows].map((b) => ({ poly: core(b.poly), top: b.height - 0.1 })).filter((b) => b.poly.length > 2).map((b) => ({ walls: walls(b.poly, STRIDE + 0.05), top: b.top }));
    // Openings count as a little larger than they are.
    this.holes = openings.map((p) => { const c = p.reduce((a, v) => [a[0] + v[0] / p.length, a[1] + v[1] / p.length], [0, 0]); return p.map(([x, z]): V2 => { const l = Math.hypot(x - c[0], z - c[1]); return [x + ((x - c[0]) / l) * 1.2, z + ((z - c[1]) / l) * 1.2]; }); });
  }
  /** Call when the eye has moved; answers true if things need asking again. */
  look(eye: Vector3): boolean { if (this.eye.distanceToSquared(eye) < STRIDE * STRIDE) return false; this.eye.copy(eye); return true; }

  hides(b: Box3): boolean {
    const e = this.eye; if (b.containsPoint(e)) return false; if (this.glimpse && !this.glimpse(e, b)) return true;
    if ((e.y > 0.3 && b.max.y < -0.35) || (e.y < -0.6 && b.min.y > -0.3)) if (!this.holes.some((h) => this.through(h, b))) return true;
    return this.solid.some((s) => this.behind(s, b));
  }
  /** All eight corners behind the same solid means everything between them is too. */
  private behind({ walls, top }: { walls: Wall[]; top: number }, b: Box3): boolean {
    const e = this.eye; if (e.y < top && walls.every((w) => w.nx * e.x + w.nz * e.z < w.d)) return false; // from inside, the building hides nothing
    for (let k = 0; k < 8; k++) {
      const dx = (k & 1 ? b.min.x : b.max.x) - e.x, dy = (k & 2 ? b.min.y : b.max.y) - e.y, dz = (k & 4 ? b.min.z : b.max.z) - e.z; let t0 = 0, t1 = 1;
      for (const w of walls) { const a = w.nx * e.x + w.nz * e.z - w.d, c = w.nx * dx + w.nz * dz; if (Math.abs(c) < 1e-9) { if (a > 0) return false; } else if (c > 0) t1 = Math.min(t1, -a / c); else t0 = Math.max(t0, -a / c); if (t0 >= t1) return false; }
      // Between the ground and the roof.
      const y0 = e.y + dy * t0, y1 = e.y + dy * t1; if (Math.min(y0, y1) > top || Math.max(y0, y1) < 0) return false;
    }
    return true;
  }
  /** Whether any of the box might show through a hole in the ground. */
  private through(hole: V2[], b: Box3): boolean {
    const e = this.eye, h = Math.abs(e.y), up = e.y < 0 ? 1 : -1, s = signedArea(hole) > 0 ? 1 : -1;
    return hole.every((a, i) => {
      const c = hole[(i + 1) % hole.length], nx = s * (c[1] - a[1]), nz = -s * (c[0] - a[0]);
      // Sight lines from the eye through this edge of the hole spread out with height; is anything on the inner side?
      for (let k = 0; k < 8; k++) { const f = ((k & 2 ? b.min.y : b.max.y) - e.y) * up / h, x = k & 1 ? b.min.x : b.max.x, z = k & 4 ? b.min.z : b.max.z; if (f <= 0) return true; if (nx * (x - e.x - (a[0] - e.x) * f) + nz * (z - e.z - (a[1] - e.z) * f) < 0) return true; }
      return false;
    });
  }
}
