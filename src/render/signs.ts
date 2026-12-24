/** Every sign in the real layout, lettered into two shared pictures: the boards, and the letters that stand off them. */
import { file } from '../core/files';
import * as THREE from 'three';
import bold from '@fontsource/poppins/files/poppins-latin-700-normal.woff2?url';
import plain from '@fontsource/poppins/files/poppins-latin-500-normal.woff2?url';
import italic from '@fontsource/poppins/files/poppins-latin-700-italic.woff2?url';
import italicHeavy from '@fontsource/poppins/files/poppins-latin-900-italic.woff2?url';
import oswald from '@fontsource/oswald/files/oswald-latin-700-normal.woff2?url';
import pacifico from '@fontsource/pacifico/files/pacifico-latin-400-normal.woff2?url';
import slab from '@fontsource/roboto-slab/files/roboto-slab-latin-700-normal.woff2?url';
import slabHeavy from '@fontsource/alfa-slab-one/files/alfa-slab-one-latin-400-normal.woff2?url';
import hind from '@fontsource/hind/files/hind-devanagari-700-normal.woff2?url';
import playfair from '@fontsource/playfair-display/files/playfair-display-latin-700-normal.woff2?url';
import cooper from '@fontsource/caprasimo/files/caprasimo-latin-400-normal.woff2?url';
import swash from '@fontsource/berkshire-swash/files/berkshire-swash-latin-400-normal.woff2?url';
import roman from '@fontsource/cinzel/files/cinzel-latin-800-normal.woff2?url';
import bubble from '@fontsource/fredoka/files/fredoka-latin-600-normal.woff2?url';
import round from '@fontsource/quicksand/files/quicksand-latin-700-normal.woff2?url';
import gothic from '@fontsource/grenze-gotisch/files/grenze-gotisch-latin-700-normal.woff2?url';
import thin from '@fontsource/josefin-sans/files/josefin-sans-latin-400-normal.woff2?url';
import geometric from '@fontsource/league-spartan/files/league-spartan-latin-800-normal.woff2?url';
import dancing from '@fontsource/dancing-script/files/dancing-script-latin-700-normal.woff2?url';
import brush from '@fontsource/caveat-brush/files/caveat-brush-latin-400-normal.woff2?url';
import marck from '@fontsource/marck-script/files/marck-script-latin-400-normal.woff2?url';
import young from '@fontsource/young-serif/files/young-serif-latin-400-normal.woff2?url';
import heavy from '@fontsource/passion-one/files/passion-one-latin-700-normal.woff2?url';
import capitals from '@fontsource/cinzel/files/cinzel-latin-600-normal.woff2?url';
import type { Built } from '../world/build';
import type { Run, SignDef, SignItem } from '../core/layout';
import { MARKS, finish } from './marks';

const FACES: Record<string, [string, string]> = {
  sans: ['SdaBold', bold], plain: ['SdaPlain', plain], italic: ['SdaItalic', italic], italicHeavy: ['SdaItalicHeavy', italicHeavy], narrow: ['SdaNarrow', oswald], script: ['SdaScript', pacifico],
  slab: ['SdaSlab', slab], slabHeavy: ['SdaSlabHeavy', slabHeavy], serif: ['SdaSerif', playfair], hindi: ['SdaHindi', hind], cooper: ['SdaCooper', cooper], swash: ['SdaSwash', swash], roman: ['SdaRoman', roman],
  bubble: ['SdaBubble', bubble], rounded: ['SdaRound', round], gothic: ['SdaGothic', gothic], thin: ['SdaThin', thin], geometric: ['SdaGeometric', geometric], dancing: ['SdaDancing', dancing], brush: ['SdaBrush', brush], marck: ['SdaMarck', marck], young: ['SdaYoung', young], heavy: ['SdaHeavy', heavy], capitals: ['SdaCapitals', capitals],
};
const font = (f: string | undefined, px: number) => `${px}px ${(FACES[f ?? 'sans'] ?? FACES.sans)[0]}, SdaHindi, sans-serif`;
const SIZE = 4096, PAD = 6;
type C = CanvasRenderingContext2D;

/** A rectangle of one sign, in metres along and up, and its place on the sheet. */
interface Slot { s: SignDef; x0: number; x1: number; y0: number; y1: number; px: number; py: number; w: number; h: number; k: number }
const lengthOf = (s: SignDef) => Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]);
/** Rows of rectangles, tallest first. Shrinks the scale until everything fits. */
function pack(list: Pick<Slot, 's' | 'x0' | 'x1' | 'y0' | 'y1'>[]): Slot[] {
  const order = [...list].sort((p, q) => q.y1 - q.y0 - (p.y1 - p.y0));
  for (let k = 260; k > 20; k *= 0.96) {
    const out: Slot[] = []; let x = 0, y = 0, row = 0, ok = true;
    for (const r of order) {
      const w = Math.ceil((r.x1 - r.x0) * k), h = Math.ceil((r.y1 - r.y0) * k);
      if (w + PAD > SIZE) { ok = false; break; }
      if (x + w + PAD > SIZE) { x = 0; y += row; row = 0; }
      if (y + h + PAD > SIZE) { ok = false; break; }
      out.push({ ...r, px: x, py: y, w, h, k }); x += w + PAD; row = Math.max(row, h + PAD);
    }
    if (ok) return out;
  }
  throw new Error('The signs do not fit on one sheet');
}

/** Words that are only sized, not placed: signs without measurements. */
function centred(c: C, s: SignDef, x: number, y: number, w: number, h: number) {
  const big = s.lines.map((l) => Math.max(...l.map((r) => r.k ?? 1))), total = big.reduce((a, b) => a + b * 1.16, 0), width = (l: Run[], px: number) => l.reduce((a, r) => { c.font = font(r.f, px * (r.k ?? 1)); return a + c.measureText(r.t).width; }, 0);
  let px = (h * 0.8) / total; for (const l of s.lines) px = Math.min(px, (px * w * 0.92) / Math.max(1, width(l, px)));
  let top = y + (h - total * px) / 2;
  s.lines.forEach((l, i) => {
    let at = x + (w - width(l, px)) / 2; const base = top + big[i] * px * 0.93;
    for (const r of l) { c.font = font(r.f, px * (r.k ?? 1)); c.fillStyle = r.c ?? s.fg; c.fillText(r.t, at, base); at += c.measureText(r.t).width; }
    top += big[i] * px * 1.16;
  });
}

/** One item, stretched to the box it was measured in. Lines in a word are split by a line break. */
function item(c: C, t: Slot, i: SignItem, colour = i.c) {
  const x = t.px + (i.x[0] - t.x0) * t.k, y = t.py + (t.y1 - i.y[1]) * t.k, w = (i.x[1] - i.x[0]) * t.k, h = (i.y[1] - i.y[0]) * t.k;
  if (i.m) { c.save(); c.translate(x, y); c.scale(w, h); if (i.f === 'left') { c.translate(1, 0); c.scale(-1, 1); } MARKS[i.m](c, colour); c.restore(); return; }
  if (i.box) { c.fillStyle = i.box; const p = 0.04 * t.k; c.fillRect(x - p, y - p, w + p * 2, h + p * 2); }
  const lines = i.t!.split('\n'), each = h / lines.length; c.fillStyle = colour; c.textBaseline = 'alphabetic';
  const widest = Math.max(...lines.map((l) => { c.font = font(i.f, 200); return c.measureText(l).width; }));
  lines.forEach((text, n) => {
    c.font = font(i.f, 200); const m = c.measureText(text), gw = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, gh = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
    if (!gw || !gh) return;
    const use = lines.length > 1 ? 0.8 : 1; c.save(); const fit = lines.length > 3 ? Math.max(0.3, c.measureText(text).width / widest) : 1; c.translate(x + (w * (1 - fit)) / 2, y + each * n + (each * (1 - use)) / 2); c.scale((w * fit) / gw, (each * use) / gh); c.fillText(text, m.actualBoundingBoxLeft, m.actualBoundingBoxAscent); c.restore();
  });
}

function paintBoard(c: C, t: Slot) {
  const { s } = t, len = lengthOf(s), x = t.px + (0 - t.x0) * t.k, y = t.py + (t.y1 - s.y1) * t.k, w = len * t.k, h = (s.y1 - s.y0) * t.k;
  c.save(); c.beginPath(); c.rect(t.px, t.py, t.w, t.h); c.clip();
  if (s.bg) {
    if (s.disc) { c.fillStyle = '#f4f4f1'; c.beginPath(); c.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, 7); c.fill(); c.fillStyle = s.bg; c.beginPath(); c.ellipse(x + w / 2, y + h / 2, w * 0.44, h * 0.44, 0, 0, 7); c.fill(); }
    else { c.fillStyle = s.bg; c.fillRect(x, y, w, h); if (s.look) finish(c, s.look, x, y, w, h, t.k, s.bg); const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(255,255,255,.06)'); g.addColorStop(1, 'rgba(0,0,0,.12)'); c.fillStyle = g; c.fillRect(x, y, w, h); }
  }
  if (!s.items) { centred(c, s, x, y, w, h); c.restore(); return; }
  for (const i of s.items) {
    if (i.clip) { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); item(c, t, i); c.restore(); continue; }
    if (i.up && s.bg) { c.save(); c.filter = `blur(${0.02 * t.k}px)`; c.translate(0.02 * t.k, 0.035 * t.k); item(c, t, { ...i, box: undefined }, i.lit ? i.c + '55' : 'rgba(0,0,0,.45)'); c.restore(); }
    item(c, t, i, i.up ? new THREE.Color(i.c).multiplyScalar(0.55).getStyle() : i.c);
  }
  c.restore();
}

type View = { scene: THREE.Scene; material(o: THREE.MeshStandardMaterialParameters): THREE.Material; renderer: THREE.WebGLRenderer };
interface Bag { pos: number[]; nor: number[]; uv: number[]; col: number[] }

export function addSigns(view: View, built: Built): Promise<void> {
  // The welcome board is a street piece with posts, in src/props.
  const list = [...(built.layout.signs ?? []), ...(built.layout.fronts ?? []).flatMap((f) => (f.sign ? [f.sign] : []))].filter((s) => s.id !== 'welcome' && !built.done.has(s.id));
  if (!list.length) return Promise.resolve();
  const span = (s: SignDef, items: SignItem[], board: boolean) => ({ s, x0: Math.min(board ? 0 : 1e9, ...items.map((i) => i.x[0] - 0.04)), x1: Math.max(board ? lengthOf(s) : -1e9, ...items.map((i) => i.x[1] + 0.04)), y0: Math.min(board ? s.y0 : 1e9, ...items.map((i) => i.y[0] - 0.04)), y1: Math.max(board ? s.y1 : -1e9, ...items.map((i) => i.y[1] + 0.04)) });
  const boards = pack(list.map((s) => span(s, s.items ?? [], true))), raised = list.filter((s) => s.items?.some((i) => i.up)), letters = raised.length ? pack(raised.map((s) => span(s, s.items!.filter((i) => i.up), false))) : [];
  const sheet = () => { const canvas = document.createElement('canvas'); canvas.width = canvas.height = SIZE; const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = Math.min(8, view.renderer.capabilities.getMaxAnisotropy()); return { c: canvas.getContext('2d')!, tex }; };
  const bag = (): Bag => ({ pos: [], nor: [], uv: [], col: [] }), A = bag(), L = bag(), E = bag();
  const quad = (to: Bag, p: number[][], n: number[], col?: number[], uv?: number[]) => { for (const i of [0, 1, 2, 0, 2, 3]) { to.pos.push(...p[i]); to.nor.push(...n); if (col) to.col.push(...col); if (uv) to.uv.push(uv[i * 2], uv[i * 2 + 1]); } };
  const face = (to: Bag, t: Slot, v: number, dir: 1 | -1, shade: number) => {
    const { s } = t, len = lengthOf(s), dx = (s.b[0] - s.a[0]) / len, dz = (s.b[1] - s.a[1]) / len, P = (u: number, y: number) => [s.a[0] + dx * u - dz * v, y, s.a[1] + dz * u + dx * v];
    const u = [t.px / SIZE, (t.px + t.w) / SIZE], w = [1 - (t.py + t.h) / SIZE, 1 - t.py / SIZE], [l, r] = dir > 0 ? [t.x0, t.x1] : [len - t.x0, len - t.x1];
    quad(to, [P(l, t.y0), P(r, t.y0), P(r, t.y1), P(l, t.y1)], [-dz * dir, 0, dx * dir], [shade, shade, shade], [u[0], w[0], u[1], w[0], u[1], w[1], u[0], w[1]]);
  };
  for (const t of boards) {
    const { s } = t, len = lengthOf(s), dx = (s.b[0] - s.a[0]) / len, dz = (s.b[1] - s.a[1]) / len, d = s.depth ?? 0.12;
    face(A, t, 0.02, 1, 1); if (s.back) face(A, t, -d, -1, 1);
    if (!s.bg || s.disc) continue;
    const tone = new THREE.Color(s.bg).multiplyScalar(0.6), col = [tone.r, tone.g, tone.b], P = (u: number, v: number, y: number) => [s.a[0] + dx * u - dz * v, y, s.a[1] + dz * u + dx * v];
    quad(E, [P(0, -d, s.y1), P(0, 0.015, s.y1), P(len, 0.015, s.y1), P(len, -d, s.y1)], [0, 1, 0], col);
    quad(E, [P(0, 0.015, s.y0), P(0, -d, s.y0), P(len, -d, s.y0), P(len, 0.015, s.y0)], [0, -1, 0], col);
    quad(E, [P(0, -d, s.y0), P(0, 0.015, s.y0), P(0, 0.015, s.y1), P(0, -d, s.y1)], [-dx, 0, -dz], col);
    quad(E, [P(len, 0.015, s.y0), P(len, -d, s.y0), P(len, -d, s.y1), P(len, 0.015, s.y1)], [dx, 0, dz], col);
    if (!s.back) quad(E, [P(len, -d, s.y0), P(0, -d, s.y0), P(0, -d, s.y1), P(len, -d, s.y1)], [dz, 0, -dx], col);
  }
  // Letters that stand off the board: a stack of thin cut-outs, dark at the sides and bright in front.
  for (const t of letters) for (const [v, shade] of [[0.032, 0.42], [0.044, 0.46], [0.056, 0.5], [0.068, 0.55], [0.08, 1]]) face(L, t, v, 1, shade);
  const geo = (b: Bag) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3)); if (b.col.length) g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3)); if (b.uv.length) g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2)); return g; };
  const one = sheet(), two = letters.length ? sheet() : null, print = (tex: THREE.Texture, glow: number) => view.material({ map: tex, vertexColors: true, alphaTest: 0.4, roughness: 0.55, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: glow });
  const add = (b: Bag, m: THREE.Material, casts: boolean) => { const mesh = new THREE.Mesh(geo(b), m); mesh.receiveShadow = true; mesh.castShadow = casts; mesh.name = 'signs'; view.scene.add(mesh); };
  add(A, print(one.tex, 0.08), false); add(E, view.material({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.8 }), true); if (two) add(L, print(two.tex, 0.3), false);
  return Promise.all(Object.values(FACES).map(async ([name, url]) => { const f = new FontFace(name, await file(url)); document.fonts.add(await f.load()); }))
    .catch((e) => console.error('A sign typeface could not be loaded', e)).then(() => {
      for (const t of boards) paintBoard(one.c, t); one.tex.needsUpdate = true; view.scene.userData.signs = one.c.canvas;
      if (two) { for (const t of letters) for (const i of t.s.items!) if (i.up) item(two.c, t, { ...i, box: undefined }); two.tex.needsUpdate = true; }
    });
}
