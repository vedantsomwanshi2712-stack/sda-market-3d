import * as THREE from 'three';
import type { Built, Material as Mat } from '../world/build';
import type { V2 } from '../core/layout';
import type { Crowd } from '../life/crowd';
import type { Traffic } from '../life/traffic';
import { Life } from './life';
import { signedArea, clamp, uncut, type Cut } from '../core/geom';
import { pattern, PATTERNS } from './textures';
import { Materials, MAX, type Extra } from './materials';
import { Sky } from './sky';
import { Shops } from './shops';
import { Cover } from './cover';
import { Rooms } from './room';
import { seenFromInside } from '../rooms/see';
import type { Field } from './field';
import { ease, LEVELS } from './ease';
import { Shade } from './shade';
import { light, soft } from '../core/power';
import { stamp } from '../core/start';
import { leanReady } from '../market/lean';
import { Flora } from '../props/flora';
import { Street } from '../props/street';
import { addSigns } from './signs';
import { addRoute } from './route';
import { REAL_COLOURS } from '../world/real';
import { setTone } from './tone';
import { Contact } from './contact';
import { openVault, vault, type Vault } from './vault';
import { EXPOSURE, sunDirection, SKY_POWER, SUN_POWER } from './sun';

const FLAT: Record<string, string> = {
  metal: '#5a6468', glass: '#2b3a40', frame: '#3a332c', wood: '#a9713f', planter: '#b5653f', line: '#d9d4c4', lamp: '#ffffff',
  canvasA: '#b8452f', canvasB: '#d99a2b', canvasC: '#2a7a72', canvasD: '#33558f', canvasE: '#708a3a', hedge: '#26351c', ...REAL_COLOURS,
};
/** Surfaces with a photo: texture set, metres one copy covers, and a paint colour for the plain plasters. */
const PHOTO: Record<string, [string, number, string?]> = {
  paving: ['paving', 1.8, '#d8d2ca'], tile: ['stone', 2.3], asphalt: ['asphalt', 4], road: ['asphalt', 5.3, '#b9bbc0'], concrete: ['concrete', 1.7, '#e8e4da'], brick: ['brick', 3], leaves: ['leaves', 2.3], earth: ['leaves', 3.1, '#b7a888'],
  cream: ['plaster', 2.6, '#e6d6b2'], rose: ['plaster', 2.6, '#d3a286'], sand: ['plaster', 2.6, '#d5b988'], plaster: ['plaster', 2.6, '#e2d8c2'],
};
const ROUGH: Record<string, number> = { glass: 0.08, metal: 0.45, frame: 0.5, wood: 0.6, lamp: 1 };

/** Collects flat faces into one buffer per material, so the whole static world is a handful of draw calls. */
class Batch {
  pos: number[] = []; nor: number[] = []; uv: number[] = [];
  tri(a: number[], b: number[], c: number[], n: number[], uv: number[][]) {
    const cr = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), cu = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), cv = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const flip = cr * n[0] + cu * n[1] + cv * n[2] < 0;
    for (const [p, t] of flip ? [[a, uv[0]], [c, uv[2]], [b, uv[1]]] : [[a, uv[0]], [b, uv[1]], [c, uv[2]]]) { this.pos.push(...p); this.nor.push(...n); this.uv.push(...t); }
  }
  flat(poly: V2[], holes: V2[][], y: number, up: 1 | -1) {
    const v = (p: V2) => new THREE.Vector2(p[0], p[1]), pts = [poly, ...holes].flat();
    for (const t of THREE.ShapeUtils.triangulateShape(poly.map(v), holes.map((h) => h.map(v)))) {
      const [a, b, c] = t.map((i) => pts[i]);
      this.tri([a[0], y, a[1]], [b[0], y, b[1]], [c[0], y, c[1]], [0, up, 0], [a, b, c]);
    }
  }
  sides(poly: V2[], y0: number, y1: number, cuts: Cut[] = []) {
    const s = signedArea(poly) > 0 ? 1 : -1;
    poly.forEach((p, i) => {
      const q = poly[(i + 1) % poly.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const n = [(s * (q[1] - p[1])) / len, 0, (-s * (q[0] - p[0])) / len];
      const base = (p[0] * (q[0] - p[0]) + p[1] * (q[1] - p[1])) / len, at = (u: number): V2 => [p[0] + ((q[0] - p[0]) * u) / len, p[1] + ((q[1] - p[1]) * u) / len];
      for (const [from, to, lo, hi] of uncut(len, y0, y1, cuts.filter((c) => c.edge === i))) {
        const a = at(from), b = at(to), u0 = base + from, u1 = base + to, A = [a[0], lo, a[1]], B = [b[0], lo, b[1]], C = [b[0], hi, b[1]], D = [a[0], hi, a[1]];
        this.tri(A, B, C, n, [[u0, lo], [u1, lo], [u1, hi]]); this.tri(A, C, D, n, [[u0, lo], [u1, hi], [u0, hi]]);
      }
    });
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    return g;
  }
}

export class WorldView {
  readonly renderer: THREE.WebGLRenderer; readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(70, 1, 0.08, 900);
  private sun = new THREE.DirectionalLight('#fff1d6', SUN_POWER);
  private sunDir = new THREE.Vector3(); private exposure = 1; private open = 1;
  private uniforms; private sky: Sky; private mats: Materials; private shops: Shops; private flora: Flora; private street: Street; private aniso: number; private vault: Vault; private contact = new Contact();
  /** Settles once every texture, model and font is in place. */
  readonly ready: Promise<void>;
  /** Rooms you can walk into, and how far inside one you are, 0 to 1. */ readonly rooms: Rooms; inside = 0;
  readonly shade: Shade; private life: Life; private cover: Cover; private moved = false; private ground: Field[] = []; private trod = new THREE.Vector3(1e9, 0, 0);
  hour = 10.5;

  /** `quick` leaves out window reflections and fine shadows, for tools that only count. */
  constructor(canvas: HTMLCanvasElement, private built: Built, private quick = false) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, light ? 1 : 1.5));
    setTone(this.renderer);
    this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.camera.rotation.order = 'YXZ';

    this.vault = quick || new URLSearchParams(location.search).has('plainlight') ? openVault() : vault(built);
    const pad = <T,>(a: T[], fill: T) => Array.from({ length: MAX }, (_, i) => a[i] ?? fill);
    const centre = built.openings.map((s) => new THREE.Vector4(s.def.top[0] + (s.dir[0] * s.length) / 2, s.def.top[1] + (s.dir[1] * s.length) / 2, s.length / 2, s.def.width / 2));
    if (built.lamps.length > MAX || centre.length > MAX) throw new Error(`At most ${MAX} underpass lamps and openings are supported`);
    this.uniforms = {
      sdaLamp: { value: pad(built.lamps.map((l) => new THREE.Vector3(...l)), new THREE.Vector3(0, -999, 0)) },
      sdaOpen: { value: pad(centre, new THREE.Vector4(1e6, 1e6, 1, 1)) },
      sdaSky: { value: new THREE.Vector3() }, sdaBounce: { value: new THREE.Vector3(1, 1, 1) }, sdaLamps: { value: 1 }, sdaVault: { value: this.vault.map }, sdaLow: { value: this.vault.low }, sdaSize: { value: this.vault.size }, sdaBelow: { value: new THREE.Vector3() },
      sdaIndoor: { value: 0 },
      sdaDir: { value: pad(built.openings.map((s) => new THREE.Vector2(...s.dir)), new THREE.Vector2(1, 0)) },
    };
    this.aniso = Math.min(light ? 2 : 8, this.renderer.capabilities.getMaxAnisotropy()); this.mats = new Materials(this.uniforms, this.aniso);
    this.cover = new Cover(built.layout.blocks.map((b) => ({ poly: b.poly as V2[], height: b.height })), built.openings.map((o) => o.poly));
    this.staticWorld(); this.flora = new Flora(built.dressing.greens, this.mats, this.aniso, this.cover); this.street = new Street(built.dressing.street, this.mats, this.aniso, this.cover); this.scene.add(this.flora.mesh, this.street.mesh); this.life = new Life(this.scene, (o) => this.mats.make(o), this.mats.manager, this.cover);
    this.sky = new Sky(this.renderer, this.mats.pictures); this.scene.add(this.contact.mesh, this.sky.dome, this.sun, this.sun.target);
    this.shops = new Shops(built, this.mats, this.scene, this.aniso, this.renderer.capabilities.maxTextureSize, this.cover);
    this.rooms = new Rooms(this.scene, this.mats, this.renderer, this.aniso);
    const signs = addSigns(this, built);
    this.shade = new Shade(this.renderer, this.sun, this.sunDir, quick ? 64 : soft ? 1024 : light ? 2048 : undefined);
    this.resize();
    const ground = leanReady.then(() => { this.ground = addRoute(built, this.mats, this.scene, this.cover); });
    const shapes = Promise.all([ground, this.shops.ready, this.street.ready, signs]), warm = Promise.all([shapes, this.sky.ready]).then(() => this.warm()), life = this.life.ready.then(() => stamp('people and vehicles'));
    this.ready = Promise.all([warm, life]).then(() => this.mats.idle()).then(() => { stamp('pictures'); this.setTime(this.hour); stamp('light and reflections'); });
  }

  /** What nobody needs for the first steps: the room you can walk into, then the sharp pictures. */
  async finish() { await this.ready; await this.rooms.load(); if (!light) this.mats.pictures.sharpen(); }

  material(o: THREE.MeshStandardMaterialParameters, x: Extra = {}): THREE.MeshStandardMaterial { return this.mats.make(o, x); }

  private staticWorld() {
    const { built } = this, batches = new Map<Mat, Batch>(), get = (m: Mat) => batches.get(m) ?? batches.set(m, new Batch()).get(m)!;
    for (const p of built.prisms) {
      if (p.hidden) continue;
      const b = get(p.mat); b.sides(p.poly, p.y0, p.y1, p.cuts); b.flat(p.poly, [], p.y1, 1);
      if (p.y0 > 0.1 || p.mat === 'lamp') b.flat(p.poly, [], p.y0, -1);
    }
    for (const f of built.floors) if (!f.hidden) get(f.mat).flat(f.poly, f.holes, f.y, f.down ? -1 : 1);
    for (const p of built.patches) if (!p.hidden) get(p.surface).flat(p.poly, [], 0.006, 1);
    for (const r of built.ramps) {
      if (r.def.look) continue;
      const b = get(r.def.surface as Mat), P = r.poly.map(([x, z]) => [x, r.y(x, z), z]), G = r.poly.map(([x, z]) => [x, 0, z]), k = r.def.drop / r.def.length, l = Math.hypot(1, k), n = [(r.dir[0] * k) / l, 1 / l, (r.dir[1] * k) / l];
      b.tri(P[0], P[1], P[2], n, [r.poly[0], r.poly[1], r.poly[2]]); b.tri(P[0], P[2], P[3], n, [r.poly[0], r.poly[2], r.poly[3]]);
      const side = [-r.dir[1], 0, r.dir[0]];
      b.tri(P[0], G[0], P[1], side.map((v) => -v), [[0, 0.3], [0, 0], [3, 0]]); b.tri(P[3], G[3], P[2], side, [[0, 0.3], [0, 0], [3, 0]]);
    }
    get('earth').flat([[-420, -420], [420, -420], [420, 420], [-420, 420]], built.openings.map((s) => s.poly), -0.22, 1);
    for (const [name, b] of batches) {
      const ph = PHOTO[name], m = name === 'lamp' ? new THREE.MeshBasicMaterial({ color: '#f2fdff' }) : ph ? this.material({ ...this.mats.set(ph[0], ph[1]), color: ph[2] ?? '#ffffff' }, { vary: 0.16, dust: 0.3 }) : this.material(PATTERNS[name] ? { map: pattern(name, this.aniso), roughness: name === 'wallTile' ? 0.35 : 0.9 } : { color: FLAT[name], roughness: ROUGH[name] ?? 0.8 });
      if (name === 'line') { m.polygonOffset = true; m.polygonOffsetFactor = -1; }
      const mesh = new THREE.Mesh(b.geometry(), m); mesh.receiveShadow = true; mesh.castShadow = !['line', 'lamp'].includes(name); mesh.name = `plain ${name}`; this.scene.add(mesh);
    }
  }

  /** Prepares every surface for the graphics chip, for the screen and for window reflections. Done all at once, the browser can spread it over the processor's cores; left to the first picture, it goes one by one. */
  private async warm() {
    this.lighting(this.hour); const r = this.renderer, was = r.getRenderTarget(), half = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
    const jobs = (this.quick || light ? [null] : [half, null]).map((t) => { r.setRenderTarget(t); return r.compileAsync(this.scene, this.camera); }); r.setRenderTarget(was);
    // If the browser never says it is done, the first picture finds out by itself.
    await Promise.race([Promise.all(jobs), new Promise((f) => setTimeout(f, 40000))]); half.dispose(); stamp('surfaces');
  }

  setTime(hour: number) {
    this.lighting(hour); if (!this.quick) { this.cover.off = this.shade.whole = true; this.shops.reflect(this.renderer, (at) => this.shade.aim(at)); this.cover.off = this.shade.whole = false; } this.shade.changed();
  }

  private lighting(hour: number) {
    this.hour = clamp(hour, 6.2, 18.2); this.sunDir.copy(sunDirection(this.hour));
    const low = clamp(1 - this.sunDir.y / 0.45, 0, 1), sky = 1 - low * 0.55; this.sun.color.set('#fff0d8').lerp(new THREE.Color('#ff8a3c'), low); this.sun.intensity = SUN_POWER * (1 - low * 0.35);
    this.scene.environment = this.sky.set(low > 0.35 ? 'evening' : 'day', this.sunDir, sky, this.sun.color);
    this.uniforms.sdaBelow.value.copy(this.sky.below); this.uniforms.sdaSky.value.set(SKY_POWER[0] * (1 + low * 0.2), SKY_POWER[1] * (1 - low * 0.02), SKY_POWER[2] * (1 - low * 0.26)).multiplyScalar(sky); this.uniforms.sdaBounce.value.set(this.sun.color.r, this.sun.color.g, this.sun.color.b).multiplyScalar(1 - low * 0.6); this.uniforms.sdaLamps.value = 1.5 - low * 0.15;
    this.open = 1.1 + low * 0.55; this.shops.glow(1 + low * 1.1); this.street.glow(1 + low * 4);
  }

  /** How far the eyes have adjusted: 1 in the open, more below ground. */
  get eyes() { return this.exposure; }
  /** Eyes adjust over about a second. `below` is 0 in the open, 1 in the passage. */
  adapt(below: number, dt: number) { this.exposure += (1 + below * 0.45 - this.exposure) * (1 - Math.exp(-dt / 0.35)); }

  moving(crowd: Crowd, traffic: Traffic, me: { x: number; y: number; z: number }, you?: { x: number; y: number; z: number; heading: number }) {
    const eye = this.camera.position, c = this.contact; this.moved = this.cover.look(eye) || this.moved; this.life.draw(crowd, traffic, eye, me);
    c.start(); for (const v of traffic.vehicles) c.vehicle(v, eye); for (const v of traffic.parked) c.vehicle(v, eye);
    for (const p of crowd.walkers) c.person(p.x, p.y, p.z, p.heading, eye); for (const s of crowd.standers) if (!s.def.pose.startsWith('sit')) c.person(s.x, s.y, s.z, s.heading, eye);
    if (you) c.person(you.x, you.y, you.z, you.heading, eye); c.done();
  }

  /** Indoors the sun's shadows are left as they were, and only what shows through the door and windows is drawn of the market. */
  private enter(inside: number) {
    // The first picture indoors still gets its shadows, in case you were put here from far away.
    this.shade.paused = inside > 0 && this.inside > 0; if (inside > 0 !== this.inside > 0) { this.moved = true; this.cover.glimpse = inside > 0 ? seenFromInside : null; } this.inside = inside; this.uniforms.sdaIndoor.value = inside;
  }

  /** Spares the graphics chip by a level from ease.ts. */
  easeTo(level: number) {
    const l = LEVELS[level]; ease.far = l.far; if (this.shade.bare === l.cast) { this.shade.bare = !l.cast; this.shade.changed(); } this.moved = true;
    const dots = Math.min(window.devicePixelRatio, l.dots); if (this.renderer.getPixelRatio() !== dots) { this.renderer.setPixelRatio(dots); this.resize(); }
  }

  render() {
    this.mats.pictures.step();
    const c = this.camera.position; this.enter(this.rooms.update(c)); this.shade.follow(c, new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion));
    const moved = this.cover.look(c) || this.moved; this.moved = false; this.flora.update(c, performance.now() / 1000, moved); this.street.update(c, moved); this.shops.update(c, moved); if (moved || this.trod.distanceToSquared(c) > 0.06) { this.trod.copy(c); for (const f of this.ground) f.update(c); } this.sky.dome.position.copy(c); this.renderer.toneMappingExposure = EXPOSURE * this.exposure * this.open; this.renderer.render(this.scene, this.camera);
  }
  /** What each thing on screen costs: triangles and draw calls in the picture and in the shadow map. For tools/weigh.ts. */
  weigh(): { name: string; seen: number; cast: number; calls: number }[] {
    const all: THREE.Mesh[] = [], out: { name: string; seen: number; cast: number; calls: number }[] = [], r = this.renderer.info.render; this.scene.traverse((o) => { if (o instanceof THREE.Mesh && o.visible) all.push(o); });
    for (const o of all) o.layers.disableAll(); this.camera.layers.enableAll();
    for (const o of all) { o.layers.enable(0); this.render(); const both = r.triangles, calls = r.calls, cast = o.castShadow; o.castShadow = false; this.render(); o.castShadow = cast; if (both) out.push({ name: o.name || o.parent?.name || 'unnamed', seen: r.triangles, cast: both - r.triangles, calls }); o.layers.disableAll(); }
    for (const o of all) o.layers.enable(0); return out;
  }
  resize() { const w = window.innerWidth, h = window.innerHeight; this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }
}
