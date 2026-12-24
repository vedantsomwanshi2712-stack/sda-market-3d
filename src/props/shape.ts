/** Builds street furniture out of boxes, pipes and turned shapes. Colours, shine and wear travel with each corner, so all of it shares one material. */
import { BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, Matrix4, Vector3 } from 'three';

export type P3 = [number, number, number];
/** `rough` and `metal` as usual, `wear` 0 to 1 for rust and dust, `glow` for lit panels. */
export interface Finish { c: string; rough?: number; metal?: number; wear?: number; glow?: number }
const V = (p: P3) => new Vector3(p[0], p[1], p[2]), TAU = Math.PI * 2;

export class Shape {
  private pos: number[] = []; private nor: number[] = []; private uv: number[] = []; private col: number[] = []; private aux: number[] = []; private idx: number[] = [];
  private m = new Matrix4(); private f: Finish = { c: '#ffffff' }; private tint = new Color();
  get triangles() { return this.idx.length / 3; }
  use(f: Finish) { this.f = f; this.tint.set(f.c); return this; }
  at(x: number, y: number, z: number, make: () => void, turn = 0, tip = 0, roll = 0) { const old = this.m; this.m = old.clone().multiply(new Matrix4().makeTranslation(x, y, z)).multiply(new Matrix4().makeRotationY(turn)).multiply(new Matrix4().makeRotationX(tip)).multiply(new Matrix4().makeRotationZ(roll)); make(); this.m = old; return this; }
  private v(p: Vector3, n: Vector3, uv?: [number, number]): number {
    const q = p.clone().applyMatrix4(this.m), d = n.clone().transformDirection(this.m), f = this.f; this.pos.push(q.x, q.y, q.z); this.nor.push(d.x, d.y, d.z); this.uv.push(...(uv ?? [-1, -1])); this.col.push(this.tint.r, this.tint.g, this.tint.b); this.aux.push(f.rough ?? 0.6, f.metal ?? 0, f.wear ?? 0.3, f.glow ?? 0); return this.pos.length / 3 - 1;
  }
  private face(q: Vector3[], uv?: [number, number][]) { const n = q[1].clone().sub(q[0]).cross(q[2].clone().sub(q[0])).normalize(), i = q.map((p, k) => this.v(p, n, uv?.[k])); for (let k = 2; k < i.length; k++) this.idx.push(i[0], i[k - 1], i[k]); }

  /** A box by its middle on the ground plan: x, bottom, z, then width, height, depth. */
  box(x: number, y: number, z: number, w: number, h: number, d: number) {
    const a = x - w / 2, b = x + w / 2, c = y + h, e = z - d / 2, g = z + d / 2, P = (i: number, j: number, k: number) => new Vector3(i, j, k);
    this.face([P(a, y, g), P(b, y, g), P(b, c, g), P(a, c, g)]); this.face([P(b, y, e), P(a, y, e), P(a, c, e), P(b, c, e)]); this.face([P(b, y, g), P(b, y, e), P(b, c, e), P(b, c, g)]); this.face([P(a, y, e), P(a, y, g), P(a, c, g), P(a, c, e)]); this.face([P(a, c, g), P(b, c, g), P(b, c, e), P(a, c, e)]); this.face([P(a, y, e), P(b, y, e), P(b, y, g), P(a, y, g)]); return this;
  }
  /** A box that narrows upwards: bottom and top sizes. */
  taper(y0: number, y1: number, w0: number, d0: number, w1: number, d1: number, open = false) {
    const R = (y: number, w: number, d: number) => [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([i, k]) => new Vector3((i * w) / 2, y, (k * d) / 2)), a = R(y0, w0, d0), b = R(y1, w1, d1);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.face([a[i], a[j], b[j], b[i]]); if (open) this.face([a[j], a[i], b[i], b[j]]); } if (!open) this.face(b); return this;
  }
  /** Turned about the upright axis, from [radius, height] pairs, creased between pairs. */
  turned(profile: [number, number][], round = 14) {
    for (let k = 0; k < profile.length - 1; k++) {
      const [r0, h0] = profile[k], [r1, h1] = profile[k + 1], l = Math.hypot(r1 - r0, h1 - h0) || 1; let last: number[] = [];
      for (let i = 0; i <= round; i++) { const a = (i / round) * TAU, x = Math.cos(a), z = Math.sin(a), n = new Vector3((x * (h1 - h0)) / l, (r0 - r1) / l, (z * (h1 - h0)) / l), ids = [this.v(new Vector3(x * r0, h0, z * r0), n), this.v(new Vector3(x * r1, h1, z * r1), n)]; if (i) this.idx.push(last[0], last[1], ids[1], last[0], ids[1], ids[0]); last = ids; }
    } return this;
  }
  /** The same with one flowing curve through the pairs, for pots and domes. */
  curved(profile: [number, number][], round = 20, steps = 4) {
    const line = new CatmullRomCurve3(profile.map(([r, h]) => new Vector3(r, h, 0)), false, 'centripetal').getPoints((profile.length - 1) * steps); let last: number[] = [];
    line.forEach((p, k) => {
      const t = line[Math.min(line.length - 1, k + 1)].clone().sub(line[Math.max(0, k - 1)]).normalize(), ids: number[] = [];
      for (let i = 0; i <= round; i++) { const a = (i / round) * TAU, x = Math.cos(a), z = Math.sin(a), r = Math.max(1e-4, p.x); ids.push(this.v(new Vector3(x * r, p.y, z * r), new Vector3(x * t.y, -t.x, z * t.y))); }
      if (k) for (let i = 0; i < round; i++) this.idx.push(last[i], ids[i], ids[i + 1], last[i], ids[i + 1], last[i + 1]); last = ids;
    }); return this;
  }
  /** A ball resting on y = 0. */
  ball(r: number, squash = 1, round = 12) { const n = Math.ceil(round / 2); return this.curved(Array.from({ length: n + 1 }, (_, i) => [Math.max(1e-4, Math.sin((i / n) * Math.PI) * r), r * squash * (1 - Math.cos((i / n) * Math.PI))] as [number, number]), round, 1); }
  /** A pipe or wire through points. */
  pipe(points: P3[], r: number, round = 6, r1 = r) {
    const p = points.map(V); let up = Math.abs(p[1].clone().sub(p[0]).normalize().y) > 0.9 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0), last: number[] = [];
    p.forEach((q, i) => {
      const t = p[Math.min(p.length - 1, i + 1)].clone().sub(p[Math.max(0, i - 1)]).normalize(), s = new Vector3().crossVectors(t, up).normalize(); up = new Vector3().crossVectors(s, t).normalize(); const ids: number[] = [], w = r + ((r1 - r) * i) / (p.length - 1);
      for (let k = 0; k <= round; k++) { const a = (k / round) * TAU, d = s.clone().multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a)); ids.push(this.v(q.clone().addScaledVector(d, w), d)); }
      if (i) for (let k = 0; k < round; k++) this.idx.push(last[k], last[k + 1], ids[k + 1], last[k], ids[k + 1], ids[k]); last = ids;
    }); return this;
  }
  /** A cable that hangs between two points. */
  wire(a: P3, b: P3, sag: number, r = 0.011, n = 10) { return this.pipe(Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 4 * sag * t * (1 - t), a[2] + (b[2] - a[2]) * t] as P3; }), r, 3); }
  /** A printed panel facing +z, its middle at x, bottom y. */
  print([u, v, du, dv]: number[], x: number, y: number, z: number, w: number, h: number) { const a = x - w / 2, b = x + w / 2, P = (i: number, j: number) => new Vector3(i, j, z); this.face([P(a, y), P(b, y), P(b, y + h), P(a, y + h)], [[u, v], [u + du, v], [u + du, v + dv], [u, v + dv]]); return this; }
  /** The same panel seen from behind. */
  back(rect: number[], x: number, y: number, z: number, w: number, h: number) { return this.at(x, 0, z, () => { this.print(rect, 0, y, 0, w, h); }, Math.PI); }
  geometry(): BufferGeometry {
    const g = new BufferGeometry(), f = (a: number[], n: number) => new BufferAttribute(new Float32Array(a), n);
    g.setAttribute('position', f(this.pos, 3)); g.setAttribute('normal', f(this.nor, 3)); g.setAttribute('uv', f(this.uv, 2)); g.setAttribute('color', f(this.col, 3)); g.setAttribute('aux', f(this.aux, 4)); g.setIndex(new BufferAttribute(new Uint32Array(this.idx), 1)); return g;
  }
}
