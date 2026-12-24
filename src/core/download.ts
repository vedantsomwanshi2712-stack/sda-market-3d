/** Fetches files a few at a time and tries again when one fails or stalls. Asking for hundreds at once made some fail on the live site. */
export interface Got { url: string; data?: ArrayBuffer; wrong?: string; /** When it arrived, in milliseconds since 1970. */ at: number }
const AT_ONCE = 8, TRIES = 5, /** Milliseconds without a single byte before a try is stopped. */ STALL = 12000, /** A first try is given this long to show some life. */ YOUNG = 8000;
/** How long the last few stubborn files may hold up everything else, and how long once some have been given up already. */
const PATIENCE = 10000, SHORT = 4000;

interface Job { url: string; fails: number; /** The try that is running. */ stop?: AbortController; began: number; /** When the last bytes came. */ heard: number; over?: boolean }

async function attempt(j: Job): Promise<ArrayBuffer> {
  const stop = (j.stop = new AbortController()); j.began = Date.now(); j.heard = 0; let timer = setTimeout(() => stop.abort(), STALL); const alive = () => { j.heard = Date.now(); clearTimeout(timer); timer = setTimeout(() => stop.abort(), STALL); };
  try {
    const r = await fetch(j.url, { signal: stop.signal, cache: j.fails ? 'reload' : 'default' }); if (!r.ok) throw new Error(`answer ${r.status}`);
    // A host that lost the file may answer with its home page instead.
    if (r.headers.get('content-type')?.includes('text/html')) throw new Error('a web page came instead of the file');
    if (!r.body) return await r.arrayBuffer();
    const parts: Uint8Array[] = [], reader = r.body.getReader(); let size = 0; for (;;) { const { done, value } = await reader.read(); if (done) break; alive(); parts.push(value); size += value.length; }
    const all = new Uint8Array(size); let at = 0; for (const p of parts) { all.set(p, at); at += p.length; } return all.buffer;
  } catch (e) { throw stop.signal.aborted ? new Error('the connection stalled') : e; } finally { clearTimeout(timer); j.stop = undefined; }
}

export class Downloads {
  private list: Job[] = []; private open = new Set<Job>(); private going = 0; private lonely = 0; private gave = false; private watch: ReturnType<typeof setInterval> | null = null;
  constructor(private tell: (g: Got) => void) {}
  add(urls: string[], first = false) {
    const jobs = urls.map((url): Job => ({ url, fails: 0, began: 0, heard: 0 })); for (const j of jobs) this.open.add(j); if (first) this.list.unshift(...jobs); else this.list.push(...jobs);
    this.lonely = Date.now(); this.watch ??= setInterval(() => this.check(), 500); this.next();
  }
  private next() { while (this.going < AT_ONCE && this.list.length) void this.one(this.list.shift()!); }
  private async one(j: Job) {
    this.going++; let data: ArrayBuffer | undefined, wrong = '';
    try { data = await attempt(j); } catch (e) { wrong = e instanceof Error ? e.message : String(e); }
    this.going--;
    if (!j.over) { if (data) this.end(j, { data }); else if (++j.fails >= TRIES) this.end(j, { wrong }); else setTimeout(() => { if (!j.over) { this.list.unshift(j); this.next(); } }, 400 * 2 ** j.fails * (0.7 + Math.random() * 0.6)); } // others go ahead in the meantime
    this.next();
  }
  private end(j: Job, g: { data?: ArrayBuffer; wrong?: string }) {
    j.over = true; this.open.delete(j); this.tell({ url: j.url, ...g, at: Date.now() }); if (!this.open.size && this.watch) { clearInterval(this.watch); this.watch = null; }
  }
  /** When everything else is here, a file that shows no sign of coming is given up, so one bad file can't keep anyone out. Being offline doesn't count. */
  private check() {
    const now = Date.now(), hope = (j: Job) => (j.stop && j.heard ? now - j.heard < 3000 : !j.fails && (!j.began || now - j.began < YOUNG));
    if ((globalThis.navigator as Navigator | undefined)?.onLine === false || [...this.open].some(hope)) { this.lonely = now; return; }
    if (now - this.lonely < (this.gave ? SHORT : PATIENCE)) return;
    this.gave = true; for (const j of [...this.open]) { j.stop?.abort(); this.end(j, { wrong: 'gave up after several tries' }); }
  }
}
