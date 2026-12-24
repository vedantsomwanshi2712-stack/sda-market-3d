/**
 * The block-out kit. Turns a layout into plain pieces (prisms, floors, stairs).
 * Both the graphics and the collision read this one list, so what you see is what you bump into.
 * No three.js here: the robot walker runs it without graphics.
 */
import { separate } from '../market/layers';
import { areaPoly, type Layout, type StairDef, type RampDef, type Surface, type V2 } from '../core/layout';
import type { Design, Shop } from '../market/shop';
import { DESIGNS, replaced } from '../market/designs';
import { buildReal, type RealMaterial } from './real';
import { headingDir, inPoly, orientedRect, rng, signedArea, uncut, type Cut } from '../core/geom';
import { dress, type Dressing } from '../props/dressing';
import { streetFiles } from '../props/places';
import { route, type Route } from '../route';
import { ROOM } from '../rooms/plan';
import { openRoom } from '../rooms/walk';

export type Material = Surface | 'road' | 'brick' | 'cream' | 'rose' | 'sand' | 'plaster' | 'wallTile' | 'ceiling' | 'metal' | 'glass' | 'frame'
  | 'wood' | 'planter' | 'line' | 'lamp' | 'canvasA' | 'canvasB' | 'canvasC' | 'canvasD' | 'canvasE' | 'earth' | RealMaterial;

export interface Prism { poly: V2[]; y0: number; y1: number; mat: Material; solid: boolean; hidden?: boolean; /** Lengths of outline edges left open because a detailed shopfront stands there. */ cuts?: Cut[] }
export interface Floor { poly: V2[]; holes: V2[][]; y: number; mat: Material; walk: boolean; surface: Surface; down?: boolean; /** Walked on but drawn elsewhere. */ hidden?: boolean }

export class Stair {
  readonly dir: V2; readonly length: number; readonly drop: number; readonly poly: V2[];
  /** Each flight: where it starts along the run, how high it starts, and its riser count. */
  readonly flights: { s0: number; y0: number; n: number; run: number }[] = [];
  constructor(readonly def: StairDef) {
    this.dir = headingDir(def.heading);
    let s = 0, y = def.topY;
    def.flights.forEach((n, i) => {
      const run = (n - 1) * def.tread;
      this.flights.push({ s0: s, y0: y, n, run });
      s += run; y -= n * def.riser;
      if (i < def.flights.length - 1) s += def.landing;
    });
    this.length = s; this.drop = def.topY - y;
    this.poly = orientedRect(def.top[0] + (this.dir[0] * s) / 2, def.top[1] + (this.dir[1] * s) / 2, s, def.width, def.heading);
  }
  local(x: number, z: number): V2 {
    const rx = x - this.def.top[0], rz = z - this.def.top[1];
    return [rx * this.dir[0] + rz * this.dir[1], -rx * this.dir[1] + rz * this.dir[0]];
  }
  /** Ground height at distance s down the run, and which tread it is (-1 on a landing). */
  at(s: number): { y: number; tread: number; flight: number } {
    const { riser, tread } = this.def;
    for (let i = this.flights.length - 1; i >= 0; i--) {
      const f = this.flights[i];
      if (s >= f.s0 || i === 0) {
        const k = Math.floor((s - f.s0) / tread + 1e-9) + 1;
        if (k >= f.n) return { y: f.y0 - f.n * riser, tread: -1, flight: i };
        return { y: f.y0 - Math.max(1, k) * riser, tread: Math.max(1, k), flight: i };
      }
    }
    throw new Error('unreachable');
  }
  /** The straight line through the middle of the treads, which the eyes follow instead of the steps. */
  glide(s: number): number {
    const { riser, tread } = this.def;
    let y = this.def.topY;
    for (const f of this.flights) {
      const u = (s - f.s0) / tread + 0.5;
      if (u <= 0) break;
      y = f.y0 - Math.min(u, f.n) * riser;
    }
    return y;
  }
}

export class Ramp {
  readonly dir: V2; readonly poly: V2[];
  constructor(readonly def: RampDef) {
    this.dir = headingDir(def.heading);
    this.poly = (def.poly as V2[] | undefined) ?? orientedRect(def.top[0] + (this.dir[0] * def.length) / 2, def.top[1] + (this.dir[1] * def.length) / 2, def.length, def.width, def.heading);
  }
  y(x: number, z: number): number {
    const s = (x - this.def.top[0]) * this.dir[0] + (z - this.def.top[1]) * this.dir[1];
    return this.def.topY - Math.max(0, Math.min(1, s / this.def.length)) * this.def.drop;
  }
}

/** A detailed shopfront and where it stands: `at` is its left end as you face it, `right` and `out` its directions. */
export interface PlacedShop { id: string; design: Design; shop: Shop; /** The building it stands against. */ block: string; at: [number, number, number]; right: V2; out: V2 }

export interface Built {
  shops: PlacedShop[];
  /** Plain fronts and signs that a detailed shop has replaced. */ done: Set<string>;
  layout: Layout; prisms: Prism[]; floors: Floor[]; stairs: Stair[]; ramps: Ramp[];
  patches: { poly: V2[]; surface: Surface; hidden: boolean }[];
  /** Trees, plants and street pieces. */
  dressing: Dressing;
  lamps: [number, number, number][];
  /** Holes that let daylight into the underpass. */
  openings: Stair[];
  /** Detailed ground, gate and subway. */
  route: Route;
}

export function build(layout: Layout): Built {
  const prisms: Prism[] = [], floors: Floor[] = [];
  const stairs = layout.stairs.map((d) => new Stair(d));
  const ramps = layout.ramps.map((d) => new Ramp(d));
  const openings = stairs.filter((s) => s.def.pit);
  const lamps: Built['lamps'] = [], made = route(layout, stairs, ramps);
  for (const s of made.solids) prisms.push({ ...s, mat: 'concrete', solid: true, hidden: true });
  const add = (poly: V2[], y0: number, y1: number, mat: Material, solid = true) => prisms.push({ poly, y0, y1, mat, solid });
  const box = (x: number, z: number, along: number, across: number, heading: number, y0: number, y1: number, mat: Material, solid = true) =>
    add(orientedRect(x, z, along, across, heading), y0, y1, mat, solid);
  /** A straight wall between two points, `side` metres off the line. */
  const wall = (a: V2, b: V2, t: number, y0: number, y1: number, mat: Material, o: { side?: number; extA?: number; extB?: number; solid?: boolean } = {}) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / len, dz = (b[1] - a[1]) / len;
    const { side = 0, extA = 0, extB = 0, solid = true } = o;
    const P = (u: number, v: number): V2 => [a[0] + dx * u - dz * v, a[1] + dz * u + dx * v];
    add([P(-extA, side - t / 2), P(len + extB, side - t / 2), P(len + extB, side + t / 2), P(-extA, side + t / 2)], y0, y1, mat, solid);
  };
  /** +1 or -1: which side of edge i faces away from the inside of the outline. */
  const outward = (poly: V2[]) => (signedArea(poly) > 0 ? -1 : 1);

  for (const g of layout.grounds) {
    const poly = areaPoly(g);
    const holes = openings.filter((s) => Math.abs(s.def.topY - g.y) < 0.01 && s.poly.every(([x, z]) => {
      const cx = s.poly.reduce((a, p) => a + p[0], 0) / 4, cz = s.poly.reduce((a, p) => a + p[1], 0) / 4;
      return inPoly(x + (cx - x) * 1e-3, z + (cz - z) * 1e-3, poly);
    })).map((s) => s.poly);
    floors.push({ poly, holes, y: g.y, mat: g.surface as Material, walk: g.walk !== false, surface: g.surface as Surface, hidden: !!(g.look || g.plinth) });
    if (g.look && !g.plinth) made.flats.push({ poly, holes, y: g.y, look: g.look, up: 1, lift: 0 });
    if (g.look || g.plinth) continue;
    // A visible edge below the slab: kerbs, plinth sides.
    const drop = g.y > 0.05 ? g.y : 0.4;
    poly.forEach((p, i) => wall(p, poly[(i + 1) % poly.length], 0.04, g.y - drop, g.y - 0.004, 'concrete', { side: -outward(poly) * 0.02, solid: false }));
  }

  // Steps that belong to a detailed shop are drawn by the shop and joined to `stairs` further down.
  for (const p of layout.passages) {
    const poly = p.poly as V2[];
    floors.push({ poly, holes: [], y: p.y, mat: p.surface as Material, walk: true, surface: p.surface as Surface, hidden: true });
    for (const [x, z] of p.lamps) lamps.push([x, p.y + p.height - 0.1, z]);
  }

  for (const r of layout.roads) {
    if (r.walk) continue;
    const [a, b] = r.path as V2[], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const heading = (Math.atan2(b[0] - a[0], -(b[1] - a[1])) * 180) / Math.PI;
    const cx = (a[0] + b[0]) / 2, cz = (a[1] + b[1]) / 2, [dx, dz] = headingDir(heading);
    floors.push({ poly: orientedRect(cx, cz, len, r.width, heading), holes: [], y: r.y, mat: 'road', walk: false, surface: 'asphalt', hidden: !!r.look });
    if (r.look) { made.flats.push({ poly: orientedRect(cx, cz, len, r.width, heading), holes: [], y: r.y, look: r.look, up: 1, lift: 0 }); continue; }
    if (r.oneway) {
      const lanes = r.lanes ?? 3;
      for (let k = 1; k < lanes; k++) { const v = -r.width / 2 + (r.width / lanes) * k; for (let u = -120; u <= 120; u += 6) box(cx + dx * u - dz * v, cz + dz * u + dx * v, 2.4, 0.12, heading, r.y, r.y + 0.006, 'line', false); }
      continue;
    }
    box(cx, cz, len, r.median, heading, r.y, r.y + 0.25, 'concrete', false);
    const half = r.width / 2, lane = (half - r.median / 2) / 3;
    for (const side of [-1, 1]) for (const k of [1, 2]) {
      const v = side * (r.median / 2 + lane * k);
      for (let u = -120; u <= 120; u += 6) box(cx + dx * u - dz * v, cz + dz * u + dx * v, 2.4, 0.12, heading, r.y, r.y + 0.006, 'line', false);
    }
  }

  for (const g of layout.gates) {
    const [x, z] = g.at, o = g.opening / 2;
    for (const s of [-1, 1]) {
      box(x + s * (o + 1.25), z, 1.6, 2.5, 0, 0, g.height, 'brick');
      box(x + s * (o + 1.25), z, 1.8, 2.7, 0, g.height, g.height + 0.3, 'concrete', false);
      // Leaf standing open, just inside the campus.
      box(x + s * (o - 0.05), z + 2.2, 3.4, 0.08, 0, 0.1, 2.3, 'metal');
    }
    box(x, z, 0.9, g.opening, 0, g.height - 0.9, g.height, 'concrete', false);
  }

  for (const w of layout.walls) {
    const path = w.path as V2[];
    for (let i = 0; i < path.length - 1; i++) {
      const extA = i > 0 ? 0.15 : 0, extB = i < path.length - 2 ? 0.15 : 0;
      wall(path[i], path[i + 1], 0.3, 0, w.height, w.colour as Material, { extA, extB });
      wall(path[i], path[i + 1], 0.38, w.height, w.height + 0.08, 'concrete', { extA, extB, solid: false });
    }
  }

  // Trees, railings, poles and the rest are drawn by src/props; here they are only something to bump into.
  const dressing = dress(layout, streetFiles[layout.id] ?? null);
  for (const d of dressing.solids) prisms.push({ ...d, mat: 'metal', solid: true, hidden: true });

  const canvas: Material[] = ['canvasA', 'canvasB', 'canvasC', 'canvasD', 'canvasE'];
  const random = rng(7), shops = place(layout);
  for (const b of layout.blocks) {
    const poly = areaPoly(b), out = outward(poly), mat = b.colour as Material, cuts = openWall(poly, out, b.height, shops, b.id);
    // Helter Skelter's stairs and rooms are hollow, so there the building you see is not quite the one you bump into.
    const inside = layout.fronts && b.id === ROOM.block ? openRoom(poly, b.height) : null;
    prisms.push({ poly, y0: 0, y1: b.height, mat, solid: !inside, cuts });
    if (inside) { prisms.push(...inside.prisms); floors.push(...inside.floors); stairs.push(...inside.stairs.map((d) => new Stair(d))); }
    poly.forEach((p, i) => {
      const q = poly[(i + 1) % poly.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]), own = cuts.filter((c) => c.edge === i);
      const L = (u: number): V2 => [p[0] + ((q[0] - p[0]) * u) / len, p[1] + ((q[1] - p[1]) * u) / len];
      for (const [from, to] of uncut(len, b.height, b.height + 0.7, own)) wall(L(from), L(to), 0.25, b.height, b.height + 0.7, mat, { side: -out * 0.125, solid: false });
      const n = Math.max(1, Math.round(len / b.unit)), w = len / n, free = (u0: number, u1: number, y0: number, y1: number) => !own.some((c) => c.from < u1 && c.to > u0 && c.y0 < y1 && c.y1 > y0);
      for (let k = 0; k < n; k++) {
        const u0 = k * w, front = b.fronts.includes(i), g = b.base;
        for (const y of b.windows ?? [4.3, 7.5]) if (free(u0 + w * 0.2, u0 + w * 0.8, y, y + 1.6)) wall(L(u0 + w * 0.2), L(u0 + w * 0.8), 0.06, y, y + 1.6, 'glass', { side: out * 0.02, solid: false });
        if (!front) continue;
        wall(L(u0 + 0.3), L(u0 + w - 0.3), 0.08, g + 0.02, g + 2.5, 'frame', { side: out * 0.02, solid: false });
        const door = u0 + 0.4 + (random() < 0.5 ? 0 : w - 1.8);
        wall(L(u0 + 0.4), L(u0 + w - 0.4), 0.1, g + 0.45, g + 2.4, 'glass', { side: out * 0.02, solid: false });
        wall(L(door), L(door + 1), 0.12, g + 0.05, g + 2.12, 'glass', { side: out * 0.02, solid: false });
        const c = canvas[Math.floor(random() * 5)];
        wall(L(u0 + 0.12), L(u0 + w - 0.12), 0.16, g + 2.62, g + 3.4 + random() * 0.25, c, { side: out * 0.08, solid: false });
        if (random() < 0.55) wall(L(u0 + 0.2), L(u0 + w - 0.2), 1.1, g + 2.5, g + 2.56, canvas[Math.floor(random() * 5)], { side: out * 0.55, solid: false });
      }
    });
  }
  for (const { shop, design, at, right, out } of shops) {
    const P = (x: number, z: number): V2 => [at[0] + right[0] * x + out[0] * z, at[2] + right[1] * x + out[1] * z], rect = ([x0, x1, z0, z1]: number[]): V2[] => [P(x0, z0), P(x1, z0), P(x1, z1), P(x0, z1)];
    for (const { box, y0, y1 } of shop.blocks) prisms.push({ poly: rect(box), y0: at[1] + y0, y1: at[1] + y1, mat: 'planter', solid: true, hidden: true });
    for (const f of design.floors ?? []) floors.push({ poly: rect(f.box), holes: [], y: f.y, mat: f.surface as Material, walk: true, surface: f.surface, hidden: true });
    for (const s of design.steps ?? []) stairs.push(new Stair({ id: `steps-${design.name}`, top: P(s.x, s.z), heading: (Math.atan2(out[0], -out[1]) * 180) / Math.PI, width: s.width, topY: s.y, flights: [s.risers], riser: s.riser, tread: s.tread, landing: 0, surface: s.surface }));
  }
  for (const m of layout.masses) {
    const poly = areaPoly(m), out = outward(poly);
    add(poly, 0, m.height, m.colour as Material);
    poly.forEach((p, i) => {
      const q = poly[(i + 1) % poly.length];
      for (let y = 1.4; y < m.height - 1.5; y += 3.2) wall(p, q, 0.05, y, y + 1.3, 'glass', { side: out * 0.01, extA: -1.2, extB: -1.2, solid: false });
    });
  }

  const done = replaced(layout); buildReal(layout, prisms, done);

  return {
    layout, route: made, shops, done, prisms, floors, stairs, ramps, openings, lamps,
    patches: layout.patches.map((p) => ({ poly: areaPoly(p), surface: p.surface as Surface, hidden: !!p.look })),
    dressing,
  };
}

/** Builds every detailed shop on its line in the layout. */
function place(layout: Layout): PlacedShop[] {
  if (!layout.fronts) return [];
  return Object.entries(DESIGNS).map(([id, design]) => {
    const f = layout.fronts!.find((x) => x.id === id), line = design.at ?? f; if (!line) throw new Error(`${design.name}: the layout has no front called ${id}`);
    const [a, b] = [line.a, line.b], len = Math.hypot(b[0] - a[0], b[1] - a[1]), right: V2 = [(b[0] - a[0]) / len, (b[1] - a[1]) / len], out: V2 = [-right[1], right[0]], base = design.base ?? f?.floor ?? 0, { x, z } = design.line;
    const shop = design.build(base); separate(shop.kit);
    return { id, design, shop, at: [a[0] - right[0] * x - out[0] * z, base, a[1] - right[1] * x - out[1] * z], right, out, block: '' };
  });
}

/** Finds which walls of a building the shops stand against, and opens them there. */
function openWall(poly: V2[], outward: number, height: number, shops: PlacedShop[], block: string): Cut[] {
  return poly.flatMap((p, edge) => {
    const q = poly[(edge + 1) % poly.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]), d: V2 = [(q[0] - p[0]) / len, (q[1] - p[1]) / len], n: V2 = [-d[1] * outward, d[0] * outward];
    return shops.flatMap((s) => {
      const w = s.design.width, mid = [s.at[0] + (s.right[0] * w) / 2 - p[0], s.at[2] + (s.right[1] * w) / 2 - p[1]], off = mid[0] * n[0] + mid[1] * n[1], u = mid[0] * d[0] + mid[1] * d[1];
      if (n[0] * s.out[0] + n[1] * s.out[1] < 0.97 || off < -0.6 || off > 3 || u < 0 || u > len) return [];
      s.block = block; const [y0, y1] = s.design.wall ?? [0, height + 1]; return [{ edge, from: Math.max(0, u - w / 2), to: Math.min(len, u + w / 2), y0, y1, shop: s.id }];
    });
  });
}
