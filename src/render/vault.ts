/**
 * How much of the sky each spot can see, worked out once from the layout: dark under crowns and canopies and in narrow lanes, open in the courts.
 * The answer is a small block of numbers that every surface looks up, so it costs one read per dot on screen.
 */
import * as THREE from 'three';
import type { Built } from '../world/build';
import { bbox, inPoly } from '../core/geom';
import { TREES } from '../props/tree';

/** One voxel is a metre each way, one answer covers two. */
const HIGH = 24, STEP = 2, LAYERS = 10, WAYS = 20, REACH = 34;
/** Light lost per metre of leaves. */
const LEAVES = 0.3;

export interface Vault { map: THREE.Data3DTexture; low: THREE.Vector3; size: THREE.Vector3; at(x: number, y: number, z: number): number }

/** A block that says the sky is open everywhere, for the test stages. */
export function openVault(): Vault { const map = new THREE.Data3DTexture(new Uint8Array([255, 255]), 1, 1, 1); map.format = THREE.RGFormat; map.needsUpdate = true; return { map, low: new THREE.Vector3(), size: new THREE.Vector3(1, 1, 1), at: () => 1 }; }

export function vault(built: Built): Vault {
  const [bx0, bz0, bx1, bz1] = built.layout.bounds as [number, number, number, number], x0 = bx0 - 20, z0 = bz0 - 20, W = Math.ceil((bx1 - bx0 + 40) / STEP) * STEP, D = Math.ceil((bz1 - bz0 + 40) / STEP) * STEP;
  const solid = new Uint8Array(W * D * HIGH), leafy = new Float32Array(W * D * HIGH), id = (x: number, y: number, z: number) => (y * D + z) * W + x;
  const wide = (x: number, z: number) => x >= 0 && z >= 0 && x < W && z < D;
  for (const p of built.prisms) {
    if (!p.solid || p.y1 < 2.2) continue; const [ax, az, cx, cz] = bbox(p.poly), y0 = Math.max(0, Math.round(p.y0)), y1 = Math.min(HIGH, Math.max(y0 + 1, Math.round(p.y1))); if (Math.min(cx - ax, cz - az) < 0.6 && p.y0 < 1) continue; // thin posts hide nothing
    for (let z = Math.floor(az - z0); z <= cz - z0; z++) for (let x = Math.floor(ax - x0); x <= cx - x0; x++) if (wide(x, z) && inPoly(x0 + x + 0.5, z0 + z + 0.5, p.poly)) for (let y = y0; y < y1; y++) solid[id(x, y, z)] = 1;
  }
  // Canopies, awnings and arcades belong to the detailed shops, so their flat faces count too.
  for (const s of built.shops) for (const [skin, p] of s.shop.kit.parts) {
    if (skin === 'glass' || skin === 'glow' || skin === 'leaf' || skin === 'print') continue;
    for (let i = 0; i < p.idx.length; i += 3) {
      const [a, b, c] = [p.idx[i] * 3, p.idx[i + 1] * 3, p.idx[i + 2] * 3]; if (Math.abs(p.nor[a + 1]) < 0.7 || p.pos[a + 1] < 2) continue;
      const long = Math.max(Math.hypot(p.pos[b] - p.pos[a], p.pos[b + 2] - p.pos[a + 2]), Math.hypot(p.pos[c] - p.pos[a], p.pos[c + 2] - p.pos[a + 2]), Math.hypot(p.pos[c] - p.pos[b], p.pos[c + 2] - p.pos[b + 2])); if (long < 0.4) continue; const n = Math.ceil(long / 0.5);
      for (let u = 0; u <= n; u++) for (let v = 0; v <= n - u; v++) {
        const k = (q: number) => p.pos[a + q] + ((p.pos[b + q] - p.pos[a + q]) * u + (p.pos[c + q] - p.pos[a + q]) * v) / n, px = k(0), pz = k(2), x = Math.floor(s.at[0] + s.right[0] * px + s.out[0] * pz - x0), z = Math.floor(s.at[2] + s.right[1] * px + s.out[1] * pz - z0), y = Math.floor(s.at[1] + k(1));
        if (wide(x, z) && y >= 2 && y < HIGH) solid[id(x, y, z)] = 1;
      }
    }
  }
  for (const g of built.dressing.greens) {
    const t = TREES[g.kind]; if (!t) continue; const s = g.scale ?? 1, turn = ((g.turn ?? 0) * Math.PI) / 180, [gx, gy, gz] = g.at.length > 2 ? g.at : [g.at[0], 0, g.at[1]];
    for (const [cx, cy, cz, rx, ry] of t.crown) {
      const X = gx + (cx * Math.cos(turn) + cz * Math.sin(turn)) * s - x0, Z = gz + (cz * Math.cos(turn) - cx * Math.sin(turn)) * s - z0, Y = gy + cy * s, R = rx * s, H = ry * s;
      for (let y = Math.max(0, Math.floor(Y - H)); y < Math.min(HIGH, Y + H); y++) for (let z = Math.floor(Z - R); z < Z + R; z++) for (let x = Math.floor(X - R); x < X + R; x++) if (wide(x, z) && ((x + 0.5 - X) / R) ** 2 + ((z + 0.5 - Z) / R) ** 2 + ((y + 0.5 - Y) / H) ** 2 < 1) leafy[id(x, y, z)] = LEAVES;
    }
  }
  // Rays spread over the sky, denser overhead where light counts more.
  const ways = Array.from({ length: WAYS }, (_, i) => { const u = (i + 0.5) / WAYS, a = i * 2.399963, r = Math.sqrt(u); return [Math.cos(a) * r, Math.max(0.12, Math.sqrt(1 - u)), Math.sin(a) * r]; });
  const w = W / STEP, d = D / STEP, out = new Uint8Array(w * d * LAYERS * 2), inside: number[] = [];
  for (let k = 0; k < LAYERS; k++) for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) {
    const X = i * STEP + 1, Y = k * STEP + 0.6, Z = j * STEP + 1, o = ((k * d + j) * w + i) * 2; let all = 0, trees = 0;
    if (solid[id(X | 0, Y | 0, Z | 0)]) { inside.push(i, j, k); continue; }
    for (const [dx, dy, dz] of ways) {
      let gone = 0, wall = 1;
      for (let t = 0.7; t < REACH; t += 1) { const x = (X + dx * t) | 0, y = (Y + dy * t) | 0, z = (Z + dz * t) | 0; if (y >= HIGH || !wide(x, z)) break; const n = id(x, y, z); if (solid[n]) { wall = 0; break; } gone += leafy[n]; }
      const leaf = Math.exp(-gone); trees += leaf; all += leaf * wall;
    }
    out[o] = (all / WAYS) * 255; out[o + 1] = (trees / WAYS) * 255;
  }
  // Spots inside walls copy their open neighbours, or their dark would seep out through the wall.
  const was = out.slice(), shut = new Set<number>(); for (let n = 0; n < inside.length; n += 3) shut.add((inside[n + 2] * d + inside[n + 1]) * w + inside[n]);
  for (let n = 0; n < inside.length; n += 3) {
    const [i, j, k] = [inside[n], inside[n + 1], inside[n + 2]]; let a = 0, b = 0, c = 0;
    for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { const x = i + u, z = j + v; if (x < 0 || z < 0 || x >= w || z >= d) continue; const q = (k * d + z) * w + x; if (shut.has(q)) continue; a += was[q * 2]; b += was[q * 2 + 1]; c++; }
    const q = ((k * d + j) * w + i) * 2; out[q] = c ? a / c : 90; out[q + 1] = c ? b / c : 255;
  }
  const map = new THREE.Data3DTexture(out, w, d, LAYERS); map.format = THREE.RGFormat; map.magFilter = map.minFilter = THREE.LinearFilter; map.unpackAlignment = 1; map.needsUpdate = true;
  const low = new THREE.Vector3(x0, -0.4, z0), size = new THREE.Vector3(W, LAYERS * STEP, D);
  return { map, low, size, at: (x, y, z) => { const i = Math.floor((x - x0) / STEP), j = Math.floor((z - z0) / STEP), k = Math.min(LAYERS - 1, Math.max(0, Math.round((y - 0.6) / STEP))); return i < 0 || j < 0 || i >= w || j >= d ? 1 : out[((k * d + j) * w + i) * 2] / 255; } };
}
