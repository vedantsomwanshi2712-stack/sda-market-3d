import test from 'node:test';
import assert from 'node:assert/strict';
import * as synth from '../src/audio/synth';
import { rng } from '../src/core/geom';
import type { Surface } from '../src/core/layout';

const rms = (x: Float32Array) => Math.sqrt(x.reduce((a, v) => a + v * v, 0) / x.length), peak = (x: Float32Array) => x.reduce((a, v) => Math.max(a, Math.abs(v)), 0);
const brightness = (x: Float32Array) => { let c = 0; for (let i = 1; i < x.length; i++) c += Math.abs(x[i] - x[i - 1]); return c / x.reduce((a, v) => a + Math.abs(v), 0); };

test('each surface has at least 5 distinct, clean footsteps', () => {
  for (const s of ['paving', 'asphalt', 'concrete', 'tile', 'leaves'] as Surface[]) {
    const all = Array.from({ length: synth.STEP_VARIATIONS }, (_, i) => synth.footstep(s, i)); assert.ok(all.length >= 5);
    for (const a of all) { assert.ok(peak(a) < 0.75 && rms(a) > 0.01, `${s} level`); assert.ok(Math.abs(a[0]) < 0.02 && Math.abs(a[a.length - 1]) < 0.01, `${s} would click`); }
    for (let i = 0; i < all.length; i++) for (let j = 0; j < i; j++) assert.ok(rms(all[i].map((v, k) => v - all[j][k])) > 0.005);
  }
});

test('surfaces sound different: tile is brighter than asphalt, leaves are brightest', () => {
  const b = (s: Surface) => brightness(synth.footstep(s, 0)); assert.ok(b('tile') > b('asphalt') && b('leaves') > b('asphalt'));
});

test('no variation is ever played twice in a row', () => {
  const p = new synth.Picker(7, rng(1)); let last = -1; const seen = new Set<number>();
  for (let i = 0; i < 5000; i++) { const n = p.next(); assert.notEqual(n, last); last = n; seen.add(n); } assert.equal(seen.size, 7);
});

test('loops join without a click', () => {
  for (const [name, x] of Object.entries({ hum: synth.trafficHum(1, 13), chatter: synth.chatter(4, 13), kettle: synth.kettle(), breeze: synth.breeze(2), music: synth.music(1), sign: synth.signHum(), auto: synth.engine('auto') })) {
    let biggest = 0; for (let i = 1; i < x.length; i++) biggest = Math.max(biggest, Math.abs(x[i] - x[i - 1]));
    assert.ok(Math.abs(x[0] - x[x.length - 1]) <= biggest * 1.05, name); assert.ok(peak(x) <= 0.76 && rms(x) > 0.01, name);
  }
});

test('one-off sounds start and end silent', () => {
  for (const x of [synth.horn(20), synth.clink(41), synth.bird(60), synth.bird(63), synth.bark(), synth.door()]) assert.ok(Math.abs(x[0]) < 0.02 && Math.abs(x[x.length - 1]) < 0.02);
});
