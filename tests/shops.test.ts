import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { layouts } from '../src/core/layout';
import { build } from '../src/world/build';
import { rng, uncut } from '../src/core/geom';
import { lean, leanReady, STEPS } from '../src/market/lean';
import { DESIGNS } from '../src/market/designs';
import { gunzipSync } from 'node:zlib';
import { fingerprint, points, squeeze, unsqueeze } from '../src/market/light';

const world = build(layouts.real);

test('every shopfront has up-to-date soft light', () => {
  for (const s of world.shops) {
    const { mark, light } = unsqueeze(gunzipSync(readFileSync(`src/assets/light/real-${s.id}.bin`)));
    assert.equal(mark, fingerprint(s.shop, s.out), `${s.design.name}: run "npm run bake"`); assert.equal(light.length, points(s.shop) * 8);
  }
});

test('light survives being squeezed', () => {
  const r = rng(4), light = Uint8Array.from({ length: 8000 }, (_, i) => (i % 8 === 7 ? 0 : Math.floor(r() * 256))), back = unsqueeze(squeeze(light, 77)); assert.equal(back.mark, 77);
  light.forEach((v, i) => assert.ok(Math.abs(v - back.light[i]) <= 1, `${v} came back as ${back.light[i]}`));
});

test('simpler copies of a shop stay the right size and get lighter', async () => {
  await leanReady; const s = world.shops.find((x) => x.id === 'cafe-sandoz')!, p = s.shop.kit.parts.get('paint')!, n = p.pos.length / 3, all = lean(p, new Uint8Array(n * 8).fill(90));
  const size = (pos: ArrayLike<number>) => [0, 1, 2].flatMap((a) => { let lo = 1e9, hi = -1e9; for (let i = a; i < pos.length; i += 3) { lo = Math.min(lo, pos[i]); hi = Math.max(hi, pos[i]); } return [lo, hi]; }), real = size(p.pos);
  all.forEach((l, k) => { assert.ok(l.idx.length < (k ? all[k - 1].idx.length : p.idx.length)); size(l.pos).forEach((v, i) => assert.ok(Math.abs(v - real[i]) < STEPS[k].stray * 3 + (k > 2 ? 0.6 : 0.01), // beyond 55 m, sticks a centimetre or two thick (the menu board legs) may go
      `step ${k}: ${v} instead of ${real[i]}`)); });
});

test('up close, a flat wall keeps the shadows baked onto it', async () => {
  await leanReady; const N = 24, pos: number[] = [], nor: number[] = [], uv: number[] = [], col: number[] = [], grime: number[] = [], idx: number[] = [], light = new Uint8Array((N + 1) ** 2 * 8);
  const lit = (x: number, y: number) => Math.round(120 + 100 * Math.sin(x * 2.5) * Math.cos(y * 2));
  for (let y = 0; y <= N; y++) for (let x = 0; x <= N; x++) { light.fill(lit((x / N) * 3, (y / N) * 3), pos.length / 3 * 8, pos.length / 3 * 8 + 8); pos.push((x / N) * 3, (y / N) * 3, 0); nor.push(0, 0, 1); uv.push(x / N, y / N); col.push(1, 1, 1); grime.push(0); }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const a = y * (N + 1) + x; idx.push(a, a + 1, a + N + 2, a, a + N + 2, a + N + 1); }
  lean({ pos, nor, uv, col, grime, idx }, light, 2).forEach((l, level) => {
    let worst = 0;
    for (let i = 0; i < pos.length; i += 3) for (let t = 0; t < l.idx.length; t += 3) {
      const [a, b, c] = [l.idx[t], l.idx[t + 1], l.idx[t + 2]], at = (v: number) => [l.pos[v * 3], l.pos[v * 3 + 1]], [A, B, C] = [at(a), at(b), at(c)], d = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]);
      if (Math.abs(d) < 1e-9) continue;
      const v = ((pos[i] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (pos[i + 1] - A[1])) / d, w = ((B[0] - A[0]) * (pos[i + 1] - A[1]) - (pos[i] - A[0]) * (B[1] - A[1])) / d; if (v < -1e-6 || w < -1e-6 || v + w > 1 + 1e-6) continue;
      worst = Math.max(worst, Math.abs((1 - v - w) * l.light[a * 8] + v * l.light[b * 8] + w * l.light[c * 8] - light[(i / 3) * 8])); break;
    }
    assert.ok(worst < 14, `level ${level} is off by ${worst.toFixed(0)} of 255`);
  });
});

test('simpler copies keep the strongest paint colours', async () => {
  await leanReady; let checked = 0;
  for (const s of world.shops) for (const p of s.shop.kit.parts.values()) {
    const top = p.col.reduce((a, b) => Math.max(a, b), 0); if (top <= 4) continue; checked++;
    const near = lean(p, new Uint8Array(p.pos.length / 3 * 8), 1)[0].col.reduce((a, b) => Math.max(a, b), 0); assert.ok(near > top * 0.98, `${s.id}: ${near} instead of ${top}`);
  }
  assert.ok(checked > 0);
});

test('every shopfront stands against a building and opens its wall', () => {
  for (const s of world.shops) {
    assert.ok(s.block, `${s.design.name} is not against any building`);
    const cut = world.prisms.flatMap((p) => p.cuts ?? []).filter((c) => c.shop === s.id); assert.equal(cut.length, 1, s.design.name);
    assert.ok(cut[0].to - cut[0].from > s.design.width - 0.6 - (s.design.over ?? 0), `${s.design.name} runs past the end of its building`);
  }
});

test('detailed shops do not overlap on a wall', () => {
  for (const p of world.prisms) for (const a of p.cuts ?? []) for (const b of p.cuts ?? []) if (a !== b && a.edge === b.edge)
    assert.ok(Math.min(a.to, b.to) - Math.max(a.from, b.from) < 0.25 || Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) < 0.05, `${a.shop} and ${b.shop} overlap`);
});

test('the plain signs a shop replaces really exist', () => {
  const ids = new Set([...(layouts.real.signs ?? []), ...(layouts.real.fronts ?? [])].map((s) => s.id));
  for (const d of Object.values(DESIGNS)) for (const id of d.signs ?? []) assert.ok(ids.has(id), `${d.name} replaces an unknown sign: ${id}`);
});

test('an opening leaves the rest of the wall standing', () => {
  assert.deepEqual(uncut(10, 0, 12, [{ edge: 0, from: 2, to: 5, y0: 3, y1: 6 }]), [[0, 2, 0, 12], [2, 5, 0, 3], [2, 5, 6, 12], [5, 10, 0, 12]]);
  assert.deepEqual(uncut(10, 0, 12, [{ edge: 0, from: 0, to: 10, y0: 0, y1: 13 }]), []);
});
