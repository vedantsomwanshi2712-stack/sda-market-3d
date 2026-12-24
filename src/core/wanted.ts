/** What the start needs, most urgent first: shapes and lettering keep the processor busy while the pictures are still on their way. */
import { soft } from './power';

const from = (g: Record<string, string>) => Object.entries(g).sort(([a], [b]) => a.localeCompare(b));
const small = import.meta.glob<string>('../assets/small/*.webp', { eager: true, query: '?url', import: 'default' }), sharp = { ...import.meta.glob<string>('../assets/tex/*.webp', { eager: true, query: '?url', import: 'default' }), ...import.meta.glob<string>('../assets/props/*.webp', { eager: true, query: '?url', import: 'default' }) };
const name = (p: string) => p.split('/').pop()!, have = new Set(Object.keys(small).map(name));

export const WANTED: string[] = [
  import.meta.glob<string>(['../assets/light/*.bin', '!../assets/light/*helter-inside.bin', '../assets/models/*.glb', '../assets/sky/*.webp', '../assets/fonts/*.woff2'], { eager: true, query: '?url', import: 'default' }), small, import.meta.glob<string>(['../assets/people/*', '../assets/vehicles/*'], { eager: true, query: '?url', import: 'default' }),
  // A sharp picture with a small copy comes after the start, and the paving photo is only used by the stand-in market.
  Object.fromEntries(from(sharp).filter(([p]) => !have.has(name(p)) && !name(p).startsWith('paving-'))), import.meta.glob<string>(['../assets/person.glb', '../assets/sounds/*.mp3'], { eager: true, query: '?url', import: 'default' }),
].flatMap((g) => from(g).filter(([p]) => !(soft && /-(nor|arm)\.webp$/.test(p))).map(([, url]) => url));
