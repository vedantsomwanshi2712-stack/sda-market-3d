/**
 * Builds ground, walls, steps and metalwork out of blocks with softened edges, pipes and flat faces, collected per surface.
 * No three.js here: the robot walker runs it too, for the solid shapes. Sizes in metres.
 * Every piece is made in a local frame: a runs along the frame's heading, c to the right of it, y up.
 */
import type { V2 } from '../core/layout';
import { headingDir, rng, signedArea } from '../core/geom';

/** What a surface is made of. The look of each is in surfaces.ts. */
export type Skin = 'road' | 'tar' | 'cement' | 'slab' | 'paver' | 'sett' | 'brickpave' | 'kota' | 'chequer' | 'granite' | 'glaze' | 'rubble' | 'plaster' | 'brick' | 'soil' | 'litter' | 'paint' | 'metal' | 'mark' | 'glow' | 'pane';
export type P3 = [number, number, number];
export interface Part { pos: number[]; nor: number[]; uv: number[]; col: number[]; aux: number[]; idx: number[] }
export interface Solid { poly: V2[]; y0: number; y1: number }
export interface Finish {
  tint?: string; /** Width of the softened edge. */ bevel?: number;
  /** How worn the paint is, 0 to 1. */ wear?: number; /** Dirt at the bottom and the top, 0 to 1. */ grime?: number | [number, number];
  /** Leaves out faces: any of a- a+ y- y+ c- c+. */ skip?: string; /** Turns the picture a quarter turn. */ turn?: boolean; /** Slides the picture, so repeated pieces differ. */ shift?: V2;
}

const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), known = new Map<string, P3>();
function colour(hex = '#ffffff'): P3 { let c = known.get(hex); if (!c) { const v = parseInt(hex.slice(1), 16); known.set(hex, (c = [lin((v >> 16) / 255), lin(((v >> 8) & 255) / 255), lin((v & 255) / 255)])); } return c; }
const sub = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a: P3, b: P3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: P3): P3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

export class Mason {
  readonly parts = new Map<Skin, Part>(); readonly solids: Solid[] = []; readonly r = rng(17);
  private ox = 0; private oz = 0; private oy = 0; private d: V2 = [1, 0];

  part(s: Skin): Part { let p = this.parts.get(s); if (!p) this.parts.set(s, (p = { pos: [], nor: [], uv: [], col: [], aux: [], idx: [] })); return p; }
  /** Works in a new frame: x, z of its middle, the compass heading of its a direction, and its height. */
  frame(x: number, z: number, heading: number, make: () => void, y = 0) { const old = [this.ox, this.oz, this.oy, this.d] as const; [this.ox, this.oz, this.oy, this.d] = [x, z, y, headingDir(heading)]; make(); [this.ox, this.oz, this.oy, this.d] = old as [number, number, number, V2]; }
  /** Local a, c to world x, z. */
  world(a: number, c: number): V2 { return [this.ox + this.d[0] * a - this.d[1] * c, this.oz + this.d[1] * a + this.d[0] * c]; }

  private v(p: Part, at: P3, n: P3, uv: V2, tint: P3, wear: number, grime: number): number {
    const [x, z] = this.world(at[0], at[2]); p.pos.push(x, this.oy + at[1], z); p.nor.push(this.d[0] * n[0] - this.d[1] * n[2], n[1], this.d[1] * n[0] + this.d[0] * n[2]);
    p.uv.push(uv[0], uv[1]); p.col.push(...tint); p.aux.push(wear, grime); return p.pos.length / 3 - 1;
  }
  /** A flat face through its corners in order, turned to look along `n` if given. */
  face(s: Skin, q: P3[], o: Finish & { n?: P3; uv?: V2[]; normals?: P3[] } = {}) {
    let n = unit(cross(sub(q[1], q[0]), sub(q[2], q[0]))); const want = o.n ?? n, flip = dot(n, want) < 0; if (flip) n = [-n[0], -n[1], -n[2]];
    const p = this.part(s), t = colour(o.tint), g = typeof o.grime === 'number' ? [o.grime, o.grime] : (o.grime ?? [0, 0]), lo = Math.min(...q.map((c) => c[1])), hi = Math.max(...q.map((c) => c[1])), [sx, sy] = o.shift ?? [0, 0];
    const main = Math.abs(n[1]) > 0.7 ? 1 : Math.abs(n[0]) > Math.abs(n[2]) ? 0 : 2;
    const ids = q.map((c, i) => { let uv: V2 = o.uv?.[i] ?? (main === 1 ? [c[0], c[2]] : main === 0 ? [c[2], c[1]] : [c[0], c[1]]); if (o.turn) uv = [uv[1], uv[0]]; return this.v(p, c, o.normals?.[i] ?? n, [uv[0] + sx, uv[1] + sy], t, o.wear ?? 0, hi - lo < 1e-4 ? g[0] : g[0] + ((g[1] - g[0]) * (c[1] - lo)) / (hi - lo)); });
    for (let k = 2; k < ids.length; k++) if (flip) p.idx.push(ids[0], ids[k], ids[k - 1]); else p.idx.push(ids[0], ids[k - 1], ids[k]);
  }

  /** A block from a0 to a1, y0 to y1, c0 to c1. */
  box(s: Skin, a0: number, a1: number, y0: number, y1: number, c0: number, c1: number, o: Finish = {}) {
    const lo: P3 = [a0, y0, c0], hi: P3 = [a1, y1, c1], b = Math.min(o.bevel ?? 0, (a1 - a0) * 0.45, (y1 - y0) * 0.45, (c1 - c0) * 0.45), skip = o.skip ?? '', gone = (i: number, k: number) => skip.includes('ayc'[i] + (k > 0 ? '+' : '-'));
    const g = typeof o.grime === 'number' ? [o.grime, o.grime] : (o.grime ?? [0, 0]), at = (y: number) => g[0] + ((g[1] - g[0]) * (y - y0)) / (y1 - y0 || 1), f = (q: P3[], n: P3, uvAxis: number) => { const ys = q.map((c) => c[1]); this.face(s, q, { ...o, n, grime: [at(Math.min(...ys)), at(Math.max(...ys))], uv: q.map((c): V2 => (uvAxis === 1 ? [c[0], c[2]] : uvAxis === 0 ? [c[2], c[1]] : [c[0], c[1]])) }); };
    for (const i of [0, 1, 2]) for (const k of [-1, 1]) {
      if (gone(i, k)) continue; const j = (i + 1) % 3, l = (i + 2) % 3, n: P3 = [0, 0, 0]; n[i] = k; const bj = [gone(j, -1) ? 0 : b, gone(j, 1) ? 0 : b], bl = [gone(l, -1) ? 0 : b, gone(l, 1) ? 0 : b];
      const c = (sj: number, sl: number): P3 => { const q: P3 = [0, 0, 0]; q[i] = k > 0 ? hi[i] : lo[i]; q[j] = sj ? hi[j] - bj[1] : lo[j] + bj[0]; q[l] = sl ? hi[l] - bl[1] : lo[l] + bl[0]; return q; }; f([c(0, 0), c(1, 0), c(1, 1), c(0, 1)], n, i);
      if (!b) continue;
      for (const m of [-1, 1]) { if (gone(j, m)) continue; const e = (end: number, side: boolean): P3 => { const q: P3 = [0, 0, 0]; q[l] = end ? hi[l] - bl[1] : lo[l] + bl[0]; q[i] = k > 0 ? hi[i] - (side ? b : 0) : lo[i] + (side ? b : 0); q[j] = m > 0 ? hi[j] - (side ? 0 : b) : lo[j] + (side ? 0 : b); return q; }, nn: P3 = [0, 0, 0]; nn[i] = k * 0.707; nn[j] = m * 0.707; f([e(0, false), e(1, false), e(1, true), e(0, true)], nn, i); }
    }
    if (b) for (const ka of [-1, 1]) for (const ky of [-1, 1]) for (const kc of [-1, 1]) { if (gone(0, ka) || gone(1, ky) || gone(2, kc)) continue; const A = ka > 0 ? a1 : a0, Y = ky > 0 ? y1 : y0, C = kc > 0 ? c1 : c0; f([[A, Y - ky * b, C - kc * b], [A - ka * b, Y, C - kc * b], [A - ka * b, Y - ky * b, C]], [ka * 0.577, ky * 0.577, kc * 0.577], 2); }
  }
  /** A block with solid sides, for walking into. */
  hard(s: Skin, a0: number, a1: number, y0: number, y1: number, c0: number, c1: number, o: Finish = {}) { this.box(s, a0, a1, y0, y1, c0, c1, o); this.solid(a0, a1, y0, y1, c0, c1); }
  solid(a0: number, a1: number, y0: number, y1: number, c0: number, c1: number) { this.solids.push({ poly: [this.world(a0, c0), this.world(a1, c0), this.world(a1, c1), this.world(a0, c1)], y0: this.oy + y0, y1: this.oy + y1 }); }

  /** Upright faces round an outline, with an optional softened top edge. The top itself is a flat floor drawn elsewhere, unless `top` is set. */
  skirt(s: Skin, poly: V2[], y0: number, y1: number, o: Finish & { edges?: number[]; inward?: boolean } = {}) {
    const n = poly.length, sign = (signedArea(poly) > 0 ? 1 : -1) * (o.inward ? -1 : 1);
    for (let i = 0; i < n; i++) {
      if (o.edges && !o.edges.includes(i)) continue; const p = poly[i], q = poly[(i + 1) % n], len = Math.hypot(q[0] - p[0], q[1] - p[1]); if (len < 1e-3) continue; const nx = (sign * (q[1] - p[1])) / len, nz = (-sign * (q[0] - p[0])) / len, cuts = Math.max(1, Math.ceil(len / 3));
      for (let k = 0; k < cuts; k++) { const A = k / cuts, B = (k + 1) / cuts, P = (t: number, y: number): P3 => [p[0] + (q[0] - p[0]) * t, y, p[1] + (q[1] - p[1]) * t]; this.face(s, [P(A, y0), P(B, y0), P(B, y1), P(A, y1)], { ...o, n: [nx, 0, nz], uv: [[A * len, y0], [B * len, y0], [B * len, y1], [A * len, y1]] }); }
    }
  }

  /** A pipe through points [a, y, c]. */
  tube(s: Skin, points: P3[], radius: number, o: Finish & { round?: number; cap?: boolean } = {}) {
    const p = this.part(s), n = o.round ?? 6, t0 = colour(o.tint), g = typeof o.grime === 'number' ? o.grime : (o.grime?.[0] ?? 0); let run = 0, last: number[] = [], up: P3 = Math.abs(unit(sub(points[1], points[0]))[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    points.forEach((q, i) => {
      const t = unit(sub(points[Math.min(points.length - 1, i + 1)], points[Math.max(0, i - 1)])), side = unit(cross(t, up)); up = unit(cross(side, t)); if (i) run += Math.hypot(...sub(q, points[i - 1])); const ids: number[] = [];
      for (let k = 0; k <= n; k++) { const w = (k / n) * Math.PI * 2, d: P3 = [0, 1, 2].map((j) => side[j] * Math.cos(w) + up[j] * Math.sin(w)) as P3; ids.push(this.v(p, [q[0] + d[0] * radius, q[1] + d[1] * radius, q[2] + d[2] * radius], d, [(k / n) * radius * 6.28, run], t0, o.wear ?? 0, g)); }
      if (i) for (let k = 0; k < n; k++) p.idx.push(last[k], last[k + 1], ids[k + 1], last[k], ids[k + 1], ids[k]); last = ids;
      if (o.cap && (i === 0 || i === points.length - 1)) { const d = i ? 1 : -1, cn: P3 = [t[0] * d, t[1] * d, t[2] * d], c = this.v(p, q, cn, [0, 0], t0, o.wear ?? 0, g), rim = Array.from({ length: n + 1 }, (_, k) => { const w = (k / n) * Math.PI * 2; return this.v(p, [0, 1, 2].map((j) => q[j] + (side[j] * Math.cos(w) + up[j] * Math.sin(w)) * radius) as P3, cn, [0, 0], t0, o.wear ?? 0, g); }); for (let k = 0; k < n; k++) if (d > 0) p.idx.push(c, rim[k], rim[k + 1]); else p.idx.push(c, rim[k + 1], rim[k]); }
    });
  }
  get triangles() { let n = 0; for (const p of this.parts.values()) n += p.idx.length / 3; return n; }
}
