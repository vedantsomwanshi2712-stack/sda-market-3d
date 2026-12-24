/** Loads surface pictures. On the website a small copy comes first, so walking can start; the sharp one replaces it right after, one a frame, so nothing stutters. */
import { light } from '../core/power';
import { file } from '../core/files';
import * as THREE from 'three';

const small = import.meta.glob<string>('../assets/small/*.webp', { eager: true, query: '?url', import: 'default' });
/** Fixed views and the one-file version have nothing to gain from small copies. */
const hurry = light || (location.protocol.startsWith('http') && !new URLSearchParams(location.search).has('shot'));

/** Unpacked away from the page. The browser turns it over here, because it can't while handing it to the graphics chip. */
async function unpack(url: string, urgent: boolean): Promise<ImageBitmap> {
  return createImageBitmap(new Blob([await file(url, !urgent)], { type: 'image/webp' }), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
}

/** Marks one texture as changed. `needsUpdate` would also mark the picture it shares with others. */
const renew = (t: THREE.Texture) => { (t as { version: number }).version++; };

export class Pictures {
  private shared = new Map<string, { source: THREE.Texture['source']; users: THREE.Texture[]; got: Promise<void> }>(); private later: string[] = []; private came: [string, ImageBitmap][] = [];
  constructor(private manager: THREE.LoadingManager) {}

  /** `name` is the file's name without its ending, under which a small copy may exist. Textures made from one file share its memory. */
  load(url: string, name = ''): THREE.Texture {
    const t = new THREE.Texture(); let s = this.shared.get(url);
    if (!s) {
      const first = hurry && small[`../assets/small/${name}.webp`], source = t.source, users: THREE.Texture[] = []; if (first && !light) this.later.push(url);
      this.manager.itemStart(url);
      // One missing picture is no reason to keep anyone out: a plain colour stands in, and the other copy may still come while you walk.
      const got = unpack(first || url, true).catch(() => { console.warn(`A surface starts plain: ${name || 'sky'}`); if (first && light) void unpack(url, false).then((b) => this.came.push([url, b]), () => undefined); return createImageBitmap(new ImageData(new Uint8ClampedArray(name.endsWith('-nor') ? [128, 128, 255, 255] : [150, 150, 150, 255]), 1, 1)); })
        .then((b) => { this.put(url, b); this.manager.itemEnd(url); }, (e) => { this.manager.itemError(url); this.manager.itemEnd(url); throw e; });
      got.catch(() => undefined); this.shared.set(url, s = { source, users, got });
    }
    // Once the graphics chip has its copy, the page's own is not needed.
    t.onUpdate = () => (s.source.data as ImageBitmap).close(); t.source = s.source; t.flipY = false; s.users.push(t); if (s.source.data) renew(t); return t; // the shared picture itself is not new, so it isn't sent again
  }
  /** Settles when the first copy of a picture is here. */
  when(url: string): Promise<void> { return this.shared.get(url)!.got; }

  private put(url: string, b: ImageBitmap) {
    const s = this.shared.get(url)!, was = s.source.data as ImageBitmap | null; if (was) for (const t of s.users) t.dispose();
    s.source.data = b; s.source.needsUpdate = true; s.users.forEach(renew);
  }

  /** Fetches the sharp copies, a few at a time. Call once everything needed for the start has arrived. */
  sharpen() {
    const list = this.later.splice(0), next = async (): Promise<void> => { const j = list.shift(); if (!j) return; try { this.came.push([j, await unpack(j, false)]); } catch (e) { console.warn('A surface stays less sharp:', e); } return next(); };
    for (let i = 0; i < 4; i++) void next();
  }
  /** Call once a frame. */
  step() { const c = this.came.shift(); if (c) this.put(...c); }
}
