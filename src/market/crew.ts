/** Hands shapes out to be simplified on several processor cores at once. If the browser allows no helpers, the page does the work itself. */
import { lean, leanReady, plain, type Lean } from './lean';
import type { Part } from './kit';
import { light as weak } from '../core/power';
import type { Job, Shaped } from './shaper';
import Shaper from './shaper?worker&inline';

interface Hand { worker: Worker; busy: number; heard: number; open: Map<number, { size: number; done: (s: Shaped) => void; fail: (e: Error) => void }> }
let hands: Hand[] | null = null, next = 0;

function crew(): Hand[] {
  if (hands) return hands; hands = [];
  try {
    for (let i = Math.min(weak ? ((navigator.hardwareConcurrency || 4) >= 8 ? 4 : 2) : 6, Math.max(2, (navigator.hardwareConcurrency || 4) - 2)); i > 0; i--) {
      const h: Hand = { worker: new Shaper(), busy: 0, heard: performance.now(), open: new Map() }; hands.push(h);
      const settle = (id: number) => { const o = h.open.get(id); if (o) { h.open.delete(id); h.busy -= o.size; } return o; };
      h.worker.onmessage = ({ data }: MessageEvent<{ id: number; done?: Shaped; wrong?: string }>) => { const o = settle(data.id); if (!o) return; h.heard = performance.now(); if (data.done) o.done(data.done); else o.fail(new Error(data.wrong)); };
      // A helper that can't start, breaks or says nothing for too long hands everything back.
      const quit = (why: string) => { clearInterval(watch); h.worker.terminate(); if (hands) hands = hands.filter((x) => x !== h); for (const id of [...h.open.keys()]) settle(id)!.fail(new Error(why)); };
      const watch = setInterval(() => { if (!hands?.includes(h) && !h.open.size) clearInterval(watch); else if (!h.open.size) h.heard = performance.now(); else if (performance.now() - h.heard > 25000) quit('A helper went silent'); }, 1000);
      h.worker.onerror = (e) => { e.preventDefault(); quit('A helper stopped'); };
    }
  } catch { /* the page does the work itself */ }
  return hands;
}

async function give(size: number, job: (id: number) => Job, move: (j: Job) => Transferable[], self: () => Shaped): Promise<Shaped> {
  const h = crew().reduce<Hand | null>((a, b) => (a && a.busy <= b.busy ? a : b), null);
  if (h) try { return await new Promise<Shaped>((done, fail) => { const j = job(next++); if (!h.open.size) h.heard = performance.now(); h.open.set(j.id, { size, done, fail }); h.busy += size; h.worker.postMessage(j, move(j)); }); } catch (e) { console.warn('Shaping on the page instead:', e); }
  await leanReady; return self();
}

/** The same as `lean`, on another core. */
export const leanAway = (p: Part, light: Uint8Array, levels?: number) => give(p.idx.length,
  (id) => ({ id, part: { pos: Float32Array.from(p.pos), nor: Float32Array.from(p.nor), uv: Float32Array.from(p.uv), col: Float32Array.from(p.col), grime: Float32Array.from(p.grime), idx: Uint32Array.from(p.idx) }, light: light.slice(), levels }),
  (j) => ('part' in j ? [...Object.values(j.part), j.light].map((a) => a.buffer as ArrayBuffer) : []), () => lean(p, light, levels)) as Promise<Lean[]>;
/** The same as `plain`, on another core. */
export const plainAway = (loose: number[], stray: number) => give(loose.length / 3, (id) => ({ id, loose: Float32Array.from(loose), stray }), (j) => ('loose' in j ? [j.loose.buffer as ArrayBuffer] : []), () => plain(loose, stray)) as Promise<{ pos: Float32Array; idx: Uint32Array }>;
/** Sends the helpers home, once the world is built. */
export function dismiss() { const all = hands ?? []; hands = []; for (const h of all) if (!h.open.size) h.worker.terminate(); hands = null; }
