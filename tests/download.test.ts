import assert from 'node:assert/strict';
import { afterEach, beforeEach, mock, test } from 'node:test';
import { Downloads, type Got } from '../src/core/download';

const real = globalThis.fetch;
beforeEach(() => { mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'], now: 1e6 }); }); afterEach(() => { mock.timers.reset(); globalThis.fetch = real; });
/** Lets the clock run, with room for promises in between. */
const pass = async (ms: number) => { for (let t = 0; t < ms; t += 100) { mock.timers.tick(100); for (let k = 0; k < 3; k++) await new Promise((f) => setImmediate(f)); } };
/** Answers each address by what its name says. */
function run(urls: string[]) {
  const got = new Map<string, Got & { after: number }>(), t0 = Date.now(), tries = new Map<string, number>(); let now = 0, most = 0;
  globalThis.fetch = (async (url: string, o: { signal: AbortSignal }) => {
    tries.set(url, (tries.get(url) ?? 0) + 1); most = Math.max(most, ++now);
    try {
      if (url.startsWith('silent')) await new Promise((_, no) => o.signal.addEventListener('abort', () => no(new Error('aborted'))));
      await new Promise((f) => setTimeout(f, 100)); if (url.startsWith('bad') || (url.startsWith('once') && tries.get(url) === 1)) throw new Error('refused');
    } finally { now--; }
    const slow = url.startsWith('slow') ? 30 : 1; // a piece a second
    return new Response(new ReadableStream({ async start(c) { for (let i = 0; i < slow; i++) { if (slow > 1) await new Promise((f) => setTimeout(f, 1000)); c.enqueue(new Uint8Array(10)); } c.close(); } }));
  }) as unknown as typeof fetch;
  new Downloads((g) => got.set(g.url, { ...g, after: (Date.now() - t0) / 1000 })).add(urls);
  return { got, tries, most: () => most };
}
const good = Array.from({ length: 40 }, (_, i) => `good${i}`);

test('never asks for more than eight at once, and tries a failed one again', async () => {
  const r = run([...good, 'once']); await pass(10000); assert.equal(r.got.size, 41); assert.ok(r.got.get('once')!.data); assert.ok(r.most() <= 8);
});
test('a file that always fails or never answers is given up within 20 seconds of the rest', async () => {
  const r = run(['bad', 'silent', ...good]); await pass(60000);
  const rest = Math.max(...good.map((g) => r.got.get(g)!.after)); for (const u of ['bad', 'silent']) { assert.ok(r.got.get(u)!.wrong); assert.ok(r.got.get(u)!.after - rest < 20, `${u} took ${r.got.get(u)!.after - rest} s`); }
});
test('a slow file that keeps coming is waited for', async () => { const r = run(['slow', ...good]); await pass(60000); assert.equal(r.got.get('slow')!.data!.byteLength, 300); });
test('nothing is given up while the computer is offline', async () => {
  const was = Object.getOwnPropertyDescriptor(globalThis, 'navigator')!; Object.defineProperty(globalThis, 'navigator', { value: { onLine: false }, configurable: true }); const r = run(['silent']); await pass(30000); assert.equal(r.got.size, 0); Object.defineProperty(globalThis, 'navigator', was);
});
