/** Draws the ground, gate and subway: one mesh per surface, with dirt, wear, cracks and stains worked out in the shader. */
import * as THREE from 'three';
import type { Built } from '../world/build';
import { areaPoly, type V2 } from '../core/layout';
import type { Part, Skin } from '../route/mason';
import { bbox, rng, signedArea } from '../core/geom';
import type { Materials } from './materials';
import { leanGround, STEPS } from '../market/lean';
import { Field, type Thing } from './field';
import type { Cover } from './cover';

// The brick photo is a hot orange, so it is toned to the dull red of the real walls.
/** Photo set, metres one copy covers, strength of the relief, and what the shader adds. */
const SKINS: Record<Skin, { set?: [string, number, number?]; /** Brightens a dark photo. */ gain?: number; o?: THREE.MeshStandardMaterialParameters; flags?: string[]; shadow?: boolean }> = {
  road: { set: ['asphalt', 5.3, 0.8], gain: 1.15, flags: ['TILE', 'CRACK', 'ROAD'] }, tar: { set: ['asphalt', 4, 1], flags: ['TILE', 'CRACK', 'PATCH'] },
  cement: { set: ['cement', 2.6, 0.9], gain: 1.5, flags: ['TILE', 'JOINT', 'CRACK'] }, slab: { set: ['slab', 2], gain: 1.35, flags: ['TILE', 'GREY', 'WORN'] }, paver: { set: ['paver', 1.92, 1.2], flags: ['COURSE', 'STAIN'] }, sett: { set: ['sett', 2.5, 1.2], flags: ['SETT', 'STAIN'] }, brickpave: { set: ['brickpave', 2, 1.1] },
  kota: { set: ['kota', 2.4], flags: ['STAIN'] }, chequer: { set: ['chequer', 1.5] }, granite: { set: ['granite', 2.4, 0.6] }, glaze: { set: ['glaze', 1, 0.8], flags: ['WALLTILE'] }, rubble: { set: ['rubble', 1.52, 1.3], gain: 2.5, flags: ['GREY'] },
  plaster: { set: ['plaster', 2.6, 0.6], gain: 1.3, flags: ['WORN'] }, brick: { set: ['brick', 3], o: { color: new THREE.Color().setRGB(0.68, 0.85, 1.3) } }, soil: { set: ['leaves', 2.3] }, litter: { set: ['dirt', 2.2], gain: 0.85, flags: ['EARTH'] },
  paint: { o: { roughness: 0.6 }, flags: ['WORN'] }, metal: { o: { roughness: 0.42, metalness: 0.35 }, flags: ['RUST'] },
  mark: { o: { roughness: 0.75, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }, flags: ['MARK'], shadow: false },
  glow: { shadow: false }, pane: { o: { roughness: 0.62, transparent: true, side: THREE.DoubleSide, depthWrite: false }, flags: ['PANE'] },
};

/**
 * Everything the shader adds is read from one small picture of random marks at three sizes, because working noise out for every dot on the
 * screen is slow. sdaN0 has marks from 5 m down to 40 cm, sdaN1 from 80 cm to 6 cm, sdaN2 from 11 cm to 1 cm. All run from 0 to 1.
 */
const GLSL_COLOUR = `
  float sdaUp = smoothstep(0.5, 0.8, vUp);
  vec2 sdaP = vUp > 0.6 || vUp < -0.6 ? vSda.xz : vec2(vSda.x + vSda.z, vSda.y);
  vec4 sdaN0 = texture2D(sdaSpeck, sdaP * 0.047), sdaN1 = texture2D(sdaSpeck, sdaP * 0.31 + 0.37), sdaN2 = texture2D(sdaSpeck, sdaP * 2.27 + 0.11);
  float sdaLum = dot(diffuseColor.rgb / max(vColor.rgb, vec3(0.05)), vec3(0.3, 0.59, 0.11));
  diffuseColor.rgb *= 0.88 + 0.24 * mix(sdaN0.r, sdaN1.b, 0.35);
  #ifdef R_GREY
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11))) * vec3(1.03, 1.0, 0.95), 0.6);
  #endif
  #ifdef R_EARTH
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11))) * vec3(1.09, 1.0, 0.88), 0.72) * (0.62 + 0.6 * sdaN1.g);
  #endif
  #ifdef R_COURSE
  { // Courses of blocks laid in turn in tan, pink and grey, each block a little different, all greyed by years of dust.
    float row = floor(vFlat.y / 0.16 + 0.001), k = mod(row, 4.0), h = sdaHash(vec3(row, floor(vFlat.x / 0.2 + 0.5 * mod(row, 2.0)), 3.0));
    vec3 c = k < 1.0 ? vec3(1.01, 0.91, 0.79) : k < 2.0 ? vec3(0.92, 0.90, 0.87) : k < 3.0 ? vec3(1.01, 0.83, 0.76) : vec3(0.92, 0.90, 0.87);
    diffuseColor.rgb *= mix(c, vec3(0.93, 0.88, 0.81), 0.55 * smoothstep(0.35, 0.75, sdaN0.g)) * (0.80 + 0.32 * h) * (h > 0.965 ? 0.72 : 1.0);
  }
  #endif
  #ifdef R_SETT
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11))) * vec3(1.05, 1.0, 0.93), 0.55) * (0.78 + 0.4 * sdaN1.g);
  #endif
  #ifdef R_STAIN
  { // Years of feet, tea and engine oil: wide trodden patches, darker spots inside them, and a dull film everywhere.
    vec4 far = texture2D(sdaSpeck, sdaP * 0.019 + 0.43); float trod = smoothstep(0.45, 0.8, far.r * 0.6 + sdaN0.a * 0.4), spot = smoothstep(0.58, 0.88, sdaN1.a * 0.7 + sdaN2.b * 0.12 + sdaN0.r * 0.25);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11))) * vec3(1.04, 1.0, 0.93), 0.22 + 0.25 * trod); diffuseColor.rgb *= (1.0 - 0.26 * trod) * (1.0 - 0.34 * spot);
  }
  #endif
  #ifdef R_WALLTILE
  { // Tiles from different boxes, a few replaced, greasy where shoulders and hands pass, with drips from the joints above.
    vec2 c = floor(vFlat * vec2(4.0, 6.0)); float h = sdaHash(vec3(c, 9.0)), hand = smoothstep(0.45, 0.8, sdaN0.g * 0.55 + sdaN1.r * 0.45), drip = smoothstep(0.62, 0.8, texture2D(sdaSpeck, vec2(sdaP.x * 0.9, sdaP.y * 0.035 + 0.2)).b);
    diffuseColor.rgb *= 0.86 + 0.2 * h; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.62, 0.55, 0.45), 0.6 * hand); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.45, 0.38, 0.29), 0.6 * drip); diffuseColor.rgb *= h > 0.985 ? vec3(0.45, 0.43, 0.4) : vec3(1.0);
  }
  #endif
  #ifdef R_PATCH
  { // Tar relaid in patches of different age.
    vec2 q = vFlat / vec2(3.1, 2.3), c = floor(q); float a = sdaHash(vec3(c, 1.0)), e = step(0.6, a) * smoothstep(0.0, 0.06, min(min(fract(q.x), 1.0 - fract(q.x)), min(fract(q.y), 1.0 - fract(q.y))) - 0.05 * sdaN1.r); diffuseColor.rgb *= mix(1.0, 0.74, e);
  }
  #endif
  #ifdef R_JOINT
  { // Cement cast in bays, each a slightly different mix, with a scored line between that has filled with dirt.
    vec2 q = vFlat / vec2(2.7, 2.35) + 0.31, c = floor(q), e = min(fract(q), 1.0 - fract(q)) * vec2(2.7, 2.35); float h = sdaHash(vec3(c, 7.0)), l = min(e.x, e.y) + (sdaN1.g - 0.5) * 0.02, w = fwidth(vFlat.x) + fwidth(vFlat.y);
    diffuseColor.rgb *= 0.87 + 0.22 * h; diffuseColor.rgb *= 1.0 - 0.55 * (1.0 - smoothstep(0.006, 0.013 + w, l)) * min(1.0, 0.02 / max(w, 0.02)); diffuseColor.rgb *= 0.74 + 0.52 * sdaN1.r;
  }
  #endif
  #ifdef R_CRACK
  { float n = abs(texture2D(sdaSpeck, sdaP * 0.11 + 0.6).b - 0.5), w = smoothstep(0.56, 0.74, sdaN0.g); diffuseColor.rgb *= 1.0 - 0.42 * (1.0 - smoothstep(0.006, 0.02, n)) * w * (1.0 - smoothstep(14.0, 32.0, length(vViewPosition))); }
  #endif
  #ifdef R_ROAD
  { // Tyre tracks polished darker, dust between them, and a few trenches filled in with newer tar.
    float t = texture2D(sdaSpeck, vFlat * vec2(0.008, 0.16) + 0.2).r; diffuseColor.rgb *= 0.86 + 0.26 * t;
    vec2 q = vFlat / vec2(8.7, 3.3) + 0.17, c = floor(q); float h = sdaHash(vec3(c, 5.0)); vec2 lo = vec2(0.12 + 0.3 * h, 0.15), hi = vec2(0.55 + 0.4 * fract(h * 7.0), 0.5 + 0.4 * fract(h * 13.0)), e = min(fract(q) - lo, hi - fract(q)) * vec2(8.7, 3.3); float d = min(e.x, e.y) + (sdaN1.r - 0.5) * 0.09;
    if (h < 0.2) { diffuseColor.rgb *= mix(1.0, 0.80 + 0.3 * h, smoothstep(0.0, 0.02, d)); diffuseColor.rgb *= 1.0 - 0.35 * (1.0 - smoothstep(0.015, 0.04, abs(d))); } }
  #endif
  vec4 sdaG = vec4(0.0), sdaH = vec4(0.0); vec2 sdaGuv = (vSda.xz - sdaRect.xy) * sdaRect.zw;
  if (vSda.y > -0.32 && sdaGuv.x > 0.0 && sdaGuv.y > 0.0 && sdaGuv.x < 1.0 && sdaGuv.y < 1.0) { sdaG = texture2D(sdaGround, sdaGuv) * sdaUp; if (vSda.y < 0.1) sdaH = texture2D(sdaMarks, sdaGuv) * sdaUp; }
  float sdaCover = 0.0, sdaDamp = 0.0;
  { // Loose dirt lies thickest along kerbs, walls and under trees, and fills the joints first.
    vec3 dirt = texture2D(sdaDirt, sdaP * 0.46).rgb; dirt = mix(dirt, vec3(dot(dirt, vec3(0.3, 0.59, 0.11))) * vec3(1.07, 1.0, 0.90), 0.72) * 0.72;
    sdaCover = smoothstep(0.38, 0.8, sdaG.r * (0.45 + 0.75 * sdaN0.b) + (0.3 - sdaLum) * 0.55 * sdaUp + (sdaN1.r - 0.5) * 0.55 + (sdaN2.g - 0.5) * 0.25 - 0.02) * sdaUp;
    diffuseColor.rgb = mix(diffuseColor.rgb, dirt, sdaCover * 0.72);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.27, 0.235, 0.19), sdaG.r * 0.22);
    diffuseColor.rgb *= 1.0 - 0.55 * clamp(sdaG.g * (0.4 + 1.1 * sdaN1.g), 0.0, 1.0); diffuseColor.rgb *= 1.0 - 0.45 * sdaG.b;
    // Mud carried in on tyres.
    float mud = clamp(sdaH.g * (sdaN1.r * 1.5 - 0.1) * (0.5 + sdaN2.r), 0.0, 1.0); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.17, 0.115, 0.082), mud * 0.62);
    // The square or ring of bare earth left open round a tree, broken at the edge.
    float pit = sdaH.b + (sdaN1.r - 0.5) * 0.30 + (sdaN0.g - 0.5) * 0.25, open = smoothstep(0.46, 0.51, pit); diffuseColor.rgb *= 1.0 - 0.5 * smoothstep(0.36, 0.46, pit) * step(0.02, sdaH.b);
    diffuseColor.rgb = mix(diffuseColor.rgb, dirt * (0.42 + 0.5 * sdaN1.g), open * step(0.02, sdaH.b)); sdaCover = max(sdaCover, open * step(0.02, sdaH.b));
    // Spilt water: dark where it has soaked in, shining where it still stands.
    sdaDamp = smoothstep(0.42, 0.50, sdaH.r + (sdaN0.b - 0.5) * 0.3 + (sdaN1.g - 0.5) * 0.45 + (sdaN2.r - 0.5) * 0.06) * step(0.02, sdaH.r); diffuseColor.rgb *= 1.0 - 0.5 * sdaDamp;
  }
  float sdaWear = 0.0;
  #if defined(R_WORN) || defined(R_RUST)
    sdaWear = smoothstep(0.02, 0.1, vAux.x - 0.98 + sdaN1.r * 0.5 + sdaN2.g * 0.5);
  #endif
  #ifdef R_WORN
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30, 0.275, 0.24) * (0.7 + 0.5 * sdaN2.r), sdaWear * 0.85);
  #endif
  #ifdef R_RUST
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.13, 0.07, 0.04), sdaWear * 0.8);
  #endif
  #ifdef R_MARK
    diffuseColor.a *= (1.0 - 0.85 * smoothstep(0.35, 0.75, vAux.x * 0.6 + 0.8 * (sdaN1.g * 0.4 + sdaN2.r * 0.6) - 0.12)) * (0.8 - 0.55 * sdaCover);
  #endif
  #ifdef R_PANE
  { float n = sdaN1.r * 0.6 + sdaN1.g * 0.4; diffuseColor.rgb *= mix(1.0, 0.72 + 0.5 * n, vAux.x); diffuseColor.a = mix(0.8, 0.9, vAux.x) + 0.1 * vAux.y * n; }
  #endif
  { // Rain streaks and splashed mud on upright faces, scuffs on flat ones.
    float run = texture2D(sdaSpeck, vec2(sdaP.x * 1.1, sdaP.y * 0.07)).r * 0.6 + sdaN1.r * 0.4, flatDirt = sdaN0.b * 0.5 + sdaN1.r * 0.5;
    float d = clamp(vAux.y * smoothstep(0.25, 0.8, mix(run, flatDirt, sdaUp) + vAux.y * 0.2), 0.0, 1.0); diffuseColor.rgb *= mix(vec3(1.0), vec3(0.40, 0.335, 0.265), d * 0.8);
  }`;

/** Random marks that repeat without a seam: four different soft patterns, in red, green, blue and alpha, stretched to fill 0 to 1. */
function speck(): THREE.DataTexture {
  const n = 256, data = new Uint8Array(n * n * 4), r = rng(29), v = new Float32Array(n * n);
  for (const [channel, first, octaves] of [[0, 4, 6], [1, 4, 6], [2, 5, 6], [3, 24, 3]] as const) {
    v.fill(0); let size = 0.5;
    for (let o = 0; o < octaves; o++, size *= 0.62) {
      const f = Math.min(n, first << o), grid = Float32Array.from({ length: f * f }, r);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = (x / n) * f, w = (y / n) * f, i = Math.floor(u), j = Math.floor(w), a = u - i, b = w - j, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b), I = (i + 1) % f, J = (j + 1) % f; v[y * n + x] += size * ((grid[j * f + i] * (1 - s) + grid[j * f + I] * s) * (1 - t) + (grid[J * f + i] * (1 - s) + grid[J * f + I] * s) * t); }
    }
    const order = Float32Array.from(v).sort(), lo = order[Math.floor(n * n * 0.01)], hi = order[Math.floor(n * n * 0.99)]; for (let i = 0; i < n * n; i++) data[i * 4 + channel] = Math.max(0, Math.min(255, ((v[i] - lo) / (hi - lo)) * 255));
  }
  const t = new THREE.DataTexture(data, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

const GROUND = 2048;
/** A map of where dust gathers, oil drips and things touch the ground, painted once from the layout. Red is dust, green stains, blue shade. */
function groundMap(built: Built): { map: THREE.Texture; marks: THREE.Texture; rect: THREE.Vector4 } {
  const { layout } = built, boxes = layout.grounds.filter((g) => g.walk !== false).map((g) => bbox(areaPoly(g))), x0 = Math.min(...boxes.map((b) => b[0])) - 2, z0 = Math.min(...boxes.map((b) => b[1])) - 2, size = Math.max(Math.max(...boxes.map((b) => b[2])) + 2 - x0, Math.max(...boxes.map((b) => b[3])) + 2 - z0), k = GROUND / size;
  const r = rng(5), sheet = () => { const c = document.createElement('canvas'); c.width = c.height = GROUND; return c; }, c = sheet(); let g = c.getContext('2d')!; const start = () => { g.fillStyle = '#000'; g.fillRect(0, 0, GROUND, GROUND); g.globalCompositeOperation = 'lighter'; g.lineJoin = g.lineCap = 'round'; }; start();
  const line = (path: number[][], closed: boolean, colour: string, widths: number[], alpha: number) => { g.strokeStyle = colour; g.globalAlpha = alpha; g.beginPath(); path.forEach(([x, z], i) => (i ? g.lineTo((x - x0) * k, (z - z0) * k) : g.moveTo((x - x0) * k, (z - z0) * k))); if (closed) g.closePath(); for (const w of widths) { g.lineWidth = w * k; g.stroke(); } };
  const blot = (x: number, z: number, rad: number, colour: string, alpha: number) => { const X = (x - x0) * k, Z = (z - z0) * k, R = rad * k, f = g.createRadialGradient(X, Z, 0, X, Z, R); f.addColorStop(0, colour); f.addColorStop(1, '#000'); g.globalAlpha = alpha; g.fillStyle = f; g.beginPath(); g.ellipse(X, Z, R, R * (0.5 + r() * 0.5), r() * 3, 0, 7); g.fill(); };
  for (const q of layout.kerbs ?? []) line(q.path, false, '#f00', [1.8, 1.1, 0.6, 0.35], 0.22);
  for (const q of layout.masonry ?? []) { line(q.path, !!q.closed, '#f00', [1.8, 1.0], 0.2); line(q.path, !!q.closed, '#00f', [1.1, 0.8, 0.6], 0.28); }
  for (const q of layout.blocks) { line(areaPoly(q), true, '#f00', [1.6, 0.9], 0.15); line(areaPoly(q), true, '#00f', [1.0, 0.6], 0.25); }
  for (const p of built.prisms) if (p.solid && p.y0 < 0.1 && p.y1 > 0.3) line(p.poly, true, '#00f', [0.5, 0.25], 0.16);
  // Leaf dirt and bird droppings under trees.
  for (const [x, z, s] of layout.trees) { blot(x, z, 3 * s, '#a00', 0.5); for (let i = 0; i < 40; i++) blot(x + (r() - 0.5) * 6 * s, z + (r() - 0.5) * 6 * s, 0.1 + r() * 0.2, '#0f0', 0.5); }
  for (const p of layout.parked ?? []) for (let i = 0; i < 5; i++) blot(p.at[0] + (r() - 0.5) * 1.6, p.at[1] + (r() - 0.5) * 1.6, 0.2 + r() * 0.4, '#0f0', 0.6);
  for (let i = 0; i < 2600; i++) { const x = x0 + r() * size, z = z0 + r() * size, s = r(); blot(x, z, s < 0.8 ? 0.05 + r() * 0.13 : 0.3 + r() * 0.9, '#0f0', s < 0.8 ? 0.55 : 0.22); }
  for (let i = 0; i < 260; i++) blot(x0 + r() * size, z0 + r() * size, 1 + r() * 3.5, '#f00', 0.2);
  // The second sheet: red is water, green is mud off tyres, blue is bare earth round trees.
  const d = sheet(); g = d.getContext('2d')!; start(); const spots = layout.groundMarks ?? { wet: [], tracks: [], pits: [] };
  for (const [x, z, s] of spots.pits) blot(x, z, s, '#00f', 1);
  for (const [x, z, s] of spots.wet) for (let i = 0; i < 3; i++) blot(x + (r() - 0.5) * s * 0.7, z + (r() - 0.5) * s * 0.7, s * (0.6 + r() * 0.5), '#f00', 0.7);
  for (const t of spots.tracks) for (const side of [-0.72, 0.72]) line(t.map(([x, z], i) => { const a = t[Math.max(0, i - 1)], b = t[Math.min(t.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [x - ((b[1] - a[1]) / l) * side, z + ((b[0] - a[0]) / l) * side]; }), false, '#0f0', [0.26, 0.18], 0.4);
  const wrap = (q: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(q); t.flipY = false; t.anisotropy = 4; return t; }; return { map: wrap(c), marks: wrap(d), rect: new THREE.Vector4(x0, z0, 1 / size, 1 / size) };
}

const CELL = 11;
/** Cuts a surface into squares of ground, so that the ones out of sight can be left out and the far ones simplified. */
function squares(p: Part): Thing[] {
  const cells = new Map<string, number[]>(); for (let i = 0; i < p.idx.length; i += 3) { const [a, b, c] = [p.idx[i] * 3, p.idx[i + 1] * 3, p.idx[i + 2] * 3], y = (p.pos[a + 1] + p.pos[b + 1] + p.pos[c + 1]) / 3, k = `${Math.floor((p.pos[a] + p.pos[b] + p.pos[c]) / 3 / CELL)} ${Math.floor((p.pos[a + 2] + p.pos[b + 2] + p.pos[c + 2]) / 3 / CELL)} ${y < -0.4}`, to = cells.get(k) ?? cells.set(k, []).get(k)!; to.push(p.idx[i], p.idx[i + 1], p.idx[i + 2]); }
  return [...cells.values()].map((tris) => ({ levels: leanGround(p, tris).flatMap((l, i) => { if (i && !l.idx.length) return [];  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(l.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(l.nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(l.uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(l.col, 3)); g.setAttribute('aux', new THREE.BufferAttribute(l.aux, 2)); g.setIndex(new THREE.BufferAttribute(l.idx, 1)); return [{ from: STEPS[i].from, geo: g }]; }) }));
}

/** Returns the surfaces whose detail follows the eye. */
export function addRoute(built: Built, mats: Materials, scene: THREE.Scene, cover: Cover): Field[] {
  const fields: Field[] = [];
  const { route } = built, th = (-route.turn * Math.PI) / 180, cos = Math.cos(th), sin = Math.sin(th), lin = new THREE.Color(), gm = groundMap(built), shared = { sdaGround: { value: gm.map }, sdaMarks: { value: gm.marks }, sdaRect: { value: gm.rect }, sdaSpeck: { value: speck() }, sdaDirt: { value: mats.photo('dirt', 'diff', 1) } };
  const parts = new Map<string, Part & { skin: Skin; lift: number }>(); for (const [skin, p] of route.parts) parts.set(skin, { ...p, skin, lift: 0 });
  for (const f of route.flats) {
    const key = f.lift ? `${f.look.skin}/${f.lift}` : f.look.skin; let p = parts.get(key); if (!p) parts.set(key, (p = { pos: [], nor: [], uv: [], col: [], aux: [], idx: [], skin: f.look.skin as Skin, lift: f.lift }));
    const pts = [f.poly, ...f.holes].flat(), base = p.pos.length / 3, v = (q: V2) => new THREE.Vector2(q[0], q[1]); lin.set(f.look.tint ?? '#ffffff');
    pts.forEach(([x, z], i) => { const u = x * cos - z * sin, w = x * sin + z * cos; p.pos.push(x, f.ys?.[i] ?? f.y, z); p.nor.push(0, f.up, 0); p.uv.push(...(f.look.turn ? [w, u] : [u, w])); p.col.push(lin.r, lin.g, lin.b); p.aux.push(f.look.wear ?? 0, f.look.grime ?? 0); });
    for (const t of THREE.ShapeUtils.triangulateShape(f.poly.map(v), f.holes.map((h) => h.map(v)))) { const tri = t.map((i) => pts[i]) as V2[], down = signedArea(tri) > 0; p.idx.push(...(down === (f.up > 0) ? [t[0], t[2], t[1]] : t).map((i) => i + base)); }
  }
  for (const p of parts.values()) {
    const k = SKINS[p.skin], geo = new THREE.BufferGeometry(); if (!k) throw new Error(`No surface called ${p.skin}`);
    geo.setAttribute('position', new THREE.Float32BufferAttribute(p.pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(p.nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(p.uv, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(p.col, 3)); geo.setAttribute('aux', new THREE.Float32BufferAttribute(p.aux, 2)); geo.setIndex(p.idx);
    if (p.skin === 'glow') { scene.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#f4fdff' }))); continue; }
    const m = mats.make({ ...(k.set ? mats.set(k.set[0], k.set[1], k.set[2]) : {}), ...k.o, ...(k.gain ? { color: new THREE.Color(k.gain, k.gain, k.gain) } : {}), vertexColors: true, ...(p.lift ? { polygonOffset: true, polygonOffsetFactor: -p.lift, polygonOffsetUnits: -p.lift } : {}) }), flags = (k.flags ?? []).map((f) => `#define R_${f}\n`).join(''), before = m.onBeforeCompile, was = m.customProgramCacheKey();
    m.customProgramCacheKey = () => `${was}route${flags}`;
    m.onBeforeCompile = (s, r) => {
      before.call(m, s, r); Object.assign(s.uniforms, shared);
      s.vertexShader = s.vertexShader.replace('void main() {', 'attribute vec2 aux; varying vec2 vAux; varying vec2 vFlat; varying float vUp;\nvoid main() { vAux = aux; vFlat = uv; vUp = normal.y;');
      s.fragmentShader = s.fragmentShader.replace('void main() {', `${flags}varying vec2 vAux; varying vec2 vFlat; varying float vUp; uniform sampler2D sdaGround; uniform sampler2D sdaMarks; uniform sampler2D sdaSpeck; uniform sampler2D sdaDirt; uniform vec4 sdaRect;\nvoid main() {`)
        .replace('#include <map_fragment>', `#include <map_fragment>
        #if defined(R_TILE) && defined(USE_MAP)
          diffuseColor.rgb = mix(diffuseColor.rgb, texture2D(map, vMapUv.yx * 0.43 + 0.37).rgb * diffuse, smoothstep(0.35, 0.65, texture2D(sdaSpeck, vSda.xz * 0.1).r));
        #endif`)
        .replace('#include <color_fragment>', `#include <color_fragment>${GLSL_COLOUR}`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = clamp(mix(roughnessFactor, 0.95, max(sdaWear * 0.8, sdaCover * 0.8)), 0.05, 1.0); roughnessFactor = mix(roughnessFactor, mix(0.62, 0.24, smoothstep(0.62, 0.72, sdaH.r + (sdaN1.g - 0.5) * 0.4)), sdaDamp);`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal = normalize(mix(normal, nonPerturbedNormal, max(sdaCover * 0.6, sdaDamp * 0.8)));`);
    };
    const many = p.idx.length > 1200 && !m.transparent, field = many ? new Field(squares(p), () => m, '', cover) : null; if (field) fields.push(field);
    const mesh = field?.mesh ?? new THREE.Mesh(geo, m); mesh.name = `route ${p.skin}`; const flatOnly = p.lift > 0 || ['road', 'tar'].includes(p.skin); mesh.receiveShadow = true; mesh.castShadow = k.shadow !== false && !flatOnly; if (p.skin === 'pane' || p.skin === 'mark') mesh.renderOrder = p.skin === 'mark' ? 1 : 2; scene.add(mesh);
  }
  return fields;
}
