/**
 * Every sound, made from scratch. Plain number arrays, so tests can inspect them without a browser.
 * All loops are cross-faded end to start; footsteps come in several variations per surface.
 */
import type { Surface } from '../core/layout';
import { clamp, rng } from '../core/geom';

export const RATE = 32000;
export const STEP_VARIATIONS = 7;
type R = () => number;
const buf = (s: number) => new Float32Array(Math.round(s * RATE));

/** Simple resonant filter (RBJ biquad). */
export function filter(x: Float32Array, type: 'low' | 'high' | 'band', f: number, q = 0.707): Float32Array {
  const w = (2 * Math.PI * Math.min(f, RATE * 0.45)) / RATE, a = Math.sin(w) / (2 * q), c = Math.cos(w), a0 = 1 + a;
  const b = type === 'low' ? [(1 - c) / 2, 1 - c, (1 - c) / 2] : type === 'high' ? [(1 + c) / 2, -(1 + c), (1 + c) / 2] : [a, 0, -a];
  const y = new Float32Array(x.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = (b[0] * x[i] + b[1] * x1 + b[2] * x2 + 2 * c * y1 - (1 - a) * y2) / a0;
    x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v;
  }
  return y;
}
const white = (n: number, r: R) => Float32Array.from({ length: n }, () => r() * 2 - 1);
function mix(into: Float32Array, x: Float32Array, gain: number, at = 0) {
  for (let i = Math.max(0, -at); i < x.length && i + at < into.length; i++) into[i + at] += x[i] * gain;
}
export function normalise(x: Float32Array, peak: number) {
  let m = 0; for (const v of x) m = Math.max(m, Math.abs(v));
  if (m) for (let i = 0; i < x.length; i++) x[i] *= peak / m;
  return x;
}
/** Folds the tail over the head so a loop has no seam. */
export function seamless(x: Float32Array, fade: number): Float32Array {
  const n = Math.round(fade * RATE), out = x.slice(0, x.length - n);
  for (let i = 0; i < n; i++) { const t = i / n; out[i] = x[i] * Math.sqrt(t) + x[out.length + i] * Math.sqrt(1 - t); }
  return out;
}
/** Burst of filtered noise with a soft attack and exponential tail. */
function burst(r: R, dur: number, attack: number, decay: number, type: 'low' | 'high' | 'band', f: number, q = 0.7) {
  const x = filter(white(Math.round(dur * RATE), r), type, f, q);
  for (let i = 0; i < x.length; i++) { const t = i / RATE; x[i] *= Math.min(1, t / attack) * Math.exp(-t / decay) * Math.min(1, (dur - t) / 0.01); }
  return x;
}
function tone(dur: number, f0: number, f1: number, decay: number, attack = 0.002) {
  const x = buf(dur); let p = 0;
  for (let i = 0; i < x.length; i++) {
    const t = i / RATE; p += (2 * Math.PI * (f1 + (f0 - f1) * Math.exp(-t / 0.02))) / RATE;
    x[i] = Math.sin(p) * Math.min(1, t / attack) * Math.exp(-t / decay) * Math.min(1, (dur - t) / 0.01);
  }
  return x;
}

interface StepSound { thump: number; thumpHz: number; scuff: number; scuffHz: number; click: number; clickHz: number; ring: number[]; grit: number; level: number }
const STEP: Record<Surface, StepSound> = {
  paving:   { thump: 0.8, thumpHz: 95,  scuff: 0.5,  scuffHz: 1500, click: 0.28, clickHz: 2600, ring: [],          grit: 4,  level: 0.55 },
  asphalt:  { thump: 0.7, thumpHz: 82,  scuff: 0.7,  scuffHz: 950,  click: 0.1,  clickHz: 1900, ring: [],          grit: 12, level: 0.5 },
  concrete: { thump: 0.7, thumpHz: 110, scuff: 0.45, scuffHz: 1900, click: 0.42, clickHz: 3100, ring: [310],       grit: 3,  level: 0.58 },
  tile:     { thump: 0.5, thumpHz: 125, scuff: 0.25, scuffHz: 2600, click: 0.6,  clickHz: 3600, ring: [720, 1580], grit: 0,  level: 0.55 },
  leaves:   { thump: 0.35, thumpHz: 80, scuff: 0.6,  scuffHz: 3200, click: 0.05, clickHz: 4200, ring: [],          grit: 60, level: 0.55 },
};
export function footstep(surface: Surface, variation: number): Float32Array {
  const s = STEP[surface], r = rng(1000 + variation * 97 + surface.length * 13 + surface.charCodeAt(0));
  const out = buf(surface === 'leaves' ? 0.42 : 0.32), v = (a: number) => 1 + (r() * 2 - 1) * a;
  mix(out, tone(0.14, s.thumpHz * 1.9 * v(0.12), s.thumpHz * v(0.12), 0.032 * v(0.2)), s.thump);
  mix(out, burst(r, 0.03, 0.0008, 0.006, 'band', s.clickHz * v(0.2), 1.1), s.click * 2.2 * v(0.3));
  for (const f of s.ring) mix(out, tone(0.09, f * v(0.06), f * v(0.06), 0.014), 0.12 * v(0.3));
  // The ball of the foot follows the heel: softer and longer.
  const roll = Math.round((0.055 + r() * 0.035) * RATE);
  mix(out, burst(r, 0.16, 0.018, 0.04, 'band', s.scuffHz * v(0.2), 0.6), s.scuff * v(0.3), roll);
  mix(out, tone(0.1, s.thumpHz * 1.2, s.thumpHz * 0.9, 0.022, 0.006), s.thump * 0.35, roll);
  for (let i = 0; i < s.grit; i++) {
    const at = Math.round(Math.pow(r(), 1.3) * 0.24 * RATE);
    mix(out, burst(r, 0.012 + r() * 0.016, 0.0008, 0.003 + r() * 0.004, 'band', (surface === 'leaves' ? 2400 : 1800) + r() * 4200, 1.6), (surface === 'leaves' ? 0.6 : 0.22) * r(), at);
  }
  return normalise(filter(out, 'low', 9000), s.level * v(0.08));
}

/** Echo of a tiled passage: a few early slaps off the walls, then a tail that dulls as it fades. */
export function echo(): [Float32Array, Float32Array] {
  return [1, 2].map((ch) => {
    const r = rng(50 + ch), n = Math.round(1.7 * RATE), bright = white(n, r), dull = filter(bright, 'low', 1100), out = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const t = i / RATE;
      out[i] = (bright[i] * 0.35 * Math.exp(-t / 0.09) + dull[i] * 1.3 * Math.exp(-t / 0.24)) * Math.min(1, t / 0.02) * Math.min(1, (1.7 - t) / 0.2);
    }
    for (const [ms, g] of [[11.5, 0.8], [16, 0.6], [23, 0.55], [35, 0.4], [47, 0.33], [70, 0.22]]) out[Math.round(((ms + ch * 0.9) / 1000) * RATE)] += g * (r() < 0.5 ? -1 : 1);
    return out;
  }) as [Float32Array, Float32Array];
}

export function trafficHum(seed: number, secs: number): Float32Array {
  const r = rng(seed), n = Math.round((secs + 2) * RATE), w = white(n, r), low = filter(filter(w, 'low', 170), 'high', 45), mid = filter(filter(w, 'low', 620), 'high', 200), out = new Float32Array(n);
  const a = r() * 6, b = r() * 6;
  for (let i = 0; i < n; i++) {
    const t = i / RATE, swell = 0.7 + 0.2 * Math.sin(t * 0.61 + a) + 0.15 * Math.sin(t * 1.13 + b);
    out[i] = (low[i] * 2.2 + mid[i] * 0.55 * swell) * swell;
  }
  return normalise(seamless(out, 2), 0.7);
}

/** Two-stroke putter for autos and scooters, smooth hum for cars, low rumble for buses. */
export function engine(kind: 'auto' | 'car' | 'bus' | 'scooter' | 'bike'): Float32Array {
  const set = { auto: [31, 420, 1.3], scooter: [52, 520, 1.2], bike: [38, 380, 0.9], car: [62, 240, 2.2], bus: [24, 210, 1.8] }[kind];
  const r = rng(kind.length * 31 + 5), n = Math.round(4.5 * RATE), pulses = new Float32Array(n), period = RATE / set[0];
  for (let p = 0; p < n - 400; p += period * (1 + (r() - 0.5) * 0.09)) {
    const g = 0.75 + r() * 0.35, at = Math.floor(p);
    for (let i = 0; i < 260 && at + i < n; i++) pulses[at + i] += g * Math.min(1, i / 14) * Math.exp(-i / 45) * (kind === 'car' ? 0.5 : 1);
  }
  const body = filter(filter(pulses, 'low', set[1], 1.1), 'high', 40), tyre = filter(white(n, r), 'band', 750, 0.5), out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = body[i] + tyre[i] * set[2] * 0.22;
  return normalise(seamless(out, 0.5), 0.75);
}

export function horn(seed: number): Float32Array {
  const r = rng(seed), f = 330 + r() * 130, beeps = r() < 0.5 ? [0, 0.2] : [0], out = buf(0.62);
  for (const at of beeps) {
    const d = beeps.length > 1 ? 0.13 : 0.4, x = buf(d);
    for (let i = 0; i < x.length; i++) {
      const t = i / RATE; let v = 0;
      for (const [m, g] of [[1, 0.5], [2, 0.6], [3, 0.5], [4, 0.25], [5, 0.2]]) v += g * (Math.sin(2 * Math.PI * f * m * t) + 0.8 * Math.sin(2 * Math.PI * f * 1.22 * m * t));
      x[i] = v * Math.min(1, t / 0.012) * Math.min(1, (d - t) / 0.03);
    }
    mix(out, x, 1, Math.round(at * RATE));
  }
  return normalise(filter(out, 'low', 1700), 0.6);
}

/** A murmur of several voices: pitched buzz through changing vowel shapes. No words. */
export function chatter(seed: number, secs: number): Float32Array {
  const r = rng(seed), n = Math.round((secs + 1.5) * RATE), out = new Float32Array(n);
  const vowels = [[700, 1200], [450, 1900], [330, 2200], [480, 950], [360, 800], [580, 1700]];
  for (let voice = 0; voice < 7; voice++) {
    const base = 105 + r() * 125, gain = 0.4 + r() * 0.6;
    let t = r() * 1.5;
    while (t < secs + 1) {
      const phrase = 3 + Math.floor(r() * 9);
      for (let k = 0; k < phrase && t < secs + 1; k++) {
        const d = 0.1 + r() * 0.13, x = buf(d), f = base * (1.12 - (k / phrase) * 0.25) * (1 + (r() - 0.5) * 0.12), [f1, f2] = vowels[Math.floor(r() * 6)];
        let p = 0;
        for (let i = 0; i < x.length; i++) { p += f / RATE; x[i] = ((p % 1) * 2 - 1) * Math.sin((Math.PI * i) / x.length); }
        const syll = filter(x, 'band', f1, 4); mix(syll, filter(x, 'band', f2, 7), 0.5);
        mix(out, syll, gain * (0.6 + r() * 0.4), Math.round(t * RATE));
        if (r() < 0.45) mix(out, burst(r, 0.05, 0.01, 0.02, 'band', 3400 + r() * 1500, 1), 0.07 * gain, Math.round((t + d) * RATE));
        t += d + r() * 0.05;
      }
      t += 0.4 + r() * 2.2;
    }
  }
  return normalise(seamless(filter(out, 'low', 2600), 1.5), 0.6);
}

export function kettle(): Float32Array {
  const r = rng(77), n = Math.round(8 * RATE), hiss = filter(white(n, r), 'band', 5200, 0.8), bubble = new Float32Array(n);
  for (let i = 0; i < 260; i++) mix(bubble, tone(0.04, 260 + r() * 500, 400 + r() * 600, 0.01), 0.25 * r(), Math.floor(r() * (n - 2000)));
  for (let i = 0; i < n; i++) bubble[i] += hiss[i] * (0.55 + 0.25 * Math.sin((i / RATE) * 1.9) * Math.sin((i / RATE) * 0.7));
  return normalise(seamless(bubble, 1), 0.5);
}
export function clink(seed: number): Float32Array {
  const r = rng(seed), out = buf(0.5), f = 2100 + r() * 1300;
  for (const [m, g, d] of [[1, 1, 0.09], [2.32, 0.5, 0.05], [3.9, 0.25, 0.03]]) mix(out, tone(0.45, f * m, f * m, d, 0.0006), g);
  if (r() < 0.5) mix(out, out.slice(0, 6000), 0.4, 2600);
  return normalise(out, 0.4);
}
export function bird(seed: number): Float32Array {
  const r = rng(seed), out = buf(1.5), kind = seed % 4, base = [2600, 3500, 1500, 4300][kind] * (0.92 + r() * 0.16);
  let at = 0.02;
  for (let n = 0, count = [4, 7, 2, 5][kind] + Math.floor(r() * 3); n < count; n++) {
    const d = [0.11, 0.05, 0.28, 0.08][kind] * (0.85 + r() * 0.3), x = buf(d), sweep = [500, 1300, 260, -900][kind];
    let p = 0;
    for (let i = 0; i < x.length; i++) {
      const u = i / x.length, f = base + sweep * Math.sin(u * Math.PI) + (kind === 3 ? 180 * Math.sin(u * 60) : 0);
      p += (2 * Math.PI * f) / RATE; x[i] = (Math.sin(p) + 0.12 * Math.sin(2 * p)) * Math.pow(Math.sin(Math.PI * u), 1.4);
    }
    mix(out, x, 0.7 + r() * 0.3, Math.round(at * RATE));
    at += d + [0.09, 0.035, 0.16, 0.06][kind] * (0.8 + r() * 0.4);
    if (at > 1.2) break;
  }
  return normalise(out, 0.4);
}
export function breeze(seed: number): Float32Array {
  const r = rng(seed), n = Math.round(15 * RATE), w = white(n, r), soft = filter(filter(w, 'high', 900), 'low', 4200), out = new Float32Array(n);
  for (let i = 0; i < n; i++) { const t = i / RATE; out[i] = soft[i] * Math.pow(0.5 + 0.3 * Math.sin(t * 0.83 + seed) + 0.2 * Math.sin(t * 2.1), 1.6); }
  return normalise(seamless(out, 2), 0.45);
}
export function bark(): Float32Array {
  const r = rng(9), out = buf(0.85);
  for (const at of [0, 0.34]) {
    const x = buf(0.2); let p = 0;
    for (let i = 0; i < x.length; i++) { const u = i / x.length; p += (330 + 330 * Math.sin(Math.min(1, u * 1.6) * Math.PI)) / RATE; x[i] = (((p % 1) * 2 - 1) * 0.8 + (r() * 2 - 1) * 0.5) * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.6)), 1.5); }
    const y = filter(x, 'band', 850, 1.6); mix(y, filter(x, 'band', 1700, 2.5), 0.5); mix(out, y, 1, Math.round(at * RATE));
  }
  return normalise(out, 0.5);
}
/** A shop door: latch, then a small two-note bell. */
export function door(): Float32Array {
  const r = rng(12), out = buf(1.4);
  mix(out, burst(r, 0.05, 0.001, 0.012, 'band', 1300, 1.4), 0.9); mix(out, tone(0.12, 180, 120, 0.03), 0.5);
  for (const [f, at] of [[1318, 0.12], [1046, 0.36]]) { mix(out, tone(0.9, f, f, 0.2), 0.35, Math.round(at * RATE)); mix(out, tone(0.5, f * 2.76, f * 2.76, 0.06), 0.1, Math.round(at * RATE)); }
  return normalise(out, 0.45);
}
/** Unhurried plucked tune, made up note by note. Nothing to license. */
export function music(seed: number): Float32Array {
  const r = rng(seed), beat = 0.42, bars = 12, n = Math.round((bars * 4 * beat + 2) * RATE), out = new Float32Array(n);
  const scale = [0, 2, 4, 7, 9, 12, 14, 16], roots = [0, 9, 5, 7, 0, 4, 5, 7, 9, 5, 7, 0], key = seed % 2 ? 196 : 220;
  const pluck = (f: number, dur: number, soft: number) => {
    const len = Math.round(RATE / f), line = filter(white(len, r), 'low', soft), x = buf(dur);
    for (let i = 0; i < x.length; i++) { const j = i % len, v = line[j]; line[j] = (v + line[(j + 1) % len]) * 0.498; x[i] = v * Math.min(1, (x.length - i) / 800); }
    return x;
  };
  let step = 3;
  for (let b = 0; b < bars * 4; b++) {
    const t = Math.round(b * beat * RATE), root = roots[Math.floor(b / 4)];
    if (b % 4 === 0) mix(out, pluck((key / 2) * Math.pow(2, root / 12), 1.6, 900), 0.9, t);
    if (b % 4 === 2) for (const k of [0, 7]) mix(out, pluck(key * Math.pow(2, (root + k) / 12), 1, 1600), 0.35, t);
    if (r() < 0.68) { step = clamp(step + Math.floor(r() * 5) - 2, 0, 7); mix(out, pluck(key * 2 * Math.pow(2, scale[step] / 12), 0.9, 4000), 0.6, t + (r() < 0.3 ? Math.round((beat / 2) * RATE) : 0)); }
  }
  // Heard through a small shop speaker.
  return normalise(seamless(filter(filter(out, 'high', 170), 'low', 3200), 2), 0.5);
}
export function signHum(): Float32Array {
  const x = buf(2);
  for (let i = 0; i < x.length; i++) { const t = i / RATE; x[i] = Math.sin(2 * Math.PI * 100 * t) * 0.6 + Math.sin(2 * Math.PI * 200 * t) * 0.3 + Math.sin(2 * Math.PI * 400 * t) * 0.12 + Math.sin(2 * Math.PI * 700 * t) * 0.05; }
  return normalise(x, 0.3);
}

/** Picks the next variation: random, but never the one just played. */
export class Picker {
  private last = -1;
  constructor(private n: number, private r: R) {}
  next(): number {
    let i = Math.floor(this.r() * (this.last < 0 ? this.n : this.n - 1));
    if (this.last >= 0 && i >= this.last) i++;
    return (this.last = i);
  }
}
