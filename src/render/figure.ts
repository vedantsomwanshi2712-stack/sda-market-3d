/** A walking human figure: blends standing, walking and jogging by speed, and keeps the feet on the ground. */
import * as THREE from 'three';
import { clamp } from '../core/geom';

/** Ground covered by two steps of the walk clip, and how much a full jog adds, in metres. Measured from the planted foot. */
const WALK_CYCLE = 1.35, JOG_EXTRA = 1.27;
/** How much of the clips' own rise and fall to keep. */
export const BOUNCE = 0.6;
/** On stairs, how much of the way down to the lower foot the hips go. The leg stretches for the rest. */
const DROP = 0.8;
const POINTS = ['heel', 'ball', 'toe'] as const;
/** Share of a two-step cycle that each foot spends on the ground, walking and running. */
const STANCE_WALK = 1.13, STANCE_RUN = 0.52;
/** How far a planted foot may trail its place in the clip, in metres, while moving and at rest. */
const TRAIL = 0.14, TRAIL_REST = 0.6;
/** The small step that brings a foot home after stopping: seconds, and height in metres. */
const SETTLE = 0.26, SETTLE_LIFT = 0.045;

/** The ground around the figure: height lookup, the figure's own ground height, and seconds since the last pose. */
export interface Terrain { ground: (x: number, z: number) => number | undefined; base: number; dt: number }
export interface Mix { idle: number; walk: number; jog: number; /** How much longer than the jog clip's own the strides are. 1 up to a jog, more in a fast run. */ stretch?: number }
/** Picks the blend whose planted foot moves back exactly as fast as the body moves forward. */
export function mixFor(speed: number, stepsPerSecond: number): Mix {
  const cycle = speed > 0.02 ? (2 * speed) / stepsPerSecond : 0, move = clamp(cycle / WALK_CYCLE, 0, 1), jog = clamp((cycle - WALK_CYCLE) / JOG_EXTRA, 0, 1);
  return { idle: 1 - move, walk: move * (1 - jog), jog: move * jog, stretch: Math.max(1, cycle / (WALK_CYCLE + JOG_EXTRA)) };
}

/** How the body carries itself on top of the clips. Angles in radians; positive leans forward, and towards the person's right. */
export interface Carriage { forward: number; side: number; /** Where the eyes look, compared with the way the body faces. Positive is to the left. */ gaze: number }
/** Beats that a foot stays down for. */
const stanceOf = (mix: Mix) => STANCE_WALK + ((STANCE_RUN - STANCE_WALK) * mix.jog) / Math.max(mix.walk + mix.jog, 0.01);
/** 1 when a runner has both feet off the ground, easing to 0 as one pushes off or lands. */
export function flight(mix: Mix, phase: number) {
  const since = ((phase % 1) + 1) % 1, k = clamp(Math.min(since - stanceOf(mix), 1 - since) / 0.1, 0, 1); return k * k * (3 - 2 * k) * (1 - mix.idle);
}
interface Hold { x: number; z: number; yaw: number; dx: number; dz: number; turn: number; stance: boolean; step: number; fromX: number; fromZ: number; fromTurn: number }
interface Leg { thigh: THREE.Bone; calf: THREE.Bone; foot: THREE.Bone; sole: { bone: THREE.Bone; at: THREE.Vector3 }[] }
const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3(), axis = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0), FORE = new THREE.Vector3(1, 0, 0), SIDE = new THREE.Vector3(0, 0, 1);
const q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), model = new THREE.Quaternion(), parent = new THREE.Quaternion(), goalTurn = new THREE.Quaternion();

export class Figure {
  readonly root = new THREE.Group();
  readonly pelvis: THREE.Bone;
  private legs: Leg[]; private mixer: THREE.AnimationMixer; private actions: Record<keyof Mix, THREE.AnimationAction>;
  /** Height of the ground under each foot compared with the figure's own. */
  steps = [0, 0];
  private under = [0, 0]; private drop = 0; private sink = 0;
  private neck: THREE.Bone; private head: THREE.Bone; private body: THREE.Object3D;
  /** The clips' own values for every joint this class adjusts. */
  private clean: { bone: THREE.Bone; turn: THREE.Quaternion }[] = []; private home = new THREE.Vector3();
  private holds: Hold[] = [0, 1].map(() => ({ x: 0, z: 0, yaw: 0, dx: 0, dz: 0, turn: 0, stance: false, step: -1, fromX: 0, fromZ: 0, fromTurn: 0 }));
  /** Average hip height over a cycle with a foot always planted, for jog shares 0, 0.1 … 1. */
  private level: number[] = []; private standing: number;

  constructor(scene: THREE.Object3D, clips: THREE.AnimationClip[]) {
    this.root.add(scene); this.root.rotation.order = 'YXZ'; scene.rotation.y = Math.PI; // the model faces south, heading 0 is north
    let soles: Record<string, Record<string, number[]>> | undefined;
    scene.traverse((o) => { soles ??= o.userData.soles; });
    if (!soles) throw new Error('The figure file has no sole points');
    const bone = (n: string) => scene.getObjectByName(n) as THREE.Bone;
    this.pelvis = bone('pelvis'); scene.updateMatrixWorld(true);
    this.legs = ['l', 'r'].map((s) => ({
      thigh: bone(`thigh_${s}`), calf: bone(`calf_${s}`), foot: bone(`foot_${s}`),
      sole: POINTS.map((k) => { const on = bone(k === 'toe' ? `ball_${s}` : `foot_${s}`); return { bone: on, at: on.worldToLocal(scene.localToWorld(new THREE.Vector3(...soles![s][k]))) }; }),
    }));
    this.body = scene; this.neck = bone('neck_01'); this.head = bone('head');
    this.clean = [this.pelvis, this.neck, this.head, ...this.legs.flatMap((l) => [l.thigh, l.calf, l.foot])].map((o) => ({ bone: o, turn: o.quaternion.clone() })); this.home.copy(this.pelvis.position);
    this.mixer = new THREE.AnimationMixer(scene);
    this.actions = Object.fromEntries(['idle', 'walk', 'jog'].map((n) => [n, this.mixer.clipAction(clips.find((x) => x.name === n)!).play()])) as Record<keyof Mix, THREE.AnimationAction>;
    this.standing = this.hips({ idle: 1, walk: 0, jog: 0 }, 0, 0);
    for (let k = 0; k <= 10; k++) {
      let sum = 0; for (let i = 0; i < 16; i++) sum += this.hips({ idle: 0, walk: 1 - k / 10, jog: k / 10 }, i / 8, 0);
      this.level.push(sum / 16);
    }
  }

  /** Lowest point of a shoe, relative to the figure's own ground. */
  low(k: number) { return Math.min(...this.legs[k].sole.map((s) => this.root.worldToLocal(s.bone.localToWorld(a.copy(s.at))).y)); }
  /** The heel, ball and toe of a shoe in the world. */
  shoe(k: number) { return this.legs[k].sole.map((s) => s.bone.localToWorld(s.at.clone())); }
  /** Looks up the ground under each shoe, so that on stairs every foot finds its own step. Lifting is quick, lowering is gentle. */
  private feel({ ground, base, dt }: Terrain) {
    for (const k of [0, 1]) {
      let high = -Infinity; for (const p of this.shoe(k)) high = Math.max(high, ground(p.x, p.z) ?? -Infinity);
      if (high === -Infinity) high = base;
      // Smoothed as a height in the world, so a planted foot stays put while the body climbs past it.
      const old = Math.abs(this.under[k] - base) < 0.6 ? this.under[k] : high;
      this.under[k] = old + (high - old) * (1 - Math.exp(-dt / (high > old ? 0.005 : 0.05)));
      this.steps[k] = clamp(this.under[k] - base, -0.5, 0.5);
    }
  }

  /** Sets the blended clip pose. Returns the hip height that puts the lower foot exactly on the ground, or leaves both in the air mid-run. */
  private hips(mix: Mix, phase: number, breath: number) {
    for (const n of ['idle', 'walk', 'jog'] as const) { this.actions[n].time = n === 'idle' ? breath : ((phase % 2) + 2) % 2; this.actions[n].setEffectiveWeight(mix[n]); }
    // The mixer leaves a joint alone when its clip value hasn't changed, so hand back what it wrote before adding to it again.
    for (const { bone, turn } of this.clean) bone.quaternion.copy(turn); this.pelvis.position.copy(this.home);
    this.mixer.update(0); for (const { bone, turn } of this.clean) turn.copy(bone.quaternion); this.home.copy(this.pelvis.position); this.root.updateMatrixWorld(true);
    return this.pelvis.position.y - Math.min(this.low(0), this.low(1)) * (1 - flight(mix, phase));
  }

  /**
   * phase: the stride clock; the left foot lands on even numbers, the right on odd.
   * breath: 0 to 2, once round per breath.
   */
  pose(mix: Mix, phase: number, breath = 0, terrain?: Terrain, carriage?: Carriage) {
    const planted = this.hips(mix, phase, breath), steps = this.steps; this.lengthen(mix.stretch ?? 1); if (terrain) this.feel(terrain);
    this.carry(carriage?.gaze ?? 0);
    const lifts = terrain ? this.hold(mix, phase, terrain.dt) : [0, 0];
    const move = mix.walk + mix.jog, j = move > 0 ? (mix.jog / move) * 10 : 0, i = Math.min(9, Math.floor(j));
    const mean = mix.idle * this.standing + move * (this.level[i] + (this.level[i + 1] - this.level[i]) * (j - i));
    this.drop += (Math.min(0, ...steps) * DROP - this.drop) * (terrain ? 1 - Math.exp(-terrain.dt / 0.08) : 1);
    const drop = this.drop, wanted = mean + (planted - mean) * BOUNCE;
    // Feet stay where the clip planted them; the body rides a calmer line above, and the knees take up the difference.
    const settle = planted - this.pelvis.position.y;
    const goals = this.legs.map((l, k) => {
      const h = this.holds[k], at = l.foot.getWorldPosition(new THREE.Vector3()), turn = l.foot.getWorldQuaternion(new THREE.Quaternion());
      if (h.turn) { const ball = l.sole[1].bone.localToWorld(b.copy(l.sole[1].at)); at.sub(ball).applyAxisAngle(UP, h.turn).add(ball); turn.premultiply(q.setFromAxisAngle(UP, h.turn)); }
      at.x += h.dx; at.z += h.dz; at.y += settle + steps[k] + lifts[k]; return { at, turn };
    });
    this.pelvis.position.y = wanted + drop;
    if (carriage) {
      // Lean from the ground up: the hips move over, the feet stay, and the legs make up the difference.
      this.pelvis.position.x -= Math.sin(carriage.side) * mean; this.pelvis.position.z += Math.sin(carriage.forward) * mean * 0.35;
      this.pelvis.quaternion.premultiply(q.setFromAxisAngle(FORE, carriage.forward)).premultiply(q2.setFromAxisAngle(SIDE, carriage.side));
    }
    this.root.updateMatrixWorld(true);
    // A foot left behind pulls the hips down a little instead of coming off the ground.
    let sink = 0;
    if (terrain) this.legs.forEach((l, k) => {
      const h = this.holds[k]; if (!h.dx && !h.dz && !carriage) return;
      l.thigh.getWorldPosition(a); const reach = (l.calf.position.length() + l.foot.position.length()) * 0.998, out = Math.hypot(a.x - goals[k].at.x, a.z - goals[k].at.z);
      sink = Math.max(sink, Math.min(0.12 - 0.07 * move, a.y - goals[k].at.y - Math.sqrt(Math.max(0, reach * reach - out * out))));
    });
    this.sink += (sink - this.sink) * (terrain ? 1 - Math.exp(-terrain.dt / 0.05) : 1);
    if (this.sink > 1e-4) { this.pelvis.position.y -= this.sink; this.root.updateMatrixWorld(true); }
    this.legs.forEach((l, k) => this.reach(l, goals[k].at, goals[k].turn));
  }

  /** Faster than the jog clip covers ground, the feet reach further forward and back, so they still keep pace with the ground. */
  private lengthen(by: number) {
    if (by <= 1) return;
    const yaw = this.root.rotation.y, sin = Math.sin(yaw), cos = Math.cos(yaw), o = this.root.position;
    for (const l of this.legs) {
      const at = l.foot.getWorldPosition(new THREE.Vector3()), turn = l.foot.getWorldQuaternion(new THREE.Quaternion()), more = ((at.x - o.x) * sin + (at.z - o.z) * cos) * (by - 1);
      at.x += sin * more; at.z += cos * more; this.reach(l, at, turn);
    }
  }

  /** Points the head where you look, on top of the clips. */
  private carry(gaze: number) {
    this.body.getWorldQuaternion(model); const inBody = (o: THREE.Object3D, out: THREE.Quaternion) => o.getWorldQuaternion(out).premultiply(q2.copy(model).invert());
    // The head stays level and looks where you look; the neck shares the turn.
    for (const [o, share, level] of [[this.neck, 0.4, 0.45], [this.head, 1, 0.85]] as const) {
      inBody(o, q); inBody(o.parent!, parent); q.slerp(goalTurn.setFromAxisAngle(UP, gaze * share), level); o.quaternion.copy(parent.invert()).multiply(q); o.updateMatrixWorld(true);
    }
  }

  /** Keeps a planted foot where it landed while the body turns, stops or changes pace. Returns the extra height of each foot. */
  private hold(mix: Mix, phase: number, dt: number) {
    // On stairs the stride already lands on the treads, and moving a foot sideways could put it through one.
    const stairs = Math.max(Math.abs(this.steps[0]), Math.abs(this.steps[1])) > 0.03, rest = mix.idle > 0.6 && !stairs, length = stanceOf(mix), yaw = this.root.rotation.y, lifts = [0, 0];
    this.legs.forEach((l, k) => {
      const h = this.holds[k], since = (((phase - k) % 2) + 2) % 2, stance = rest ? h.step < 0 : !stairs && since > 0.06 && since < length;
      l.sole[1].bone.localToWorld(a.copy(l.sole[1].at));
      if (!rest) h.step = -1;
      if (stance) {
        if (!h.stance) { h.x = a.x + h.dx; h.z = a.z + h.dz; h.yaw = yaw + h.turn; }
        h.dx = h.x - a.x; h.dz = h.z - a.z; h.turn = Math.atan2(Math.sin(h.yaw - yaw), Math.cos(h.yaw - yaw));
        const far = Math.hypot(h.dx, h.dz), most = rest ? TRAIL_REST : TRAIL;
        if (far > 1.2) h.dx = h.dz = h.turn = 0; else if (far > most) { h.dx *= most / far; h.dz *= most / far; }
        h.turn = clamp(h.turn, -0.8, 0.8); h.x = a.x + h.dx; h.z = a.z + h.dz; h.yaw = yaw + h.turn;
        // Standing still with a foot out of place: step it home, one foot at a time.
        if (rest && this.holds[1 - k].step < 0 && (Math.hypot(h.dx, h.dz) > 0.035 || Math.abs(h.turn) > 0.15)) Object.assign(h, { step: 0, fromX: h.dx, fromZ: h.dz, fromTurn: h.turn });
      } else if (rest) {
        h.step = Math.min(1, h.step + dt / SETTLE); const left = 1 - h.step * h.step * (3 - 2 * h.step);
        h.dx = h.fromX * left; h.dz = h.fromZ * left; h.turn = h.fromTurn * left; lifts[k] = Math.sin(Math.PI * h.step) * SETTLE_LIFT * Math.min(1, Math.hypot(h.fromX, h.fromZ) / 0.15 + 0.4); if (h.step >= 1) h.step = -1;
      } else { const left = Math.exp(-dt / 0.05); h.dx *= left; h.dz *= left; h.turn *= left; if (Math.hypot(h.dx, h.dz) < 1e-4) h.dx = h.dz = 0; }
      h.stance = stance;
    });
    return lifts;
  }

  /** Brings a foot to a place by turning the hip and bending the knee. */
  private reach(l: Leg, goal: THREE.Vector3, turn: THREE.Quaternion) {
    l.thigh.getWorldPosition(a); l.calf.getWorldPosition(b); l.foot.getWorldPosition(c);
    if (c.distanceToSquared(goal) > 1e-9) {
      const top = a.distanceTo(b), low = b.distanceTo(c), far = clamp(a.distanceTo(goal), 0.3, (top + low) * 0.9995);
      u.subVectors(a, b); v.subVectors(c, b); axis.crossVectors(v, u).normalize();
      if (axis.lengthSq() < 0.5) axis.set(1, 0, 0).applyQuaternion(this.root.quaternion);
      const now = u.angleTo(v), want = Math.acos(clamp((top * top + low * low - far * far) / (2 * top * low), -1, 1));
      this.turn(l.calf, q.setFromAxisAngle(axis, now - want));
      l.foot.getWorldPosition(c);
      this.turn(l.thigh, q.setFromUnitVectors(c.sub(a).normalize(), v.subVectors(goal, a).normalize()));
    }
    l.foot.quaternion.copy(l.calf.getWorldQuaternion(parent).invert().multiply(turn)); l.foot.updateMatrixWorld(true);
  }
  /** Applies a world-space turn to a bone about its own joint. */
  private turn(o: THREE.Object3D, by: THREE.Quaternion) {
    o.parent!.getWorldQuaternion(parent); o.getWorldQuaternion(o.quaternion).premultiply(by).premultiply(parent.invert()); o.updateMatrixWorld(true);
  }
}
