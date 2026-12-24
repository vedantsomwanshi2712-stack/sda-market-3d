/** Every file the world needs comes through here. On the website the start list is requested at once; opened as one file, everything is already inside the page. */
import { Downloads, type Got } from './download';
import Downloader from './downloader?worker&inline';

const web = location.protocol.startsWith('http'), full = (url: string) => new URL(url, document.baseURI).href;
interface Want { data: Promise<ArrayBuffer>; done: (d: ArrayBuffer) => void; fail: (e: Error) => void }
const wants = new Map<string, Want>(), asked = new Set<string>(); let ask: ((urls: string[], first: boolean) => void) | null = null;
export const progress = { files: 0, of: 0, bytes: 0, /** Seconds after opening the page. */ last: 0 };

function arrived(g: Got) {
  const w = wants.get(g.url); if (!w) return; progress.files++; // one that never came is finished too
  if (!g.data) { w.fail(new Error(`${decodeURIComponent(g.url.split('/').pop()!)} could not be downloaded (${g.wrong})`)); return; }
  progress.bytes += g.data.byteLength; progress.last = (g.at - performance.timeOrigin) / 1000; w.done(g.data);
}

/** Sets up the downloader. Waits a moment for the helper to be running, because it can't start while the page is busy. */
export async function openFiles(start: string[]): Promise<void> {
  if (!web) return;
  const here = new Downloads(arrived); ask = (urls, first) => here.add(urls, first);
  try {
    const helper = new Downloader(), up = await new Promise<boolean>((done) => { helper.onerror = (e) => { e.preventDefault(); done(false); }; helper.onmessage = () => done(true); setTimeout(() => done(false), 1500); });
    if (up) {
      helper.onmessage = ({ data }: MessageEvent<Got>) => arrived(data); ask = (urls, first) => helper.postMessage({ urls, first });
      // If it breaks down later, the page takes over what is still missing.
      helper.onerror = (e) => { e.preventDefault(); ask = (urls, first) => here.add(urls, first); here.add([...asked].filter((u) => wants.has(u))); };
    } else helper.terminate();
  } catch { /* the page downloads by itself */ }
  request(start.map(full), false);
}

function request(urls: string[], first: boolean) {
  const fresh = [...new Set(urls)].filter((u) => !wants.has(u)); progress.of += fresh.length;
  for (const u of fresh) { let done!: Want['done'], fail!: Want['fail']; const data = new Promise<ArrayBuffer>((d, f) => { done = d; fail = f; }); data.catch(() => undefined); wants.set(u, { data, done: (d) => { asked.delete(u); done(d); }, fail: (e) => { asked.delete(u); fail(e); } }); asked.add(u); }
  if (fresh.length) ask!(fresh, first);
}

/** The contents of a file. `later` puts it at the back of the queue. */
export async function file(url: string, later = false): Promise<ArrayBuffer> {
  if (!web || url.startsWith('data:') || !ask) return (await fetch(url)).arrayBuffer();
  const u = full(url); request([u], !later); return wants.get(u)!.data;
}
/** The same for a file packed with gzip. */
export const unzipped = async (url: string): Promise<ArrayBuffer> => new Response(new Blob([await file(url)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
/** Frees what has been handed out, once the world is built. */
export const tidy = () => { for (const u of wants.keys()) if (!asked.has(u)) wants.delete(u); };
