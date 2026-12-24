/** Draws the whole crowd in one go. Bodies, clothes and movements come from tools/character/crowd.py; the joints are bent on the graphics chip. */
import { unzipped } from '../core/files';
import { light } from '../core/power';
import { ease } from './ease';
import * as THREE from 'three';
import type { Cover } from './cover';
import { veil } from './field';
import { Shapes } from './shapes';
import { stack } from './layers';

const bins = import.meta.glob<string>('../assets/people/*.bin', { eager: true, query: '?url', import: 'default' });
const pics = import.meta.glob<string>('../assets/people/*.webp', { eager: true, query: '?url', import: 'default' });
const nameOf = (path: string) => path.split('/').pop()!.split('.')[0];

export type Move = 'idle' | 'look' | 'listen' | 'walk' | 'talk' | 'phone' | 'sit' | 'sittalk' | 'scooter' | 'bike' | 'pillion' | 'auto' | 'fare';
export interface Kind { name: string; sex: 'male' | 'female'; height: number; /** Metres walked in one two-step loop. */ cycle: number; dyes: string[][]; use: string[]; clips: Partial<Record<Move, { frames: number; row: number; seconds: number }>> }
/** One person to draw. Phases run from 0 to 1 over a loop. */
export interface Drawn {
  kind: number; dye: number; x: number; y: number; z: number; heading: number; size: number;
  move: Move; phase: number; from: Move; fromPhase: number; /** 0 shows `from`, 1 shows `move`. */ mix: number;
  /** Extra turn of the head to the left, in radians. */ look?: number; /** A rider goes where the vehicle goes. */ on?: THREE.Matrix4;
}
interface Head { name: string; sex: 'male' | 'female'; height: number; cycle: number; dyes: string[][]; use: string[]; lo: number[]; hi: number[]; rest: number[]; levels: Record<'verts' | 'tris' | 'pos' | 'normal' | 'uv' | 'joint' | 'weight' | 'kind' | 'index', number>[]; clips: Record<string, { frames: number; at: number; seconds: number }> }

/** Size of one person's picture, as made by tools/character/crowd.py. */
const WIDTH = 896, HEIGHT = 1344;
/** Poses are stored in columns of this many rows, because graphics chips limit how tall a picture may be. */
const TALL = 2048;
const JOINTS = 22, HEAD = 15, NECK = 10, WIDE = JOINTS * 3, TEXELS = 5, NEAR = 6, MID = 17;
export const FAR = 95;

const VERT = `
  uniform highp sampler2D crowdPose; uniform highp sampler2D crowdWho;
  attribute vec4 joint; attribute vec4 weight; attribute vec4 kind;
  varying vec2 vPic; flat varying float vLayer; flat varying vec3 vDye; varying vec3 vKind;
  mat4 crowdRow(int j, int row) { j = j * 3 + (row / ${TALL}) * ${WIDE}; row %= ${TALL}; vec4 a = texelFetch(crowdPose, ivec2(j, row), 0), b = texelFetch(crowdPose, ivec2(j + 1, row), 0), c = texelFetch(crowdPose, ivec2(j + 2, row), 0);
    return mat4(a.x, b.x, c.x, 0.0, a.y, b.y, c.y, 0.0, a.z, b.z, c.z, 0.0, a.w, b.w, c.w, 1.0); }
  /** Turns the head, and a little of the neck, about the top of the spine. */
  mat3 crowdLook(vec4 a, float yaw, float rest, out vec3 pivot) { pivot = (crowdRow(${HEAD}, int(a.x)) * vec4(0.0, floor(rest) / 1000.0, fract(rest) - 0.5, 1.0)).xyz; float w = 0.0;
    for (int i = 0; i < 4; i++) { int j = int(joint[i] + 0.5); w += j == ${HEAD} ? weight[i] : j == ${NECK} ? weight[i] * 0.45 : 0.0; } float c = cos(yaw * w), s = sin(yaw * w); return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); }
  mat4 crowdAt(vec4 t) { int r0 = int(t.x), r1 = int(t.y); mat4 m = mat4(0.0);
    for (int i = 0; i < 4; i++) { float w = weight[i]; if (w > 0.0) { int j = int(joint[i] + 0.5); m += w * (1.0 - t.z) * crowdRow(j, r0) + w * t.z * crowdRow(j, r1); } } return m; }`;
const BEND = `
  int crowdId = int(getIndirectIndex(gl_DrawID)); vec4 crowdA = texelFetch(crowdWho, ivec2(0, crowdId), 0), crowdB = texelFetch(crowdWho, ivec2(1, crowdId), 0);
  mat4 crowdM = crowdAt(crowdA); if (crowdA.w < 0.999) crowdM = crowdAt(crowdB) * (1.0 - crowdA.w) + crowdM * crowdA.w;
  float crowdYaw = texelFetch(crowdWho, ivec2(3, crowdId), 0).w; mat3 crowdTurn = mat3(1.0); vec3 crowdPivot = vec3(0.0);
  if (crowdYaw != 0.0) crowdTurn = crowdLook(crowdA, crowdYaw, texelFetch(crowdWho, ivec2(4, crowdId), 0).w, crowdPivot);`;

/** Adds the bending of joints to a material's shader. `lit` is false for the shadow pass. */
function bend(s: THREE.WebGLProgramParametersWithUniforms, uniforms: Record<string, THREE.IUniform>, lit: boolean) {
  Object.assign(s.uniforms, uniforms);
  s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>${lit ? VERT : VERT.replace(/(flat )?varying[^;]*;/g, '')}`)
    .replace('#include <batching_vertex>', `#include <batching_vertex>${BEND}`)
    .replace('#include <begin_vertex>', 'vec3 transformed = crowdTurn * ((crowdM * vec4(position, 1.0)).xyz - crowdPivot) + crowdPivot; if (kind.x > 3.5 && texelFetch(crowdWho, ivec2(2, crowdId), 0).w < 0.5) transformed = vec3(0.0, -9.0, 0.0);');
  // The helper functions need the batching look-ups above them.
  s.vertexShader = s.vertexShader.replace(/(#include <batching_pars_vertex>)/, '$1');
  if (!lit) return;
  s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', `vec3 objectNormal = normalize(crowdTurn * mat3(crowdM) * normal);
    vPic = uv; vLayer = crowdB.w; vKind = vec3(kind.y, kind.z, kind.w) / 255.0; int crowdDye = int(kind.x + 0.5);
    vDye = crowdDye == 0 || crowdDye == 4 ? vec3(1.0) : texelFetch(crowdWho, ivec2(1 + crowdDye, crowdId), 0).rgb;`);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
    uniform mediump sampler2DArray crowdPics; varying vec2 vPic; flat varying float vLayer; flat varying vec3 vDye; varying vec3 vKind;`)
    .replace('#include <map_fragment>', `vec4 crowdC = texture(crowdPics, vec3(vPic, vLayer)); diffuseColor.rgb = crowdC.rgb * (vKind.z > 0.5 ? vec3(1.0) : mix(vec3(1.0), vDye, crowdC.a)); diffuseColor.a = vKind.z > 0.5 ? crowdC.a : 1.0;`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vKind.x;')
    .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n      if (vKind.z > 0.5) { normal *= faceDirection; nonPerturbedNormal = normal; }')
    .replace('#include <aomap_fragment>', `#include <aomap_fragment>
      float crowdShade = mix(0.35, 1.0, vKind.y); reflectedLight.indirectDiffuse *= crowdShade; reflectedLight.indirectSpecular *= crowdShade * crowdShade; reflectedLight.directDiffuse *= mix(0.75, 1.0, vKind.y);`);
}

export class People {
  readonly ready: Promise<void>; kinds: Kind[] = [];
  private shapes = new Shapes(); private hidden: number[] = []; private box = new THREE.Box3(); private mesh: THREE.BatchedMesh | null = null; private geo: number[][] = []; private who: THREE.DataTexture; private dyes: THREE.Color[][][] = []; /** Resting place of each head joint: millimetres up, and metres forward plus a half in the fraction. */ private necks: number[] = [];
  private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private up = new THREE.Vector3(0, 1, 0); private p = new THREE.Vector3(); private s = new THREE.Vector3();

  /** `only` limits which people are loaded, for tests and slow phones. */
  constructor(private scene: THREE.Object3D, private material: (o: THREE.MeshStandardMaterialParameters) => THREE.MeshStandardMaterial, readonly most: number, manager = THREE.DefaultLoadingManager, private cover: Cover | null = null) {
    this.who = new THREE.DataTexture(new Float32Array(TEXELS * most * 4), TEXELS, most, THREE.RGBAFormat, THREE.FloatType);
    this.ready = this.load(manager);
  }

  private async load(manager: THREE.LoadingManager) {
    const names = Object.keys(bins).map(nameOf).sort(), fetchBin = async (n: string) => {
      const url = bins[`../assets/people/${n}.bin`]; manager.itemStart(url);
      try { return await unzipped(url); } finally { manager.itemEnd(url); }
    };
    const [data, array] = await Promise.all([Promise.all(names.map(fetchBin)), stack(names.map((n) => pics[`../assets/people/${n}.webp`]), WIDTH, HEIGHT, true, 8, light ? 2 : 1)]);
    const heads = data.map((d) => { const n = new DataView(d).getUint32(0, true); return { h: JSON.parse(new TextDecoder().decode(new Uint8Array(d, 4, n))) as Head, at: 4 + n, d }; });
    const rows = heads.reduce((a, { h }) => a + Object.values(h.clips).reduce((x, c) => x + c.frames, 0), 0), columns = Math.ceil(rows / TALL), pose = new Float32Array(WIDE * columns * TALL * 4);
    let row = 0;
    for (const { h, at: from, d } of heads) {
      const clips: Kind['clips'] = {};
      for (const [name, c] of Object.entries(h.clips)) {
        clips[name as Move] = { frames: c.frames, row, seconds: c.seconds };
        const v = new Int16Array(d, from + c.at, c.frames * JOINTS * 7);
        for (let i = 0; i < c.frames * JOINTS; i++) {
          const k = i * 7, x = v[k] / 32767, y = v[k + 1] / 32767, z = v[k + 2] / 32767, w = v[k + 3] / 32767, j = i % JOINTS, r = h.rest, at = row + Math.floor(i / JOINTS), o = ((at % TALL) * columns + Math.floor(at / TALL)) * WIDE * 4 + j * 12;
          const m = [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)];
          for (let a = 0; a < 3; a++) { const b = a * 3; pose[o + a * 4] = m[b]; pose[o + a * 4 + 1] = m[b + 1]; pose[o + a * 4 + 2] = m[b + 2]; pose[o + a * 4 + 3] = v[k + 4 + a] / 8000 - (m[b] * r[j * 3] + m[b + 1] * r[j * 3 + 1] + m[b + 2] * r[j * 3 + 2]); }
        }
        row += c.frames;
      }
      this.kinds.push({ name: h.name, sex: h.sex, height: h.height, cycle: h.cycle, dyes: h.dyes, use: h.use, clips });
      this.necks.push(Math.round(h.rest[HEAD * 3 + 1] * 1000) + h.rest[HEAD * 3 + 2] + 0.5);
      this.dyes.push(h.dyes.map((set) => set.map((c) => new THREE.Color(c).multiplyScalar(1.15))));
    }
    const poses = new THREE.DataTexture(pose, WIDE * columns, TALL, THREE.RGBAFormat, THREE.FloatType); poses.needsUpdate = true;

    const verts = heads.reduce((a, { h }) => a + h.levels.reduce((x, l) => x + l.verts, 0), 0), tris = heads.reduce((a, { h }) => a + h.levels.reduce((x, l) => x + l.tris, 0), 0);
    const uniforms = { crowdPose: { value: poses }, crowdWho: { value: this.who }, crowdPics: { value: array } };
    const mat = this.material({ alphaTest: 0.42, alphaToCoverage: true, side: THREE.DoubleSide }), before = mat.onBeforeCompile, key = mat.customProgramCacheKey();
    mat.onBeforeCompile = (s, r) => { before.call(mat, s, r); bend(s, uniforms, true); }; mat.customProgramCacheKey = () => `${key}crowd`;
    const depth = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }); depth.onBeforeCompile = (s) => bend(s, uniforms, false); depth.customProgramCacheKey = () => 'crowd-shadow';
    const mesh = new THREE.BatchedMesh(this.most, verts, tris * 3, mat); mesh.customDepthMaterial = depth;
    mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.sortObjects = false;
    for (const { h, at, d } of heads) this.geo.push(h.levels.map((l) => {
      const q = new Uint16Array(d, at + l.pos, l.verts * 3), pos = new Float32Array(l.verts * 3), geo = new THREE.BufferGeometry(); for (let i = 0; i < pos.length; i++) pos[i] = h.lo[i % 3] + (q[i] / 65535) * (h.hi[i % 3] - h.lo[i % 3]);
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(d, at + l.normal, l.verts * 3).slice(), 3, true)); geo.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(d, at + l.uv, l.verts * 2).slice(), 2, true));
      geo.setAttribute('joint', new THREE.BufferAttribute(new Uint8Array(d, at + l.joint, l.verts * 4).slice(), 4)); geo.setAttribute('weight', new THREE.BufferAttribute(new Uint8Array(d, at + l.weight, l.verts * 4).slice(), 4, true)); geo.setAttribute('kind', new THREE.BufferAttribute(new Uint8Array(d, at + l.kind, l.verts * 4).slice(), 4));
      geo.setIndex(new THREE.BufferAttribute(new Uint16Array(d, at + l.index, l.tris * 3), 1));
      return mesh.addGeometry(geo);
    }));
    for (let i = 0; i < this.most; i++) { mesh.addInstance(this.geo[0][2]); mesh.setVisibleAt(i, false); }
    this.shapes.attach(mesh); veil(mesh, () => (this.cover?.off ? [] : this.hidden)); mesh.name = 'people'; this.mesh = mesh; this.scene.add(mesh);
  }

  private frame(k: Kind, move: Move, phase: number, out: Float32Array, o: number) {
    const c = k.clips[move] ?? k.clips.idle!, f = (((phase % 1) + 1) % 1) * c.frames, i = Math.floor(f);
    out[o] = c.row + (i % c.frames); out[o + 1] = c.row + ((i + 1) % c.frames); out[o + 2] = f - i;
  }

  /** Call once per drawn frame. */
  draw(list: readonly Drawn[], eye: THREE.Vector3) {
    const { mesh, m } = this; if (!mesh) return;
    const out = this.who.image.data as Float32Array; this.hidden.length = 0;
    for (let i = 0; i < this.most; i++) {
      const d = list[i]; if (!d) { mesh.setVisibleAt(i, false); continue; }
      if (d.on) m.copy(d.on); else m.compose(this.p.set(d.x, d.y, d.z), this.q.setFromAxisAngle(this.up, d.heading + Math.PI), this.s.setScalar(d.size));
      const e = m.elements, far = Math.hypot(e[12] - eye.x, e[13] - eye.y, e[14] - eye.z), show = far < FAR; mesh.setVisibleAt(i, show); if (!show) continue;
      if (this.cover?.hides(this.box.set(this.p.set(e[12] - 0.8, e[13], e[14] - 0.8), this.s.set(e[12] + 0.8, e[13] + 2.1, e[14] + 0.8)))) this.hidden.push(i);
      mesh.setMatrixAt(i, m); this.shapes.set(i, this.geo[d.kind], far * ease.far < NEAR ? 0 : far * ease.far < MID ? 1 : 2);
      const k = this.kinds[d.kind], o = i * TEXELS * 4, dye = this.dyes[d.kind][d.dye % this.dyes[d.kind].length];
      this.frame(k, d.move, d.phase, out, o); out[o + 3] = d.mix; this.frame(k, d.from, d.fromPhase, out, o + 4); out[o + 7] = d.kind;
      out[o + 11] = d.move === 'phone' ? 1 : 0; out[o + 15] = far < MID ? d.look ?? 0 : 0; out[o + 19] = this.necks[d.kind];
      for (let c = 0; c < 3; c++) { out[o + 8 + c * 4] = dye[c].r; out[o + 9 + c * 4] = dye[c].g; out[o + 10 + c * 4] = dye[c].b; }
    }
    this.who.needsUpdate = true;
  }
}
