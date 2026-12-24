import * as synth from './synth';
import { file } from '../core/files';
import { breathe } from '../core/start';
import type { Layout, Surface } from '../core/layout';
import type { Footfall } from '../player/player';
import type { Vehicle } from '../life/traffic';
import { clamp, rng } from '../core/geom';
import { WALK } from '../core/config';

export interface Volumes { footsteps: number; surroundings: number; music: number; muted: boolean }
type EngineKind = 'car' | 'auto' | 'bus' | 'scooter' | 'bike';
const ENGINE: Record<Vehicle['kind'], EngineKind> = { sedan: 'car', hatch: 'car', tall: 'car', suv: 'car', carrier: 'car', bus: 'bus', auto: 'auto', scooter: 'scooter', motorbike: 'bike' };
const LOUD: Record<EngineKind, number> = { car: 0.4, auto: 0.36, bus: 0.5, scooter: 0.26, bike: 0.34 };
/** Street recordings, cut by tools/sounds/cut.py. The generated versions stand in if one can't be read. */
const RECORDED: [string, string, boolean][] = [['hum', 'street-1', true], ['hum', 'street-2', true], ['hum', 'street-3', true], ['engine-auto', 'engine-auto', true], ['engine-bike', 'engine-bike', true], ['engine-scooter', 'engine-bike', true], ['engine-bus', 'engine-bus', true], ...[1, 2, 3, 4, 5].map((i): [string, string, boolean] => ['horn', `horn-${i}`, false])];
const files = import.meta.glob<string>('../assets/sounds/*.mp3', { eager: true, query: '?url', import: 'default' });
/** Playback speed of each engine loop when standing, and how much it gains by 13 m/s. */
const REVS: Record<EngineKind, [number, number]> = { car: [0.62, 0.4], auto: [0.9, 0.55], bus: [0.95, 0.6], scooter: [1.35, 0.9], bike: [0.95, 0.95] };
const SURFACES: Surface[] = ['paving', 'asphalt', 'concrete', 'tile', 'leaves'];

/** Makes all the sound data in small slices, so the start screen stays responsive. */
export async function makeSounds(layout: Layout, progress: (f: number) => void): Promise<Map<string, Float32Array[]>> {
  const jobs: [string, () => Float32Array][] = [];
  for (const s of SURFACES) for (let i = 0; i < synth.STEP_VARIATIONS; i++) jobs.push([`step-${s}`, () => synth.footstep(s, i)]);
  jobs.push(['hum', () => synth.trafficHum(1, 13)], ['hum', () => synth.trafficHum(2, 17)], ['hum', () => synth.trafficHum(3, 11)]);
  for (const k of ['auto', 'car', 'bus', 'scooter', 'bike'] as const) jobs.push([`engine-${k}`, () => synth.engine(k)]);
  for (let i = 0; i < 5; i++) jobs.push(['horn', () => synth.horn(20 + i)], ['clink', () => synth.clink(40 + i)]);
  for (let i = 0; i < 12; i++) jobs.push(['birds', () => synth.bird(60 + i)]);
  jobs.push(['chatter', () => synth.chatter(4, 13)], ['chatter', () => synth.chatter(8, 17)], ['chai', synth.kettle], ['breeze', () => synth.breeze(2)], ['breeze', () => synth.breeze(5)],
    ['dog', synth.bark], ['door', synth.door], ['music', () => synth.music(1)], ['music', () => synth.music(2)], ['sign', synth.signHum]);
  // Skip whatever this layout doesn't use.
  const used = new Set(layout.sounds.map((s) => s.type)), optional = ['chatter', 'chai', 'birds', 'breeze', 'dog', 'door', 'music', 'sign'];
  const needed = jobs.filter(([name]) => (name === 'clink' ? used.has('chai') : !optional.includes(name) || used.has(name)));
  // A street sound is only generated if its recording can't be read.
  const real = recordings(), recorded = new Set(RECORDED.map(([name]) => name)), out = new Map<string, Float32Array[]>();
  let last = performance.now();
  const slowly = async (jobs: typeof needed) => { for (const [i, [name, make]] of jobs.entries()) {
    const list = out.get(name) ?? []; list.push(make()); out.set(name, list);
    if (performance.now() - last > 30) { progress(i / jobs.length); await breathe(); last = performance.now(); }
  } };
  await slowly(needed.filter(([name]) => !recorded.has(name)));
  for (const [name, list] of await real) out.set(name, list);
  await slowly(needed.filter(([name]) => recorded.has(name) && !out.get(name)?.length));
  progress(1); return out;
}

async function recordings(): Promise<Map<string, Float32Array[]>> {
  const reader = new OfflineAudioContext(1, 1, synth.RATE), real = new Map<string, Float32Array[]>();
  await Promise.all(RECORDED.map(async ([name, recording, loop], i) => {
    try {
      const b = await reader.decodeAudioData((await file(files[`../assets/sounds/${recording}.mp3`])).slice(0)), d = b.getChannelData(0).slice(), list = real.get(name) ?? real.set(name, []).get(name)!; list[name === 'hum' || name === 'horn' ? i % 7 : 0] = loop ? synth.seamless(d, 1) : d;
    } catch (e) { console.warn(`Using a generated sound in place of ${recording}`, e); }
  }));
  return new Map([...real].map(([name, list]) => [name, list.filter(Boolean)]));
}

export class AudioEngine {
  readonly ctx = new AudioContext({ latencyHint: 'interactive' });
  readonly meter = this.ctx.createAnalyser();
  private master = this.gain(0); private steps = this.gain(1); private world = this.gain(1); private songs = this.gain(1);
  /** Everything above ground passes through here, and is dulled when you are below. */
  private above = this.ctx.createBiquadFilter(); private aboveGain = this.gain(1); private echoSend = this.gain(0); private stepEcho = this.gain(0);
  private buffers = new Map<string, AudioBuffer[]>();
  private pickers = new Map<string, synth.Picker>();
  private random = rng(Date.now());
  private vehicles: Vehicle[] = []; private voices: { kind: EngineKind; v: Vehicle | null; pan: PannerNode; src: AudioBufferSourceNode; g: GainNode; pitch: number; free: number }[] = []; private pick = 0;
  private events: { type: string; at: number[]; next: number }[] = [];
  private doors: { at: number[]; ready: number }[] = [];
  private signs: GainNode[] = [];
  private depth = -1; private room = 0; private dusk = -1;
  /** For the browser test: when each footstep was scheduled, in audio time and in walking time. */
  log: { t: number; tick: number; surface: string; variation: number }[] = [];

  constructor(sounds: Map<string, Float32Array[]>, layout: Layout, vehicles: Vehicle[]) {
    const { ctx } = this;
    for (const [name, list] of sounds) this.buffers.set(name, list.map((d) => {
      const b = ctx.createBuffer(1, d.length, synth.RATE); b.copyToChannel(d as Float32Array<ArrayBuffer>, 0); return b;
    }));
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -6; limiter.ratio.value = 12; limiter.attack.value = 0.004; limiter.release.value = 0.2;
    // An echo has to be at the sound card's own rate, unlike ordinary sounds, which the browser converts.
    const tails = synth.echo(), ratio = synth.RATE / ctx.sampleRate, ir = ctx.createBuffer(2, Math.floor((tails[0].length - 1) / ratio), ctx.sampleRate);
    tails.forEach((d, c) => { const out = ir.getChannelData(c); for (let i = 0; i < out.length; i++) { const u = i * ratio, k = Math.floor(u); out[i] = d[k] + (d[k + 1] - d[k]) * (u - k); } });
    const verb = ctx.createConvolver(); verb.buffer = ir;
    this.above.type = 'lowpass'; this.above.frequency.value = 16000; this.above.Q.value = 0.3;
    this.world.connect(this.above); this.songs.connect(this.above);
    this.above.connect(this.aboveGain).connect(this.master);
    this.aboveGain.connect(this.echoSend).connect(verb);
    this.steps.connect(this.master); this.steps.connect(this.stepEcho).connect(verb);
    verb.connect(this.master);
    this.master.connect(limiter).connect(this.meter).connect(ctx.destination);
    this.meter.fftSize = 2048;
    this.place(layout, vehicles);
  }

  private gain(v: number) { const g = this.ctx.createGain(); g.gain.value = v; return g; }
  private panner(at: number[], ref: number, rolloff = 1.2, max = 200) {
    const p = this.ctx.createPanner();
    p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = ref; p.rolloffFactor = rolloff; p.maxDistance = max;
    p.positionX.value = at[0]; p.positionY.value = at[1]; p.positionZ.value = at[2];
    return p;
  }
  private loop(name: string, i: number, out: AudioNode, level: number, rate = 1) {
    const list = this.buffers.get(name)!, src = this.ctx.createBufferSource(), g = this.gain(level);
    src.buffer = list[i % list.length]; src.loop = true; src.playbackRate.value = rate;
    src.connect(g).connect(out); src.start(0, this.random() * src.buffer.duration);
    return { src, g };
  }

  private place(layout: Layout, vehicles: Vehicle[]) {
    const road = layout.roads[0];
    if (road) {
      // Three sources along the road: loops of different lengths, so the mix never repeats.
      const [a, b] = road.path;
      [0.38, 0.5, 0.62].forEach((t, i) => { const p = this.panner([a[0] + (b[0] - a[0]) * t, 1, a[1] + (b[1] - a[1]) * t], 16, 1); this.loop('hum', i, p, 0.5); p.connect(this.world); });
      this.vehicles = vehicles;
      // Only the nearest few vehicles are heard one by one; the hum stands for the rest.
      for (const [kind, n] of [['car', 4], ['auto', 2], ['scooter', 2], ['bike', 3], ['bus', 1]] as const) for (let i = 0; i < n; i++) {
        const pan = this.panner([0, 0.8, 0], 5, 1.5), { src, g } = this.loop(`engine-${kind}`, 0, pan, 0, 0.92 + this.random() * 0.16); pan.connect(this.world); this.voices.push({ kind, v: null, pan, src, g, pitch: 0.92 + this.random() * 0.16, free: 0 });
      }
      this.events.push({ type: 'horn', at: [], next: 4 });
    }
    const seen: Record<string, number> = {};
    for (const s of layout.sounds) {
      const i = (seen[s.type] = (seen[s.type] ?? -1) + 1);
      const looped: Record<string, [number, number, number]> = { chatter: [0.8, 3.5, 1.4], chai: [0.35, 1.6, 1.7], music: [0.4, 2, 1.8], breeze: [0.5, 5, 1.4], sign: [0, 0.8, 2.5] };
      const l = looped[s.type];
      if (l) {
        const p = this.panner(s.at, l[1], l[2]), { g } = this.loop(s.type, i, p, l[0]);
        p.connect(s.type === 'music' ? this.songs : this.world);
        if (s.type === 'sign') this.signs.push(g);
      }
      if (s.type === 'chai') this.events.push({ type: 'clink', at: s.at, next: 2 });
      if (s.type === 'birds' || s.type === 'dog') this.events.push({ type: s.type, at: s.at, next: s.type === 'dog' ? 25 : 1 + i * 2 });
      if (s.type === 'door') this.doors.push({ at: s.at, ready: 0 });
    }
  }

  private once(name: string, out: AudioNode, level: number, rate: number, when = 0): { variation: number; t: number } {
    const list = this.buffers.get(name)!;
    let p = this.pickers.get(name); if (!p) this.pickers.set(name, (p = new synth.Picker(list.length, this.random)));
    const variation = list.length > 1 ? p.next() : 0, src = this.ctx.createBufferSource(), g = this.gain(level), t = Math.max(this.ctx.currentTime, when);
    src.buffer = list[variation]; src.playbackRate.value = rate; src.connect(g).connect(out); src.start(t);
    src.onended = () => { g.disconnect(); if (out instanceof PannerNode) out.disconnect(); };
    return { variation, t };
  }

  footstep(f: Footfall) {
    if (this.ctx.state !== 'running') return;
    const pan = this.ctx.createStereoPanner(); pan.pan.value = f.foot ? 0.12 : -0.12; pan.connect(this.steps);
    const effort = clamp(f.speed / WALK.strollSpeed, 0.6, 1.7);
    const level = 0.62 * Math.pow(effort, 0.7) * (0.85 + this.random() * 0.3) * (f.onSteps ? 1.1 : 1);
    const { variation, t } = this.once(`step-${f.surface}`, pan, level, 0.94 + this.random() * 0.12);
    this.log.push({ t, tick: f.tick, surface: f.surface, variation }); if (this.log.length > 400) this.log.shift();
  }

  volumes(v: Volumes) {
    const set = (g: GainNode, x: number) => g.gain.setTargetAtTime(x, this.ctx.currentTime, 0.05);
    set(this.steps, v.footsteps); set(this.world, v.surroundings); set(this.songs, v.music);
    // The first fade-in is slower, so the world arrives gently.
    this.master.gain.setTargetAtTime(v.muted ? 0 : 1, this.ctx.currentTime, this.depth < 0 ? 0.5 : 0.08);
  }

  /** `below` runs from 0 in the open to 1 in the passage. `hour` turns the sign hum on at dusk. `inside` runs to 1 in a room: the street gets dull and quiet, without the passage's echo. */
  update(l: { x: number; y: number; z: number; yaw: number }, below: number, hour: number, walkers: { x: number; z: number }[], dt: number, inside = 0) {
    const { ctx } = this, now = ctx.currentTime, L = ctx.listener;
    if (ctx.state !== 'running') return;
    const smooth = (p: AudioParam, v: number, t = 0.03) => p.setTargetAtTime(v, now, t);
    smooth(L.positionX, l.x); smooth(L.positionY, l.y); smooth(L.positionZ, l.z);
    smooth(L.forwardX, -Math.sin(l.yaw)); smooth(L.forwardZ, -Math.cos(l.yaw));
    if (Math.abs(below - this.depth) > 0.01 || Math.abs(inside - this.room) > 0.01) {
      const t = this.depth < 0 ? 0.01 : 0.45; // about 1.4 s to settle
      this.depth = below; this.room = inside;
      smooth(this.above.frequency, 16000 * Math.pow(420 / 16000, below) * Math.pow(700 / 16000, inside), t);
      smooth(this.aboveGain.gain, (1 - 0.75 * below) * (1 - 0.7 * inside), t);
      smooth(this.stepEcho.gain, 0.34 * below, t); smooth(this.echoSend.gain, 0.25 * below, t);
    }
    const dusk = clamp((hour - 17) / 1.5, 0, 1);
    if (dusk !== this.dusk) { this.dusk = dusk; for (const g of this.signs) smooth(g.gain, dusk * 0.5, 0.5); }

    this.pick -= dt;
    if (this.pick <= 0) {
      this.pick = 0.25; const near = this.vehicles.map((v) => ({ v, d: Math.hypot(v.x - l.x, v.z - l.z) })).filter((q) => q.d < 60).sort((p, q) => p.d - q.d);
      for (const kind of new Set(this.voices.map((e) => e.kind))) {
        const mine = this.voices.filter((e) => e.kind === kind), want = near.filter((q) => ENGINE[q.v.kind] === kind).slice(0, mine.length).map((q) => q.v);
        for (const e of mine) if (e.v && !want.includes(e.v)) { e.v = null; e.free = now + 0.4; smooth(e.g.gain, 0, 0.1); }
        for (const v of want) if (!mine.some((e) => e.v === v)) { const e = mine.find((q) => !q.v && q.free < now); if (!e) continue; e.v = v; e.pan.positionX.setValueAtTime(v.x, now); e.pan.positionZ.setValueAtTime(v.z, now); }
      }
    }
    for (const e of this.voices) {
      const v = e.v; if (!v) continue;
      smooth(e.pan.positionX, v.x); smooth(e.pan.positionZ, v.z);
      const dx = l.x - v.x, dz = l.z - v.z, d = Math.hypot(dx, dz) || 1, toward = ((v.dx * dx + v.dz * dz) / d) * v.speed, effort = clamp(v.speed / 13, 0, 1.1);
      // Revs follow the speed, a little more when pulling away. Doppler does the rest as it passes.
      smooth(e.src.playbackRate, e.pitch * (REVS[e.kind][0] + effort * REVS[e.kind][1] + clamp(v.push, 0, 1.5) * 0.09) * (343 / (343 - toward)), 0.12); smooth(e.g.gain, LOUD[e.kind] * (0.45 + effort * 0.55), 0.25);
    }
    for (const e of this.events) {
      if ((e.next -= dt) > 0) continue;
      const r = this.random;
      if (e.type === 'horn') {
        const close = this.vehicles.filter((v) => Math.hypot(v.x - l.x, v.z - l.z) < 90), v = close[Math.floor(r() * close.length)]; if (!v) { e.next = 3; continue; }
        const p = this.panner([v.x, 1, v.z], 7, 1.3); p.connect(this.world); this.once('horn', p, 0.2, 0.95 + r() * 0.1); e.next = 5 + r() * 14;
      } else {
        const [ref, level, gap] = e.type === 'birds' ? [6, 0.5, 2 + r() * 7] : e.type === 'dog' ? [10, 0.6, 30 + r() * 50] : [1.8, 0.4, 1.5 + r() * 6];
        const p = this.panner([e.at[0] + (r() - 0.5) * 3, e.at[1], e.at[2] + (r() - 0.5) * 3], ref, 1.4); p.connect(this.world);
        this.once(e.type, p, level, 0.94 + r() * 0.12); e.next = gap;
      }
    }
    for (const d of this.doors) {
      if (now < d.ready || !walkers.some((w) => Math.hypot(w.x - d.at[0], w.z - d.at[2]) < 2.2)) continue;
      const p = this.panner(d.at, 2, 1.5); p.connect(this.world); this.once('door', p, 0.4, 0.98 + this.random() * 0.04); d.ready = now + 20 + this.random() * 20;
    }
  }

  /** Loudness right now, and the highest peak: at 1 or more the speakers would distort. */
  level(): number { return Math.sqrt(this.samples().reduce((a, v) => a + v * v, 0) / this.meter.fftSize); }
  peak(): number { return this.samples().reduce((a, v) => Math.max(a, Math.abs(v)), 0); }
  private samples() { const d = new Float32Array(this.meter.fftSize); this.meter.getFloatTimeDomainData(d); return d; }
}
