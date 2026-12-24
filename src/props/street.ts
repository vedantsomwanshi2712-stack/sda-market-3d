/** Every pole, railing, sign, bin, cart and wire, drawn in one go. */
import { ease } from '../render/ease';
import { file } from '../core/files';
import * as THREE from 'three';
import type { Materials } from '../render/materials';
import type { Cover } from '../render/cover';
import { veil } from '../render/field';
import { Shape, type P3 } from './shape';
import { PIECES, RAIL_LENGTH } from './pieces';
import { paintBoards } from './boards';
import latin from '../assets/fonts/mukta-latin-400-normal.woff2?url';
import latinBold from '../assets/fonts/mukta-latin-700-normal.woff2?url';
import hindi from '../assets/fonts/mukta-devanagari-700-normal.woff2?url';

/** One street piece. `turn` is a compass heading in degrees: which way its front looks (0 north, 90 east). */
export interface Piece { kind: string; at: number[]; turn?: number; scale?: number }
/** A railing along a line. `style` is any name in RAIL_LENGTH; `y` is what it stands on. */
export interface Rail { style: string; path: number[][]; y?: number }
/** Overhead cables through points x, y, z. `strands` hang loosely together. */
export interface Wire { path: number[][]; sag?: number; strands?: number }
export interface StreetList { pieces: Piece[]; rails: Rail[]; wires: Wire[] }

const FONT = 'SDA Street', FINE = 16;

export class Street {
  readonly mesh: THREE.BatchedMesh; readonly ready: Promise<void>; private from = new THREE.Vector3(1e9, 0, 0); private lit = { value: 1 };
  private items: { id: number; x: number; z: number; fine: number; plain: number; now: boolean; gone: number; flat: boolean; box: THREE.Box3 }[] = []; private hidden: number[] = [];

  constructor(list: StreetList, mats: Materials, aniso: number, private cover: Cover) {
    const shapes = new Map<string, [THREE.BufferGeometry, THREE.BufferGeometry]>(), want = (kind: string) => { if (shapes.has(kind)) return; const make = PIECES[kind]; if (!make) throw new Error(`No street piece called ${kind}. Try: ${Object.keys(PIECES).join(', ')}`); const a = new Shape(), b = new Shape(); make(a, true); make(b, false); shapes.set(kind, [a.geometry(), b.geometry()]); };
    const put: { kind: string; m: THREE.Matrix4 }[] = [], up = new THREE.Vector3(0, 1, 0);
    for (const p of list.pieces) { want(p.kind); const s = p.scale ?? 1; put.push({ kind: p.kind, m: new THREE.Matrix4().compose(new THREE.Vector3(p.at[0], p.at.length > 2 ? p.at[1] : 0, p.at[p.at.length - 1]), new THREE.Quaternion().setFromAxisAngle(up, Math.PI - ((p.turn ?? 180) * Math.PI) / 180), new THREE.Vector3(s, s, s)) }); }
    for (const r of list.rails) for (let i = 0; i < r.path.length - 1; i++) {
      const [ax, az] = r.path[i], [bx, bz] = r.path[i + 1], len = Math.hypot(bx - ax, bz - az), unit = RAIL_LENGTH[r.style]; if (!unit) throw new Error(`No railing style called ${r.style}. Try: ${Object.keys(RAIL_LENGTH).join(', ')}`); if (len < 0.05) continue; want(r.style);
      const n = Math.max(1, Math.round(len / unit)), q = new THREE.Quaternion().setFromAxisAngle(up, -Math.atan2(bz - az, bx - ax)); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; put.push({ kind: r.style, m: new THREE.Matrix4().compose(new THREE.Vector3(ax + (bx - ax) * t, r.y ?? 0, az + (bz - az) * t), q, new THREE.Vector3(len / n / unit, 1, 1)) }); }
    }
    const wires = new Shape().use({ c: '#17181a', rough: 0.7, wear: 0.05 }); let odd = 1; const r = () => ((odd = (odd * 16807) % 2147483647) / 2147483647) - 0.5;
    for (const w of list.wires) for (let i = 0; i < w.path.length - 1; i++) for (let k = 0; k < (w.strands ?? 1); k++) { const a = w.path[i] as P3, b = w.path[i + 1] as P3, s = Math.hypot(b[0] - a[0], b[2] - a[2]), j = k ? 0.16 : 0; wires.wire([a[0] + r() * j, a[1] + r() * j * 2, a[2] + r() * j], [b[0] + r() * j, b[1] + r() * j * 2, b[2] + r() * j], (w.sag ?? 0.03) * s * (k % 4 === 3 ? 2.1 : 1) * (1 + r() * 1.1), 0.009 + (k % 3) * 0.004); }
    const all = [...shapes.values()].flat(), hang = wires.triangles ? wires.geometry() : null; if (hang) all.push(hang); let verts = 0, idx = 0; for (const g of all) { verts += g.attributes.position.count; idx += g.index!.count; }
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 2048; const print = new THREE.CanvasTexture(canvas); print.colorSpace = THREE.SRGBColorSpace; print.anisotropy = aniso;
    this.mesh = new THREE.BatchedMesh(put.length + 1, Math.max(3, verts), Math.max(3, idx), this.material(mats, print)); this.mesh.name = 'street'; this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = true;
    const ids = new Map([...shapes].map(([k, [a, b]]) => [k, [this.mesh.addGeometry(a), this.mesh.addGeometry(b), a.boundingSphere?.radius ?? 1] as const])), at = new THREE.Vector3();
    for (const { kind, m } of put) { const [fine, plain] = ids.get(kind)!, id = this.mesh.addInstance(plain); this.mesh.setMatrixAt(id, m); at.setFromMatrixPosition(m); const [a] = shapes.get(kind)!; a.computeBoundingSphere(); a.computeBoundingBox(); this.items.push({ id, x: at.x, z: at.z, fine, plain, now: false, flat: kind.startsWith('litter'), gone: 45 + a.boundingSphere!.radius * 45, box: a.boundingBox!.clone().applyMatrix4(m) }); }
    // Shadows are drawn from the plainer shape: the bars it lacks are thinner than a dot of the shadow picture.
    const cast = this.mesh.onBeforeShadow, swap = (to: 'plain' | 'fine') => { for (const i of this.items) if (i.now && i.fine !== i.plain) this.mesh.setGeometryIdAt(i.id, i[to]); }; this.mesh.onBeforeShadow = (...x) => { const flat = this.items.filter((i) => i.flat && this.mesh.getVisibleAt(i.id)); swap('plain'); for (const i of flat) this.mesh.setVisibleAt(i.id, false); cast.apply(this.mesh, x); for (const i of flat) this.mesh.setVisibleAt(i.id, true); swap('fine'); }; veil(this.mesh, () => (cover.off ? [] : this.hidden));
    if (hang) this.mesh.addInstance(this.mesh.addGeometry(hang)); for (const g of all) g.dispose();
    this.ready = Promise.all(([[latin, '400', 'U+0000-02FF, U+2190-2193'], [latinBold, '700', 'U+0000-02FF, U+2190-2193'], [hindi, '700', 'U+0900-097F, U+200C-200D, U+25CC']] as const).map(async ([url, weight, unicodeRange]) => { try { document.fonts.add(await new FontFace(FONT, await file(url), { weight, unicodeRange }).load()); } catch (e) { console.warn('Going on without a sign typeface:', e); } })).then(() => { paintBoards(canvas.getContext('2d')!, FONT); print.needsUpdate = true; });
  }

  /** Call once a frame. Far pieces lose their thin bars, and small ones disappear. */
  private eased = 1;
  update(eye: THREE.Vector3, moved: boolean) {
    if (moved) this.hidden = this.items.filter((i) => this.cover.hides(i.box)).map((i) => i.id);
    if (this.from.distanceToSquared(eye) < 0.6 && this.eased === ease.far) return; this.eased = ease.far; this.from.copy(eye);
    for (const i of this.items) { const d = Math.hypot(i.x - eye.x, i.z - eye.z), near = d * ease.far < FINE * (i.now ? 1.08 : 1); if (near !== i.now) { this.mesh.setGeometryIdAt(i.id, near ? i.fine : i.plain); i.now = near; } this.mesh.setVisibleAt(i.id, d < i.gone); }
  }
  /** How bright lamps and lit boards are: 1 by day, more towards evening. */
  glow(level: number) { this.lit.value = level; }

  private material(mats: Materials, print: THREE.Texture): THREE.Material {
    const m = mats.make({ map: print, vertexColors: true, roughness: 1, metalness: 1 }), before = m.onBeforeCompile, key = m.customProgramCacheKey; m.customProgramCacheKey = () => `${key.call(m)}street`;
    m.onBeforeCompile = (s, r) => {
      before.call(m, s, r); s.uniforms.sdaLit = this.lit; const swap = (t: string, a: string, b: string) => { if (!t.includes(a)) throw new Error(`Street shader: ${a} not found`); return t.replace(a, b); };
      s.vertexShader = swap(swap(s.vertexShader, '#include <common>', '#include <common>\nattribute vec4 aux; varying vec4 vAux;'), '#include <begin_vertex>', '#include <begin_vertex>\nvAux = aux;');
      let f = swap(s.fragmentShader, '#include <common>', '#include <common>\nvarying vec4 vAux; uniform float sdaLit;');
      f = swap(f, '#include <map_fragment>', `vec3 printed = texture2D(map, max(vMapUv, vec2(0.0))).rgb; if (vMapUv.x >= 0.0) diffuseColor.rgb *= printed;
        float worn = 0.0; { float a = sdaNoise(vSda * 7.0), b = sdaNoise(vSda * vec3(43.0, 19.0, 43.0)), low = smoothstep(0.7, 0.0, vSda.y) * 0.35; worn = vAux.z * smoothstep(0.62, 1.0, a * 0.55 + b * 0.5 + low);
          // Road dust lies on everything, more towards the ground.
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.31, 0.27, 0.22), min(0.5, vAux.z * (0.08 + 0.2 * a + 0.9 * low * b)));
          diffuseColor.rgb *= 1.0 - vAux.z * 0.14 * (a - 0.35); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.33, 0.28, 0.22), vec3(0.20, 0.085, 0.035), vAux.y > 0.1 ? 0.75 : 0.0), worn * 0.8); }`);
      f = swap(f, '#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(vAux.x + worn * 0.35, 0.05, 1.0);'); f = swap(f, '#include <metalnessmap_fragment>', 'float metalnessFactor = vAux.y * (1.0 - worn);');
      f = swap(f, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vAux.w * sdaLit;'); s.fragmentShader = f;
    };
    return m;
  }
}
