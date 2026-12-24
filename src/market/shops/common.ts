/**
 * Things most shopfronts need: glazed fronts, rooms behind the glass, shutters, steps, railings, ceiling lights, traced signs.
 * A Bench wraps a Kit. Every height passed to it is above the court, whatever the shop's own floor height is.
 */
import { Matrix4, Path, Shape, type Vector2 } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { Kit, type Look, type P3, type Skin } from '../kit';
import type { Block, Design, Lamp, Prop, Shop } from '../shop';
import type { Area } from '../print';
import { rng } from '../../core/geom';

/** Outlines of sign lettering in marks/: shapes, each an outer loop then its holes, in millimetres. */
export type Outline = number[][][];
export type Move = (x: number, y: number) => [number, number];

/** Turns traced outlines into shapes. `move` can shift or stretch them. */
export const shapesOf = (o: Outline, move: Move = (x, y) => [x, y]): Shape[] => o.map((loops) => {
  const ring = <T extends Path>(p: T, l: number[]) => { for (let i = 0; i < l.length; i += 2) { const [x, y] = move(l[i] / 1000, l[i + 1] / 1000); if (i) p.lineTo(x, y); else p.moveTo(x, y); } p.closePath(); return p; };
  const s = ring(new Shape(), loops[0]); s.holes.push(...loops.slice(1).map((l) => ring(new Path(), l))); return s;
});
/** A shape through these corners. */
export const poly = (p: [number, number][]): Shape => { const s = new Shape(); p.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return s; };
/** Moves every point of a shape. */
export const bend = (s: Shape, f: (v: Vector2) => [number, number], n = 8): Shape => { const { shape, holes } = s.extractPoints(n), out = poly(shape.map(f)); out.holes.push(...holes.map((h) => { const q = new Path(); h.forEach((v, i) => { const [x, y] = f(v); if (i) q.lineTo(x, y); else q.moveTo(x, y); }); return q; })); return out; };

/** Lines for a design that has no front in the layout: from u0 v0 to u1 v1 in the market's own axes. */
export const line = (u0: number, v0: number, u1: number, v1: number): NonNullable<Design['at']> => {
  const c = Math.cos((15.2 * Math.PI) / 180), s = Math.sin((15.2 * Math.PI) / 180), X = (u: number, v: number): [number, number] => [u * c + v * s, u * s - v * c]; return { a: X(u0, v0), b: X(u1, v1) };
};

/** White-painted brick: the brick picture is orange, and a tint with more green than red tells the material to take its colour out first (SDA_PALE in render/materials.ts). */
export const WHITE_BRICK: Look = { tint: '#e3e8e3', gain: 2.6 };
/** Dusty red brick, as at SDA. The pink in the tint takes the orange out of the picture. */
export const RED_BRICK: Look = { tint: '#e6ccd8', gain: 1.15 };

const WARM: P3 = [1, 0.86, 0.68], COOL: P3 = [0.93, 0.97, 1];
export const LIGHT = { warm: WARM, cool: COOL };

export class Bench {
  readonly k = new Kit(); readonly props: Prop[] = []; readonly lamps: Lamp[] = []; readonly blocks: Block[] = []; readonly r: () => number;
  constructor(readonly base: number, seed = 31, private rects?: (name: string) => Area) { this.r = rng(seed); }
  h = (v: number) => v - this.base;
  done(): Shop { return { kit: this.k, props: this.props, lamps: this.lamps, blocks: this.blocks }; }
  pick<T>(a: T[]): T { return a[Math.floor(this.r() * a.length)]; }

  box(s: Skin, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, o: Look = {}) { this.k.box(s, x0, x1, this.h(y0), this.h(y1), z0, z1, { seg: 0.5, ...o }); }
  /** Painted plaster or concrete. Its paint takes about half the staining that metal and shutters do. */
  wall(tint: string, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, g: [number, number] = [0.35, 0.35], o: Look = {}) { this.box('plaster', x0, x1, y0, y1, z0, z1, { tint, bevel: 0.01, seg: 0.6, grime: [g[0] * 0.6, g[1] * 0.6], ...o }); }
  put(model: string, x: number, y: number, z: number, turn = 0, scale = 1, inside = false) { this.props.push({ model, x, y: this.h(y), z, turn, scale, inside }); }
  lamp(x: number, y: number, z: number, power: number, colour: P3 = WARM, down = false) { this.lamps.push({ at: [x, this.h(y), z], colour, power, down }); }
  /** Something you can't walk through. */
  solid(x0: number, x1: number, z0: number, z1: number, y1: number, y0 = 0) { this.blocks.push({ box: [x0, x1, z0, z1], y0: this.h(y0), y1: this.h(y1) }); }

  pane(x0: number, x1: number, y0: number, y1: number, z: number, film = 0) { this.k.sheet('glass', 1, 1, (u, v) => [x0 + (x1 - x0) * u, this.h(y0 + (y1 - y0) * v), z], { uv: (u, v) => [u, v], grime: [film, film] }); }
  /** A flat rectangle. */
  flat(s: Skin, x0: number, x1: number, y0: number, y1: number, z: number, o: Look & { m?: number } = {}) { const n = (l: number) => Math.max(1, Math.ceil(l / (o.seg ?? 0.6))); this.k.sheet(s, n(x1 - x0), n(y1 - y0), (u, v) => [x0 + (x1 - x0) * u, this.h(y0 + (y1 - y0) * v), z], { ...o, uv: (u, v) => [x0 + (x1 - x0) * u, y0 + (y1 - y0) * v] }); }
  /** A level surface seen from above, or from below with `under`. */
  level(s: Skin, x0: number, x1: number, z0: number, z1: number, y: number, o: Look & { under?: boolean } = {}) { const n = (l: number) => Math.max(1, Math.ceil(l / (o.seg ?? 0.5))); this.k.sheet(s, n(x1 - x0), n(z1 - z0), (u, v) => [x0 + (x1 - x0) * u, this.h(y), z0 + (z1 - z0) * v], { ...o, flip: !o.under, uv: (u, v) => [x0 + (x1 - x0) * u, z0 + (z1 - z0) * v] }); }

  /** Framed glass. `cols` and `rows` are the inside bars, in metres. */
  glazing(x0: number, x1: number, y0: number, y1: number, z: number, o: { tint?: string; w?: number; cols?: number[]; rows?: number[]; deep?: number; skin?: Skin; glass?: boolean } = {}) {
    const { tint = '#2a2a2b', w = 0.05, deep = 0.06, skin = 'paint' } = o, L: Look = { tint, bevel: 0.004, seg: 2 };
    for (const y of [y0, y1 - w]) this.box(skin, x0, x1, y, y + w, z - deep / 2, z + deep / 2, L);
    for (const x of [x0, x1 - w, ...(o.cols ?? []).map((c) => c - w / 2)]) this.box(skin, x, x + w, y0 + w, y1 - w, z - deep / 2, z + deep / 2, { ...L, skip: 'y-y+' });
    for (const y of o.rows ?? []) this.box(skin, x0 + w, x1 - w, y - w / 2, y + w / 2, z - deep / 2 + 0.004, z + deep / 2 - 0.004, { ...L, skip: 'x-x+' });
    if (o.glass !== false) this.pane(x0 + w, x1 - w, y0 + w, y1 - w, z);
  }
  /** A long upright pull handle. */
  handle(x: number, y0: number, y1: number, z: number, tint = '#c9c9c6') { this.k.tube('metal', [[x, this.h(y0), z], [x, this.h(y1), z]], 0.014, { tint, round: 8 }); for (const y of [y0 + 0.06, y1 - 0.06]) this.k.tube('metal', [[x, this.h(y), z], [x, this.h(y), z - 0.06]], 0.008, { tint, round: 5 }); }

  /** Floor, ceiling and three walls behind the glass. */
  room(x0: number, x1: number, y0: number, y1: number, back: number, front: number, o: { wall?: string; side?: string; floor?: string; ceil?: string; skin?: Skin; ground?: Skin } = {}) {
    const { wall = '#cfc4b0', side = wall, floor = '#8a7f72', ceil = '#d9d4c8', skin = 'plaster', ground = 'marble' } = o, d = front - back, n = (l: number) => Math.max(1, Math.ceil(l / 0.55));
    this.level(ground, x0, x1, back, front, y0 + 0.004, { tint: floor }); this.level('plaster', x0, x1, back, front, y1, { tint: ceil, under: true }); this.flat(skin, x0, x1, y0, y1, back, { tint: wall });
    this.k.sheet('plaster', n(d), n(y1 - y0), (u, v) => [x0, this.h(y0 + (y1 - y0) * v), front - d * u], { tint: side, uv: (u, v) => [d * u, (y1 - y0) * v] }); this.k.sheet('plaster', n(d), n(y1 - y0), (u, v) => [x1, this.h(y0 + (y1 - y0) * v), back + d * u], { tint: side, uv: (u, v) => [d * u, (y1 - y0) * v] });
  }
  /** A round light set into a ceiling. */
  downlight(x: number, y: number, z: number, power = 0.5, colour: P3 = WARM, R = 0.07, lit = '#ffe0b0') {
    this.k.turned('paint', x, this.h(y) - 0.012, z, [[R * 0.8, 0.004], [R, 0], [R * 1.15, 0.012]], { tint: '#e8e6e0', round: 14 }); this.k.turned('glow', x, this.h(y) - 0.008, z, [[0, 0], [R * 0.8, 0]], { tint: lit, gain: 2.6, round: 14 }); if (power) this.lamp(x, y - 0.03, z, power, colour, true);
  }
  /** A lit strip or panel. */
  tubeLight(x0: number, x1: number, y: number, z: number, power = 0.8, colour: P3 = COOL, wide = 0.05) { this.box('glow', x0, x1, y - 0.03, y, z - wide / 2, z + wide / 2, { tint: '#f4f8ff', gain: 2.4, bevel: 0, seg: 9 }); const n = Math.max(1, Math.round((x1 - x0) / 1.4)); for (let i = 0; i < n; i++) this.lamp(x0 + ((x1 - x0) * (i + 0.5)) / n, y - 0.05, z, power / n, colour); }

  /** A roller shutter in its rails. `y0` is the bottom edge, so a half-open one just ends higher. */
  shutter(x0: number, x1: number, y0: number, y1: number, z: number, tint = '#9b958b', g: [number, number] = [0.9, 0.4]) {
    this.k.sheet('shutter', Math.ceil((x1 - x0) / 0.6), Math.ceil((y1 - y0) / 0.5), (u, v) => [x0 + (x1 - x0) * u, this.h(y0 + (y1 - y0) * v), z], { tint, grime: g, uv: (u, v) => [x0 + (x1 - x0) * u, y0 + (y1 - y0) * v] });
    for (const x of [x0, x1 - 0.07]) this.box('metal', x, x + 0.07, y0, y1, z - 0.02, z + 0.05, { tint: '#6d6862', bevel: 0.006, seg: 1.5, grime: [0.8, 0.3] }); this.box('metal', x0 + 0.07, x1 - 0.07, y0, y0 + 0.09, z - 0.01, z + 0.03, { tint: '#7d776e', bevel: 0.008, seg: 2, grime: [0.9, 0.7] });
    for (const x of [x0 + (x1 - x0) * 0.28, x0 + (x1 - x0) * 0.72]) this.k.tube('metal', [[x - 0.06, this.h(y0 + 0.05), z + 0.03], [x - 0.05, this.h(y0 + 0.05), z + 0.06], [x + 0.05, this.h(y0 + 0.05), z + 0.06], [x + 0.06, this.h(y0 + 0.05), z + 0.03]], 0.007, { tint: '#4b4743', round: 5 });
  }

  /** Steps going down towards you from a floor whose edge is at `z`. Give the same numbers to the design's `steps`. */
  flight(x0: number, x1: number, z: number, top: number, n: number, tread: number, skin: Skin, o: Look & { nose?: string } = {}) {
    const rise = top / n; for (let i = 0; i < n; i++) { const y = top - rise * (i + 1), a = z + tread * i; if (i === n - 1) break; this.box(skin, x0, x1, 0, y, a - 0.02, a + tread, { bevel: 0.012, seg: 0.6, grime: [0.6, 0.35], skip: 'y-z-', ...o }); if (o.nose) this.box('paint', x0, x1, y - 0.03, y + 0.003, a + tread - 0.05, a + tread + 0.003, { tint: o.nose, seg: 2 }); }
  }
  /** Pipe railing through points on the ground, `h` high. Heights in the points are above the court. */
  railing(pts: P3[], o: { h?: number; tint?: string; bars?: number; R?: number; skin?: Skin; gap?: number; upright?: number } = {}) {
    const { h = 0.9, tint = '#c4c6c8', bars = 2, R = 0.022, skin = 'metal', gap = 1.2 } = o, P = pts.map(([x, y, z]): P3 => [x, this.h(y), z]);
    for (let b = 0; b < bars; b++) this.k.tube(skin, P.map(([x, y, z]): P3 => [x, y + h - (b * h * 0.8) / bars, z]), b ? R * 0.65 : R, { tint, round: 8 });
    P.slice(1).forEach((q, i) => { const p = P[i], l = Math.hypot(q[0] - p[0], q[2] - p[2]), post = (t: number, r: number, lo = 0) => { const x = p[0] + (q[0] - p[0]) * t, y = p[1] + (q[1] - p[1]) * t, z = p[2] + (q[2] - p[2]) * t; this.k.tube(skin, [[x, y + lo, z], [x, y + h, z]], r, { tint, round: 6 }); };
      const n = Math.max(1, Math.round(l / gap)); for (let j = i ? 1 : 0; j <= n; j++) post(j / n, R * 0.9); if (o.upright) for (let j = 1, m = Math.round(l / o.upright); j < m; j++) post(j / m, R * 0.45, 0.06);
      this.blocks.push({ box: [Math.min(p[0], q[0]) - 0.03, Math.max(p[0], q[0]) + 0.03, Math.min(p[2], q[2]) - 0.03, Math.max(p[2], q[2]) + 0.03], y0: Math.min(p[1], q[1]), y1: Math.max(p[1], q[1]) + h }); });
  }

  /** A traced sign as built-up letters standing on z. `move` works in heights above the court. */
  raised(o: Outline, z: number, depth: number, face: Look & { skin?: Skin }, rim: Look, move: Move = (x, y) => [x, y], round = 0) { this.k.solid(shapesOf(o, (x, y) => { const [a, b] = move(x, y); return [a, this.h(b)]; }), z, depth, face, rim, round); }
  /** Built-up words filling a box, in a given typeface. */
  words(text: string, x0: number, x1: number, y0: number, y1: number, z: number, depth: number, face: Look & { skin?: Skin }, rim: Look = face, font?: Font) { this.k.letters(text, x0, this.h(y0), z, x1 - x0, y1 - y0, depth, face, rim, font); }
  solids(shapes: Shape[], z: number, depth: number, face: Look & { skin?: Skin }, rim: Look = face, round = 0) { this.k.solid(shapes.map((s) => bend(s, (v) => [v.x, this.h(v.y)])), z, depth, face, rim, round); }

  /** A printed area by name, flat on z. */
  print(name: string, x0: number, x1: number, y0: number, y1: number, z: number, o: Look = {}) { this.k.panel(this.rects!(name), x0, x1, this.h(y0), this.h(y1), z, { seg: 1, ...o }); }
  /** A printed board with sides and a back. */
  board(name: string, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, edge = '#2a2a2b', o: Look = {}) { this.box('paint', x0, x1, y0, y1, z0, z1, { tint: edge, seg: 1.5, bevel: 0.004 }); this.print(name, x0 + 0.004, x1 - 0.004, y0 + 0.004, y1 - 0.004, z1 + 0.0015, o); }
  /** A printed disc. */
  disc(name: string, x: number, y: number, z: number, R: number, n = 40) { const q = this.rects!(name); this.k.sheet('print', n, 1, (u, v) => { const a = -u * Math.PI * 2; return [x + Math.cos(a) * R * v, this.h(y) + Math.sin(a) * R * v, z]; }, { uv: (u, v) => { const a = -u * Math.PI * 2; return [q[0] + q[2] * (0.5 + Math.cos(a) * v * 0.495), q[1] + q[3] * (0.5 + Math.sin(a) * v * 0.495)]; } }); }

  /** A printed area cut to an outline, given in metres. The print is stretched over the outline's bounding box. The outline must be visible all round from its middle. */
  cut(name: string, p: [number, number][], z: number, o: Look & { back?: boolean } = {}) {
    const q = this.rects!(name), xs = p.map((a) => a[0]), ys = p.map((a) => a[1]), [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)], cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, P = this.k;
    p.forEach((a, i) => { const c = p[(i + 1) % p.length], at = (u: number, v: number): [number, number] => [cx + (a[0] + (c[0] - a[0]) * u - cx) * v, cy + (a[1] + (c[1] - a[1]) * u - cy) * v], turn = (a[0] - cx) * (c[1] - cy) - (a[1] - cy) * (c[0] - cx) > 0; P.sheet('print', 1, 1, (u, v): P3 => { const [x, y] = at(u, 0.001 + 0.999 * v); return [x, this.h(y), z]; }, { ...o, flip: turn !== !!o.back, uv: (u, v) => { const [x, y] = at(u, v); return [q[0] + (q[2] * (x - x0)) / (x1 - x0), q[1] + (q[3] * (y - y0)) / (y1 - y0)]; } }); });
  }
  /** Slanting slats between two rails. `top` gives the height of the upper edge at x. */
  lattice(x0: number, x1: number, y0: number, top: (x: number) => number, z: number, tint: string, o: { pitch?: number; w?: number; lean?: number; rail?: number; deep?: number } = {}) {
    const { pitch = 0.135, w = 0.05, lean = 0.62, rail = 0.06, deep = 0.03 } = o; const P: [number, number][][] = [];
    for (let s = x0 - 1.6 * lean; s < x1; s += pitch) { let a = 0, e = 0, on = false; for (let t = 0; t <= 1.6; t += 0.02) { const x = s + t * lean, ok = x >= x0 && x <= x1 - w && y0 + t <= top(x); if (ok && !on) { a = t; on = true; } if (ok) e = t; } if (on && e - a > 0.03) P.push([[s + a * lean, y0 + a], [s + a * lean + w, y0 + a], [s + e * lean + w, y0 + e], [s + e * lean, y0 + e]]); }
    this.solids(P.map(poly), z - deep, deep, { tint }, { tint }); this.box('paint', x0, x1, y0 - rail / 2, y0 + rail / 2, z - 0.06, z + 0.012, { tint, seg: 1.5 });
    const xs = [x0]; for (let x = x0; x < x1; x += 0.05) if (Math.abs(top(x + 0.05) - top(x)) > 0.001 !== Math.abs(top(x) - top(x - 0.05)) > 0.001 && x > x0) xs.push(x); xs.push(x1);
    for (let i = 1; i < xs.length; i++) this.k.tube('paint', [[xs[i - 1], this.h(top(xs[i - 1])), z - 0.02], [xs[i], this.h(top(xs[i])), z - 0.02]], rail / 2, { tint, round: 6 }); for (const x of [x0, x1]) this.box('paint', x - rail / 2, x + rail / 2, y0, top(x), z - 0.06, z + 0.012, { tint, seg: 1.5 });
  }
  /** A white or clay pot with a palm in it. */
  palm(x: number, y: number, z: number, H = 0.34, R = 0.17, size = 0.6, tint = '#b04a34') { this.k.turned('plaster', x, this.h(y), z, [[R * 0.7, 0], [R * 0.95, H * 0.85], [R * 1.05, H * 0.86], [R * 1.05, H], [R * 0.9, H], [0, H * 0.92]], { tint, round: 18, grime: [0.6, 0.15] }); this.put('palm-small', x, y + H * 0.9, z, x * 3.7 + z, size); this.solid(x - R, x + R, z - R, z + R, y + H + 0.3); }
  /** A poster or price list on a dark backing. */
  poster(name: string, x0: number, x1: number, y0: number, y1: number, z: number, edge = '#1a1a1b') { this.box('paint', x0, x1, y0, y1, z, z + 0.02, { tint: edge, bevel: 0.003, seg: 2 }); this.print(name, x0 + 0.02, x1 - 0.02, y0 + 0.02, y1 - 0.02, z + 0.0215); }

  /** Shelves full of small packets and bottles, for shops you look into. */
  shelves(x0: number, x1: number, y0: number, y1: number, z: number, rows: number, tints: string[], o: { deep?: number; wood?: string; fill?: number; wide?: [number, number] } = {}) {
    const { deep = 0.3, wood = '#b9b2a4', fill = 0.92, wide = [0.07, 0.2] } = o, step = (y1 - y0) / rows;
    for (let i = 0; i < rows; i++) { const y = y0 + step * i; this.box('paint', x0, x1, y - 0.02, y, z, z + deep, { tint: wood, bevel: 0, seg: 2, skip: 'z-' });
      // Goods come in runs of the same thing: cartons with a label band, bottles with caps, and low stacks lying flat.
      for (let x = x0 + 0.02; x < x1 - wide[0];) {
        const w = Math.min(wide[0] + this.r() * (wide[1] - wide[0]) * 0.6, x1 - x - 0.01), run = 1 + Math.floor(this.r() * 3), tint = this.pick(tints), band = this.pick(['#efece2', '#f6f3ea', '#d9d2c0', '#2c3440', ...tints]), kind = this.r(), t = step * (0.42 + this.r() * 0.4), empty = this.r() > fill;
        for (let i = 0; i < run && x < x1 - w; i++, x += w) {
          if (empty) continue; const front = z + deep - 0.03 - this.r() * 0.05, a = x + 0.004, c = x + w - 0.006, h = t * (0.96 + this.r() * 0.06), L: Look = { tint, bevel: 0, seg: 2, skip: 'y-z-' };
          if (kind < 0.3 && w < 0.12) { const R = (c - a) / 2, m = (a + c) / 2; this.k.turned('paint', m, this.h(y), front - R, [[R, 0], [R, h * 0.66], [R * 0.45, h * 0.82], [R * 0.45, h * 0.9]], { tint, round: 8 }); this.k.turned('paint', m, this.h(y), front - R, [[R * 0.5, h * 0.88], [R * 0.5, h], [0, h]], { tint: band, round: 8 }); this.k.turned('paint', m, this.h(y), front - R, [[R * 1.02, h * 0.2], [R * 1.02, h * 0.5]], { tint: band, round: 8 }); }
          else if (kind < 0.5) { const n = 2 + Math.floor(this.r() * 3), q = Math.min(0.055, h / n); for (let j = 0; j < n; j++) { const o = (this.r() - 0.5) * 0.012; this.box('paint', a + o, c + o, y + j * q, y + (j + 1) * q - 0.003, z + 0.06, front - this.r() * 0.02, { ...L, tint: j % 2 ? tint : band }); } }
          else { this.box('paint', a, c, y, y + h, z + 0.04, front, L); this.flat('paint', a + 0.004, c - 0.004, y + h * 0.52, y + h * 0.84, front + 0.0015, { tint: band, seg: 2 }); this.flat('paint', a + (c - a) * 0.2, a + (c - a) * 0.8, y + h * 0.63, y + h * 0.7, front + 0.003, { tint: '#3a3a3c', seg: 2 }); }
        }
      } }
  }
  /** A run of upright concrete fins. */
  fins(x0: number, x1: number, n: number, y0: number, y1: number, z0: number, z1: number, tint: string, w = 0.09, turn = 0) { for (let i = 0; i <= n; i++) this.k.move(x0 + ((x1 - x0) * i) / n, 0, (z0 + z1) / 2, () => this.wall(tint, -w / 2, w / 2, y0, y1, (z0 - z1) / 2, (z1 - z0) / 2, [0.5, 0.35], { skip: 'z-' }), turn); }
  /** A window with a dark or curtained room behind it. */
  window(x0: number, x1: number, y0: number, y1: number, z: number, o: { tint?: string; cols?: number; rows?: number[]; behind?: string; curtain?: string; sill?: string; lit?: number; deep?: number } = {}) {
    const { tint = '#e4e2dc', cols = 2, behind = '#1c1d1f', deep = 0.12 } = o, zg = z - deep;
    this.glazing(x0, x1, y0, y1, zg, { tint, w: 0.045, cols: Array.from({ length: cols - 1 }, (_, i) => x0 + ((x1 - x0) * (i + 1)) / cols), rows: o.rows });
    this.flat('paint', x0 - 0.5, x1 + 0.5, y0 - 0.4, y1 + 0.9, zg - 0.35, { tint: behind, seg: 3 }); if (o.curtain) { const n = Math.round((x1 - x0) / 0.13), open = Math.floor(this.r() * n * 0.4); this.k.sheet('fabric', n * 2, 1, (u, v) => { const w = u * (1 - open / n); return [x0 + (x1 - x0) * w, this.h(y0 + (y1 - y0) * v), zg - 0.14 + 0.025 * Math.sin(u * n * 3.1)]; }, { tint: o.curtain, uv: (u, v) => [u * (x1 - x0), v * (y1 - y0)] }); }
    for (const [a, b, c, d] of [[x0 - 0.01, x0, y0, y1], [x1, x1 + 0.01, y0, y1]]) this.box('plaster', a, b, c, d, zg - 0.1, z, { tint: o.sill ?? '#cfcabd', bevel: 0, seg: 2 }); if (o.sill) this.wall(o.sill, x0 - 0.05, x1 + 0.05, y0 - 0.06, y0, zg, z + 0.06, [0.8, 0.6]);
    if (o.lit) this.lamp((x0 + x1) / 2, y1 - 0.2, zg - 0.2, o.lit);
  }
  /** Loose cables along a wall. */
  cables(x0: number, x1: number, y: number, z: number, n = 3) { for (let i = 0; i < n; i++) this.k.wire([x0 + this.r() * 0.2, this.h(y + this.r() * 0.15), z + i * 0.012], [x1 - this.r() * 0.2, this.h(y + this.r() * 0.15), z + i * 0.012], 0.03 + this.r() * 0.1, 0.005 + this.r() * 0.004, this.pick(['#15161a', '#3a3d42', '#b9b5aa'])); }
  /** A drain or water pipe down a wall. */
  pipe(x: number, y0: number, y1: number, z: number, R = 0.045, tint = '#8f8b82') { this.k.tube('paint', [[x, this.h(y0), z], [x, this.h(y1), z]], R, { tint, round: 10 }); for (let y = y0 + 0.8; y < y1; y += 1.6) this.k.turned('paint', x, this.h(y), z, [[R * 1.25, 0], [R * 1.25, 0.06]], { tint, round: 10 }); }

  /** A cane, metal or wicker chair and a small round table. */
  chair(x: number, y: number, z: number, turn: number, tint = '#1b1a19', seat = tint) { this.k.move(x, this.h(y), z, () => { const L: Look = { tint, round: 5 } as Look; for (const [a, b] of [[-0.2, 0.2], [0.2, 0.2]]) this.k.tube('paint', [[a, 0, b + 0.03], [a, 0.44, b - 0.02]], 0.013, L); for (const a of [-0.2, 0.2]) this.k.tube('paint', [[a, 0, -0.24], [a, 0.44, -0.18], [a * 0.95, 0.84, -0.27]], 0.013, L); this.k.box('paint', -0.22, 0.22, 0.42, 0.46, -0.2, 0.21, { tint: seat, bevel: 0.015, seg: 1 }); this.k.sheet('paint', 6, 2, (u, v) => [-0.2 + 0.4 * u, 0.55 + 0.3 * v, -0.2 - 0.06 * v - 0.05 * Math.sin(u * Math.PI)], { tint: seat, both: true }); }, turn); }
  table(x: number, y: number, z: number, R = 0.33, top = '#6b4a30', leg = '#1b1a19', H = 0.74) { this.k.turned('paint', x, this.h(y), z, [[R * 0.62, 0], [R * 0.62, 0.015], [0.03, 0.04], [0.025, H - 0.03]], { tint: leg, round: 14 }); this.k.turned('veneer', x, this.h(y) + H - 0.03, z, [[0, 0], [R, 0], [R, 0.03], [0, 0.03]], { tint: top, round: 24 }); }
  /** Turned so its top faces you: used for round boards and badges. */
  drum(x: number, y: number, z: number, R: number, depth: number, tint: string, skin: Skin = 'paint', round = 40) { this.k.at(new Matrix4().makeTranslation(x, this.h(y), z).multiply(new Matrix4().makeRotationX(Math.PI / 2)), () => this.k.turned(skin, 0, 0, 0, [[R, 0], [R, depth], [0, depth]], { tint, round })); }
}

/** Floors to stand on: a raised terrace from z0 to z1 and the steps down from it, matching Bench.flight. Use these rather than a design's `steps` where the terrace is under a metre deep. */
export const terrace = (x0: number, x1: number, z0: number, z1: number, top: number, n = 1, tread = 0.3, s0 = x0, s1 = x1): NonNullable<Design['floors']> => [{ box: [x0, x1, z0, z1], y: top, surface: 'tile' as const }, ...Array.from({ length: n - 1 }, (_, i) => ({ box: [s0, s1, z1 + tread * i, z1 + tread * (i + 1)] as [number, number, number, number], y: top - (top / n) * (i + 1), surface: 'tile' as const }))];

/** A shop's print sheet: names, places in pixels, and how to look one up. */
export const sheetOf = <K extends string>(N: number, at: Record<K, Area>) => (name: string): Area => { const q = at[name as K]; if (!q) throw new Error(`No print called ${name}`); const p = 1.5, [x, y, w, h] = q; return [(x + p) / N, 1 - (y + h - p) / N, (w - 2 * p) / N, (h - 2 * p) / N]; };
