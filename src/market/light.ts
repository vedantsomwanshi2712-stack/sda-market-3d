/** The worked-out light that ships with each shop. Eight bytes a point: sun bounced off things and open sky, then lamplight. */
import type { Shop } from './shop';

/** Light is stored as a square root so dark corners keep their detail. 255 means this much. */
export const TOP = 6;
export const pack = (v: number) => Math.max(0, Math.min(255, Math.round(Math.sqrt(Math.max(0, v) / TOP) * 255)));
/** The sun used for bounced light, in world directions: late morning. */
export const DAY_HOUR = 10.5;

/** A fingerprint of the shape, colours and lamps, so out-of-date light is noticed. */
export function fingerprint(shop: Shop, facing: [number, number]): number {
  let h = 2166136261; const add = (v: number) => { h = Math.imul(h ^ (Math.round(v * 500) | 0), 16777619); };
  for (const p of shop.kit.parts.values()) { add(p.idx.length); for (const v of p.pos) add(v); for (let i = 0; i < p.col.length; i += 9) add(p.col[i]); }
  for (const l of shop.lamps) { l.at.forEach(add); l.colour.forEach(add); add(l.power); }
  for (const p of shop.props) { add(p.x); add(p.y); add(p.z); } facing.forEach(add); return h >>> 0;
}
export const points = (shop: Shop) => [...shop.kit.parts.values()].reduce((n, p) => n + p.pos.length / 3, 0) + shop.props.length;

/**
 * How a light file is written: the fingerprint, the number of points, then 7 bytes a point, all gzipped. A step of 2 in 255 is far below what the eye can
 * tell, and colours close to grey squeeze better as a difference from green. A quarter of the size of plain bytes.
 */
export function squeeze(light: Uint8Array, mark: number): Uint8Array {
  const n = light.length / 8, out = new Uint8Array(8 + n * 7), v = new DataView(out.buffer), q = (i: number) => Math.min(127, (light[i] + 1) >> 1); v.setUint32(0, mark, true); v.setUint32(4, n, true);
  for (let i = 0; i < n; i++) { const a = i * 8, o = 8 + i * 7, g = q(a + 1), h = q(a + 5); out[o] = q(a + 3); out[o + 1] = g; out[o + 2] = q(a) - g; out[o + 3] = q(a + 2) - g; out[o + 4] = h; out[o + 5] = q(a + 4) - h; out[o + 6] = q(a + 6) - h; }
  return out;
}
/** Reads an unzipped light file back to 8 bytes a point. */
export function unsqueeze(b: Uint8Array): { mark: number; light: Uint8Array } {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), n = v.getUint32(4, true), light = new Uint8Array(n * 8), s = (x: number) => (x << 24) >> 24, up = (x: number) => Math.min(255, x * 2);
  for (let i = 0; i < n; i++) { const a = i * 8, o = 8 + i * 7, g = b[o + 1], h = b[o + 4]; light[a] = up(s(b[o + 2]) + g); light[a + 1] = up(g); light[a + 2] = up(s(b[o + 3]) + g); light[a + 3] = up(b[o]); light[a + 4] = up(s(b[o + 5]) + h); light[a + 5] = up(h); light[a + 6] = up(s(b[o + 6]) + h); }
  return { mark: v.getUint32(0, true), light };
}
