/** Puts the people and vehicles of src/life on screen. */
import * as THREE from 'three';
import type { Cover } from './cover';
import type { Crowd, Person, Stander } from '../life/crowd';
import type { Rider, Traffic, Vehicle } from '../life/traffic';
import { People, type Drawn, type Move } from './people';
import { Vehicles, place, type Shown } from './vehicles';

/** Seconds one movement takes to melt into the next. */
const BLEND = 0.7;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export class Life {
  readonly ready: Promise<void>;
  private people: People; private vehicles: Vehicles; private list: Drawn[] = []; private shown: Shown[] = []; private index = new Map<string, number>(); private pool: THREE.Matrix4[] = []; private glances = new Map<object, number>(); private time = 0;

  constructor(scene: THREE.Object3D, material: (o: THREE.MeshStandardMaterialParameters) => THREE.MeshStandardMaterial, manager?: THREE.LoadingManager, cover: Cover | null = null) {
    this.people = new People(scene, material, 200, manager, cover); this.vehicles = new Vehicles(scene, material, 260, manager, cover);
    this.ready = Promise.all([this.people.ready, this.vehicles.ready].map((p, i) => p.catch((e) => console.warn(`Going on without ${i ? 'vehicles' : 'people'}:`, e)))).then(() => { this.people.kinds.forEach((k, i) => this.index.set(k.name, i)); });
  }

  private rider(v: Shown, r: Rider, n: number) {
    const kind = this.index.get(r.who); if (kind === undefined) return;
    const m = (this.pool[n] ??= new THREE.Matrix4()); place(v, m); if (r.shift) m.multiply(SHIFT.makeTranslation(r.shift, 0, 0));
    this.list.push({ kind, dye: r.dye, x: v.x, y: v.y, z: v.z, heading: 0, size: 1, move: r.seat, phase: (v.rolled * 0.05) % 1, from: r.seat, fromPhase: 0, mix: 1, on: m });
  }

  /** How far someone's head is turned towards the player: now and then, when the player is close and not behind them. */
  private glance(who: Person | Stander, at: { x: number; y: number; z: number }, crowd: Crowd, dt: number) {
    const ex = at.x - who.x, ez = at.z - who.z, gap = Math.hypot(ex, ez), old = this.glances.get(who) ?? 0; if (gap > 9 && !old) return 0;
    const to = wrap(Math.atan2(-ex, -ez) - who.heading), mood = Math.sin(crowd.time * 0.55 + who.size * 900);
    const want = gap > 0.4 && gap < 4.2 && Math.abs(to) < 1.75 && Math.abs(at.y - who.y) < 1.5 && mood > 0.1 ? Math.max(-0.95, Math.min(0.95, to)) : 0;
    const now = old + (want - old) * (1 - Math.exp(-dt * 4)), done = Math.abs(now) < 0.004 && !want; if (done) this.glances.delete(who); else this.glances.set(who, now); return done ? 0 : now;
  }

  /** `me` is where the player stands. */
  draw(crowd: Crowd, traffic: Traffic, eye: THREE.Vector3, me: { x: number; y: number; z: number }) {
    // Without people there are still vehicles.
    const { list, shown } = this; list.length = shown.length = 0; let seats = 0; const kinds = this.people.kinds, dt = Math.min(0.1, Math.max(0, crowd.time - this.time)); this.time = crowd.time;
    for (const all of [traffic.vehicles, traffic.parked]) for (const v of all as Vehicle[]) {
      shown.push(v); if (v.riders.length && Math.abs(v.x - eye.x) + Math.abs(v.z - eye.z) < 130) for (const r of v.riders) this.rider(v, r, seats++);
    }
    for (const p of crowd.walkers) {
      const kind = this.index.get(p.who); if (kind === undefined) continue;
      list.push({ kind, dye: p.dye, x: p.x, y: p.y, z: p.z, heading: p.heading, size: p.size, move: 'walk', phase: p.gone / (kinds[kind].cycle * p.size), from: 'idle', fromPhase: crowd.time / kinds[kind].clips.idle!.seconds + p.size * 40, look: this.glance(p, me, crowd, dt), mix: Math.min(1, Math.max(0, p.speed / 0.55)) });
    }
    for (const s of crowd.standers) {
      const kind = this.index.get(s.who); if (kind === undefined) continue;
      const c = kinds[kind].clips, long = (m: Move) => c[m]?.seconds ?? c.idle!.seconds, t = Math.min(1, (crowd.time - s.since) / BLEND);
      list.push({ kind, dye: s.dye, x: s.x, y: s.y, z: s.z, heading: s.heading, size: s.size, look: s.act === 'phone' ? 0 : this.glance(s, me, crowd, dt), move: s.act, phase: (crowd.time - s.since) / long(s.act), from: s.was, fromPhase: (crowd.time - s.before) / long(s.was), mix: t * t * (3 - 2 * t) });
    }
    this.vehicles.draw(shown, eye); this.people.draw(list, eye);
  }
}
const SHIFT = new THREE.Matrix4();
