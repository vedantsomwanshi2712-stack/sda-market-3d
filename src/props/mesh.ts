/** The buffer all plants are written into. Every plant uses one material, so any mix of them draws together. */
import { BufferAttribute, BufferGeometry, Color, Vector3 } from 'three';

/** Places on the shared leaf sheet, in pixels: left, top, width, height. Painted by tools/props/atlas.py. */
export const CELL = {
  fig: [[0, 0, 512, 512], [512, 0, 512, 512], [1024, 0, 512, 512]], fresh: [[1536, 0, 512, 512]], neem: [[0, 512, 512, 512], [512, 512, 512, 512]], kikar: [[1024, 512, 512, 512], [1536, 512, 512, 512]],
  small: [[0, 1024, 512, 512], [512, 1024, 512, 512]], croton: [[1536, 1536, 512, 512]], tuft: [[1024, 1792, 512, 256]], palm: [[1024, 1024, 1024, 512]], banana: [[0, 1536, 1024, 256]],
  strap: [[0, 1792, 512, 128]], wine: [[512, 1792, 512, 128]], lime: [[0, 1920, 512, 128]], dieffen: [[1024, 1536, 512, 256]],
} satisfies Record<string, number[][]>;
export type Leaf = keyof typeof CELL;
const SHEET = 2048, PLAIN: [number, number] = [768 / SHEET, 1 - 1984 / SHEET];
/** What a vertex belongs to: a leaf from the sheet, photographed bark, or plain colour. */
export const LEAF = 0, BARK = 1, PLAINLY = 2;

export class Buf {
  pos: number[] = []; nor: number[] = []; uv: number[] = []; col: number[] = []; aux: number[] = []; idx: number[] = [];
  get count() { return this.pos.length / 3; }
  vert(p: Vector3, n: Vector3, u: number, v: number, c: Color, shade: number, kind: number, bu = 0, bv = 0, flex = 0): number {
    this.pos.push(p.x, p.y, p.z); this.nor.push(n.x, n.y, n.z); this.uv.push(...(kind === LEAF ? [u, v] : PLAIN)); this.col.push(c.r * shade, c.g * shade, c.b * shade); this.aux.push(bu, bv, kind, flex); return this.count - 1;
  }
  quad(a: number, b: number, c: number, d: number) { this.idx.push(a, b, c, a, c, d); }
  geometry(): BufferGeometry {
    const g = new BufferGeometry(), f = (a: number[], n: number) => new BufferAttribute(new Float32Array(a), n);
    g.setAttribute('position', f(this.pos, 3)); g.setAttribute('normal', f(this.nor, 3)); g.setAttribute('uv', f(this.uv, 2)); g.setAttribute('color', f(this.col, 3)); g.setAttribute('aux', f(this.aux, 4));
    g.setIndex(new BufferAttribute(new Uint32Array(this.idx), 1)); return g;
  }
}
/** A point on a leaf picture: `a` across and `b` up, both 0 to 1. */
export const onSheet = ([x, y, w, h]: number[], a: number, b: number): [number, number] => [(x + 1 + (w - 2) * a) / SHEET, 1 - (y + h - 1 - (h - 2) * b) / SHEET];

const UP = new Vector3(0, 1, 0);
export const v3 = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
/** Any direction at right angles to d. */
export function side(d: Vector3): Vector3 { return v3().crossVectors(d, Math.abs(d.y) > 0.93 ? v3(1, 0, 0) : UP).normalize(); }

export interface TubeLook { flex?: number[]; lump?: (angle: number, y: number) => number; shade?: (y: number) => number; cap?: boolean }
/** A round stem or branch. `lump` roughens thick trunks; `kind` picks bark or plain colour. */
export function tube(b: Buf, pts: Vector3[], radii: number[], round: number, c: Color, kind: number, o: TubeLook = {}) {
  let up = side(pts[1].clone().sub(pts[0]).normalize()), run = 0, last: number[] = []; const wraps = Math.max(1, Math.round((radii[0] * 6.28) / 0.9));
  pts.forEach((p, i) => {
    const t = pts[Math.min(pts.length - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize(), s = v3().crossVectors(t, up).normalize(); up = v3().crossVectors(s, t).normalize(); if (i) run += p.distanceTo(pts[i - 1]);
    const ids: number[] = [];
    for (let k = 0; k <= round; k++) {
      const a = (k / round) * Math.PI * 2, d = s.clone().multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a)), lump = o.lump ? o.lump(a, p.y) : 1, r = radii[i] * lump, n = d.clone();
      // The light has to follow the ridges, not just the outline.
      if (o.lump) n.addScaledVector(s, (Math.sin(a) * (o.lump(a + 0.05, p.y) - o.lump(a - 0.05, p.y))) / 0.1 / lump).addScaledVector(up, (-Math.cos(a) * (o.lump(a + 0.05, p.y) - o.lump(a - 0.05, p.y))) / 0.1 / lump).normalize();
      ids.push(b.vert(p.clone().addScaledVector(d, r), n, 0, 0, c, o.shade ? o.shade(p.y) : 1, kind, (k / round) * wraps, run / 0.9, o.flex ? o.flex[i] : 0));
    }
    if (i) for (let k = 0; k < round; k++) b.quad(last[k], last[k + 1], ids[k + 1], ids[k]);
    last = ids;
  });
  if (o.cap) { const m = b.vert(pts[pts.length - 1], UP, 0, 0, c, 1, kind); for (let k = 0; k < round; k++) b.idx.push(last[k], last[k + 1], m); }
}

export interface BladeLook { shade?: number; flex?: number; /** Turns the leaf about its own length. */ twist?: number }
/** A leaf or frond lying along x on the sheet, bent along a curve, with its two halves folded up or down. */
export function blade(b: Buf, cell: number[], spine: (t: number) => Vector3, width: number, fold: number, n: number, c: Color, o: BladeLook = {}) {
  let last: number[] = []; const e = 0.01;
  for (let i = 0; i <= n; i++) {
    const t = i / n, p = spine(t), f = spine(Math.min(1, t + e)).sub(spine(Math.max(0, t - e))).normalize(), s = side(f), up = v3().crossVectors(s, f); if (o.twist) { s.applyAxisAngle(f, o.twist); up.applyAxisAngle(f, o.twist); }
    const flex = (o.flex ?? 0) * t * t, shade = (o.shade ?? 1) * (0.72 + 0.28 * Math.min(1, t * 2.5)), ids: number[] = [];
    for (const k of [-1, 0, 1]) {
      const q = p.clone().addScaledVector(s, ((k * width) / 2) * Math.cos(fold)).addScaledVector(up, ((Math.abs(k) * width) / 2) * Math.sin(fold)), nn = up.clone().multiplyScalar(Math.cos(fold)).addScaledVector(s, -k * Math.sin(fold)).normalize();
      ids.push(b.vert(q, nn, ...onSheet(cell, t, 0.5 - k * 0.5), c, shade, LEAF, 0, 0, flex));
    }
    if (i) { b.quad(last[0], last[1], ids[1], ids[0]); b.quad(last[1], last[2], ids[2], ids[1]); }
    last = ids;
  }
}

/** One twig picture standing on `at` and pointing along `dir`. `round` is the way that part of the crown faces. */
export function twig(b: Buf, cell: number[], at: Vector3, dir: Vector3, face: Vector3, size: number, round: Vector3, c: Color, shade: number, flex: number, bend: boolean) {
  const s = v3().crossVectors(dir, face).normalize(), n = v3().crossVectors(s, dir).normalize(), wide = (size * cell[2]) / cell[3], N = round.clone().multiplyScalar(0.8).addScaledVector(n, n.dot(round) < 0 ? -0.35 : 0.35).normalize(), rows = bend ? 2 : 1; let last: number[] = [];
  for (let i = 0; i <= rows; i++) {
    const t = i / rows, p = at.clone().addScaledVector(dir, size * (t - 0.04)).addScaledVector(n, bend ? -size * 0.16 * t * t : 0), ids: number[] = [];
    for (const k of [0, 1]) ids.push(b.vert(p.clone().addScaledVector(s, wide * (k - 0.5)), N, ...onSheet(cell, k, t), c, shade * (0.88 + 0.12 * t), LEAF, 0, 0, flex * (0.4 + 0.6 * t)));
    if (i) b.quad(last[0], last[1], ids[1], ids[0]); last = ids;
  }
}
