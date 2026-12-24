/**
 * Every tree and plant in the world, drawn in one go. Give it a list of places; it picks how much detail each one needs from where you stand.
 */
import { ease } from '../render/ease';
import * as THREE from 'three';
import type { Materials } from '../render/materials';
import type { Cover } from '../render/cover';
import { veil } from '../render/field';
import { TREES, grow, treeMesh } from './tree';
import { plantMesh, type Pot } from './plants';
import leavesUrl from '../assets/props/leaves.webp?url';
import leavesNor from '../assets/props/leaves-nor.webp?url';
import barkUrl from '../assets/props/bark.webp?url';
import barkNor from '../assets/props/bark-nor.webp?url';

/** One tree or plant. `at` is x, z or x, y, z. `kind` is any name from tree.ts or plants.ts. `turn` is in degrees. */
export interface Green { kind: string; at: number[]; turn?: number; scale?: number; pot?: Pot; tint?: string }

/** Distances in metres where a tree, then a plant, drops to its next level of detail. */
const TREE_STEPS = [18, 50], PLANT_STEPS = [13], PLANT_GONE = 75;

/** The leaf picture at this dot. Far away, small leaves would fade to nothing; this keeps crowns as full as they are up close. */
const LEAF_ALPHA = 'vec4 leafCol = texture2D(map, vMapUv); vec2 lx = dFdx(vMapUv) * 2048.0, ly = dFdy(vMapUv) * 2048.0; leafCol.a *= 1.0 + 0.11 * max(0.0, 0.5 * log2(max(dot(lx, lx), dot(ly, ly))));';

export class Flora {
  readonly mesh: THREE.BatchedMesh; private time = { value: 0 }; private from = new THREE.Vector3(1e9, 0, 0);
  private items: { id: number; at: THREE.Vector3; levels: number[]; steps: number[]; scale: number; now: number; gone: number; flat: boolean; box: THREE.Box3 }[] = []; private hidden: number[] = [];

  constructor(list: Green[], mats: Materials, aniso: number, private cover: Cover) {
    // Each kind is grown once or twice and reused at different turns and sizes.
    const shapes = new Map<string, THREE.BufferGeometry[]>(), plan = list.map((g, i) => {
      const tree = TREES[g.kind], variant = tree ? 1 + (i % 2) : 1 + (i % 3 === 0 ? 1 : 0), key = `${g.kind}/${g.pot ?? 'none'}/${variant}`;
      if (!shapes.has(key)) { if (tree) { const s = grow(tree, variant * 7); shapes.set(key, ([0, 1, 2] as const).map((d) => treeMesh(s, d).geometry())); } else shapes.set(key, ([0, 1] as const).map((d) => plantMesh(g.kind, g.pot ?? 'none', variant, d).geometry())); }
      return { g, key, tree: !!tree };
    });
    let verts = 0, idx = 0; for (const l of shapes.values()) for (const g of l) { verts += g.attributes.position.count; idx += g.index!.count; }
    this.mesh = new THREE.BatchedMesh(Math.max(1, list.length), Math.max(3, verts), Math.max(3, idx), this.material(mats, aniso)); this.mesh.name = 'flora'; this.mesh.renderOrder = 1; // after everything solid, so leaves behind a wall cost nothing
    this.mesh.visible = list.length > 0; this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = true;
    const boxes = new Map([...shapes].map(([k, l]) => { l[0].computeBoundingBox(); return [k, l[0].boundingBox!.clone().expandByScalar(0.1)]; }));
    const ids = new Map([...shapes].map(([k, l]) => [k, l.map((g) => { const id = this.mesh.addGeometry(g); g.dispose(); return id; })]));
    // Shadows are drawn from the next simpler shape than the one you see: soft edges hide the difference, and it saves about half their cost.
    // Fallen leaves lie flat on the ground, so they cast nothing worth drawing.
    const cast = this.mesh.onBeforeShadow;
    this.mesh.onBeforeShadow = (...a) => {
      for (const i of this.items) if (i.now < i.levels.length - 1) this.mesh.setGeometryIdAt(i.id, i.levels[i.now + 1]);
      const flat = this.items.filter((i) => i.flat && this.mesh.getVisibleAt(i.id)); for (const i of flat) this.mesh.setVisibleAt(i.id, false);
      cast.apply(this.mesh, a);
      for (const i of flat) this.mesh.setVisibleAt(i.id, true);
      for (const i of this.items) if (i.now < i.levels.length - 1) this.mesh.setGeometryIdAt(i.id, i.levels[i.now]);
    };
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    for (const { g, key, tree } of plan) {
      const at = g.at.length > 2 ? new THREE.Vector3(...g.at) : new THREE.Vector3(g.at[0], 0, g.at[1]), s = g.scale ?? 1, levels = ids.get(key)!, id = this.mesh.addInstance(levels[levels.length - 1]);
      this.mesh.setMatrixAt(id, m.compose(at, q.setFromAxisAngle(up, ((g.turn ?? 0) * Math.PI) / 180), new THREE.Vector3(s, s, s))); this.mesh.setColorAt(id, new THREE.Color(g.tint ?? '#ffffff'));
      this.items.push({ id, at, levels, steps: tree ? TREE_STEPS : PLANT_STEPS, scale: s, now: levels.length - 1, gone: tree || g.kind === 'treeline' ? 1e9 : g.kind === 'fallen' ? 30 : PLANT_GONE * Math.max(1, s), flat: g.kind === 'fallen', box: boxes.get(key)!.clone().applyMatrix4(m) });
    }
    veil(this.mesh, () => (cover.off ? [] : this.hidden)); this.outlineFirst(this.mesh.material as THREE.MeshStandardMaterial);
  }

  /**
   * Leaves overlap many times over, and lighting each one is what costs. So their outlines are drawn first, depth only, and then only the leaf in front is lit.
   * It also stops the sky from sparkling through between leaves.
   */
  private outlineFirst(lit: THREE.MeshStandardMaterial) {
    const outline = lit.clone(), full = lit.onBeforeCompile, key = lit.customProgramCacheKey(), still = (s: THREE.WebGLProgramParametersWithUniforms) => { s.vertexShader = `invariant gl_Position;\n${s.vertexShader}`; };
    outline.colorWrite = false; outline.customProgramCacheKey = () => `${key}outline`; outline.onBeforeCompile = (s, r) => {
      full.call(lit, s, r); still(s);
      s.fragmentShader = `uniform sampler2D map; uniform float alphaTest; varying vec2 vMapUv; varying vec4 vAux;
        void main() { float a = 1.0; if (vAux.z < 0.5) { ${LEAF_ALPHA} a = min(leafCol.a, 1.0); a = smoothstep(alphaTest, alphaTest + fwidth(a), a); if (a == 0.0) discard; } gl_FragColor = vec4(0.0, 0.0, 0.0, a); }`;
    };
    lit.alphaTest = 0; lit.alphaToCoverage = false; lit.depthFunc = THREE.EqualDepth; lit.depthWrite = false; lit.customProgramCacheKey = () => `${key}lit`; lit.onBeforeCompile = (s, r) => { full.call(lit, s, r); still(s); };
    // The sun's shadow picture still needs holes between the leaves.
    const cast = (this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ map: lit.map })); Object.defineProperty(cast, 'alphaTest', { get: () => 0.5, set: () => {} }); // three would copy it from the lit surface
    const before = this.mesh.onBeforeRender, mesh = this.mesh;
    mesh.onBeforeRender = function (r, scene, camera, geometry, material, group) { before.call(mesh, r, scene, camera, geometry, material, group); mesh.modelViewMatrix.multiplyMatrices(camera.matrixWorldInverse, mesh.matrixWorld); mesh.normalMatrix.getNormalMatrix(mesh.modelViewMatrix); r.renderBufferDirect(camera, scene, geometry, outline, mesh, null as unknown as THREE.GeometryGroup); };
  }

  /** Call once a frame: leaves move, and detail follows the eye. */
  private eased = 1;
  update(eye: THREE.Vector3, seconds: number, moved: boolean) {
    this.time.value = seconds; if (moved) this.hidden = this.items.filter((i) => this.cover.hides(i.box)).map((i) => i.id); if (this.from.distanceToSquared(eye) < 0.6 && this.eased === ease.far) return; this.eased = ease.far; this.from.copy(eye);
    for (const i of this.items) {
      const d = Math.hypot(i.at.x - eye.x, i.at.z - eye.z) / Math.sqrt(i.scale), seen = d * ease.far; let want = i.steps.findIndex((s, k) => seen < s * (i.now <= k ? 1.08 : 1)); if (want < 0) want = i.steps.length;
      if (want !== i.now) { this.mesh.setGeometryIdAt(i.id, i.levels[want]); i.now = want; } if (i.gone < 1e8) this.mesh.setVisibleAt(i.id, d < i.gone);
    }
  }

  private material(mats: Materials, aniso: number): THREE.Material {
    const load = (url: string, colour: boolean, repeat: boolean, name = '') => { const t = mats.pictures.load(url, name); if (colour) t.colorSpace = THREE.SRGBColorSpace; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = Math.min(4, aniso); return t; };
    const m = mats.make({ map: load(leavesUrl, true, false), alphaTest: 0.5, alphaToCoverage: true, side: THREE.DoubleSide, vertexColors: true, roughness: 0.78 }, { leaf: 0.85 }), before = m.onBeforeCompile, key = m.customProgramCacheKey;
    const extra = { leafNor: { value: load(leavesNor, false, false) }, barkMap: { value: load(barkUrl, true, true, 'bark') }, barkNor: { value: load(barkNor, false, true, 'bark-nor') }, sdaTime: this.time };
    m.customProgramCacheKey = () => `${key.call(m)}flora`;
    m.onBeforeCompile = (s, r) => {
      before.call(m, s, r); Object.assign(s.uniforms, extra);
      const swap = (text: string, from: string, to: string) => { if (!text.includes(from)) throw new Error(`Plant shader: ${from} not found`); return text.replace(from, to); };
      s.vertexShader = swap(s.vertexShader, '#include <common>', '#include <common>\nattribute vec4 aux; varying vec4 vAux; uniform float sdaTime;');
      s.vertexShader = swap(s.vertexShader, '#include <begin_vertex>', `#include <begin_vertex>
        vAux = aux; { vec3 root = batchingMatrix[3].xyz; float a = root.x * 0.7 + root.z * 0.9, gust = 0.55 + 0.45 * sin(sdaTime * 0.31 + root.x * 0.05);
          transformed.xz += aux.w * gust * (0.045 * vec2(sin(sdaTime * 1.1 + a), cos(sdaTime * 0.9 + a * 1.3)) + 0.016 * vec2(sin(sdaTime * 3.7 + position.x * 3.0 + position.y * 2.0), cos(sdaTime * 4.3 + position.z * 3.0 + position.y))); }`);
      let f = s.fragmentShader;
      f = swap(f, '#include <common>', '#include <common>\nvarying vec4 vAux; uniform sampler2D leafNor; uniform sampler2D barkMap; uniform sampler2D barkNor;\nmat3 plantFrame(vec3 eye, vec3 n, vec2 uv) { vec3 a = dFdx(eye), b = dFdy(eye); vec2 s = dFdx(uv), t = dFdy(uv); vec3 p = cross(b, n), q = cross(n, a), T = p * s.x + q * t.x, B = p * s.y + q * t.y; float d = max(dot(T, T), dot(B, B)), k = d == 0.0 ? 0.0 : inversesqrt(d); return mat3(T * k, B * k, n); }');
      f = swap(f, '#include <map_fragment>', `vec2 barkUv = vAux.xy;
        if (vAux.z < 0.5) { ${LEAF_ALPHA} diffuseColor *= leafCol; diffuseColor.a = min(diffuseColor.a, 1.0);
          // Delhi dust: a little grey on everything green.
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1))) * vec3(1.05, 1.0, 0.86), 0.17) * vec3(1.31, 1.20, 0.85); }
        else if (vAux.z < 1.5) diffuseColor.rgb *= texture2D(barkMap, barkUv).rgb * 3.1;
        else { float a = sdaNoise(vSda * 9.0), b = sdaNoise(vSda * vec3(31.0, 13.0, 31.0)); diffuseColor.rgb = mix(diffuseColor.rgb * (0.72 + 0.22 * a + 0.2 * b), vec3(0.42, 0.37, 0.31), 0.3 * smoothstep(0.55, 0.9, a * 0.6 + b * 0.5)); }`);
      f = swap(f, '#include <roughnessmap_fragment>', 'float roughnessFactor = vAux.z < 0.5 ? roughness : 0.9;');
      // Leaves face the way their part of the crown does, whichever side you see.
      f = swap(f, '#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); if (vAux.z > 0.5 && !gl_FrontFacing) normal = -normal; vec3 nonPerturbedNormal = normal;');
      f = swap(f, '#include <normal_fragment_maps>', `if (vAux.z < 0.5) { vec3 k = texture2D(leafNor, vMapUv).xyz * 2.0 - 1.0; normal = normalize(plantFrame(-vViewPosition, normal, vMapUv) * vec3(k.xy * 0.75, k.z)); }
        else if (vAux.z < 1.5) { vec3 k = texture2D(barkNor, barkUv).xyz * 2.0 - 1.0; normal = normalize(plantFrame(-vViewPosition, normal, barkUv) * vec3(k.xy * 3.0, k.z)); }`);
      // Real leaves are waxy but small and jumbled, so a crown never mirrors the sky.
      f = swap(f, '#include <lights_fragment_end>', '#include <lights_fragment_end>\nif (vAux.z < 0.5) { reflectedLight.directSpecular *= 0.4; reflectedLight.indirectSpecular *= 0.25; }');
      f = swap(f, 'RECIPROCAL_PI * SDA_LEAF', 'RECIPROCAL_PI * SDA_LEAF * step(vAux.z, 0.5)'); s.fragmentShader = f;
    };
    return m;
  }
}
