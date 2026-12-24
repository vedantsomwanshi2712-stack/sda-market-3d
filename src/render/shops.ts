/**
 * Puts the detailed shopfronts on screen. Every surface is one Field for the whole market: each shop's share of it is a separate thing in that
 * field, with simpler copies for looking at from further off. Plants, tables and AC units are repeats in the same fields.
 */
import { file as fetchFile, unzipped } from '../core/files';
import { light } from '../core/power';
import * as THREE from 'three';
import { breathe, stamp } from '../core/start';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import type { Built, PlacedShop } from '../world/build';
import { Kit, type Part, type Skin } from '../market/kit';
import { SKINS } from '../market/skins';
import { fingerprint, points, unsqueeze } from '../market/light';
import { leanReady, STEPS, type Lean } from '../market/lean';
import { leanAway, plainAway } from '../market/crew';
import { loadFonts } from './fonts';
import { palm } from '../market/palm';
import { aircon, cafeSet } from '../market/parts';
import { Field, shadowOnly, type Level, type Thing } from './field';
import type { Cover } from './cover';
import type { Materials } from './materials';

const models = import.meta.glob<string>('../assets/models/*.glb', { eager: true, query: '?url', import: 'default' });
const lights = import.meta.glob<string>('../assets/light/*.bin', { eager: true, query: '?url', import: 'default' });

/** Which pieces of a downloaded set to use, and how far to lift it so it stands on its feet. */
const VARIANT: Record<string, { pick: (name: string) => boolean; lift?: number }> = {};

/** Props drawn by our own kit instead of a downloaded model. */
const GROWN: Record<string, () => Kit> = { palm: () => palm(true), 'palm-loose': () => palm(false), 'palm-small': () => palm(false, 3, true, false, 0), aircon: () => { const k = new Kit(); aircon(k, 0, 0, 0, 0, { plain: true }); return k; },
  // Lighter versions for upper floors, long rows and rooms seen through glass.
  'palm-far': () => palm(false, 3, true), 'aircon-far': () => { const k = new Kit(); aircon(k, 0, 0, 0, 0, { far: true }); return k; }, 'cafe-set': () => { const k = new Kit(); cafeSet(k); return k; } };
const BOX = () => { const k = new Kit(); aircon(k, 0, 0, 0, 0, { box: true }); return k; };
/** A plainer shape for props that are further off than `from` metres. */
const FAR: Record<string, { from: number; kit: () => Kit }> = { palm: { from: 16, kit: () => palm(true, 3, false, true) }, 'palm-loose': { from: 16, kit: () => palm(false, 3, false, true) }, 'palm-small': { from: 13, kit: () => palm(false, 3, true, true, 0) },
  'palm-far': { from: 13, kit: () => palm(false, 3, true, true) }, aircon: { from: 12, kit: BOX }, 'aircon-far': { from: 16, kit: BOX } };
/** How far away each prop is still drawn, in metres. Chairs and tables are small, plants and AC units are not. */
const REACH: Record<string, number> = { aircon: 200, 'aircon-far': 200, palm: 70, 'palm-loose': 70, 'palm-small': 55, 'palm-far': 55 }, REACH_ELSE = 40;
type Things = Map<Skin, Thing[]>;

export class Shops {
  readonly ready: Promise<void>; readonly glass: THREE.ShaderMaterial;
  private cubes: { cam: THREE.CubeCamera; glass: THREE.ShaderMaterial; at: THREE.Vector3 }[] = []; private glows: THREE.MeshBasicMaterial[] = []; private panes: { mesh: THREE.Mesh; box: THREE.Box3 }[] = [];
  private fields: Field[] = []; private things: Things = new Map(); private shade: Thing[] = []; private from = new THREE.Vector3(1e9, 0, 0);

  constructor(private built: Built, private mats: Materials, private scene: THREE.Scene, private aniso: number, private widest: number, private cover: Cover) {
    this.glass = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: { cube: { value: null }, haze: { value: 0.008 } },
      vertexShader: 'attribute float grime; varying float vFilm; varying vec3 vP; varying vec3 vN; varying vec2 vUv; void main() { vUv = uv; vFilm = grime; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }',
      // A pane has two faces, so it reflects about twice what one does. Glass adds a reflection and hides a little of what is behind it; more of both at a glancing angle.
      fragmentShader: `varying float vFilm; varying vec3 vP; varying vec3 vN; varying vec2 vUv; uniform samplerCube cube; uniform float haze;
        void main() { vec3 v = normalize(vP - cameraPosition), n = normalize(vN); if (dot(v, n) > 0.0) n = -n;
          vec2 wob = vec2(sin(vP.x * 2.1 + vP.y * 1.3), sin(vP.y * 1.9 + vP.x * 0.7)) * 0.006; n = normalize(n + vec3(wob.x, wob.y, 0.0));
          float c = clamp(dot(-v, n), 0.0, 1.0), f = min(1.0, 0.075 + 0.925 * pow(1.0 - c, 5.0)); f = mix(f, 1.0, vFilm); vec3 r = reflect(v, n);
          vec3 refl = min(textureCube(cube, r).rgb, vec3(2.5)); float dust = haze * (0.5 + 0.8 * smoothstep(0.5, 0.0, vUv.y));
          gl_FragColor = vec4(refl * f + vec3(dust), 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          gl_FragColor.a = clamp(f + 0.05 + dust, 0.0, 1.0); }`,
    });
    this.ready = this.make();
  }

  private skin(s: Skin, print: THREE.Texture | null, item: THREE.Texture): THREE.Material {
    const baked = true;
    const k = SKINS[s]; if (s === 'glass') return this.glass;
    if (s === 'glow') { const m = new THREE.MeshBasicMaterial({ vertexColors: true }); this.glows.push(m); return m; }
    if (s === 'leaf') return this.mats.make({ vertexColors: true, roughness: 0.5, side: THREE.DoubleSide }, { baked, leaf: 0.7, item });
    const o: THREE.MeshStandardMaterialParameters = k.photo ? this.mats.set(k.photo, k.metres, k.bump, k.rough) : { roughness: k.rough, metalness: k.metal }; if (s === 'print') o.map = print;
    return this.mats.make({ ...o, vertexColors: true }, { baked, item, grime: true, peel: s === 'plaster', pale: s === 'brick', vary: k.photo && s !== 'marble' ? 0.12 : 0 });
  }

  private async lightFor(s: PlacedShop): Promise<Uint8Array> {
    const url = lights[`../assets/light/${this.built.layout.id}-${s.id}.bin`], total = points(s.shop);
    if (url) try { const { mark, light } = unsqueeze(new Uint8Array(await unzipped(url))); if (mark === fingerprint(s.shop, s.out) && light.length === total * 8) return light; } catch (e) { console.warn(e); }
    console.warn(`${s.design.name}: soft light is missing or out of date. Run "npm run bake".`);
    const flat = new Uint8Array(total * 8); for (let i = 0; i < total; i++) flat.set([40, 40, 40, 150, 30, 24, 18, 0], i * 8); return flat;
  }

  private geometry(l: Lean): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry(), put = (n: string, a: THREE.TypedArray, size: number, unit = false) => g.setAttribute(n, new THREE.BufferAttribute(a, size, unit)), n = l.grime.length, a = new Uint8Array(n * 4), b = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { a[i * 4 + k] = l.light[i * 8 + k]; b[i * 4 + k] = l.light[i * 8 + 4 + k]; }
    put('position', l.pos, 3); put('normal', l.nor, 3, true); put('uv', l.uv, 2); put('color', l.col, 3); put('grime', l.grime, 1, true); put('lightA', a, 4, true); put('lightB', b, 4, true); g.setIndex(new THREE.BufferAttribute(l.idx, 1)); return g;
  }
  private async levels(p: Part, light: Uint8Array): Promise<Level[]> { return (await leanAway(p, light)).flatMap((l, i) => (l.idx.length || !i ? [{ from: STEPS[i].from, geo: this.geometry(l) }] : [])); }
  /** A bare shape for the shadow picture, straying less than one of its dots. */
  private async caster(pos: number[]): Promise<THREE.BufferGeometry | null> { const s = await plainAway(pos, 0.012); if (!s.idx.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(s.pos, 3)); g.setIndex(new THREE.BufferAttribute(s.idx, 1)); return g; }
  /** Corners of the triangles that matter for sun shadows: outside the glass line, and no thinner than half a dot of the shadow picture. */
  private casters(p: Part, to: number[], inside = -0.4) {
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), e = new THREE.Vector3(), f = new THREE.Vector3();
    for (let i = 0; i < p.idx.length; i += 3) {
      a.fromArray(p.pos, p.idx[i] * 3); b.fromArray(p.pos, p.idx[i + 1] * 3); c.fromArray(p.pos, p.idx[i + 2] * 3); const longest = Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a));
      if (Math.max(a.z, b.z, c.z) > inside && e.subVectors(b, a).cross(f.subVectors(c, a)).length() / longest > 0.02) to.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    }
  }
  private add(skin: Skin, t: Thing) { (this.things.get(skin) ?? this.things.set(skin, []).get(skin)!).push(t); }

  private async make() {
    const { shops } = this.built; if (!shops.length) return;
    const [lights] = await Promise.all([Promise.all(shops.map((s) => this.lightFor(s))), loadFonts(), leanReady]), props = this.props(lights); props.catch(() => undefined); // reported below
    const around = new Map<string, { spots: THREE.Vector3[]; panes: THREE.BufferGeometry[] }>(), prints: { s: PlacedShop; part: Part; light: Uint8Array; at: THREE.Matrix4; box: THREE.Box3 }[] = [], v = new THREE.Vector3(); let rest = performance.now(); const going: Promise<void>[] = [];
    for (const [k, s] of shops.entries()) {
      // Let the page breathe, so the loading text keeps moving.
      if (performance.now() - rest > 60) { await breathe(); rest = performance.now(); }
      const place = placed(s), w = s.design.width / 2, group = `${s.block || s.id} ${Math.round(s.out[0])} ${Math.round(s.out[1])}`, side = around.get(group) ?? around.set(group, { spots: [], panes: [] }).get(group)!, cast: number[] = [], box = new THREE.Box3(); let at = 0;
      side.spots.push(new THREE.Vector3(s.at[0] + s.right[0] * w + s.out[0] * 4, 3, s.at[2] + s.right[1] * w + s.out[1] * 4));
      // A room counts as hidden only when the whole shop is, because you see it through the building's own front.
      for (const p of s.shop.kit.parts.values()) for (let i = 0; i < p.pos.length; i += 3) box.expandByPoint(v.fromArray(p.pos, i).applyMatrix4(place));
      for (const [skin, part] of s.shop.kit.parts) {
        const n = part.pos.length / 3, light = lights[k].subarray(at * 8, (at + n) * 8); at += n;
        if (skin === 'glass') { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(part.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(part.nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(part.uv, 2)); g.setAttribute('grime', new THREE.Uint8BufferAttribute(part.grime.map((x) => Math.round(x * 255)), 1, true)); g.setIndex(part.idx); side.panes.push(g.applyMatrix4(place)); continue; }
        if (skin === 'print') { prints.push({ s, part, light, at: place, box }); continue; }
        { const t: Thing = { levels: [], at: place, box }; this.add(skin, t); going.push(this.levels(part, light).then((l) => { t.levels = l; })); } if (skin !== 'glow') this.casters(part, cast);
      }
      going.push(this.caster(cast).then((g) => { if (g) this.shade.push({ levels: [{ from: 0, geo: g }], at: place }); }));
      s.shop.kit.parts.clear(); // The drawn copy is all that is needed from here, and this one takes a lot of memory.
    }
    await Promise.all([props, ...going]); stamp('shops shaped');
    for (const { spots, panes } of around.values()) {
      if (!panes.length) continue; // nothing here reflects
      const m = this.glass.clone(), cam = new THREE.CubeCamera(0.3, 1500, new THREE.WebGLCubeRenderTarget(384, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter })), mesh = new THREE.Mesh(panes.length > 1 ? mergeGeometries(panes) : panes[0], m);
      mesh.name = 'shops glass'; mesh.renderOrder = 2; mesh.geometry.computeBoundingBox(); this.panes.push({ mesh, box: mesh.geometry.boundingBox!.clone().expandByScalar(0.4) }); this.scene.add(mesh); this.cubes.push({ cam, glass: m, at: spots.reduce((a, b) => a.add(b), new THREE.Vector3()).divideScalar(spots.length) });
    }
    await this.printed(prints);
    for (const [skin, list] of this.things) this.field(list, (light) => this.skin(skin, null, light), `shops ${skin}`);
    if (this.shade.length) { const f = new Field(this.shade, () => new THREE.MeshBasicMaterial({ shadowSide: THREE.DoubleSide }), 'shops shadow', null); shadowOnly(f.mesh); this.scene.add(f.mesh); }
    this.things.clear(); this.shade = [];
  }
  private field(things: Thing[], make: (light: THREE.DataTexture) => THREE.Material, name: string) { const f = new Field(things, make, name, this.cover); this.fields.push(f); this.scene.add(f.mesh); return f; }

  /** Paints the boards, banners and menus of every shop, and packs them onto as few sheets as fit. */
  private async printed(list: { s: PlacedShop; part: Part; light: Uint8Array; at: THREE.Matrix4; box: THREE.Box3 }[]) {
    const size = (x: { s: PlacedShop }) => { const { sheet, paint, name } = x.s.design; if (!sheet || !paint) throw new Error(`${name} has printed surfaces but no print sheet`); return sheet; };
    const CELL = 256, left = [...list].sort((a, b) => size(b) - size(a)), most = (Math.min(4096, this.widest) / CELL) ** 2;
    while (left.length) {
      // Sizes are powers of two, so laying them down largest first along a Z-shaped path leaves no gaps and never overlaps.
      const on: ((typeof list)[0] & { x: number; y: number })[] = []; let used = 0;
      while (left.length && (used + (size(left[0]) / CELL) ** 2 <= most || !on.length)) { let x = 0, y = 0; for (let b = 0; b < 8; b++) { x |= ((used >> (2 * b)) & 1) << b; y |= ((used >> (2 * b + 1)) & 1) << b; } used += (size(left[0]) / CELL) ** 2; on.push({ ...left.shift()!, x: x * CELL, y: y * CELL }); }
      let w = size(on[0]), h = w; while ((w * h) / CELL ** 2 < used) if (w > h) h *= 2; else w *= 2;
      const canvas = document.createElement('canvas'), own = document.createElement('canvas'); const k = light ? 0.5 : 1; canvas.width = w * k; canvas.height = h * k; const c = canvas.getContext('2d')!;
      const things = await Promise.all(on.map(async ({ s, part, light, at, box, x, y }): Promise<Thing> => {
        const n = size({ s }), uv = part.uv.map((v, i) => (i % 2 ? 1 - (y + (1 - v) * n) / h : (x + v * n) / w)); own.width = own.height = n; s.design.paint!(own.getContext('2d')!); c.drawImage(own, x * k, y * k, n * k, n * k);
        // One level is enough: prints are flat, and their triangles are few.
        return { levels: [{ from: 0, geo: this.geometry((await leanAway({ ...part, uv }, light, 1))[0]) }], at, box };
      }));
      own.width = 0; const print = new THREE.CanvasTexture(canvas); print.colorSpace = THREE.SRGBColorSpace; print.anisotropy = this.aniso; print.onUpdate = () => { canvas.width = canvas.height = 0; print.onUpdate = null; };
      this.field(things, (light) => this.skin('print', print, light), 'shops print');
    }
  }

  /** Takes the pictures that shop windows reflect. */
  reflect(renderer: THREE.WebGLRenderer, aim: (at: THREE.Vector3) => void) {
    // The lighter version reflects only the sky, from one small picture.
    if (light) {
      const [first] = this.cubes; if (!first) return; const { cam } = first, shown = new Map<THREE.Object3D, boolean>(); if (cam.renderTarget.width > 64) cam.renderTarget.setSize(64, 64);
      for (const o of this.scene.children) { shown.set(o, o.visible); o.visible = o.name === 'sky'; } cam.position.copy(first.at); cam.update(renderer, this.scene); for (const [o, v] of shown) o.visible = v;
      for (const c of this.cubes) c.glass.uniforms.cube.value = cam.renderTarget.texture; return;
    }
    // One picture has six sides, and all six share the same shadows.
    const sm = renderer.shadowMap; sm.autoUpdate = false; for (const p of this.panes) p.mesh.visible = false;
    for (const c of this.cubes) { aim(c.at.clone().setY(0)); sm.needsUpdate = true; c.cam.position.copy(c.at); c.cam.update(renderer, this.scene); c.glass.uniforms.cube.value = c.cam.renderTarget.texture; }
    sm.autoUpdate = true; for (const p of this.panes) p.mesh.visible = true;
  }
  /** How bright lit signs and bulbs look next to the daylight. */
  glow(level: number) { for (const m of this.glows) m.color.setScalar(level); }

  /** Call once a frame. `moved` says that what the buildings hide has changed. */
  update(eye: THREE.Vector3, moved: boolean) {
    if (!moved && this.from.distanceToSquared(eye) < 0.06) return; this.from.copy(eye);
    for (const f of this.fields) f.update(eye); for (const p of this.panes) p.mesh.visible = !this.cover.hides(p.box);
  }

  private async props(lights: Uint8Array[]) {
    const spots = new Map<string, { m: THREE.Matrix4; light: Uint8Array; box: THREE.Box3 | null }[]>();
    this.built.shops.forEach((s, n) => {
      const first = points(s.shop) - s.shop.props.length, place = placed(s);
      s.shop.props.forEach((p, i) => {
        const m = place.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(p.x, p.y, p.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.turn), new THREE.Vector3(p.scale, p.scale, p.scale))), k = (first + i) * 8, key = p.model + (p.inside ? '#' : ''), at = new THREE.Vector3().setFromMatrixPosition(m);
        // Things indoors are seen through the front, so they only hide when a line of sight to the front is blocked too.
        const box = p.inside || p.z < 0.3 ? new THREE.Box3().setFromPoints([at, new THREE.Vector3(p.x, p.y, 0.6).applyMatrix4(place)]).expandByScalar(0.6 * p.scale) : null;
        (spots.get(key) ?? spots.set(key, []).get(key)!).push({ m, light: lights[n].slice(k, k + 8), box });
      });
    });
    const loader = new GLTFLoader(this.mats.manager).setMeshoptDecoder(MeshoptDecoder), files = new Map<string, Promise<THREE.Group>>(), full = (n: number) => new Uint8Array(n * 8).fill(255);
    await Promise.all([...spots].map(async ([name, list]) => {
      const casts = !name.endsWith('#'), key = name.replace('#', ''), gone = REACH[key] ?? REACH_ELSE, cast: number[] = []; // furniture indoors is already in shade
      const stand = (skin: Skin | null, levels: Level[], local?: THREE.Matrix4): Thing[] => list.map((s): Thing => { const t: Thing = { levels, at: local ? s.m.clone().multiply(local) : s.m, gone, light: s.light, box: s.box ?? undefined }; if (skin) this.add(skin, t); return t; });
      const shade = (g: THREE.BufferGeometry | null) => { if (g) for (const s of list) this.shade.push({ levels: [{ from: 0, geo: g }], at: s.m, gone }); };
      if (GROWN[key]) {
        const far = FAR[key], near = GROWN[key]().parts, off = far?.kit().parts;
        for (const [skin, part] of near) { let levels = await this.levels(part, full(part.pos.length / 3)); if (far) { const q = off!.get(skin); levels = levels.filter((l) => l.from < far.from); if (q) levels.push({ from: far.from, geo: this.geometry((await leanAway(q, full(q.pos.length / 3), 1))[0]) }); } stand(skin, levels); }
        if (casts) { for (const [skin, part] of off ?? near) if (skin !== 'glow') this.casters(part, cast, -9); shade(await this.caster(cast)); } return;
      }
      const [file, part] = key.split('/'), url = models[`../assets/models/${file}.glb`]; if (!url) throw new Error(`No model called ${file}`);
      const scene = await (files.get(file) ?? files.set(file, fetchFile(url).then((d) => loader.parseAsync(d, '')).then((g) => g.scene)).get(file)!); scene.updateMatrixWorld(true);
      const v = VARIANT[key], wanted = scene.children.filter((o) => !part || (v ? v.pick(o.name) : o.name.endsWith(part))); if (!wanted.length) throw new Error(`${key}: nothing matches among ${scene.children.map((o) => o.name).join(', ')}`);
      const box = new THREE.Box3(); wanted.forEach((o) => box.expandByObject(o)); const c = box.getCenter(new THREE.Vector3()), home = part ? new THREE.Matrix4().makeTranslation(-c.x, v?.lift ?? 0, -c.z) : new THREE.Matrix4(), solids: { g: THREE.BufferGeometry; at: THREE.Matrix4 }[] = [];
      for (const o of wanted) o.traverse((x) => {
        if (!(x instanceof THREE.Mesh)) return; const m = x.material as THREE.MeshStandardMaterial, leaf = m.alphaTest > 0 || m.transparent || /lea|plant|foli/i.test(m.name), g = (x.geometry as THREE.BufferGeometry).clone(), n = g.attributes.position.count, at = home.clone().multiply(x.matrixWorld);
        for (const t of [m.map, m.normalMap, m.roughnessMap]) if (t) t.anisotropy = 4; for (const a of ['lightA', 'lightB']) g.setAttribute(a, new THREE.BufferAttribute(new Uint8Array(n * 4).fill(255), 4, true)); solids.push({ g, at });
        this.field(stand(null, [{ from: 0, geo: g }], at), (item) => this.mats.make({ map: m.map, normalMap: m.normalMap, roughnessMap: m.roughnessMap, metalnessMap: m.metalnessMap, roughness: m.roughness, metalness: m.metalness, alphaTest: leaf ? 0.4 : 0, alphaToCoverage: leaf, side: leaf ? THREE.DoubleSide : THREE.FrontSide }, { baked: true, item, leaf: leaf ? 0.6 : 0 }), `shops ${key}`);
      });
      if (casts) { const q = new THREE.Vector3(); for (const { g, at } of solids) for (let i = 0; i < g.index!.count; i++) { q.fromBufferAttribute(g.attributes.position, g.index!.getX(i)).applyMatrix4(at); cast.push(q.x, q.y, q.z); } shade(await this.caster(cast)); }
    }).map((p) => p.catch((e) => console.warn('Going on without some furniture:', e))));
  }
}
const placed = (s: PlacedShop) => new THREE.Matrix4().makeRotationY(Math.atan2(s.out[0], s.out[1])).setPosition(...s.at);
