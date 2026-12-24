/**
 * The modelling kit: bevelled boxes, tubes, turned shapes, cloth and lettering, collected per material.
 * Everything is in a shopfront's own frame: x = right as you face it, y = up from the shop floor, z = out towards you.
 * No browser parts here, so the light bake can build the very same shop in Node.
 */
import { Box2, BufferGeometry, Color, ExtrudeGeometry, Matrix4, Path, Shape, Vector2, Vector3 } from 'three';
import { Font } from 'three/addons/loaders/FontLoader.js';
import arimo from '../assets/fonts/arimo-bold.typeface.json';
import { rng } from '../core/geom';

/** Surfaces a shop can be made of. `paint`, `metal`, `glow` and `glass` have no photo texture. */
export type Skin = 'plaster' | 'planks' | 'deck' | 'veneer' | 'fabric' | 'shutter' | 'stone' | 'concrete' | 'marble' | 'brick' | 'paint' | 'metal' | 'print' | 'glow' | 'glass' | 'leaf'
  /** Only used in rooms you can walk into (src/render/room.ts): shiny things, the patchwork floor, and prints lit from behind. */ | 'gloss' | 'patch' | 'lit';
export type P3 = [number, number, number];

export interface Part { pos: number[]; nor: number[]; uv: number[]; col: number[]; grime: number[]; idx: number[] }
export interface Look {
  tint?: string; bevel?: number; /** Longest edge before a face is split, so baked light has points to land on. */ seg?: number;
  /** Turns the texture a quarter turn. */ turn?: boolean;
  /** How dirty the bottom and the top of the piece are, 0 to 1. */ grime?: [number, number];
  /** Leaves out hidden faces: any of x- x+ y- y+ z- z+. */ skip?: string;
  /** Multiplies glow colours above plain white. */ gain?: number;
}

const arimoBold = new Font(arimo as unknown as ConstructorParameters<typeof Font>[0]);

export class Kit {
  readonly parts = new Map<Skin, Part>();
  private m = new Matrix4(); private r = rng(5);
  private tints = new Map<string, P3>();

  private part(s: Skin): Part { let p = this.parts.get(s); if (!p) this.parts.set(s, (p = { pos: [], nor: [], uv: [], col: [], grime: [], idx: [] })); return p; }
  private tint(hex = '#ffffff', gain = 1): P3 {
    const k = hex + gain; let t = this.tints.get(k);
    if (!t) { const c = new Color(hex); this.tints.set(k, (t = [c.r * gain, c.g * gain, c.b * gain])); } return t;
  }
  /** Builds something in a shifted or turned frame. */
  at(m: Matrix4, make: () => void) { const old = this.m; this.m = old.clone().multiply(m); make(); this.m = old; }
  move(x: number, y: number, z: number, make: () => void, turnY = 0, tiltX = 0) { this.at(new Matrix4().makeTranslation(x, y, z).multiply(new Matrix4().makeRotationY(turnY)).multiply(new Matrix4().makeRotationX(tiltX)), make); }

  private vert(p: Part, at: P3, n: P3, uv: [number, number], c: P3, g: number): number {
    const v = new Vector3(...at).applyMatrix4(this.m), d = new Vector3(...n).transformDirection(this.m);
    p.pos.push(v.x, v.y, v.z); p.nor.push(d.x, d.y, d.z); p.uv.push(...uv); p.col.push(...c); p.grime.push(g); return p.pos.length / 3 - 1;
  }
  /** Adds a triangle, turned so its front matches its corner normals. */
  private tri(p: Part, a: number, b: number, c: number) {
    const P = (i: number) => new Vector3(p.pos[i * 3], p.pos[i * 3 + 1], p.pos[i * 3 + 2]), N = (i: number) => new Vector3(p.nor[i * 3], p.nor[i * 3 + 1], p.nor[i * 3 + 2]);
    const A = P(a), n = P(b).sub(A).cross(P(c).sub(A)); if (n.lengthSq() < 1e-16) return;
    if (n.dot(N(a).add(N(b)).add(N(c))) >= 0) p.idx.push(a, b, c); else p.idx.push(a, c, b);
  }

  /** A box between two corners, with softened edges that catch the light. */
  box(s: Skin, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, o: Look = {}) {
    const p = this.part(s), lo: P3 = [x0, y0, z0], hi: P3 = [x1, y1, z1], size = lo.map((v, i) => hi[i] - v), b = Math.min(o.bevel ?? 0.004, Math.min(...size) * 0.45), seg = o.seg ?? 0.35;
    const c = this.tint(o.tint, o.gain), [g0, g1] = o.grime ?? [0, 0], off: [number, number] = [this.r() * 7, this.r() * 7], skip = o.skip ?? '';
    const put = (at: P3, n: P3, axis: number) => {
      const w: [number, number] = axis === 0 ? [at[2], at[1]] : axis === 1 ? [at[0], at[2]] : [at[0], at[1]];
      const uv: [number, number] = o.turn ? [w[1] + off[0], w[0] + off[1]] : [w[0] + off[0], w[1] + off[1]];
      return this.vert(p, at, n, uv, c, g0 + ((g1 - g0) * (at[1] - y0)) / (y1 - y0 || 1));
    };
    const N = (axis: number, sign: number): P3 => { const n: P3 = [0, 0, 0]; n[axis] = sign; return n; };
    const steps = (axis: number) => Math.max(1, Math.ceil((size[axis] - 2 * b) / seg));
    const along = (axis: number, t: number) => lo[axis] + b + (size[axis] - 2 * b) * t;
    const gone = (axis: number, sign: number) => skip.includes('xyz'[axis] + (sign > 0 ? '+' : '-'));
    for (const a of [0, 1, 2]) for (const sign of [-1, 1]) {
      if (gone(a, sign)) continue;
      const q = (a + 1) % 3, r = (a + 2) % 3, nq = steps(q), nr = steps(r), ids: number[] = [];
      for (let i = 0; i <= nq; i++) for (let j = 0; j <= nr; j++) { const at: P3 = [0, 0, 0]; at[a] = sign > 0 ? hi[a] : lo[a]; at[q] = along(q, i / nq); at[r] = along(r, j / nr); ids.push(put(at, N(a, sign), a)); }
      for (let i = 0; i < nq; i++) for (let j = 0; j < nr; j++) { const k = i * (nr + 1) + j; this.tri(p, ids[k], ids[k + 1], ids[k + nr + 2]); this.tri(p, ids[k], ids[k + nr + 2], ids[k + nr + 1]); }
      if (b <= 0 || q === a) continue;
      // The bevel between this face and the next axis's faces.
      for (const s2 of [-1, 1]) {
        if (gone(q, s2)) continue;
        const e: number[] = [];
        for (let j = 0; j <= nr; j++) {
          const f: P3 = [0, 0, 0], h: P3 = [0, 0, 0]; f[r] = h[r] = along(r, j / nr);
          f[a] = sign > 0 ? hi[a] : lo[a]; f[q] = s2 > 0 ? hi[q] - b : lo[q] + b; h[q] = s2 > 0 ? hi[q] : lo[q]; h[a] = sign > 0 ? hi[a] - b : lo[a] + b;
          e.push(put(f, N(a, sign), a), put(h, N(q, s2), a));
        }
        for (let j = 0; j < nr; j++) { this.tri(p, e[j * 2], e[j * 2 + 1], e[j * 2 + 3]); this.tri(p, e[j * 2], e[j * 2 + 3], e[j * 2 + 2]); }
      }
    }
    if (b > 0) for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
      const sg = [sx, sy, sz]; if (sg.some((v, i) => gone(i, v))) continue;
      const ids = [0, 1, 2].map((a) => put([0, 1, 2].map((i) => { const full = sg[i] > 0 ? hi[i] : lo[i]; return i === a ? full : full - sg[i] * b; }) as P3, N(a, sg[a]), a));
      this.tri(p, ids[0], ids[1], ids[2]);
    }
  }

  /** A curved surface given by a formula over 0..1 by 0..1, seen from both sides when `thick` is off. */
  sheet(s: Skin, nu: number, nv: number, f: (u: number, v: number) => P3, o: Look & { uv?: (u: number, v: number) => [number, number]; flip?: boolean; both?: boolean } = {}) {
    const p = this.part(s), c = this.tint(o.tint, o.gain), e = 1e-3, [g0, g1] = o.grime ?? [0, 0];
    for (const side of o.both ? [1, -1] : [o.flip ? -1 : 1]) {
      const ids: number[] = [];
      for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
        const u = i / nu, v0 = j / nv, at = f(u, v0), v = Math.max(0.02, v0), d = (a: P3, b: P3) => new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
        const n = d(f(Math.max(0, u - e), v), f(Math.min(1, u + e), v)).cross(d(f(u, Math.max(0, v - e)), f(u, Math.min(1, v + e)))).normalize().multiplyScalar(side);
        ids.push(this.vert(p, at, [n.x, n.y, n.z], o.uv ? o.uv(u, v0) : [at[0], v0], c, g0 + (g1 - g0) * v0));
      }
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const k = i * (nv + 1) + j; this.tri(p, ids[k], ids[k + 1], ids[k + nv + 2]); this.tri(p, ids[k], ids[k + nv + 2], ids[k + nv + 1]); }
    }
  }

  /** A flat printed panel facing you, cut from the shared print sheet. */
  panel(rect: [number, number, number, number], x0: number, x1: number, y0: number, y1: number, z: number, o: Look = {}) {
    const n = Math.max(1, Math.ceil((x1 - x0) / (o.seg ?? 0.5))), [a, b, w, h] = rect;
    this.sheet('print', n, Math.max(1, Math.ceil((y1 - y0) / 0.5)), (u, v) => [x0 + (x1 - x0) * u, y0 + (y1 - y0) * v, z], { ...o, uv: (u, v) => [a + w * u, b + h * v] });
  }

  /** A round shape turned about the upright axis, from [radius, height] pairs. */
  turned(s: Skin, x: number, y: number, z: number, profile: [number, number][], o: Look & { round?: number } = {}) {
    const p = this.part(s), n = o.round ?? 16, c = this.tint(o.tint, o.gain), [g0, g1] = o.grime ?? [0, 0]; let run = 0;
    for (let k = 0; k < profile.length - 1; k++) {
      const [r0, h0] = profile[k], [r1, h1] = profile[k + 1], l = Math.hypot(r1 - r0, h1 - h0) || 1, ids: number[] = [];
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), nn: P3 = [(ca * (h1 - h0)) / l, (r0 - r1) / l, (sa * (h1 - h0)) / l];
        ids.push(this.vert(p, [x + ca * r0, y + h0, z + sa * r0], nn, [a * 0.3, run], c, g0), this.vert(p, [x + ca * r1, y + h1, z + sa * r1], nn, [a * 0.3, run + l], c, g1));
      }
      for (let i = 0; i < n; i++) { this.tri(p, ids[i * 2], ids[i * 2 + 1], ids[i * 2 + 3]); this.tri(p, ids[i * 2], ids[i * 2 + 3], ids[i * 2 + 2]); }
      run += l;
    }
  }

  /** A pipe, cable or bent rod through the given points. */
  tube(s: Skin, points: P3[], radius: number, o: Look & { round?: number } = {}) {
    const p = this.part(s), n = o.round ?? 6, c = this.tint(o.tint, o.gain), pts = points.map((q) => new Vector3(...q)); let run = 0, last: number[] = [];
    let up = Math.abs(pts[1].clone().sub(pts[0]).normalize().y) > 0.9 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0);
    pts.forEach((q, i) => {
      const t = pts[Math.min(pts.length - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize(), side = new Vector3().crossVectors(t, up).normalize(); up = new Vector3().crossVectors(side, t).normalize();
      if (i) run += q.distanceTo(pts[i - 1]); const ids: number[] = [];
      for (let k = 0; k <= n; k++) { const a = (k / n) * Math.PI * 2, d = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a)); ids.push(this.vert(p, [q.x + d.x * radius, q.y + d.y * radius, q.z + d.z * radius], [d.x, d.y, d.z], [k / n / 10, run], c, 0)); }
      if (i) for (let k = 0; k < n; k++) { this.tri(p, last[k], last[k + 1], ids[k + 1]); this.tri(p, last[k], ids[k + 1], ids[k]); }
      last = ids;
    });
  }

  /** A wire that hangs between two points. */
  wire(a: P3, b: P3, sag: number, radius = 0.006, tint = '#15161a') {
    const n = 12; this.tube('paint', Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 4 * sag * t * (1 - t), a[2] + (b[2] - a[2]) * t] as P3; }), radius, { tint, round: 4 });
  }

  /** Solid built-up shapes standing out from z. `face` is the front, `rim` the sides, `round` how far the front edge is rolled over. */
  solid(shapes: Shape[], z: number, depth: number, face: Look & { skin?: Skin }, rim: Look, round = 0) {
    for (const s of shapes) {
      const g = new ExtrudeGeometry(s, round ? { depth: depth - round, bevelEnabled: true, bevelThickness: round, bevelSize: round, bevelOffset: -round, bevelSegments: 4, curveSegments: 10 } : { depth, bevelEnabled: false, curveSegments: 10 }), pos = g.attributes.position, nor = g.attributes.normal;
      for (let i = 0; i < pos.count; i += 3) {
        const nz = nor.getZ(i); if (nz < -0.05) continue;
        const look = nz > 0.3 ? face : rim, p = this.part(nz > 0.3 ? (face.skin ?? 'paint') : 'paint'), c = this.tint(look.tint, look.gain);
        const ids = [0, 1, 2].map((j) => this.vert(p, [pos.getX(i + j), pos.getY(i + j), pos.getZ(i + j) + z], [nor.getX(i + j), nor.getY(i + j), nz], [pos.getX(i + j), pos.getY(i + j)], c, 0)); this.tri(p, ids[0], ids[1], ids[2]);
      }
    }
  }
  /** Built-up capitals, stretched so their ink fills the box from x y to x + w, y + h. */
  letters(text: string, x: number, y: number, z: number, w: number, h: number, depth: number, face: Look & { skin?: Skin }, rim: Look, font: Font = arimoBold) {
    const shapes = font.generateShapes(text, 1), b = new Box2(); for (const s of shapes) for (const p of s.getPoints(6)) b.expandByPoint(p);
    const kx = w / (b.max.x - b.min.x), ky = h / (b.max.y - b.min.y), put = (v: Vector2) => new Vector2((v.x - b.min.x) * kx + x, (v.y - b.min.y) * ky + y);
    this.solid(shapes.map((s) => { const { shape, holes } = s.extractPoints(5), n = new Shape(shape.map(put)); n.holes.push(...holes.map((q) => new Path(q.map(put)))); return n; }), z, depth, face, rim);
  }

  /** A loose bunch of leaves filling a ball, for pot plants and climbers. `at` places each leaf. */
  leaves(count: number, size: number, tints: string[], at: (r: () => number) => { p: P3; away: P3 }) {
    const r = this.r;
    for (let i = 0; i < count; i++) {
      const { p, away } = at(r), d = new Vector3(...away).add(new Vector3(r() - 0.5, r() * 0.5 - 0.45, r() - 0.5)).normalize(), side = new Vector3().crossVectors(d, new Vector3(r() * 0.4, 1, r() * 0.4)).normalize(), up = new Vector3().crossVectors(side, d), l = size * (0.7 + r() * 0.6);
      this.sheet('leaf', 3, 2, (u, v) => { const w = l * 0.36 * Math.sin(Math.min(1, 0.1 + u * 0.92) * Math.PI) ** 0.8 * (v - 0.5) * 2, q = new Vector3(...p).addScaledVector(d, l * u).addScaledVector(side, w).addScaledVector(up, Math.abs(w) * 0.35 - l * 0.35 * u * u); return [q.x, q.y, q.z]; }, { tint: tints[Math.floor(r() * tints.length)] });
    }
  }

  /** Total triangles so far. */
  get triangles() { let n = 0; for (const p of this.parts.values()) n += p.idx.length / 3; return n; }
}

export type { BufferGeometry };
