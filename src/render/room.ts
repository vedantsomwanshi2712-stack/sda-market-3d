/**
 * Draws the rooms you can walk into. The shapes are fetched after the market is up. From the lane only the staircase is drawn, and only near its door;
 * everything else appears once you are inside, so a room costs nothing out in the market.
 */
import { unzipped } from '../core/files';
import * as THREE from 'three';
import { turn } from '../core/start';
import type { Part, Skin } from '../market/kit';
import { SKINS } from '../market/skins';
import type { Lean } from '../market/lean';
import { dismiss, leanAway } from '../market/crew';
import { fingerprint, points, unsqueeze } from '../market/light';
import { F, indoors, ROOM, toMap, toRoom } from '../rooms/plan';
import { loadFonts } from './fonts';
import type { Materials } from './materials';

const lights = import.meta.glob<string>('../assets/light/*helter-inside.bin', { eager: true, query: '?url', import: 'default' });
/** How near the door the stairs are drawn, in metres. */
const NEAR = 14;
/** How strong the room's lamps are next to daylight, as a camera set for indoors would show them. */
const LAMPS = 2.4;

export class Rooms {
  private near = new THREE.Group(); private deep = new THREE.Group(); private made: Promise<void> | null = null; private shiny: THREE.MeshStandardMaterial[] = [];
  private door = new THREE.Vector3(...((p) => [p[0], 1.5, p[1]] as const)(toMap(0.8, 0)));
  constructor(private scene: THREE.Scene, private mats: Materials, private renderer: THREE.WebGLRenderer, private aniso: number) { this.near.visible = this.deep.visible = false; scene.add(this.near, this.deep); }

  /** Fetches and builds everything, a piece between two pictures at a time, because people may be walking already. */
  load(): Promise<void> { return (this.made ??= this.make().catch((e) => { console.error('Helter Skelter could not be loaded', e); })); }

  private skin(s: Skin, print: THREE.Texture, floor: THREE.Texture): THREE.Material {
    if (s === 'glow') return new THREE.MeshBasicMaterial({ vertexColors: true }); if (s === 'lit') return new THREE.MeshBasicMaterial({ vertexColors: true, map: print });
    if (s === 'glass') { const m = new THREE.MeshStandardMaterial({ color: '#8d999c', transparent: true, opacity: 0.3, roughness: 0.05, metalness: 0.4, side: THREE.DoubleSide, depthWrite: false }); this.shiny.push(m); return m; }
    const k = SKINS[s], o: THREE.MeshStandardMaterialParameters = k.photo ? this.mats.set(k.photo, k.metres, k.bump, k.rough) : { roughness: k.rough, metalness: k.metal }; if (s === 'print') o.map = print; if (s === 'patch') o.map = floor;
    const m = this.mats.make({ ...o, vertexColors: true }, { baked: true, grime: true, dust: 0 }), patch = m.onBeforeCompile, key = m.customProgramCacheKey;
    // No sun gets in here, and what shines back is the room itself instead of the sky.
    m.onBeforeCompile = (sh, r) => { patch.call(m, sh, r); sh.vertexShader = sh.vertexShader.replace(/vLightA\.a \*= mix[^;]*;/, ''); sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replaceAll('NUM_DIR_LIGHTS', '0'))
      .replaceAll('sdaLamps *', `sdaLamps * ${LAMPS.toFixed(2)} *`).replace(/radiance = radiance \* sdaSee[^;]*;/, ''); };
    m.customProgramCacheKey = () => `room ${key.call(m)}`; this.shiny.push(m); return m;
  }

  private async make() {
    const [{ rooms }, { paint, patchwork, SHEET }] = await Promise.all([import('../rooms'), import('../rooms/prints'), loadFonts()]); await turn();
    const s = rooms()[0], total = points(s.shop), url = Object.values(lights)[0]; let light = new Uint8Array(total * 8).fill(70);
    if (url) { const got = unsqueeze(new Uint8Array(await unzipped(url))); if (got.mark === fingerprint(s.shop, s.out) && got.light.length === light.length) light = new Uint8Array(got.light); else console.warn('Inside Helter Skelter: soft light is out of date. Run "npm run bake".'); }
    const sheet = document.createElement('canvas'); sheet.width = sheet.height = SHEET; paint(sheet.getContext('2d')!); await turn();
    const texture = (c: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = this.aniso; t.onUpdate = () => { c.width = c.height = 0; t.onUpdate = null; }; return t; };
    const print = texture(sheet), floor = texture(patchwork()); floor.wrapS = floor.wrapT = THREE.RepeatWrapping; floor.repeat.setScalar(1 / SKINS.patch.metres);
    for (const t of [print, floor]) { this.renderer.initTexture(t); await turn(); }
    const pieces: Promise<void>[] = [], place = new THREE.Matrix4().makeRotationY(Math.atan2(s.out[0], s.out[1])).setPosition(...s.at); let at = 0;
    for (const g of [this.near, this.deep]) { g.matrixAutoUpdate = false; g.matrix.copy(place); g.matrixWorldNeedsUpdate = true; }
    for (const [skin, part] of s.shop.kit.parts) {
      const n = part.pos.length / 3, own = light.subarray(at * 8, (at + n) * 8), m = this.skin(skin, print, floor); at += n;
      for (const [group, stairs] of [[this.near, true], [this.deep, false]] as const) {
        const p = half(part, stairs); if (!p.idx.length) continue; await turn();
        pieces.push(leanAway(p, own, 1).then(([l]) => { const mesh = new THREE.Mesh(geometry(l), m); mesh.name = `room ${skin}`; mesh.matrixAutoUpdate = false; if (skin === 'glass') mesh.renderOrder = 3; group.add(mesh); }));
      }
    }
    // What polished things reflect: one picture taken from the middle of the room.
    await Promise.all(pieces); dismiss(); await this.mats.idle(); const studio = new THREE.Scene(), cam = new THREE.CubeCamera(0.05, 40, new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType })), [x, z] = toMap(4.4, -6.5), seen = [this.near.visible, this.deep.visible];
    this.near.visible = this.deep.visible = true; studio.add(this.near, this.deep); cam.position.set(x, F + 1.5, z); studio.add(cam);
    // Prepared ahead, so taking the picture does not hold the page up.
    const was = this.renderer.getRenderTarget(); this.renderer.setRenderTarget(cam.renderTarget as THREE.WebGLRenderTarget); const prepared = this.renderer.compileAsync(studio, new THREE.PerspectiveCamera()); this.renderer.setRenderTarget(was); await prepared; await this.around(cam, studio); await turn();
    const pm = new THREE.PMREMGenerator(this.renderer), env = pm.fromCubemap(cam.renderTarget.texture).texture; pm.dispose(); cam.renderTarget.dispose(); for (const m of this.shiny) { m.envMap = env; m.needsUpdate = true; }
    this.scene.add(this.near, this.deep); await Promise.all([this.near, this.deep].map((g) => this.renderer.compileAsync(g, new THREE.PerspectiveCamera(), this.scene))); [this.near.visible, this.deep.visible] = seen;
  }

  /** Takes the picture in six directions, one side at a time. */
  private async around(cam: THREE.CubeCamera, studio: THREE.Scene) {
    const r = this.renderer, map = cam.renderTarget.texture; cam.coordinateSystem = r.coordinateSystem; cam.updateCoordinateSystem(); cam.updateMatrixWorld(true);
    for (const [i, side] of cam.children.entries()) {
      await turn(); const was = r.getRenderTarget(), seen = [this.near.visible, this.deep.visible]; this.near.visible = this.deep.visible = true; map.mipmapsAutoUpdate = i === 5;
      r.setRenderTarget(cam.renderTarget as THREE.WebGLRenderTarget, i); r.render(studio, side as THREE.Camera); r.setRenderTarget(was); [this.near.visible, this.deep.visible] = seen;
    }
  }

  /** Call once a frame. Answers how far in the eye is: 0 out in the market, rising to 1 a few steps up the stairs. */
  update(eye: THREE.Vector3): number {
    const inside = indoors(eye.x, eye.y, eye.z); this.deep.visible = inside; this.near.visible = inside || this.door.distanceToSquared(eye) < NEAR * NEAR;
    return inside ? Math.min(1, Math.max(-toRoom(eye.x, eye.z)[1] / 2.5, (eye.y - 3) / 1.5)) : 0;
  }
}
/** The triangles you can see from the lane up the staircase, or all the others. */
function half(p: Part, stairs: boolean): Part {
  const idx: number[] = [], S = ROOM.stair;
  for (let i = 0; i < p.idx.length; i += 3) { const t = [p.idx[i], p.idx[i + 1], p.idx[i + 2]], x = t.reduce((n, v) => n + p.pos[v * 3], 0) / 3, z = t.reduce((n, v) => n + p.pos[v * 3 + 2], 0) / 3; if ((x < (z > S.top - 0.3 ? ROOM.wall.x0 + 0.07 : 2.1)) === stairs) idx.push(...t); }
  return { ...p, idx };
}
function geometry(l: Lean): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry(), put = (name: string, a: THREE.TypedArray, size: number, unit = false) => g.setAttribute(name, new THREE.BufferAttribute(a, size, unit)), n = l.grime.length, a = new Uint8Array(n * 4), b = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { a[i * 4 + k] = l.light[i * 8 + k]; b[i * 4 + k] = l.light[i * 8 + 4 + k]; }
  put('position', l.pos, 3); put('normal', l.nor, 3, true); put('uv', l.uv, 2); put('color', l.col, 3); put('grime', l.grime, 1, true); put('lightA', a, 4, true); put('lightB', b, 4, true); g.setIndex(new THREE.BufferAttribute(l.idx, 1)); return g;
}
