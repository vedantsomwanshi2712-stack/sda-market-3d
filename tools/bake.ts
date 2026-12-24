/**
 * Works out the soft light on every shopfront: how much sky each point sees, sunlight bounced off nearby surfaces, and lamplight.
 *   npm run bake              all shops whose shape or colours changed
 *   npm run bake -- --draft   quick and grainy, for trying things out
 *   npm run bake -- --all     every shop again, for instance after drafts
 *   npm run bake -- barista   only shops with this in their id
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { isMainThread, Worker, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { BufferAttribute, BufferGeometry, Ray, ShapeUtils, Vector2, Vector3 } from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { layouts, type V2 } from '../src/core/layout';
import { build, type Built, type PlacedShop } from '../src/world/build';
import { SKINS } from '../src/market/skins';
import { fingerprint, pack, points, squeeze, DAY_HOUR } from '../src/market/light';
import { uncut, type Cut } from '../src/core/geom';
import { sunDirection, SUN_POWER, SKY_POWER } from '../src/render/sun';
import type { Skin } from '../src/market/kit';
import { rooms } from '../src/rooms';
import { gaps } from '../src/rooms/walk';

const draft = isMainThread ? process.argv.includes('--draft') : workerData.draft, RAYS = draft ? 32 : 224, BOUNCES = 3;
mkdirSync('src/assets/light', { recursive: true });
/** Every shop of a layout, and the rooms you can walk into. */
const lit = (world: Built, layoutId: string) => [...world.shops, ...(layoutId === 'real' ? rooms() : [])];

/** How much light a lamp of power 1 gives in a shop seen through its window (in a room you walk into it is 1). Real shops are far brighter inside than their fronts in shade. */
const LAMPS = 1.7;
/** Rays spread evenly over a dome, denser where light counts more. */
const dome = Array.from({ length: RAYS }, (_, i) => { const u = (i + 0.5) / RAYS, a = i * 2.399963, r = Math.sqrt(u); return [Math.cos(a) * r, Math.sin(a) * r, Math.sqrt(1 - u)]; });
/** Rough shapes that stand in for the downloaded models: half width, height, half depth. */
const PROXY: Record<string, [number, number, number]> = { 'table-set': [0.36, 0.72, 0.7], palm: [0.2, 0.9, 0.2], 'palm-loose': [0.2, 0.9, 0.2], 'palm-small': [0.2, 0.9, 0.2], aircon: [0.43, 0.6, 0.16] };

function bake({ shop, at, right, out, id, design, block }: PlacedShop, world: Built, file: string) {
  const t0 = Date.now(), room = !world.shops.some((s) => s.id === id), lamps = room ? 1 : LAMPS, toShop = (x: number, y: number, z: number): [number, number, number] => { const dx = x - at[0], dz = z - at[2]; return [dx * right[0] + dz * right[1], y - at[1], dx * out[0] + dz * out[1]]; };
  const pos: number[] = [], idx: number[] = [], alb: number[] = [], own: number[] = []; // own: which shop point a corner is, or -1
  const parts = [...shop.kit.parts]; let start = 0;
  for (const [skin, p] of parts) {
    const n = p.pos.length / 3, base = pos.length / 3, mean = SKINS[skin as Skin].mean, pale = (i: number) => skin === 'brick' && p.col[i * 3 + 1] > p.col[i * 3] * 1.02; // painted brick, see SDA_PALE
    if (skin !== 'glass' && skin !== 'glow' && skin !== 'lit') { for (let i = 0; i < n; i++) { pos.push(p.pos[i * 3], p.pos[i * 3 + 1], p.pos[i * 3 + 2]); alb.push(...mean.map((m, k) => Math.min(0.85, (pale(i) ? 0.27 : m) * p.col[i * 3 + k]))); own.push(start + i); } for (const i of p.idx) idx.push(base + i); }
    start += n;
  }
  const quad = (c: [number, number, number][], colour: number[]) => { const b = pos.length / 3; for (const v of c) { pos.push(...v); alb.push(...colour); own.push(-1); } idx.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  const wall = (poly: V2[], y0: number, y1: number, colour: number[], cuts: Cut[]) => poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]), P = (u: number, y: number) => toShop(a[0] + ((b[0] - a[0]) * u) / len, y, a[1] + ((b[1] - a[1]) * u) / len);
    for (const [u, v, lo, hi] of uncut(len, y0, y1, cuts.filter((c) => c.edge === i))) quad([P(u, lo), P(v, lo), P(v, hi), P(u, hi)], colour);
  });
  const flat = (poly: V2[], y: number, colour: number[]) => { const b = pos.length / 3; for (const [x, z] of poly) { pos.push(...toShop(x, y, z)); alb.push(...colour); own.push(-1); } for (const t of ShapeUtils.triangulateShape(poly.map(([x, z]) => new Vector2(x, z)), [])) idx.push(...t.map((i) => b + i)); };
  for (const p of world.prisms) {
    if (p.hidden || p.y1 < 0 || Math.hypot(p.poly[0][0] - at[0], p.poly[0][1] - at[2]) > 70) continue;
    const c = p.mat === 'glass' || p.mat === 'frame' ? [0.08, 0.09, 0.1] : [0.52, 0.5, 0.46]; // mostly white paint, gone grey
    // Only this shop's own opening counts, so changing a neighbour never puts its light out of date. A room gets its door and windows.
    const home = room && world.layout.blocks.find((b) => b.id === block)?.poly === p.poly;
    wall(p.poly, p.y0, p.y1, c, home ? gaps(p.poly) : (p.cuts ?? []).filter((q) => q.shop === id));
    flat(p.poly, p.y1, c);
  }
  for (const f of world.floors) if (f.y > -0.5 && !f.down && !f.hidden) flat(f.poly, f.y - 0.003, [0.32, 0.29, 0.25]);
  for (const p of shop.props) { const q = PROXY[p.model.split('/')[0]]; if (!q) continue; const [w, h, d] = q.map((v) => v * p.scale), s = Math.abs(Math.sin(p.turn)), hw = w + (d - w) * s, hd = d + (w - d) * s, c = [0.15, 0.13, 0.08]; quad([[p.x - hw, p.y + h, p.z - hd], [p.x + hw, p.y + h, p.z - hd], [p.x + hw, p.y + h, p.z + hd], [p.x - hw, p.y + h, p.z + hd]], c); if (p.model !== 'table-set') for (const s2 of [-1, 1]) { quad([[p.x - hw, p.y, p.z + s2 * hd], [p.x + hw, p.y, p.z + s2 * hd], [p.x + hw, p.y + h, p.z + s2 * hd], [p.x - hw, p.y + h, p.z + s2 * hd]], c); quad([[p.x + s2 * hw, p.y, p.z - hd], [p.x + s2 * hw, p.y, p.z + hd], [p.x + s2 * hw, p.y + h, p.z + hd], [p.x + s2 * hw, p.y + h, p.z - hd]], c); } }

  const geo = new BufferGeometry(); geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); const corner = new Uint32Array(idx); geo.setIndex(new BufferAttribute(corner.slice(), 1));
  const bvh = new MeshBVH(geo, {}), order = geo.index!.array, ray = new Ray(), sunW = sunDirection(DAY_HOUR), sun = new Vector3(sunW.x * right[0] + sunW.z * right[1], sunW.y, sunW.x * out[0] + sunW.z * out[1]);
  const open = (from: Vector3, dir: Vector3, far = Infinity) => { ray.origin.copy(from); ray.direction.copy(dir); return !bvh.raycastFirst(ray, 2, 0, far); };

  // Every point to light: the shop's own corners, then one spot for each loose object.
  const total = points(shop), P = new Float32Array(total * 3), N = new Float32Array(total * 3); let w = 0;
  for (const [, p] of parts) { P.set(p.pos, w); N.set(p.nor, w); w += p.pos.length; }
  shop.props.forEach((p, i) => { const h = (PROXY[p.model.split('/')[0]]?.[1] ?? 0.3) * p.scale; P.set([p.x, p.y + h + 0.05, p.z], w + i * 3); N.set([0, p.inside ? 1 : 0.8, p.inside ? 0 : 0.6], w + i * 3); });
  // Points that share a place and a direction share their light.
  const seen = new Map<string, number>(), same = new Int32Array(total), list: number[] = [];
  for (let i = 0; i < total; i++) { const k = [0, 1, 2].map((a) => Math.round(P[i * 3 + a] * 100) + ',' + Math.round(N[i * 3 + a] * 5)).join(); let s = seen.get(k); if (s === undefined) { s = list.length; seen.set(k, s); list.push(i); } same[i] = s; }
  const m = list.length;
  const sky = new Float32Array(m), hitTri = new Int32Array(m * RAYS), sunHit = new Uint8Array(m * RAYS), lamp0 = new Float32Array(m * 3);
  const o = new Vector3(), n = new Vector3(), t = new Vector3(), b = new Vector3(), d = new Vector3(), q = new Vector3();
  hitTri.fill(-1);
  for (let s = 0; s < m; s++) {
    const i = list[s]; n.set(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]).normalize(); o.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).addScaledVector(n, 0.008);
    t.set(Math.abs(n.y) > 0.9 ? 1 : 0, Math.abs(n.y) > 0.9 ? 0 : 1, 0).cross(n).normalize(); b.crossVectors(n, t); let clear = 0;
    dome.forEach(([a, c, e], r) => {
      d.set(0, 0, 0).addScaledVector(t, a).addScaledVector(b, c).addScaledVector(n, e); ray.origin.copy(o); ray.direction.copy(d); const h = bvh.raycastFirst(ray, 2, 0, 200), k = s * RAYS + r;
      if (!h) { if (d.y > 0) clear++; return; }
      hitTri[k] = h.faceIndex! * 3; const facing = h.face!.normal.dot(d) < 0 ? 1 : -1, lit = h.face!.normal.dot(sun) * facing;
      if (lit > 0.01) { q.copy(h.point).addScaledVector(h.face!.normal, facing * 0.01); if (open(q, sun)) sunHit[k] = Math.round(lit * 255); }
    });
    sky[s] = clear / RAYS;
    for (const l of shop.lamps) { d.set(...l.at).sub(o); const far = d.length(), c = n.dot(d) / far; if (c <= 0 || far > 9) continue; d.divideScalar(far); if (open(o, d, far - 0.08)) for (let a = 0; a < 3; a++) lamp0[s * 3 + a] += (lamps * l.power * l.colour[a] * c * (l.down ? Math.max(0, d.y) * 0.9 + (d.y > 0 ? 0.1 : 0) : 1)) / Math.max(0.05, far * far); }
  }
  // Let light bounce: each pass gathers what the points it can see gave out in the pass before.
  let sunB = new Float32Array(m * 3), lampB = new Float32Array(m * 3);
  for (let pass = 0; pass < BOUNCES; pass++) {
    const s1 = new Float32Array(m * 3), l1 = new Float32Array(m * 3);
    for (let s = 0; s < m; s++) for (let r = 0; r < RAYS; r++) {
      const k = s * RAYS + r, f = hitTri[k]; if (f < 0) continue;
      const v = order[f], u = own[v], w1 = sunHit[k] / 255;
      for (let a = 0; a < 3; a++) {
        const al = alb[v * 3 + a]; let es = w1 * SUN_POWER, el = 0;
        if (u >= 0) for (let c = 0; c < 3; c++) { const g = same[own[order[f + c]]]; es += (sunB[g * 3 + a] + sky[g] * SKY_POWER[a]) / 3; el += (lamp0[g * 3 + a] + lampB[g * 3 + a]) / 3; } else es += SKY_POWER[a] * 0.6;
        s1[s * 3 + a] += (al * es) / RAYS; l1[s * 3 + a] += (al * el) / RAYS;
      }
    }
    sunB = s1; lampB = l1;
  }
  const light = new Uint8Array(total * 8);
  for (let i = 0; i < total; i++) { const s = same[i], k = i * 8; for (let a = 0; a < 3; a++) { light[k + a] = pack(sunB[s * 3 + a]); light[k + 4 + a] = pack(lamp0[s * 3 + a] + lampB[s * 3 + a]); } light[k + 3] = Math.round(sky[s] * 255); }
  const outBytes = gzipSync(squeeze(light, fingerprint(shop, out)), { level: 9 });
  writeFileSync(file, outBytes); console.log(`${design.name}: ${m} points in ${((Date.now() - t0) / 1000).toFixed(0)} s, ${(outBytes.length / 1024).toFixed(0)} KB        `);
}

/** The fingerprint in a light file. Files from before they were squeezed are rewritten in place, without lighting anything again. */
function markOf(file: string): number {
  const b = readFileSync(file); if (b[0] === 0x1f && b[1] === 0x8b) return gunzipSync(b).readUInt32LE(0);
  const mark = b.readUInt32LE(0); writeFileSync(file, gzipSync(squeeze(b.subarray(8), mark), { level: 9 })); console.log(`${file}: made smaller`); return mark;
}

/** Shops still to light, biggest first, handed out one at a time. Each helper builds the world once and lights whole shops by itself, so none waits for another. */
interface Job { layoutId: string; id: string; file: string }
if (!isMainThread) {
  const { jobs, next } = workerData as { jobs: Job[]; next: SharedArrayBuffer }, turn = new Int32Array(next), worlds = new Map<string, Built>();
  for (let i = Atomics.add(turn, 0, 1); i < jobs.length; i = Atomics.add(turn, 0, 1)) { const { layoutId, id, file } = jobs[i]; let w = worlds.get(layoutId); if (!w) worlds.set(layoutId, (w = build(layouts[layoutId]))); bake(lit(w, layoutId).find((s) => s.id === id)!, w, file); }
} else {
  const jobs: (Job & { size: number })[] = [], only = process.argv.slice(2).filter((x) => !x.startsWith('--')); let fresh = 0;
  for (const [layoutId, layout] of Object.entries(layouts)) for (const s of lit(build(layout), layoutId)) {
    const file = `src/assets/light/${layout.id}-${s.id}.bin`; if (only.length && !only.some((o) => s.id.includes(o))) continue;
    if (!process.argv.includes('--all') && existsSync(file) && markOf(file) === fingerprint(s.shop, s.out)) fresh++; else jobs.push({ layoutId, id: s.id, file, size: points(s.shop) });
  }
  jobs.sort((a, b) => b.size - a.size); console.log(`${fresh} up to date, ${jobs.length} to light`); const next = new SharedArrayBuffer(4);
  await Promise.all(Array.from({ length: Math.min(jobs.length, availableParallelism()) }, () => new Promise<void>((done, fail) => new Worker(new URL(import.meta.url), { execArgv: ['--import', 'tsx'], workerData: { jobs, next, draft } }).on('error', fail).on('exit', (c) => (c ? fail(new Error(`A helper stopped with code ${c}`)) : done())))));
}
