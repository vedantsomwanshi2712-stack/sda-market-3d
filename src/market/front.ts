/** Building blocks shared by the north side fronts: arcades, glazing, shutters, shop rooms and the concrete window walls of the upper floors. */
import { Matrix4 } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { Kit, type Look, type P3, type Skin } from './kit';
import { bush, pot } from './parts';
import type { Area } from './print';
import type { Block, Lamp, Prop, Shop } from './shop';
import { rng } from '../core/geom';

export const WARM: P3 = [1, 0.82, 0.6], COOL: P3 = [0.92, 0.96, 1], SOFT: P3 = [1, 0.91, 0.78];
export type Span = [number, number];
export { uv } from './uv';

/** Painted walls here are pale with thin streaks, so they take about half the staining that metal and shutters do. */
const stain = ([low, high]: Span): Span => [low * 0.55, high * 0.55];

export class Front {
  readonly k = new Kit(); readonly props: Prop[] = []; readonly lamps: Lamp[] = []; readonly blocks: Block[] = []; readonly r: () => number;
  /** `base` is the shop floor above the court. All heights given to this class are above the court. */
  constructor(readonly base: number, seed = 9) { this.r = rng(seed); }
  h = (y: number) => y - this.base;
  pick = <T>(list: T[]) => list[Math.floor(this.r() * list.length)];
  done = (): Shop => ({ kit: this.k, props: this.props, lamps: this.lamps, blocks: this.blocks });

  box(s: Skin, [x0, x1]: Span, [y0, y1]: Span, [z0, z1]: Span, o: Look = {}) { this.k.box(s, x0, x1, this.h(y0), this.h(y1), z0, z1, o); }
  /** Painted wall or beam. */
  wall(tint: string, x: Span, y: Span, z: Span, grime: Span = [0.4, 0.4], o: Look = {}) { this.box('plaster', x, y, z, { tint, bevel: 0.01, seg: 0.5, grime: stain(grime), ...o }); }
  /** A flat sheet facing you, cheaper than a box. */
  flat(s: Skin, [x0, x1]: Span, [y0, y1]: Span, z: number, o: Look & { cell?: number } = {}) { const c = o.cell ?? 0.6; this.k.sheet(s, Math.max(1, Math.ceil((x1 - x0) / c)), Math.max(1, Math.ceil((y1 - y0) / c)), (u, v) => [x0 + (x1 - x0) * u, this.h(y0 + (y1 - y0) * v), z], { uv: (u, v) => [x0 + (x1 - x0) * u, y0 + (y1 - y0) * v], ...o }); }
  /** A level sheet, seen from above (floor) or below (ceiling). */
  level(s: Skin, [x0, x1]: Span, y: number, [z0, z1]: Span, up: boolean, o: Look & { cell?: number } = {}) { const c = o.cell ?? 0.5; this.k.sheet(s, Math.max(1, Math.ceil((x1 - x0) / c)), Math.max(1, Math.ceil((z1 - z0) / c)), (u, v) => [x0 + (x1 - x0) * u, this.h(y), z0 + (z1 - z0) * v], { flip: up, uv: (u, v) => [x0 + (x1 - x0) * u, z0 + (z1 - z0) * v], ...o }); }
  /** A wall running away from you. `face` +1 looks right, -1 looks left. */
  side(s: Skin, x: number, [y0, y1]: Span, [z0, z1]: Span, face: number, o: Look & { cell?: number } = {}) { const c = o.cell ?? 0.6; this.k.sheet(s, Math.max(1, Math.ceil((z1 - z0) / c)), Math.max(1, Math.ceil((y1 - y0) / c)), (u, v) => [x, this.h(y0 + (y1 - y0) * v), z0 + (z1 - z0) * u], { flip: face > 0, uv: (u, v) => [z0 + (z1 - z0) * u, y0 + (y1 - y0) * v], ...o }); }
  pane([x0, x1]: Span, [y0, y1]: Span, z: number, film = 0) { this.k.sheet('glass', 1, 1, (u, v) => [x0 + (x1 - x0) * u, this.h(y0 + (y1 - y0) * v), z], { uv: (u, v) => [u, v], grime: [film, film] }); }
  sidePane(x: number, [y0, y1]: Span, [z0, z1]: Span, film = 0) { this.k.sheet('glass', 1, 1, (u, v) => [x, this.h(y0 + (y1 - y0) * v), z0 + (z1 - z0) * u], { uv: (u, v) => [u, v], grime: [film, film] }); }
  print(r: Area, [x0, x1]: Span, [y0, y1]: Span, z: number, o: Look = {}) { this.k.panel(r, x0, x1, this.h(y0), this.h(y1), z, o); }
  /** A print on a wall that runs away from you. */
  sidePrint(r: Area, x: number, [y0, y1]: Span, [z0, z1]: Span, face: number, o: Look = {}) { this.k.sheet('print', 4, 2, (u, v) => [x, this.h(y0 + (y1 - y0) * v), face > 0 ? z1 + (z0 - z1) * u : z0 + (z1 - z0) * u], { ...o, uv: (u, v) => [r[0] + r[2] * u, r[1] + r[3] * v] }); }
  /** Solid letters whose ink fills the box. */
  word(t: string, [x0, x1]: Span, [y0, y1]: Span, z: number, depth: number, face: Look & { skin?: Skin }, rim: Look, font?: Font) { this.k.letters(t, x0, this.h(y0), z, x1 - x0, y1 - y0, depth, face, rim, font); }
  tube(s: Skin, pts: P3[], r: number, o: Look & { round?: number } = {}) { this.k.tube(s, pts.map(([x, y, z]) => [x, this.h(y), z]), r, o); }
  put(model: string, x: number, y: number, z: number, turn = 0, scale = 1, inside = false) { this.props.push({ model, x, y: this.h(y), z, turn, scale, inside }); }
  /** Something you bump into, from the floor up to `top`. */
  solid([x0, x1]: Span, [z0, z1]: Span, top: number, from = 0) { this.blocks.push({ box: [x0, x1, z0, z1], y0: this.h(from), y1: this.h(top) }); }

  /** A round light set into a ceiling. */
  down(x: number, y: number, z: number, power = 0.7, colour: P3 = SOFT, R = 0.055) { const hex = colour === COOL ? '#f4f8ff' : colour === WARM ? '#ffcf8a' : '#ffe6bd'; this.k.turned('glow', x, this.h(y) - 0.006, z, [[0, 0], [R, 0]], { tint: hex, gain: 2.6, round: 12 }); this.k.turned('paint', x, this.h(y) - 0.008, z, [[R + 0.016, 0.008], [R, 0]], { tint: '#e8e6e0', round: 12 }); this.lamps.push({ at: [x, this.h(y) - 0.08, z], colour, power, down: true }); }
  /** A bulb or shade on a cord. */
  pendant(x: number, y: number, z: number, top: number, power = 0.4, shade?: string) {
    this.tube('paint', [[x, top, z], [x, y + 0.05, z]], 0.004, { tint: '#1b1a19', round: 4 }); if (shade) this.k.turned('paint', x, this.h(y), z, [[0.15, -0.02], [0.13, 0.05], [0.03, 0.12]], { tint: shade, round: 14 });
    this.k.turned('glow', x, this.h(y), z, [[0, -0.045], [0.028, -0.028], [0.034, 0], [0.016, 0.05]], { tint: '#ffc77a', gain: 3, round: 10 }); this.lamps.push({ at: [x, this.h(y) - 0.06, z], colour: WARM, power });
  }

  /** The inside of a shop: floor, ceiling, three walls. Reaches from z0 (back) to z1 (glass). */
  room(x: Span, y1: number, [z0, z1]: Span, o: { floor?: string; floorSkin?: Skin; ceiling?: string; back?: string; sides?: string; backSkin?: Skin }) {
    const b = this.base; this.level(o.floorSkin ?? 'marble', x, b + 0.004, [z0, z1], true, { tint: o.floor ?? '#e9dfcc' }); this.level('plaster', x, y1, [z0, z1], false, { tint: o.ceiling ?? '#e9e4d8' });
    this.flat(o.backSkin ?? 'plaster', x, [b, y1], z0, { tint: o.back ?? '#d8c49c', cell: 0.45 }); this.side('plaster', x[0], [b, y1], [z0, z1], 1, { tint: o.sides ?? o.back ?? '#d8c49c' }); this.side('plaster', x[1], [b, y1], [z0, z1], -1, { tint: o.sides ?? o.back ?? '#d8c49c' });
  }
  /** Shelves of small goods against a back wall. */
  shelves([x0, x1]: Span, ys: number[], z: number, tints: string[], o: { board?: string; tall?: number; gap?: number; lit?: boolean } = {}) {
    for (const y of ys) {
      this.box('veneer', [x0, x1], [y - 0.025, y], [z, z + 0.26], { tint: o.board ?? '#a87f52', bevel: 0, seg: 0.8 }); if (o.lit) this.box('glow', [x0 + 0.02, x1 - 0.02], [y - 0.035, y - 0.026], [z + 0.2, z + 0.22], { tint: '#ffd58c', gain: 1.8, bevel: 0, seg: 2 });
      for (let x = x0 + 0.06; x < x1 - 0.07; x += (o.gap ?? 0.12) * (0.8 + this.r() * 0.5)) { const t = (o.tall ?? 0.18) * (0.7 + this.r() * 0.5), w = 0.028 + this.r() * 0.022; if (this.r() < 0.5) this.k.turned('paint', x, this.h(y), z + 0.13, [[w, 0], [w, t * 0.75], [w * 0.7, t * 0.85], [w * 0.7, t], [0, t]], { tint: this.pick(tints), round: 7 }); else this.k.box('paint', x - w, x + w, this.h(y), this.h(y) + t, z + 0.09, z + 0.17, { tint: this.pick(tints), bevel: 0, seg: 1, skip: 'y-z-' }); }
    }
  }
  counter([x0, x1]: Span, top: number, [z0, z1]: Span, o: { front?: string; skin?: Skin; top?: string } = {}) { this.box(o.skin ?? 'veneer', [x0, x1], [this.base, top - 0.05], [z0, z1], { tint: o.front ?? '#c9a878', seg: 0.6, skip: 'y-y+z-' }); this.box('stone', [x0 - 0.03, x1 + 0.03], [top - 0.05, top], [z0 - 0.03, z1 + 0.05], { tint: o.top ?? '#ffffff', bevel: 0.006, seg: 0.8 }); }

  /** Shop glass in a frame, from the floor up. `doors` are pairs of x that open; bars split the rest. */
  glazing([x0, x1]: Span, [y0, y1]: Span, z: number, o: { frame?: string; bars?: number[]; doors?: Span[]; sill?: number; film?: number; w?: number; head?: number } = {}) {
    const f: Look = { tint: o.frame ?? '#1c1c1e', bevel: 0.004, seg: 0.9 }, w = o.w ?? 0.05, d: Span = [z - 0.035, z + 0.035], bar = (a: number) => this.box('paint', [a - w / 2, a + w / 2], [y0, y1], d, f);
    this.box('paint', [x0, x1], [y1 - w, y1], d, f); bar(x0 + w / 2); bar(x1 - w / 2); for (const b of o.bars ?? []) bar(b);
    const doors = o.doors ?? [], sill = o.sill ?? 0.06; let at = x0; for (const [a, b] of [...doors, [x1, x1] as Span]) { if (a > at + 0.02) this.box('paint', [at, a], [y0, y0 + sill], d, f); at = b; }
    if (o.head) this.box('paint', [x0, x1], [o.head - 0.02, o.head + 0.02], d, f); this.pane([x0, x1], [y0 + 0.02, y1 - w], z, o.film ?? 0);
    for (const [a, b] of doors) { bar(a); bar(b); this.box('paint', [a, b], [2.1 + y0, 2.15 + y0], d, f); for (const s of [-1, 1]) this.tube('metal', [[(a + b) / 2 + (b - a) * 0.32, y0 + 0.85, z + s * 0.07], [(a + b) / 2 + (b - a) * 0.32, y0 + 1.3, z + s * 0.07]], 0.014, { tint: '#c9cacc', round: 8 }); }
  }
  /** A roller shutter, shut, with its box and guide rails. */
  shutter(x: Span, [y0, y1]: Span, z: number, tint: string, o: { rail?: string; hood?: boolean; grime?: Span } = {}) {
    const n = Math.round((y1 - y0) / 0.085); this.k.sheet('paint', Math.max(2, Math.ceil((x[1] - x[0]) / 0.6)), n * 4, (u, v) => { const q = (v * n) % 1; return [x[0] + (x[1] - x[0]) * u, this.h(y0 + (y1 - y0) * v), z + 0.012 * Math.sin(q * Math.PI)]; }, { tint, grime: o.grime ?? [0.8, 0.3], uv: (u, v) => [u, v] });
    this.box('paint', x, [y0, y0 + 0.09], [z, z + 0.035], { tint, seg: 1, grime: [1, 0.7] }); for (const a of [x[0], x[1] - 0.05]) this.box('paint', [a, a + 0.05], [y0, y1], [z - 0.01, z + 0.05], { tint: o.rail ?? tint, seg: 0.8, grime: [0.8, 0.3] });
    if (o.hood !== false) this.box('paint', x, [y1, y1 + 0.28], [z - 0.05, z + 0.2], { tint: o.rail ?? tint, seg: 0.8, grime: [0.3, 0.4] }); for (const a of [0.3, 0.7]) this.box('metal', [x[0] + (x[1] - x[0]) * a - 0.04, x[0] + (x[1] - x[0]) * a + 0.04], [y0 + 0.03, y0 + 0.09], [z + 0.03, z + 0.055], { tint: '#6d6a64' });
  }
  column([x0, x1]: Span, y: Span, z: Span, tint: string, o: { cap?: string; foot?: string; skin?: Skin; tiles?: number; grime?: Span } = {}) {
    this.box(o.skin ?? 'plaster', [x0, x1], y, z, { tint, bevel: 0.012, seg: 0.4, grime: stain(o.grime ?? [0.7, 0.15]), skip: 'y-y+' }); if (o.cap) this.box('plaster', [x0 - 0.03, x1 + 0.03], [y[1] - 0.16, y[1]], [z[0] - 0.03, z[1] + 0.03], { tint: o.cap, bevel: 0.008, seg: 0.6 });
    if (o.foot) this.box('stone', [x0 - 0.012, x1 + 0.012], [y[0], y[0] + 0.12], [z[0] - 0.012, z[1] + 0.012], { tint: o.foot, bevel: 0.006, seg: 0.6 });
    if (o.tiles) for (let v = y[0] + o.tiles; v < y[1] - 0.05; v += o.tiles) this.box('paint', [x0 - 0.002, x1 + 0.002], [v - 0.004, v + 0.004], [z[0], z[1] + 0.002], { tint: '#0f1011', bevel: 0, seg: 2 });
  }

  /** A window AC: a louvred box sticking out of the wall. */
  windowAC(x: number, y: number, z: number, o: { tint?: string; w?: number } = {}) {
    const w = (o.w ?? 0.62) / 2, t = o.tint ?? '#d3cdbf'; this.box('paint', [x - w, x + w], [y, y + 0.42], [z - 0.1, z + 0.45], { tint: t, bevel: 0.012, seg: 0.5, grime: [0.5, 0.4] }); this.flat('paint', [x - w + 0.04, x + w - 0.04], [y + 0.04, y + 0.38], z + 0.452, { tint: '#2f2d2a' });
    for (let i = 0; i < 9; i++) this.box('paint', [x - w + 0.035, x + w - 0.035], [y + 0.05 + i * 0.037, y + 0.063 + i * 0.037], [z + 0.45, z + 0.464], { tint: t, bevel: 0, seg: 2 }); for (const s of [-1, 1]) this.tube('metal', [[x + s * (w - 0.05), y - 0.3, z], [x + s * (w - 0.05), y - 0.01, z + 0.42]], 0.012, { tint: '#3b3733', round: 5 }); this.box('metal', [x - w - 0.02, x + w + 0.02], [y - 0.03, y], [z - 0.05, z + 0.44], { tint: '#3b3733', bevel: 0 });
  }
  /** An outdoor AC unit on brackets, with its pipes. y is its foot. */
  ac(x: number, y: number, z: number, o: { bracket?: boolean; turn?: number; scale?: number } = {}) {
    this.put(y > 4 ? 'aircon-far' : 'aircon', x, y, z + 0.2, (o.turn ?? 0) + (this.r() - 0.5) * 0.07, o.scale ?? 1); if (o.bracket !== false) for (const s of [-0.28, 0.28]) { this.box('metal', [x + s - 0.015, x + s + 0.015], [y - 0.03, y], [z, z + 0.4], { tint: '#4a4640', bevel: 0 }); this.tube('metal', [[x + s, y - 0.26, z + 0.01], [x + s, y - 0.02, z + 0.36]], 0.011, { tint: '#4a4640', round: 4 }); }
    const p = x + 0.38; this.tube('paint', [[p, y + 0.25, z + 0.18], [p + 0.06, y + 0.2, z + 0.05], [p + 0.05, y - 0.2, z + 0.03], [p + 0.02 - this.r() * 0.15, y - 0.6 - this.r() * 0.5, z + 0.03]], 0.018, { tint: '#cfcabd', round: 5 });
  }
  /** Loose cables strung along a wall. */
  cables(n: number, [x0, x1]: Span, [y0, y1]: Span, z: number, sag = 0.2) { const r = this.r; for (let i = 0; i < n; i++) { const a = x0 + r() * (x1 - x0) * 0.4, b = x1 - r() * (x1 - x0) * 0.4; this.k.wire([a, this.h(y0 + r() * (y1 - y0)), z + r() * 0.12], [b, this.h(y0 + r() * (y1 - y0)), z + r() * 0.12], sag * (0.4 + r()), 0.005 + r() * 0.004); } }
  /** A drain or water pipe down the wall. */
  pipe(x: number, [y0, y1]: Span, z: number, tint = '#b9b4a6', R = 0.05) { this.tube('paint', [[x, y0, z + R], [x, (y0 + y1) / 2, z + R], [x, y1, z + R]], R, { tint, round: 9 }); for (let y = y0 + 1; y < y1; y += 2.4) this.k.turned('paint', x, this.h(y), z + R, [[R, 0], [R * 1.22, 0.004], [R * 1.22, 0.07], [R, 0.075]], { tint, round: 9 }); }

  /**
   * One storey of the market's window wall: a painted band along the slab edge, then a recess with one framed window a bay set in its
   * back wall between thin upright fins, then a second band with a low open strip above it. `n` is how many bays the fins make. Heights are above the court.
   */
  storey([x0, x1]: Span, [y0, y1]: Span, o: { n: number; /** Height of the window sill above the slab. */ sill?: number; /** How much of that is solid at the front; the rest is set back. */ front?: number; strip?: number; /** Bays in the low strip. */ stripN?: number; wall: string; fin?: string; skin?: Skin; deep?: number; out?: number; /** What you see through bare glass. */ glass?: string; blinds?: string[]; film?: number; frame?: string; grime?: Span; heavy?: number[]; heavySkin?: Skin; heavyTint?: string }) {
    const { n, wall, deep = 0.6, out = 0 } = o, sill = o.sill ?? 0.7, front = Math.min(o.front ?? 0.28, sill - 0.05), strip = o.strip ?? 0.55, g = stain(o.grime ?? [0.7, 0.4]), skin = o.skin ?? 'plaster', fin = o.fin ?? wall, W = (x1 - x0) / n, top = y1 - 0.05, shelf = top - strip, head = strip ? shelf - 0.2 : top, back = -deep, wet: Span = [Math.max(g[0], g[1]), g[0] * 0.8];
    this.box(skin, [x0, x1], [y0, y0 + front], [back, out], { tint: wall, bevel: 0.012, seg: 0.6, grime: wet, skip: 'z-x-x+' }); this.box('plaster', [x0, x1], [top, y1], [back, out - 0.02], { tint: fin, bevel: 0, seg: 0.8, grime: [g[0], g[0]], skip: 'z-x-x+' });
    this.flat('plaster', [x0, x1], [y0 + front, head], back, { tint: fin, cell: 0.55, grime: [g[0], g[1] * 0.7] });
    if (strip) { this.box('plaster', [x0, x1], [head, shelf], [back, out - 0.01], { tint: fin, bevel: 0.01, seg: 0.6, grime: wet, skip: 'z-x-x+' }); this.flat('plaster', [x0, x1], [shelf, top], back + 0.12, { tint: fin, cell: 0.6, grime: [Math.min(1, g[0] * 1.5), g[0]] }); for (let i = 0, m = o.stripN ?? n / 2; i <= m; i++) { const x = x0 + ((x1 - x0) * i) / m; this.box('plaster', [Math.max(x0, x - 0.05), Math.min(x1, x + 0.05)], [shelf, top], [back + 0.12, out - 0.04], { tint: fin, bevel: 0, seg: 0.6, grime: [g[0], g[1] * 0.6], skip: 'y-y+z-' }); } }
    for (let i = 0; i <= n; i++) { const x = x0 + W * i, big = o.heavy?.includes(i), w = big ? 0.14 : 0.05; this.box(big ? (o.heavySkin ?? 'plaster') : 'plaster', [Math.max(x0, x - w), Math.min(x1, x + w)], [y0 + front, big ? top : head], [back, out - (big ? 0 : 0.03)], { tint: big ? (o.heavyTint ?? fin) : fin, bevel: big ? 0.01 : 0, seg: 0.6, grime: [g[0], g[1] * 0.6], skip: 'y-y+z-' }); }
    // The windows. Seen from the ground four metres down, a dark sheet right behind the glass reads as a room, and costs next to nothing.
    const lo = y0 + sill, hi = head - 0.1, F: Look = { tint: o.frame ?? '#d8d6d0', bevel: 0, seg: 2 }, e = 0.055, zf: Span = [back + 0.005, back + 0.075];
    for (let i = 0; i < n; i++) {
      const a = x0 + W * i + 0.09 + (o.heavy?.includes(i) ? 0.09 : 0), b = x0 + W * (i + 1) - 0.09 - (o.heavy?.includes(i + 1) ? 0.09 : 0), m = a + (b - a) * (W > 0.75 ? 0.5 : 1), shade = this.pick(['#17191a', '#1e2122', '#23272a', o.glass ?? '#1e2122']);
      this.flat('paint', [a, b], [lo, hi], back + 0.012, { tint: shade, cell: 3 }); const q = this.r(); if (o.blinds && q < 0.5) { const drop = q < 0.22 ? 1 : 0.3 + this.r() * 0.45, half = q > 0.36 && m < b; this.flat('fabric', [a, half ? m : b], [hi - (hi - lo) * drop, hi], back + 0.03, { tint: this.pick(o.blinds), cell: 1.5 }); }
      for (const y of [lo, hi - e]) this.box('paint', [a, b], [y, y + e], zf, { ...F, skip: 'z-' }); for (const x of [a, ...(m < b ? [m - e / 2] : []), b - e]) this.box('paint', [x, x + e], [lo + e, hi - e], zf, { ...F, skip: 'z-y-y+' });
      this.pane([a + e, b - e], [lo + e, hi - e], back + 0.05, o.film ?? 0.09);
    }
  }

  /** A potted bush beside a door. */
  plant(x: number, y: number, z: number, o: { pot?: string; R?: number; H?: number; rx?: number; ry?: number; n?: number; leaf?: number; tints?: string[]; lift?: number } = {}) { const R = o.R ?? 0.2, H = o.H ?? 0.36, ry = o.ry ?? 0.3; pot(this.k, this.h(y), x, z, R, H, o.pot ?? '#8d4636'); bush(this.k, x, this.h(y) + H + ry + (o.lift ?? 0.05), z, o.rx ?? 0.28, ry, o.n ?? 110, o.leaf ?? 0.11, o.tints); }
  /** A long trough of greenery. */
  trough([x0, x1]: Span, y: number, z: number, o: { tint?: string; n?: number; leaf?: number; high?: number; tints?: string[] } = {}) {
    this.k.box('paint', x0, x1, this.h(y) + 0.02, this.h(y) + 0.24, z - 0.12, z + 0.12, { tint: o.tint ?? '#e6e4dc', bevel: 0.02, seg: 0.5, grime: [0.6, 0.1] }); this.k.box('paint', x0 - 0.02, x1 + 0.02, this.h(y) + 0.21, this.h(y) + 0.25, z - 0.14, z + 0.14, { tint: o.tint ?? '#e6e4dc', bevel: 0.01, seg: 0.6 }); this.level('concrete', [x0, x1], y + 0.252, [z - 0.12, z + 0.12], true, { tint: '#6a5540' });
    const L = x1 - x0, hi = o.high ?? 0.5; this.k.leaves(o.n ?? Math.round(150 * L), o.leaf ?? 0.15, o.tints ?? ['#4c7a2d', '#5d8a34', '#3f6427', '#6f9a3c'], (e) => { const t = e(), a = e() * 6.283, q = e() ** 0.6; return { p: [x0 + L * t + Math.cos(a) * 0.12 * q, this.h(y) + 0.3 + hi * e(), z + Math.sin(a) * 0.17 * q], away: [Math.cos(a), 0.35, Math.sin(a)] }; });
  }
  /** A board standing on an easel, leaning back. */
  easel(r: Area, x: number, y: number, z: number, w: number, tall: number, turn = 0, wood = '#b98a58') { this.k.move(x, this.h(y), z, () => { this.k.move(0, 0, 0, () => { this.k.panel(r, -w / 2, w / 2, 0.22, 0.22 + tall, 0.014); this.k.box('paint', -w / 2 - 0.01, w / 2 + 0.01, 0.21, 0.23 + tall, -0.006, 0.012, { tint: '#efece4', bevel: 0.003, seg: 1 }); for (const s of [-1, 1]) this.k.box('veneer', s * w * 0.32 - 0.018, s * w * 0.32 + 0.018, 0, tall + 0.3, -0.035, -0.008, { tint: wood, bevel: 0 }); this.k.box('veneer', -w * 0.42, w * 0.42, 0.17, 0.2, -0.03, 0.05, { tint: wood, bevel: 0 }); }, 0, -0.14); this.k.move(0, 0, -0.45, () => this.k.box('veneer', -0.015, 0.015, 0, tall, -0.012, 0.012, { tint: wood, bevel: 0 }), 0, 0.2); }, turn); }
  /** A round sign that sticks out over the walkway, printed on both sides. */
  blade(r: Area, x: number, y: number, z: number, R: number, rim: string, thick = 0.09) {
    this.k.at(new Matrix4().makeTranslation(x, this.h(y), z).multiply(new Matrix4().makeRotationZ(Math.PI / 2)), () => this.k.turned('paint', 0, -thick / 2, 0, [[R, 0], [R, thick]], { tint: rim, round: 32 }));
    for (const s of [-1, 1]) this.k.sheet('print', 32, 2, (u, v) => { const a = -u * 6.2832; return [x + s * (thick / 2 + 0.002), this.h(y) + Math.sin(a) * R * v, z - s * Math.cos(a) * R * v]; }, { flip: false, gain: 1.15, uv: (u, v) => { const a = -u * 6.2832; return [r[0] + r[2] * (0.5 + Math.cos(a) * v * 0.495), r[1] + r[3] * (0.5 + Math.sin(a) * v * 0.495)]; } });
  }
}
