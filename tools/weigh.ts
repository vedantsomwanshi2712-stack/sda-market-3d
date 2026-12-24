/**
 * Shows what every view costs and where it goes. The counts don't depend on the window size, so it draws tiny pictures and stays quick.
 *   npm run weigh                 all views
 *   npm run weigh -- 06 34 --all  only these views, with every single object
 */
import { chromium } from 'playwright';
import { preview } from 'vite';
import { layouts } from '../src/core/layout';

const args = process.argv.slice(2), only = args.filter((a) => !a.startsWith('--')), every = args.includes('--all'), names = Object.keys(layouts.real.views).filter((n) => !only.length || only.some((o) => n.includes(o)));
const server = await preview({ preview: { port: 4181 } }), url = server.resolvedUrls!.local[0], browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
// The shape matches the screenshots, because what is in view depends on it.
const page = await browser.newPage({ viewport: { width: 180, height: 100 } }); page.on('pageerror', (e) => console.error(e.message));
const t0 = Date.now(); await page.goto(`${url}?quick&shot=${names[0]}`); await page.waitForFunction(() => window.__sda?.ready(), null, { timeout: 600000 }); console.log(`ready in ${((Date.now() - t0) / 1000).toFixed(0)} s on this machine`);
const n = (v: number) => v.toLocaleString('en').padStart(10); let worst = { name: '', triangles: 0, calls: 0 };
for (const name of names) {
  const v = layouts.real.views[name], { s, w } = await page.evaluate(([at, yaw, pitch, fov, deep]) => { window.__sda.view(at as number[], yaw as number, pitch as number, undefined, fov as number); const s = window.__sda.stats(); return { s, w: deep ? window.__sda.weigh() : [] }; }, [v.at, v.yaw, v.pitch, v.fov ?? 70, only.length > 0 || every] as const);
  console.log(`${name.padEnd(24)}${n(s.triangles)} triangles ${String(s.calls).padStart(4)} draw calls`); if (s.triangles > worst.triangles) worst = { name, triangles: s.triangles, calls: s.calls };
  const sum = new Map<string, { seen: number; cast: number; calls: number }>(); for (const p of w) { const k = every ? p.name : p.name.split(' ')[0], q = sum.get(k) ?? { seen: 0, cast: 0, calls: 0 }; q.seen += p.seen; q.cast += p.cast; q.calls += p.calls; sum.set(k, q); }
  for (const [k, q] of [...sum].sort((a, b) => b[1].seen + b[1].cast - a[1].seen - a[1].cast).slice(0, every ? 60 : 12)) console.log(`    ${k.padEnd(28)}${n(q.seen)} seen ${n(q.cast)} in shadows ${String(q.calls).padStart(4)} calls`);
}
console.log(`Busiest: ${worst.name}, ${worst.triangles.toLocaleString('en')} triangles`); await browser.close(); await server.close();
