/** Draws every car, bus, auto, scooter and motorbike in one go. The shapes and paint come from tools/vehicles/build.py. */
import { unzipped } from '../core/files';
import { light } from '../core/power';
import { ease } from './ease';
import * as THREE from 'three';
import type { Cover } from './cover';
import { veil } from './field';
import { Shapes } from './shapes';
import { stack } from './layers';

const bins = import.meta.glob<string>('../assets/vehicles/*.bin', { eager: true, query: '?url', import: 'default' });
const pics = import.meta.glob<string>('../assets/vehicles/*.webp', { eager: true, query: '?url', import: 'default' });

export const VEHICLES = ['sedan', 'hatch', 'tall', 'suv', 'carrier', 'bus', 'auto', 'scooter', 'motorbike'] as const;
export type Vehicle = (typeof VEHICLES)[number];
export interface Shown { kind: Vehicle; paint: string; x: number; y: number; z: number; /** 0 faces north, a quarter turn faces west. */ heading: number; /** Nose up, in radians. */ pitch: number; /** Tilt to its left, in radians. */ lean: number; /** Metres driven, which turns the wheels. */ rolled: number; /** Set for vehicles on the road: usual speed, speed now, and how hard it speeds up or brakes. */ cruise?: number; speed?: number; push?: number }
interface Head { lo: number[]; hi: number[]; levels: Record<'verts' | 'tris' | 'pos' | 'normal' | 'uv' | 'hub' | 'kind' | 'index', number>[] }

const NEAR = 12, MID = 28, FAR = 260, TEXELS = 2;
const tilt = new THREE.Euler(0, 0, 0, 'YXZ'), turn = new THREE.Quaternion(), at = new THREE.Vector3(), far3 = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);

/** Where a vehicle stands. A rider sits in the same space. */
export function place(v: Shown, out: THREE.Matrix4) { tilt.set(-v.pitch, v.heading + Math.PI, -v.lean); return out.compose(at.set(v.x, v.y, v.z), turn.setFromEuler(tilt), one); }

/** Cars you can look into: height, window line, and half the distance between the wheels. Sizes match tools/vehicles/cars.py. */
const CABIN: Partial<Record<Vehicle, [number, number, number]>> = { sedan: [1.515, 0.96, 0.75], hatch: [1.53, 0.98, 0.75], tall: [1.59, 0.98, 0.645], suv: [1.635, 1.08, 0.78], carrier: [1.795, 1.07, 0.80] };
/** What you see through a car's window, worked out per pixel from simple shapes: seats, a driver on the right, and daylight from the windows opposite. No extra triangles. */
const INSIDE = `
  float rideBall(vec3 o, vec3 d, vec3 c, vec3 r, out vec3 n) { vec3 p = (o - c) / r, q = d / r; float a = dot(q, q), b = dot(p, q), e = b * b - a * (dot(p, p) - 1.0); n = vec3(0.0); if (e < 0.0) return 1e5; float t = (-b - sqrt(e)) / a; if (t < 0.0) return 1e5; n = normalize((p + q * t) / r); return t; }
  void rideSee(vec3 o, vec3 d, vec3 c, vec3 r, vec3 tone, inout float near, inout vec3 colour) { vec3 n; float t = rideBall(o, d, c, r, n); if (t < near) { near = t; colour = tone * (0.55 + 0.45 * n.y); } }
  vec3 rideInside(vec3 o, vec3 d, vec3 cabin, float who) {
    float belt = cabin.y, near = 1e4; vec3 colour = vec3(0.012), seat = vec3(0.045, 0.043, 0.042);
    float side = d.x > 0.0 ? 0.80 : -0.80, ts = (side - o.x) / (abs(d.x) < 1e-4 ? 1e-4 : d.x), te = d.z > 0.0 ? (1.0 - o.z) / d.z : (-1.75 - o.z) / min(d.z, -1e-4), tf = d.y < 0.0 ? (belt - 0.55 - o.y) / d.y : (cabin.x - 0.05 - o.y) / max(d.y, 1e-4), t = min(ts, min(te, tf));
    vec3 hit = o + d * t; if (t < tf && hit.y > belt + 0.03) colour = mix(vec3(0.12, 0.115, 0.10), vec3(0.22, 0.25, 0.28), smoothstep(-0.12, 0.25, d.y)); else if (t == tf && d.y > 0.0) colour = vec3(0.10, 0.098, 0.09);
    near = max(t, 0.0); if (d.y < 0.0) { float td = (belt - 0.04 - o.y) / d.y; vec3 h = o + d * td; if (td > 0.0 && td < near && h.z > 0.50) { near = td; colour = vec3(0.03); } }
    for (int i = 0; i < 2; i++) { float x = i == 0 ? 0.36 : -0.36; rideSee(o, d, vec3(x, belt - 0.12, -0.36), vec3(0.25, 0.36, 0.10), seat, near, colour); rideSee(o, d, vec3(x, belt + 0.27, -0.44), vec3(0.13, 0.09, 0.05), seat, near, colour); }
    rideSee(o, d, vec3(0.0, belt - 0.12, -1.18), vec3(0.72, 0.34, 0.14), seat, near, colour);
    if (who > 0.0) { vec3 head = vec3(-0.36, belt + 0.27, -0.20), n; vec3 shirt = fract(who * vec3(7.13, 13.7, 29.3)); shirt = 0.05 + 0.4 * mix(vec3(shirt.g), shirt * shirt, 0.35);
      rideSee(o, d, vec3(-0.36, belt - 0.13, -0.22), vec3(0.23, 0.31, 0.13), shirt, near, colour); rideSee(o, d, vec3(-0.36, belt + 0.14, -0.21), vec3(0.055, 0.10, 0.055), vec3(0.24, 0.13, 0.075), near, colour);
      for (int i = 0; i < 2; i++) { float x = -0.36 + (i == 0 ? 0.20 : -0.20); rideSee(o, d, vec3(x, belt - 0.12, 0.02), vec3(0.05, 0.06, 0.25), shirt, near, colour); }
      float t2 = rideBall(o, d, head, vec3(0.078, 0.115, 0.098), n); if (t2 < near) { bool hair = n.y > 0.42 || n.z < -0.15 && n.y > -0.35; colour = (hair ? vec3(0.012) : vec3(0.27, 0.15, 0.09)) * (0.6 + 0.4 * n.y + 0.15 * n.z); } }
    return colour;
  }`;

const VERT = `
  uniform highp sampler2D rideWho; uniform vec4 rideCabin[${VEHICLES.length}]; attribute vec2 hub; attribute vec4 kind;`;
const SPIN = `
  int rideId = int(getIndirectIndex(gl_DrawID)); vec4 rideA = texelFetch(rideWho, ivec2(0, rideId), 0);
  vec4 rideB = texelFetch(rideWho, ivec2(1, rideId), 0); float rideSteer = kind.x > 0.5 && hub.x > 0.0 ? rideB.w : 0.0, rideT = cos(rideSteer), rideU = sin(rideSteer), rideAngle = kind.x > 0.5 ? rideB.x / hub.y : 0.0, rideC = cos(rideAngle), rideS = sin(rideAngle);`;

function dress(s: THREE.WebGLProgramParametersWithUniforms, uniforms: Record<string, THREE.IUniform>, lit: boolean) {
  Object.assign(s.uniforms, uniforms);
  s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>${VERT}${lit ? 'varying vec2 vPic; flat varying vec4 vRide; varying float vNook; varying vec3 vCar; flat varying vec3 vEyeIn; flat varying vec4 vDrive;' : ''}`)
    .replace('#include <batching_vertex>', `#include <batching_vertex>${SPIN}`)
    .replace('#include <begin_vertex>', 'vec3 transformed = position; if (kind.x > 0.5) { vec2 d = position.yz - vec2(hub.y, hub.x); transformed.yz = vec2(hub.y + d.x * rideC - d.y * rideS, hub.x + d.y * rideC + d.x * rideS); if (rideSteer != 0.0) { vec2 e = transformed.xz - vec2(sign(position.x) * rideCabin[int(rideA.w)].z, hub.x); transformed.xz += vec2(e.x * rideT + e.y * rideU, e.y * rideT - e.x * rideU) - e; } }');
  if (!lit) return;
  s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', `vec3 objectNormal = normal; objectNormal.yz = vec2(normal.y * rideC - normal.z * rideS, normal.z * rideC + normal.y * rideS);
    vPic = uv; vRide = rideA; vNook = kind.y / 255.0; vCar = position; vDrive = rideB; vEyeIn = transpose(mat3(batchingMatrix)) * (cameraPosition - batchingMatrix[3].xyz); if (rideSteer != 0.0) objectNormal.xz = vec2(objectNormal.x * rideT + objectNormal.z * rideU, objectNormal.z * rideT - objectNormal.x * rideU);`);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
    uniform mediump sampler2DArray ridePaint; uniform mediump sampler2DArray rideFinish; uniform vec4 rideCabin[${VEHICLES.length}]; varying vec2 vPic; flat varying vec4 vRide; varying float vNook; varying vec3 vCar; flat varying vec3 vEyeIn; flat varying vec4 vDrive;${INSIDE}`)
    .replace('#include <map_fragment>', `vec4 rideC = texture(ridePaint, vec3(vPic, vRide.w)), rideF = texture(rideFinish, vec3(vPic, vRide.w)); diffuseColor.rgb = rideC.rgb * mix(vec3(1.0), vRide.rgb, rideC.a);
      vec4 rideRoom = rideCabin[int(vRide.w + 0.5)]; float rideGlass = rideRoom.x > 0.0 && vCar.y > rideRoom.y - 0.06 ? smoothstep(0.085, 0.06, rideF.b) * step(dot(rideC.rgb, vec3(0.33)), 0.03) * step(0.8, rideF.a) : 0.0;
      if (rideGlass > 0.0) diffuseColor.rgb = mix(diffuseColor.rgb, rideInside(vCar, normalize(vCar - vEyeIn), rideRoom.xyz, vDrive.y) * 0.5, rideGlass);
      // Road dust: thick near the sills and wheels, thin on top, a little different on every vehicle.
      float rideDust = (0.30 * smoothstep(0.75, 0.15, vCar.y) + 0.07) * (0.75 + 0.25 * sin(vCar.x * 5.0 + vCar.z * 3.1 + vRide.g * 40.0) * sin(vCar.z * 7.3 + vCar.y * 9.0)) * (1.0 - 0.6 * rideGlass) * (0.6 + 0.8 * abs(vDrive.w));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30, 0.25, 0.19), rideDust);
      bool rideTail = vDrive.z > 0.0 && vCar.z < 0.0 && rideC.r > 0.15 && rideC.g < 0.05 && rideC.a < 0.4; if (rideTail) totalEmissiveRadiance += vec3(1.6, 0.05, 0.03) * vDrive.z;`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(rideF.b + rideDust * 0.7, 0.04, 1.0);')
    .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = 1.0 - rideF.a;')
    .replace('#include <normal_fragment_maps>', `{ vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition); vec2 ux = dFdx(vPic), uy = dFdy(vPic); vec2 bump = rideF.xy * 2.0 - 1.0 - 0.0039;
      vec3 a = cross(py, normal), b = cross(normal, px), t = a * ux.x + b * uy.x, u = -(a * ux.y + b * uy.y); float big = max(dot(t, t), dot(u, u));
      if (big > 0.0) { float k = inversesqrt(big); normal = normalize(normal + (t * bump.x + u * bump.y) * k * faceDirection); } }`)
    .replace('#include <aomap_fragment>', `#include <aomap_fragment>
      float rideShade = mix(0.12, 1.0, vNook), rideDeep = smoothstep(0.55, 0.68, rideF.b) * step(dot(rideC.rgb, vec3(0.33)), 0.02); reflectedLight.indirectSpecular *= 1.0 - 0.75 * rideDeep; reflectedLight.directSpecular *= 1.0 - 0.75 * rideDeep; reflectedLight.indirectDiffuse *= rideShade; reflectedLight.indirectSpecular *= rideShade; reflectedLight.directDiffuse *= mix(0.6, 1.0, vNook);`);
}

export class Vehicles {
  readonly ready: Promise<void>;
  private shapes = new Shapes(); private hidden: number[] = []; private box = new THREE.Box3(); private mesh: THREE.BatchedMesh | null = null; private geo: number[][] = []; private who: THREE.DataTexture; private m = new THREE.Matrix4(); private paint = new Map<string, THREE.Color>();

  constructor(private scene: THREE.Object3D, private material: (o: THREE.MeshStandardMaterialParameters) => THREE.MeshStandardMaterial, readonly most: number, manager = THREE.DefaultLoadingManager, private cover: Cover | null = null) {
    this.who = new THREE.DataTexture(new Float32Array(TEXELS * most * 4), TEXELS, most, THREE.RGBAFormat, THREE.FloatType);
    this.ready = this.load(manager);
  }

  private async load(manager: THREE.LoadingManager) {
    const read = (part: string) => stack(VEHICLES.map((n) => pics[`../assets/vehicles/${n}-${part}.webp`]), 1024, 1024, part === 'colour', 8, light ? 2 : 1);
    const [data, colour, finish] = await Promise.all([Promise.all(VEHICLES.map(async (n) => {
      const url = bins[`../assets/vehicles/${n}.bin`]; manager.itemStart(url);
      try { return await unzipped(url); } finally { manager.itemEnd(url); }
    })), read('colour'), read('surface')]);
    const heads = data.map((d) => { const n = new DataView(d).getUint32(0, true); return { h: JSON.parse(new TextDecoder().decode(new Uint8Array(d, 4, n))) as Head, at: 4 + n, d }; });
    const sum = (k: 'verts' | 'tris') => heads.reduce((a, { h }) => a + h.levels.reduce((x, l) => x + l[k], 0), 0);
    const uniforms = { rideWho: { value: this.who }, ridePaint: { value: colour }, rideFinish: { value: finish }, rideCabin: { value: VEHICLES.map((k) => { const c = CABIN[k]; return c ? new THREE.Vector4(c[0], c[1], c[2], 0) : new THREE.Vector4(); }) } }, mat = this.material({ side: THREE.FrontSide }), before = mat.onBeforeCompile, key = mat.customProgramCacheKey();
    mat.onBeforeCompile = (s, r) => { before.call(mat, s, r); dress(s, uniforms, true); }; mat.customProgramCacheKey = () => `${key}ride`;
    const depth = new THREE.MeshDepthMaterial(); depth.onBeforeCompile = (s) => dress(s, uniforms, false); depth.customProgramCacheKey = () => 'ride-shadow';
    const mesh = new THREE.BatchedMesh(this.most, sum('verts'), sum('tris') * 3, mat); mesh.customDepthMaterial = depth; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.sortObjects = false;
    for (const { h, at: o, d } of heads) this.geo.push(h.levels.map((l) => {
      const q = new Uint16Array(d, o + l.pos, l.verts * 3), pos = new Float32Array(l.verts * 3), geo = new THREE.BufferGeometry(); for (let i = 0; i < pos.length; i++) pos[i] = h.lo[i % 3] + (q[i] / 65535) * (h.hi[i % 3] - h.lo[i % 3]);
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(d, o + l.normal, l.verts * 3).slice(), 3, true)); geo.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(d, o + l.uv, l.verts * 2).slice(), 2, true));
      geo.setAttribute('hub', new THREE.BufferAttribute(new Float32Array(d, o + l.hub, l.verts * 2).slice(), 2)); geo.setAttribute('kind', new THREE.BufferAttribute(new Uint8Array(d, o + l.kind, l.verts * 4).slice(), 4)); geo.setIndex(new THREE.BufferAttribute(new Uint16Array(d, o + l.index, l.tris * 3), 1));
      return mesh.addGeometry(geo);
    }));
    for (let i = 0; i < this.most; i++) { mesh.addInstance(this.geo[0][2]); mesh.setVisibleAt(i, false); }
    this.shapes.attach(mesh); veil(mesh, () => (this.cover?.off ? [] : this.hidden)); mesh.name = 'vehicles'; this.mesh = mesh; this.scene.add(mesh);
  }

  /** Call once per drawn frame. */
  draw(list: readonly Shown[], eye: THREE.Vector3) {
    const { mesh } = this; if (!mesh) return;
    const out = this.who.image.data as Float32Array; this.hidden.length = 0;
    for (let i = 0; i < this.most; i++) {
      const v = list[i]; if (!v) { mesh.setVisibleAt(i, false); continue; }
      const far = Math.hypot(v.x - eye.x, v.y - eye.y, v.z - eye.z), show = far < FAR, kind = VEHICLES.indexOf(v.kind); mesh.setVisibleAt(i, show); if (!show) continue;
      const R = v.kind === 'bus' ? 7 : 2.8; if (this.cover?.hides(this.box.set(at.set(v.x - R, v.y, v.z - R), far3.set(v.x + R, v.y + (v.kind === 'bus' ? 3.6 : 2.2), v.z + R)))) this.hidden.push(i);
      mesh.setMatrixAt(i, place(v, this.m)); this.shapes.set(i, this.geo[kind], far * ease.far < NEAR ? 0 : far * ease.far < MID ? 1 : 2);
      let c = this.paint.get(v.paint); if (!c) this.paint.set(v.paint, c = new THREE.Color(v.paint).multiplyScalar(1.05));
      const o = i * TEXELS * 4; out[o] = c.r; out[o + 1] = c.g; out[o + 2] = c.b; out[o + 3] = kind; out[o + 4] = v.rolled % 1000;
      // On the road there is a driver, and the tail lamps glow while it brakes or waits. Some parked cars were left with their wheels turned.
      const seed = Math.abs(Math.sin(v.cruise ? v.cruise * 91.7 : v.x * 12.9 + v.z * 78.2)), car = !!CABIN[v.kind];
      out[o + 5] = v.cruise && car ? 0.05 + seed * 0.95 : 0; out[o + 6] = v.cruise && ((v.push ?? 0) < -0.6 || (v.speed ?? 1) < 0.3) ? 1 : 0; out[o + 7] = !v.cruise && car && seed > 0.45 ? (seed - 0.72) * 1.1 : 0;
    }
    this.who.needsUpdate = true;
  }
}
