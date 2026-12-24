/** Loads several pictures of one size into one stacked texture. Pixels are read through WebGL, because a 2D canvas loses colour wherever the fourth channel is zero. */
import { file } from '../core/files';
import * as THREE from 'three';

/** Reads a model's pictures the slow way, for browsers that lose colour. */
export class SlowPictures extends THREE.Loader {
  load(url: string, done: (t: THREE.Texture) => void, _?: unknown, fail?: (e: unknown) => void) { void fetch(url).then((r) => r.arrayBuffer()).then(slowly).then((im) => { const t = new THREE.DataTexture(new Uint8Array(im.data), im.width, im.height); t.generateMipmaps = true; done(t); }).catch((e) => fail?.(e)); }
}

/** A dot with colour but nothing in its fourth channel. Safari wipes the colour of such dots when it unpacks a picture the quick way. */
const DOT = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGM4kWLEAAAEtQFfoI2A0AAAAABJRU5ErkJggg==';
let wipes: Promise<boolean> | null = null;
export const wipesColour = () => (wipes ??= (async () => {
  const g = document.createElement('canvas').getContext('webgl2'); if (!g) return false; const out = new Uint8Array(4), t = g.createTexture();
  try {
    const im = await createImageBitmap(new Blob([Uint8Array.from(atob(DOT), (c) => c.charCodeAt(0))], { type: 'image/png' }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
    g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, im); g.bindFramebuffer(g.FRAMEBUFFER, g.createFramebuffer()); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, out);
  } catch { /* too old for the quick way */ } finally { g.getExtension('WEBGL_lose_context')?.loseContext(); }
  return out[0] < 150;
})());

/** Unpacks a WebP picture without the browser's help, with every channel as it was saved. */
let own: Promise<(b: ArrayBuffer) => Promise<ImageData>> | null = null;
export const slowly = async (b: ArrayBuffer): Promise<ImageData> => (await (own ??= (async () => {
  const [{ default: decode, init }, { default: url }] = await Promise.all([import('@jsquash/webp/decode.js'), import('@jsquash/webp/codec/dec/webp_dec.wasm?url')]); await init(await WebAssembly.compile(await file(url))); return decode;
})()))(b);

/** Null when it can't be fetched: one thing without its colours is better than no world. */
async function unpack(url: string): Promise<ImageBitmap | ImageData | null> {
  try { const b = await file(url); return (await wipesColour()) ? await slowly(b) : await createImageBitmap(new Blob([b], { type: 'image/webp' }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); } catch (e) { console.warn('Left plain:', e); return null; }
}

export async function stack(urls: string[], width: number, height: number, colour: boolean, anisotropy: number, /** 2 keeps every second dot each way, for devices with little memory. */ less = 1): Promise<THREE.DataArrayTexture> {
  width /= less; height /= less;
  const g = document.createElement('canvas').getContext('webgl2', { antialias: false }); if (!g) throw new Error('WebGL 2 is missing');
  const all = new Uint8Array(width * height * 4 * urls.length), fb = g.createFramebuffer(); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL, g.NONE);
  const tiny = g.createFramebuffer(); if (less > 1) { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA8, width, height); g.bindFramebuffer(g.FRAMEBUFFER, tiny); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); }
  await Promise.all(urls.map(async (url, i) => {
    const im = await unpack(url); if (!im) { all.fill(150, i * width * height * 4, (i + 1) * width * height * 4); return; }
    const t = g.createTexture();
    g.bindFramebuffer(g.FRAMEBUFFER, fb); g.bindTexture(g.TEXTURE_2D, t); if ('data' in im) g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, im.width, im.height, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(im.data.buffer, im.data.byteOffset, im.data.length)); else g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, im); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0);
    if (less > 1) { // Shrunk here rather than while unpacking, which loses colour in some browsers too.
      g.bindFramebuffer(g.READ_FRAMEBUFFER, fb); g.bindFramebuffer(g.DRAW_FRAMEBUFFER, tiny); g.blitFramebuffer(0, 0, im.width, im.height, 0, 0, width, height, g.COLOR_BUFFER_BIT, g.LINEAR); g.bindFramebuffer(g.READ_FRAMEBUFFER, tiny);
    }
    g.readPixels(0, 0, width, height, g.RGBA, g.UNSIGNED_BYTE, all.subarray(i * width * height * 4, (i + 1) * width * height * 4)); g.deleteTexture(t); if ('close' in im) im.close();
  }));
  g.getExtension('WEBGL_lose_context')?.loseContext();
  const a = new THREE.DataArrayTexture(all, width, height, urls.length); if (colour) a.colorSpace = THREE.SRGBColorSpace;
  a.generateMipmaps = true; a.minFilter = THREE.LinearMipmapLinearFilter; a.magFilter = THREE.LinearFilter; a.anisotropy = anisotropy; a.needsUpdate = true; a.onUpdate = () => { a.image.data = null as unknown as Uint8Array<ArrayBuffer>; };
  return a;
}
