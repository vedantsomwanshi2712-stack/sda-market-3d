/**
 * Makes simpler copies of a shape for looking at from further off. Each copy may stray from the real surface by a set number of millimetres,
 * and the distance it is used from is chosen so that this is less than one dot on the screen. Baked light, colours and textures count as part of the shape.
 */
import { MeshoptSimplifier } from 'meshoptimizer/simplifier';
import type { Part } from './kit';

/** Corner data ready for drawing. `light` is 8 numbers a corner, straight from the bake. */
export interface Lean { pos: Float32Array; nor: Int8Array; uv: Float32Array; col: Float32Array; grime: Uint8Array; light: Uint8Array; idx: Uint32Array }
/** `from` is metres from the eye, `stray` metres off the true surface. Below 0.8 thousandths of the distance is under a dot on a laptop screen. */
export const STEPS = [{ from: 0, stray: 0.0012 }, { from: 9, stray: 0.007 }, { from: 22, stray: 0.017 }, { from: 55, stray: 0.045 }];
export const leanReady = MeshoptSimplifier.ready;

const WIDE = 17, GLOW = 9;
/** How much more the baked light counts than the rest at each level. Up close, a shadow that slides along a wall shows long before the shape does. */
const CARE = [16, 16, 10, 4];

/** Corner data as the simplifier needs it: places, then `wide` numbers a corner that must stay right too. `like` is how much each may differ to weigh as much as straying the whole allowed distance. */
interface Raw { pos: ArrayLike<number>; att: Float32Array; wide: number; like: number[]; idx: ArrayLike<number> }
interface Slim { pos: Float32Array; att: Float32Array; idx: Uint32Array; count: number }

/** The same surface at each level of detail, most detailed first. */
function slim({ pos: p, att: data, wide, like, idx: tris }: Raw, levels: number): Slim[] {
  const n = p.length / 3, K = 3 + wide, keyed = new Int32Array(n * K), same = new Uint32Array(n), first: number[] = [], lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (let i = 0; i < n; i++) { for (let a = 0; a < 3; a++) { const v = p[i * 3 + a]; if (v < lo[a]) lo[a] = v; if (v > hi[a]) hi[a] = v; keyed[i * K + a] = Math.round(v * 5000); } for (let a = 0; a < wide; a++) keyed[i * K + 3 + a] = Math.round((data[i * wide + a] / like[a]) * 12); }
  // Corners that agree in everything become one corner.
  const slots = new Int32Array(1 << Math.ceil(Math.log2(n * 2 + 1))).fill(-1), mask = slots.length - 1;
  for (let i = 0; i < n; i++) {
    let h = 0; for (let a = 0; a < K; a++) { h = Math.imul(h ^ keyed[i * K + a], 0x9e3779b1); h ^= h >>> 15; } h = (h ^ (h >>> 13)) & mask;
    for (;;) { const j = slots[h]; if (j < 0) { slots[h] = i; same[i] = first.length; first.push(i); break; } let eq = true; for (let a = 0; a < K && eq; a++) eq = keyed[j * K + a] === keyed[i * K + a]; if (eq) { same[i] = same[j]; break; } h = (h + 1) & mask; }
  }
  const m = first.length, pos = new Float32Array(m * 3), att = new Float32Array(m * wide), idx = new Uint32Array(tris.length);
  first.forEach((i, j) => { for (let a = 0; a < 3; a++) pos[j * 3 + a] = p[i * 3 + a]; att.set(data.subarray(i * wide, (i + 1) * wide), j * wide); }); for (let i = 0; i < idx.length; i++) idx[i] = same[tris[i]];
  const size = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2], 1e-3); let now: Uint32Array = idx;
  return STEPS.slice(0, levels).map(({ stray }, level) => {
    // The simplifier measures everything against the size of the whole shape, so the weights are turned round to give millimetres.
    now = MeshoptSimplifier.simplifyWithAttributes(now, pos, 3, att, wide, like.map((d, a) => stray / (d * (1 + level * 0.6)) / size * (a >= GLOW && wide === WIDE ? CARE[level] : 1)), null, 0, stray, level ? ['ErrorAbsolute', 'Prune', 'Permissive'] : ['ErrorAbsolute'])[0];
    // Keep only the corners that are still used.
    const to = new Int32Array(m).fill(-1), out = new Uint32Array(now.length); let count = 0; for (let i = 0; i < now.length; i++) { const v = now[i]; if (to[v] < 0) to[v] = count++; out[i] = to[v]; }
    const o: Slim = { pos: new Float32Array(count * 3), att: new Float32Array(count * wide), idx: out, count }; to.forEach((j, i) => { if (j < 0) return; o.pos.set(pos.subarray(i * 3, i * 3 + 3), j * 3); o.att.set(att.subarray(i * wide, (i + 1) * wide), j * wide); }); return o;
  });
}

const LIKE = [0.14, 0.14, 0.14, 0.012, 0.012, 0.05, 0.05, 0.05, 0.12, 0.05, 0.05, 0.05, 0.05, 0.05, 0.05, 0.05, 0.05];
/** One surface of a shop at every level of detail. `light` holds 8 bytes for each corner of the part. */
export function lean(p: { [K in keyof Part]: ArrayLike<number> }, light: Uint8Array, levels = STEPS.length): Lean[] {
  const n = p.pos.length / 3, att = new Float32Array(n * WIDE);
  for (let i = 0; i < n; i++) { const o = i * WIDE; for (let a = 0; a < 3; a++) { att[o + a] = p.nor[i * 3 + a]; att[o + 5 + a] = p.col[i * 3 + a]; } att[o + 3] = p.uv[i * 2]; att[o + 4] = p.uv[i * 2 + 1]; att[o + 8] = p.grime[i]; for (let a = 0; a < 8; a++) att[o + GLOW + a] = light[i * 8 + a] / 255; }
  return slim({ pos: p.pos, att, wide: WIDE, like: LIKE, idx: p.idx }, levels).map(({ pos, att: t, idx, count: c }) => {
    const o: Lean = { pos, nor: new Int8Array(c * 3), uv: new Float32Array(c * 2), col: new Float32Array(c * 3), grime: new Uint8Array(c), light: new Uint8Array(c * 8), idx };
    for (let i = 0; i < c; i++) { const q = i * WIDE; for (let a = 0; a < 3; a++) { o.nor[i * 3 + a] = Math.round(t[q + a] * 127); o.col[i * 3 + a] = t[q + 5 + a]; } o.uv[i * 2] = t[q + 3]; o.uv[i * 2 + 1] = t[q + 4]; o.grime[i] = Math.round(t[q + 8] * 255); for (let a = 0; a < 8; a++) o.light[i * 8 + a] = Math.round(t[q + GLOW + a] * 255); } return o;
  });
}

const GROUND = 10, GROUND_LIKE = [0.14, 0.14, 0.14, 0.012, 0.012, 0.05, 0.05, 0.05, 0.1, 0.1];
export interface Ground { pos: Float32Array; nor: Float32Array; uv: Float32Array; col: Float32Array; aux: Float32Array; idx: Uint32Array }
/** The same for ground, walls and steps, which have wear and dirt instead of baked light. `tris` picks the triangles to use. */
export function leanGround(p: { pos: number[]; nor: number[]; uv: number[]; col: number[]; aux: number[] }, tris: number[], levels = STEPS.length): Ground[] {
  const to = new Map<number, number>(), idx = tris.map((v) => { let j = to.get(v); if (j === undefined) to.set(v, j = to.size); return j; }), n = to.size, pos = new Float32Array(n * 3), att = new Float32Array(n * GROUND);
  for (const [i, j] of to) { const o = j * GROUND; for (let a = 0; a < 3; a++) { pos[j * 3 + a] = p.pos[i * 3 + a]; att[o + a] = p.nor[i * 3 + a]; att[o + 5 + a] = p.col[i * 3 + a]; } for (let a = 0; a < 2; a++) { att[o + 3 + a] = p.uv[i * 2 + a]; att[o + 8 + a] = p.aux[i * 2 + a]; } }
  return slim({ pos, att, wide: GROUND, like: GROUND_LIKE, idx }, levels).map(({ pos, att: t, idx, count: c }) => {
    const take = (from: number, size: number) => { const out = new Float32Array(c * size); for (let i = 0; i < c; i++) for (let a = 0; a < size; a++) out[i * size + a] = t[i * GROUND + from + a]; return out; };
    return { pos, nor: take(0, 3), uv: take(3, 2), col: take(5, 3), aux: take(8, 2), idx };
  });
}

/** A bare shape from loose triangles, simplified to within `stray` metres. For shadows. */
export function plain(loose: ArrayLike<number>, stray: number): { pos: Float32Array; idx: Uint32Array } {
  const at = new Map<string, number>(), pos: number[] = [], idx = new Uint32Array(loose.length / 3);
  for (let i = 0; i < idx.length; i++) { const x = loose[i * 3], y = loose[i * 3 + 1], z = loose[i * 3 + 2], k = `${Math.round(x * 1000)},${Math.round(y * 1000)},${Math.round(z * 1000)}`; let j = at.get(k); if (j === undefined) { at.set(k, j = pos.length / 3); pos.push(x, y, z); } idx[i] = j; }
  if (!idx.length) return { pos: new Float32Array(0), idx };
  const all = new Float32Array(pos), out = MeshoptSimplifier.simplify(idx, all, 3, 0, stray, ['ErrorAbsolute', 'Prune'])[0], [map, n] = MeshoptSimplifier.compactMesh(out), kept = new Float32Array(n * 3);
  map.forEach((j, i) => { if (j !== 0xffffffff) kept.set(all.subarray(i * 3, i * 3 + 3), j * 3); }); return { pos: kept, idx: out };
}
