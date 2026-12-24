import type { Built, Floor, Prism, Ramp, Stair } from './build';
import type { Surface } from '../core/layout';
import { bbox, inPoly, nearestOnPoly } from '../core/geom';
import { WALK } from '../core/config';

export interface Ground { y: number; glide: number; surface: Surface; stair?: Stair; s: number; tread: number; walk: boolean }

const CELL = 2;
class Grid<T> {
  private cells = new Map<number, T[]>();
  private key(i: number, j: number) { return (i + 5000) * 10000 + (j + 5000); }
  add(b: number[], pad: number, item: T) {
    for (let i = Math.floor((b[0] - pad) / CELL); i <= Math.floor((b[2] + pad) / CELL); i++)
      for (let j = Math.floor((b[1] - pad) / CELL); j <= Math.floor((b[3] + pad) / CELL); j++) {
        const k = this.key(i, j), c = this.cells.get(k);
        if (c) c.push(item); else this.cells.set(k, [item]);
      }
  }
  at(x: number, z: number): T[] { return this.cells.get(this.key(Math.floor(x / CELL), Math.floor(z / CELL))) ?? []; }
}

export class Collision {
  private solids = new Grid<Prism>();
  private floors = new Grid<Floor>();
  private ramps = new Grid<Ramp>();
  private stairs = new Grid<Stair>();

  constructor(readonly built: Built) {
    for (const p of built.prisms) if (p.solid) this.solids.add(bbox(p.poly), 0.6, p);
    for (const f of built.floors) if (!f.down) this.floors.add(bbox(f.poly), 0, f);
    for (const r of built.ramps) this.ramps.add(bbox(r.poly), 0.1, r);
    for (const s of built.stairs) this.stairs.add(bbox(s.poly), 3.2, s);
  }

  /** The highest thing you could stand on from height `fromY`. Handles two levels at one map position. */
  ground(x: number, z: number, fromY: number): Ground | null {
    const top = fromY + WALK.maxStepUp + 1e-6;
    let best: Ground | null = null, lid = Infinity;
    for (const f of this.floors.at(x, z)) {
      if (f.y > top && f.y < lid && inPoly(x, z, f.poly) && !f.holes.some((h) => inPoly(x, z, h))) lid = f.y;
      if (f.y > top || (best && f.y <= best.y) || !inPoly(x, z, f.poly) || f.holes.some((h) => inPoly(x, z, h))) continue;
      best = { y: f.y, glide: f.y, surface: f.surface, s: 0, tread: -1, walk: f.walk };
    }
    for (const r of this.ramps.at(x, z)) {
      const y = r.y(x, z);
      if (y > top && y < lid && inPoly(x, z, r.poly)) lid = y;
      if (y > top || (best && y <= best.y) || !inPoly(x, z, r.poly)) continue;
      best = { y, glide: y, surface: r.def.surface as Surface, s: 0, tread: -1, walk: true };
    }
    for (const st of this.stairs.at(x, z)) {
      const [s, v] = st.local(x, z);
      if (Math.abs(v) > st.def.width / 2 + 0.01 || s < -st.def.tread / 2 || s > st.length + st.def.tread / 2) continue;
      if (s >= -0.001 && s <= st.length + 0.001) {
        const a = st.at(s);
        if (a.y <= top && (!best || a.y > best.y)) best = { y: a.y, glide: st.glide(s), surface: st.def.surface as Surface, stair: st, s, tread: a.tread, walk: true };
      } else if (best && !best.stair) {
        // Half a tread before the first step and after the last, the eyes already follow the slope.
        const g = st.glide(s);
        if (Math.abs(g - best.y) <= st.def.riser) best.glide = g;
      }
    }
    // A deck or ramp too high to step onto is solid from below: nobody walks in underneath it.
    if (best && lid - best.y < WALK.height) return null;
    if (best && best.surface !== 'tile' && !best.stair) for (const p of this.built.patches) if (inPoly(x, z, p.poly)) { best.surface = p.surface; break; }
    return best;
  }

  private hits(p: Prism, y: number) { return p.y0 < y + WALK.height && p.y1 > y + WALK.maxStepUp; }

  /** Moves a circle out of anything solid. Returns null when there is no room. */
  resolve(x: number, z: number, y: number, r: number = WALK.radius): [number, number] | null {
    for (let pass = 0; pass < 6; pass++) {
      let moved = false;
      for (const p of this.solids.at(x, z)) {
        if (!this.hits(p, y)) continue;
        const n = nearestOnPoly(x, z, p.poly);
        const depth = n.inside ? r + n.d : r - n.d;
        if (depth <= 1e-5) continue;
        const k = (n.inside ? -1 : 1) / (n.d || 1);
        const nx = n.d ? (x - n.x) * k : 1, nz = n.d ? (z - n.z) * k : 0;
        x += nx * depth; z += nz * depth; moved = true;
      }
      if (!moved) return [x, z];
    }
    return this.depth(x, z, y, r) < 1e-3 ? [x, z] : null;
  }

  /** How far the circle overlaps the worst solid. Zero means clear. */
  depth(x: number, z: number, y: number, r: number = WALK.radius): number {
    let worst = 0;
    for (const p of this.solids.at(x, z)) {
      if (!this.hits(p, y)) continue;
      const n = nearestOnPoly(x, z, p.poly);
      worst = Math.max(worst, n.inside ? r + n.d : r - n.d);
    }
    return worst;
  }

  /** Whether a camera would be inside, or right up against, something at this point. */
  cameraBlocked(x: number, y: number, z: number, r: number): boolean {
    for (const p of this.solids.at(x, z)) {
      if (p.y0 > y + r || p.y1 < y - r) continue;
      const n = nearestOnPoly(x, z, p.poly);
      if (n.inside || n.d < r) return true;
    }
    for (const p of this.built.layout.passages) if (y > p.y + p.height - r && y < 0.2 && inPoly(x, z, p.poly as [number, number][])) return true;
    const g = this.ground(x, z, y + 0.3);
    return !!g && g.y + r > y;
  }

  /** The next step edge ahead when walking in direction (dx, dz): distance to it, or null. */
  nextFlight(x: number, z: number, y: number, dx: number, dz: number, reach: number): number | null {
    let best: number | null = null;
    for (const st of this.stairs.at(x, z)) this.edge(st, x, z, y, dx, dz, reach, (d) => { if (best === null || d < best) best = d; });
    return best;
  }
  private edge(st: Stair, x: number, z: number, y: number, dx: number, dz: number, reach: number, found: (d: number) => void) {
    const [s, v] = st.local(x, z), along = dx * st.dir[0] + dz * st.dir[1];
    if (Math.abs(v) > st.def.width / 2 || Math.abs(along) < 0.7) return;
    for (const f of st.flights) {
      const down = along > 0, d = down ? f.s0 - s : s - (f.s0 + f.run);
      const level = down ? f.y0 : f.y0 - f.n * st.def.riser;
      if (d >= 0 && d < reach && Math.abs(level - y) < 0.05) found(d / Math.abs(along));
    }
  }
}
