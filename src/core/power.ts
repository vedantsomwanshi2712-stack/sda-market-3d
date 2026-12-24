/** Decides between the full world and a lighter one for phones and weak graphics. `?light` and `?full` in the address choose by hand. */
const q = new URLSearchParams(location.search), KEY = 'sda-start', store = { get: (k: string) => { try { return sessionStorage.getItem(k); } catch { return null; } }, set: (k: string, v: string) => { try { sessionStorage.setItem(k, v); } catch { /* private window */ } } };

function chip(): { name: string; widest: number } | null {
  const g = document.createElement('canvas').getContext('webgl2'); if (!g) return null;
  const info = g.getExtension('WEBGL_debug_renderer_info'), out = { name: String(g.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : g.RENDERER)), widest: g.getParameter(g.MAX_TEXTURE_SIZE) as number };
  g.getExtension('WEBGL_lose_context')?.loseContext(); return out;
}
/** The graphics chip, or null when the browser can't draw 3D at all. */ export const graphics = chip();
export const touch = matchMedia('(pointer: coarse)').matches;
/** If the last start in this tab never finished, the browser most likely ran out of memory. */
const fell = store.get(KEY) === 'starting';
const SOFT = /swiftshader|llvmpipe|softpipe|basic render/i;
const weak = () => touch || fell || !graphics || graphics.widest < 8192 || ((navigator as { deviceMemory?: number }).deviceMemory ?? 8) <= 4 || (navigator.hardwareConcurrency || 8) < 4
  || /swiftshader|llvmpipe|basic render|softpipe|mali|adreno|powervr|intel|vega \d\b|radeon\(tm\) graphics|radeon graphics/i.test(graphics.name);
/** Tools and fixed views always show the full world. */
export const light = q.has('light') || (!q.has('full') && !q.has('shot') && !q.has('quick') && weak());
/** No graphics chip at all, so the processor draws every dot: everything that isn't needed to recognise the place goes. `?chip` pretends there is one. */
export const soft = light && !q.has('chip') && SOFT.test(graphics?.name ?? '');
// Leaving or reloading by hand says goodbye first; a page the browser killed can't.
export const starting = () => { store.set(KEY, 'starting'); addEventListener('pagehide', () => store.set(KEY, 'left')); }, started = () => store.set(KEY, 'done');
/** Opens the page again in the lighter or the full version. */
export const reopen = (as: 'light' | 'full') => { started(); location.search = `?${as}`; };
