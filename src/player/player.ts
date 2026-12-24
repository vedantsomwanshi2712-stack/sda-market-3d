/** Walking. Runs at a fixed 60 steps per second and knows nothing about graphics or sound. */
import { TICK, WALK } from '../core/config';
import { clamp } from '../core/geom';
import type { Collision, Ground } from '../world/collision';
import type { Surface } from '../core/layout';

export interface MoveInput { forward: number; right: number; jog: boolean; yaw: number }
export interface Footfall { surface: Surface; speed: number; foot: 0 | 1; onSteps: boolean; tick: number; tread: number }
export interface Pose { x: number; y: number; z: number; eye: number; bobX: number; bobY: number }

const DEFLECT = [20, -20, 40, -40, 60, -60, 80, -80].map((d) => (d * Math.PI) / 180);
/** The furthest the body goes between two looks at the walls, in metres. */
const MOVE = 0.08;
/** Reversals smaller than this, in metres a tick, are rattling in a corner rather than walking. */
const CRAWL = 0.02;

export class Player {
  x = 0; y = 0; z = 0;
  vx = 0; vz = 0;
  private ax = 0; private az = 0;
  /** Eye base height and its speed: a soft spring that follows the ground. */
  camY = 0; private camV = 0;
  /** The one stride clock. Each whole number is a foot landing. */
  phase = 0.5; bob = 0; speed = 0; tick = 0;
  ground!: Ground;
  /** The last real movement, and where it was heading. */
  private last = { x: 0, z: 0, tx: 0, tz: 0 };
  private still = 0;
  /** The speed currently being aimed for. */
  private aim = 0;
  onFootfall: (f: Footfall) => void = () => {};

  constructor(readonly world: Collision) {}

  teleport(x: number, y: number, z: number) {
    const g = this.world.ground(x, z, y);
    if (!g || !g.walk) throw new Error(`No floor at ${x}, ${y}, ${z}`);
    Object.assign(this, { x, z, y: g.y, vx: 0, vz: 0, ax: 0, az: 0, camY: g.glide, camV: 0, ground: g, bob: 0, speed: 0, phase: 0.5, last: { x: 0, z: 0, tx: 0, tz: 0 } });
  }

  step(input: MoveInput) {
    this.tick++;
    const dt = TICK;
    let f = input.forward, r = input.right;
    const m = Math.hypot(f, r);
    if (m > 1) { f /= m; r /= m; }
    const moving = m > 0.05;
    let top = input.jog ? WALK.jogSpeed : WALK.walkSpeed;
    if (f < 0) top *= 1 - (1 - WALK.backFactor) * (-f / Math.hypot(f, r));
    // One or two shallow steps don't break your stride; a real flight does.
    const st = this.ground.stair;
    if (st && this.ground.tread > 0 && st.def.flights.some((n) => n > 2)) top *= WALK.stairFactor;
    this.aim = top;
    const sin = Math.sin(input.yaw), cos = Math.cos(input.yaw);
    const tx = moving ? (-sin * f + cos * r) * top : 0, tz = moving ? (-cos * f - sin * r) * top : 0;

    // Critically damped ease: no jerk at the start, no overshoot, no drifting afterwards.
    const w = 4.744 / (moving ? WALK.startTime : WALK.stopTime), e = Math.exp(-w * dt);
    const ease = (v: number, a: number, t: number): [number, number] => {
      const d = v - t, k = (a + w * d) * dt;
      return [t + (d + k) * e, (a - w * k) * e];
    };
    [this.vx, this.ax] = ease(this.vx, this.ax, tx);
    [this.vz, this.az] = ease(this.vz, this.az, tz);
    if (!moving && Math.hypot(this.vx, this.vz) < 0.03) this.vx = this.vz = this.ax = this.az = 0;

    const wantX = this.vx * dt, wantZ = this.vz * dt, ox = this.x, oz = this.z, oy = this.y, og = this.ground;
    // Small moves only, so a fast run meets walls and steps as finely as a slow walk does.
    const parts = Math.ceil(Math.hypot(wantX, wantZ) / MOVE);
    for (let i = 0; i < parts; i++) this.move(wantX / parts, wantZ / parts);
    let dx = this.x - ox, dz = this.z - oz;
    const slid = Math.hypot(dx - wantX, dz - wantZ) > 1e-6, L = this.last;
    if (tx !== L.tx || tz !== L.tz) L.x = L.z = 0;
    if (slid && dx * L.x + dz * L.z < 0 && Math.hypot(dx, dz) < CRAWL) {
      // Pushed into a corner, sliding off one wall and then the other would rattle. Stand still until the direction changes.
      this.x = ox; this.z = oz; this.y = oy; this.ground = og; dx = dz = 0;
    } else if (dx || dz) { L.x = dx; L.z = dz; }
    L.tx = tx; L.tz = tz;
    if (Math.hypot(dx - wantX, dz - wantZ) > 1e-6) {
      // Bumped something: keep only the motion that really happened, so nothing builds up behind the wall.
      this.vx = dx / dt; this.vz = dz / dt; this.ax = this.az = 0;
    }
    this.speed = Math.hypot(dx, dz) / dt;
    this.glideCamera(dt);
    this.stride(dx, dz, dt);
  }

  private move(dx: number, dz: number) {
    if (this.tryMove(dx, dz)) return;
    // Blocked by an edge rather than a wall: slip along it.
    for (const a of DEFLECT) {
      const c = Math.cos(a), s = Math.sin(a);
      if (this.tryMove((dx * c - dz * s) * c, (dx * s + dz * c) * c)) return;
    }
  }

  private tryMove(dx: number, dz: number): boolean {
    const p = this.world.resolve(this.x + dx, this.z + dz, this.y);
    if (!p) return false;
    // Being squeezed out of a corner must never fling you further than you asked to go.
    if (Math.hypot(p[0] - this.x, p[1] - this.z) > Math.hypot(dx, dz) + 1e-4) return false;
    let g = this.world.ground(p[0], p[1], this.y);
    // Exactly on a shared edge, the next floor up may only come within reach from the one just found.
    if (g && g.y > this.y) g = this.world.ground(p[0], p[1], g.y);
    if (!g || !g.walk || this.y - g.y > WALK.maxStepDown) return false;
    if (g.y !== this.y && this.world.depth(p[0], p[1], g.y) > 1e-3) return false;
    [this.x, this.z] = p; this.y = g.y; this.ground = g;
    return true;
  }

  private glideCamera(dt: number) {
    // At a run the ground changes sooner, so the eyes follow it sooner too.
    const w = WALK.glide * clamp(this.speed / 4.8, 1, 1.8), e = Math.exp(-w * dt), d = this.camY - this.ground.glide, k = (this.camV + w * d) * dt;
    this.camY = this.ground.glide + (d + k) * e;
    this.camV = (this.camV - w * k) * e;
  }

  private stride(dx: number, dz: number, dt: number) {
    const v = this.speed;
    const walking = v > 0.15;
    this.bob += ((walking ? clamp(v / WALK.strollSpeed, 0, 1.25) : 0) - this.bob) * (1 - Math.exp(-dt / 0.09));
    if (!walking) {
      this.still += dt;
      // Once at rest, get ready to put the next foot down half a stride after setting off.
      if (this.still > 0.35) { this.phase = Math.floor(this.phase) + 0.5; this.bob = 0; }
      return;
    }
    this.still = 0;
    const strideAt = (s: number) => s / (WALK.cadence * Math.pow(s / WALK.strollSpeed, WALK.cadenceExponent)), length = strideAt(v);
    const ux = dx / (v * dt), uz = dz / (v * dt), dist = v * dt;
    let advance = dist / length;
    const g = this.ground, st = g.stair;
    if (st && g.tread > 0) {
      const along = ux * st.dir[0] + uz * st.dir[1];
      if (Math.abs(along) > 0.5) {
        // On steps the stride is a whole number of treads, the nearest to a natural pace, nudged so each landing meets a step edge.
        const f = st.flights[st.at(g.s).flight], n = clamp(Math.round(strideAt(Math.min(v, this.aim)) / st.def.tread), 1, this.aim > 4 ? 4 : 3), span = st.def.tread * n;
        advance = (dist * Math.abs(along)) / span;
        const gone = (along > 0 ? g.s - f.s0 : f.s0 + f.run - g.s) / span;
        const now = this.phase + advance, err = gone - now - Math.round(gone - now);
        advance *= clamp(1 + err * 3, 0.4, 1.8);
      }
    } else {
      // People adjust their last strides so a foot arrives at the first step. So does this.
      const d = this.world.nextFlight(this.x, this.z, this.y, ux, uz, 3);
      if (d !== null && d > 0.02) {
        const left = d / length, target = Math.max(Math.round(this.phase + left), Math.floor(this.phase) + 1);
        advance *= clamp((target - this.phase) / left, 0.7, 1.4);
      }
    }
    const before = Math.floor(this.phase);
    this.phase += advance;
    if (Math.floor(this.phase) > before) this.onFootfall({
      surface: g.surface, speed: v, foot: (Math.floor(this.phase) & 1) as 0 | 1, onSteps: g.tread > 0, tick: this.tick, tread: g.tread,
    });
  }

  /** The head is lowest exactly as a foot lands (whole-number phase). */
  pose(): Pose {
    return {
      x: this.x, y: this.y, z: this.z, eye: this.camY + WALK.eyeHeight,
      bobY: -Math.cos(this.phase * 2 * Math.PI) * (WALK.bobVertical / 2) * this.bob,
      bobX: Math.sin(this.phase * Math.PI) * (WALK.bobSide / 2) * this.bob,
    };
  }
}

export function blend(a: Pose, b: Pose, t: number): Pose {
  const m = (k: keyof Pose) => a[k] + (b[k] - a[k]) * t;
  return { x: m('x'), y: m('y'), z: m('z'), eye: m('eye'), bobX: m('bobX'), bobY: m('bobY') };
}
